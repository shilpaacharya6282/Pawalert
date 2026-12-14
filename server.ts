import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // AI Smart Natural-Language Search
  app.post('/api/smart-search', async (req, res) => {
    try {
      const { query } = req.body as { query?: string };
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Search query is required.' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Parse this pet search query into structured filter fields: "${query.slice(0, 300)}"`,
        config: {
          systemInstruction:
            'You extract structured pet search filters from natural language queries. Leave fields empty string "" if not mentioned. Return valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reportType: {
                type: Type.STRING,
                description: 'One of: all, missing, found, adoption',
              },
              species: {
                type: Type.STRING,
                description: 'One of: "", Dog, Cat, Bird, Rabbit, Other',
              },
              gender: {
                type: Type.STRING,
                description: 'One of: "", Male, Female',
              },
              color: {
                type: Type.STRING,
                description: 'Primary color mentioned, e.g. white, golden, black, brown, ginger, or ""',
              },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Key descriptive words such as breed, collar, markings, neighborhood',
              },
              summary: {
                type: Type.STRING,
                description: 'Short plain-language summary of what the user is looking for',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      console.error('Smart search error:', error);
      return res.status(500).json({ error: 'Unable to process smart search right now.' });
    }
  });

  // AI-Powered Missing <-> Found Pet Matching Engine
  app.post('/api/match-pets', async (req, res) => {
    try {
      const { missingReports, foundReports } = req.body as {
        missingReports?: Array<Record<string, unknown>>;
        foundReports?: Array<Record<string, unknown>>;
      };

      if (!Array.isArray(missingReports) || !Array.isArray(foundReports)) {
        return res.status(400).json({ error: 'missingReports and foundReports arrays are required.' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
      }

      const ai = getGeminiClient();
      const compactMissing = missingReports.slice(0, 15).map((m) => ({
        id: m.id,
        petName: m.petName,
        species: m.species,
        breed: m.breed,
        gender: m.gender,
        color: m.color,
        identifyingMarks: m.identifyingMarks,
        lastSeenArea: m.lastSeenArea,
        lat: m.lat,
        lng: m.lng,
        lastSeenDate: m.lastSeenDate,
      }));

      const compactFound = foundReports.slice(0, 15).map((f) => ({
        id: f.id,
        species: f.species,
        breed: f.breed,
        gender: f.gender,
        color: f.color,
        characteristics: f.characteristics,
        foundArea: f.foundArea,
        lat: f.lat,
        lng: f.lng,
        foundDate: f.foundDate,
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({ missingReports: compactMissing, foundReports: compactFound }),
        config: {
          systemInstruction:
            'You are PawAlert Pet Matching Engine. Compare every missing pet report against every found pet report using species, breed, color, gender, identifying marks/collar, geographic proximity (lat/lng), and reporting dates. Return only plausible matches with confidenceScore >= 35 (0-100). Never declare a pet recovered — present scores strictly as suggestions for human verification.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                missingId: { type: Type.STRING },
                foundId: { type: Type.STRING },
                confidenceScore: { type: Type.INTEGER },
                distanceKm: { type: Type.NUMBER },
                matchingTraits: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                explanation: { type: Type.STRING },
              },
            },
          },
        },
      });

      const matches = JSON.parse((response.text ?? '[]').trim());
      return res.json({ matches });
    } catch (error) {
      console.error('Pet matching error:', error);
      return res.status(500).json({ error: 'Unable to run AI pet matching right now.' });
    }
  });

  // Duplicate report detection
  app.post('/api/check-duplicate', async (req, res) => {
    try {
      const { draft, existing } = req.body as {
        draft?: Record<string, unknown>;
        existing?: Array<Record<string, unknown>>;
      };

      if (!draft || !Array.isArray(existing) || existing.length === 0) {
        return res.json({ likelyDuplicate: false, matchedId: null, reason: '' });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.json({ likelyDuplicate: false, matchedId: null, reason: '' });
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({ draft, existing: existing.slice(0, 12) }),
        config: {
          systemInstruction:
            'Check if the draft pet report is likely a duplicate of any existing report based on species, breed, color, identifying marks, area, and date. Return JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              likelyDuplicate: { type: Type.BOOLEAN },
              matchedId: { type: Type.STRING },
              similarityScore: { type: Type.INTEGER },
              reason: { type: Type.STRING },
            },
          },
        },
      });

      return res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (error) {
      console.error('Duplicate check error:', error);
      return res.json({ likelyDuplicate: false, matchedId: null, reason: '' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PawAlert server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
