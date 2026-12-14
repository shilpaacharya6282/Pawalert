import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { FoundReport, MissingReport, Shelter, Sighting } from '../types';
import { Navigation } from 'lucide-react';

interface InteractiveMapProps {
  missingReports: MissingReport[];
  foundReports: FoundReport[];
  shelters: Shelter[];
  sightings: Sighting[];
  focusCoord?: { lat: number; lng: number } | null;
  activeLayer: 'all' | 'missing' | 'found' | 'shelters';
  heightClass?: string;
}

function makePinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'pawalert-custom-pin',
    html: `<div style="
      width: 30px; height: 30px; border-radius: 9999px;
      background: ${color}; color: #ffffff;
      border: 2.5px solid #ffffff;
      box-shadow: 0 4px 12px rgba(0,0,0,0.22);
      display: flex; align-items: center; justify-content: center;
      font-family: 'Outfit', sans-serif; font-weight: 700; font-size: 11px;
    ">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function InteractiveMap({
  missingReports,
  foundReports,
  shelters,
  sightings,
  focusCoord,
  activeLayer,
  heightClass = 'h-[420px]',
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [12.9762, 77.6065],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (activeLayer === 'all' || activeLayer === 'missing') {
      missingReports.forEach((m) => {
        L.circle([m.lat, m.lng], {
          radius: Math.min(m.alertRadiusKm, 6) * 280,
          color: '#EA580C',
          fillColor: '#EA580C',
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: '5, 5',
        }).addTo(group);

        const marker = L.marker([m.lat, m.lng], {
          icon: makePinIcon('#EA580C', 'M'),
        }).addTo(group);

        marker.bindPopup(`
          <div style="min-width:180px;font-family:'Plus Jakarta Sans',sans-serif;">
            <div style="font-size:11px;color:#EA580C;font-weight:700;margin-bottom:2px;">Missing · ${m.id}</div>
            <div style="font-weight:700;font-size:14px;color:#182124;">${m.petName} (${m.species})</div>
            <div style="font-size:12px;color:#5A6569;margin-top:2px;">${m.breed} · ${m.color}</div>
            <div style="font-size:12px;color:#5A6569;margin-top:4px;">${m.lastSeenArea}</div>
          </div>
        `);
      });

      sightings.forEach((s) => {
        L.circleMarker([s.lat, s.lng], {
          radius: 6,
          color: '#F59E0B',
          fillColor: '#FBBF24',
          fillOpacity: 0.9,
          weight: 2,
        })
          .bindPopup(`
            <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;">
              <strong>Sighting · ${s.date}</strong><br/>${s.location}<br/>${s.notes}
            </div>
          `)
          .addTo(group);
      });
    }

    if (activeLayer === 'all' || activeLayer === 'found') {
      foundReports.forEach((f) => {
        const marker = L.marker([f.lat, f.lng], {
          icon: makePinIcon('#0F766E', 'F'),
        }).addTo(group);

        marker.bindPopup(`
          <div style="min-width:180px;font-family:'Plus Jakarta Sans',sans-serif;">
            <div style="font-size:11px;color:#0F766E;font-weight:700;margin-bottom:2px;">Found · ${f.id}</div>
            <div style="font-weight:700;font-size:14px;color:#182124;">${f.breed || f.species}</div>
            <div style="font-size:12px;color:#5A6569;margin-top:2px;">${f.color} · ${f.foundArea}</div>
            <div style="font-size:11px;color:#0F766E;margin-top:4px;">Exact contact & pin masked for safety</div>
          </div>
        `);
      });
    }

    if (activeLayer === 'all' || activeLayer === 'shelters') {
      shelters.forEach((sh) => {
        const marker = L.marker([sh.lat, sh.lng], {
          icon: makePinIcon('#182124', 'S'),
        }).addTo(group);

        marker.bindPopup(`
          <div style="min-width:190px;font-family:'Plus Jakarta Sans',sans-serif;">
            <div style="font-size:11px;color:#0F766E;font-weight:700;margin-bottom:2px;">${sh.type} · Verified</div>
            <div style="font-weight:700;font-size:14px;color:#182124;">${sh.name}</div>
            <div style="font-size:12px;color:#5A6569;margin-top:2px;">${sh.hours}</div>
            <div style="margin-top:8px;">
              <a href="https://www.google.com/maps/search/?api=1&query=${sh.lat},${sh.lng}" target="_blank" rel="noopener noreferrer" style="color:#0F766E;font-weight:600;font-size:12px;text-decoration:underline;">Open directions</a>
            </div>
          </div>
        `);
      });
    }
  }, [missingReports, foundReports, shelters, sightings, activeLayer]);

  useEffect(() => {
    if (mapRef.current && focusCoord) {
      mapRef.current.flyTo([focusCoord.lat, focusCoord.lng], 15, { duration: 0.6 });
    }
  }, [focusCoord]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#E5DFD5] dark:border-[#2A373B] bg-[#EFEAE1] dark:bg-[#182124]">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#182124] border-t border-[#E5DFD5] dark:border-[#2A373B] text-xs text-[#5A6569] dark:text-[#A3B1B5]">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            <strong className="text-[#EA580C] font-semibold">M</strong> Missing alert &amp; radius
          </span>
          <span>
            <strong className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">F</strong> Found report
          </span>
          <span>
            <strong className="text-[#182124] dark:text-[#F4F1EC] font-semibold">S</strong> Verified shelter / vet
          </span>
        </div>
        <a
          href="https://www.google.com/maps/search/?api=1&query=12.9762,77.6065"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
        >
          <Navigation className="w-3.5 h-3.5" />
          Open area in Maps
        </a>
      </div>
    </div>
  );
}
