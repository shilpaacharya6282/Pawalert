import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import {
  Compass,
  Heart,
  Home,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Users,
  X,
  Check,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from './lib/firebase';
import {
  IMG,
  INITIAL_ADOPTIONS,
  INITIAL_APPLICATIONS,
  INITIAL_FOUND,
  INITIAL_MATCHES,
  INITIAL_MISSING,
  INITIAL_MODERATION,
  INITIAL_NOTIFICATIONS,
  INITIAL_PETS,
  INITIAL_POSTS,
  INITIAL_RESCUE_REQUESTS,
  INITIAL_SHELTERS,
  INITIAL_SIGHTINGS,
  INITIAL_VACCINATIONS,
  INITIAL_VOLUNTEERS,
} from './data/seedData';
import type {
  AdoptionApplication,
  AdoptionListing,
  AppNotification,
  CommunityPost,
  FoundReport,
  MissingReport,
  MissingStatus,
  ModerationReport,
  PetMatch,
  PetProfile,
  RescueRequest,
  Sighting,
  Species,
  UserRole,
  VaccinationRecord,
  VolunteerProfile,
} from './types';
import { SmartImage } from './components/SmartImage';
import { InteractiveMap } from './components/InteractiveMap';
import { PosterModal } from './components/PosterModal';
import { CommunityView } from './components/CommunityView';
import { ProfileAndAdminView } from './components/ProfileAndAdminView';

type NavTab = 'home' | 'explore' | 'report' | 'community' | 'profile';
type ExploreSub = 'map' | 'matches' | 'shelters' | 'adoption';

interface SmartFilter {
  reportType?: string;
  species?: string;
  gender?: string;
  color?: string;
  keywords?: string[];
  summary?: string;
}

export default function App() {
  const [nav, setNav] = useState<NavTab>('home');
  const [exploreSub, setExploreSub] = useState<ExploreSub>('map');
  const [mapLayer, setMapLayer] = useState<'all' | 'missing' | 'found' | 'shelters'>('all');
  const [focusCoord, setFocusCoord] = useState<{ lat: number; lng: number } | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pawalert_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Firebase Auth
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('owner');
  const [alertRadiusKm, setAlertRadiusKm] = useState(5);

  // Domain State
  const [pets, setPets] = useState<PetProfile[]>(INITIAL_PETS);
  const [missingReports, setMissingReports] = useState<MissingReport[]>(INITIAL_MISSING);
  const [foundReports, setFoundReports] = useState<FoundReport[]>(INITIAL_FOUND);
  const [matches, setMatches] = useState<PetMatch[]>(INITIAL_MATCHES);
  const [sightings, setSightings] = useState<Sighting[]>(INITIAL_SIGHTINGS);
  const [shelters] = useState(INITIAL_SHELTERS);
  const [adoptions, setAdoptions] = useState<AdoptionListing[]>(INITIAL_ADOPTIONS);
  const [applications, setApplications] = useState<AdoptionApplication[]>(INITIAL_APPLICATIONS);
  const [vaccinations, setVaccinations] = useState<VaccinationRecord[]>(INITIAL_VACCINATIONS);
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>(INITIAL_VOLUNTEERS);
  const [rescueRequests, setRescueRequests] = useState<RescueRequest[]>(INITIAL_RESCUE_REQUESTS);
  const [posts, setPosts] = useState<CommunityPost[]>(INITIAL_POSTS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [moderationReports, setModerationReports] = useState<ModerationReport[]>(INITIAL_MODERATION);

  // Modals & UI feedback
  const [posterReport, setPosterReport] = useState<MissingReport | null>(null);
  const [timelineReport, setTimelineReport] = useState<MissingReport | null>(null);
  const [adoptTarget, setAdoptTarget] = useState<AdoptionListing | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Smart search
  const [searchInput, setSearchInput] = useState('');
  const [smartFilter, setSmartFilter] = useState<SmartFilter | null>(null);
  const [searching, setSearching] = useState(false);

  // AI Match Engine
  const [matchingBusy, setMatchingBusy] = useState(false);

  // Adoption filter
  const [adoptFilter, setAdoptFilter] = useState<'All' | 'Dog' | 'Cat'>('All');

  // Adoption form
  const [applicantName, setApplicantName] = useState('');
  const [livingSituation, setLivingSituation] = useState('');
  const [experience, setExperience] = useState('');

  // Sighting form
  const [sightingLoc, setSightingLoc] = useState('');
  const [sightingNote, setSightingNote] = useState('');

  // Report form
  const [reportMode, setReportMode] = useState<'missing' | 'found'>('missing');
  const [rName, setRName] = useState('');
  const [rSpecies, setRSpecies] = useState<Species>('Dog');
  const [rBreed, setRBreed] = useState('');
  const [rGender, setRGender] = useState<'Male' | 'Female' | 'Unknown'>('Male');
  const [rColor, setRColor] = useState('');
  const [rArea, setRArea] = useState('');
  const [rDate, setRDate] = useState('2026-12-14');
  const [rDetails, setRDetails] = useState('');
  const [rReward, setRReward] = useState('');
  const [rRadius, setRRadius] = useState(5);
  const [rLat, setRLat] = useState(12.9765);
  const [rLng, setRLng] = useState(77.6062);
  const [rSafety, setRSafety] = useState('Safe with finder at temporary location');
  const [dupWarning, setDupWarning] = useState<string | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('pawalert_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [darkMode]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      if (current?.displayName) {
        setApplicantName((prev) => prev || current.displayName || '');
      }
    });
    return () => unsub();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  }

  async function handleSignIn() {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      if (cred.user.emailVerified) {
        await setDoc(
          doc(db, 'users', cred.user.uid),
          {
            uid: cred.user.uid,
            displayName: cred.user.displayName || 'PawAlert Member',
            role: role === 'admin' ? 'owner' : role,
            city: 'Central District',
            alertRadiusKm,
            createdAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch((err) => handleFirestoreError(err, OperationType.WRITE, 'users'));
      }
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') {
        showToast('Sign-in popup closed. You can continue in preview mode or try again.');
        return;
      }
      if (code === 'auth/popup-blocked') {
        showToast('Popup was blocked by your browser. Please allow popups to sign in.');
        return;
      }
      console.error(error);
      showToast('Sign-in is unavailable right now. Please try again.');
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    showToast('Signed out');
  }

  async function runSmartSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchInput.trim()) {
      setSmartFilter(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch('/api/smart-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Smart search unavailable right now.');
      } else {
        setSmartFilter(data);
        setNav('explore');
        setExploreSub('map');
        showToast(data.summary || 'Smart search filters applied');
      }
    } catch {
      showToast('Could not reach search service.');
    } finally {
      setSearching(false);
    }
  }

  async function runAiMatching() {
    setMatchingBusy(true);
    try {
      const res = await fetch('/api/match-pets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ missingReports, foundReports }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'AI matching unavailable right now.');
        return;
      }
      if (Array.isArray(data.matches) && data.matches.length > 0) {
        const mapped: PetMatch[] = data.matches.map(
          (
            m: {
              missingId: string;
              foundId: string;
              confidenceScore: number;
              distanceKm?: number;
              matchingTraits?: string[];
              explanation?: string;
            },
            idx: number
          ) => ({
            id: `AI-${Date.now()}-${idx}`,
            missingId: m.missingId,
            foundId: m.foundId,
            confidenceScore: Math.max(0, Math.min(100, Number(m.confidenceScore) || 50)),
            distanceKm: Number(m.distanceKm) || 1.2,
            matchingTraits: Array.isArray(m.matchingTraits) ? m.matchingTraits : ['Visual match'],
            explanation: m.explanation || 'Suggested for human review.',
            verificationState: 'Pending',
          })
        );
        setMatches(mapped.sort((a, b) => b.confidenceScore - a.confidenceScore));
        showToast(`AI engine found ${mapped.length} possible match suggestions.`);
      } else {
        showToast('No strong matches found across current reports.');
      }
    } catch {
      showToast('Unable to run matching engine right now.');
    } finally {
      setMatchingBusy(false);
    }
  }

  function captureGps() {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setRLat(Number(pos.coords.latitude.toFixed(4)));
        setRLng(Number(pos.coords.longitude.toFixed(4)));
        setRArea((prev) => prev || `GPS pinned (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`);
        showToast('Current GPS coordinates attached.');
      },
      () => {
        showToast('Location permission denied. You can enter the area manually.');
      }
    );
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!rArea.trim()) {
      showToast('Please enter the area or landmark.');
      return;
    }
    setSubmittingReport(true);
    setDupWarning(null);

    try {
      const existingList = reportMode === 'missing' ? missingReports : foundReports;
      const dupRes = await fetch('/api/check-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: {
            species: rSpecies,
            breed: rBreed,
            color: rColor,
            area: rArea,
            details: rDetails,
            date: rDate,
          },
          existing: existingList,
        }),
      });
      const dupData = await dupRes.json();
      if (dupData?.likelyDuplicate && dupData.reason) {
        setDupWarning(`Possible duplicate of ${dupData.matchedId || 'an existing listing'}: ${dupData.reason}`);
      }
    } catch {
      // non-blocking duplicate check
    }

    const photo =
      rSpecies === 'Cat'
        ? rColor.toLowerCase().includes('white')
          ? IMG.whiteCat
          : IMG.tabby
        : rBreed.toLowerCase().includes('beagle')
          ? IMG.beagle
          : IMG.golden;

    if (reportMode === 'missing') {
      const id = `PA-M${Math.floor(300 + Math.random() * 699)}`;
      const entry: MissingReport = {
        id,
        ownerId: user?.uid || 'demo-user',
        petName: rName.trim() || 'Unnamed Pet',
        species: rSpecies,
        breed: rBreed.trim() || 'Mixed Breed',
        gender: rGender,
        color: rColor.trim() || 'Mixed',
        identifyingMarks: rDetails.trim() || 'Reported via PawAlert',
        lastSeenArea: rArea.trim(),
        lat: rLat,
        lng: rLng,
        lastSeenDate: rDate,
        alertRadiusKm: rRadius,
        reward: rReward.trim() || undefined,
        status: 'Missing',
        photoUrl: photo,
        reporterLabel: 'Verified Owner · Protected contact',
        createdAt: new Date().toISOString(),
      };
      setMissingReports((prev) => [entry, ...prev]);
      setNotifications((prev) => [
        {
          id: `N-${Date.now()}`,
          title: `Missing alert broadcasted · ${entry.petName}`,
          body: `Sent to community members within ${entry.alertRadiusKm} km of ${entry.lastSeenArea}.`,
          timeLabel: 'Just now',
          read: false,
          type: 'alert',
        },
        ...prev,
      ]);
      showToast(`Missing pet alert ${id} published.`);
    } else {
      const id = `PA-F${Math.floor(400 + Math.random() * 599)}`;
      const entry: FoundReport = {
        id,
        reporterId: user?.uid || 'demo-user',
        species: rSpecies,
        breed: rBreed.trim() || 'Unknown breed',
        gender: rGender,
        color: rColor.trim() || 'Mixed',
        characteristics: rDetails.trim() || 'Found nearby and sheltered safely.',
        foundArea: `${rArea.trim()} (approx. area)`,
        lat: rLat,
        lng: rLng,
        foundDate: rDate,
        safetyStatus: rSafety,
        status: 'Reported',
        photoUrl: photo,
        reporterLabel: 'Community Finder · Contact masked',
        createdAt: new Date().toISOString(),
      };
      setFoundReports((prev) => [entry, ...prev]);
      showToast(`Found pet report ${id} submitted.`);
    }

    setRName('');
    setRBreed('');
    setRColor('');
    setRArea('');
    setRDetails('');
    setRReward('');
    setSubmittingReport(false);
    setNav('explore');
    setExploreSub('map');
  }

  function updateMissingStatus(id: string, status: MissingStatus) {
    setMissingReports((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    showToast(`Report ${id} marked as ${status}.`);
  }

  function handleVerifyMatch(matchId: string, state: 'Confirmed' | 'Dismissed') {
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, verificationState: state } : m))
    );
    showToast(
      state === 'Confirmed'
        ? 'Match flagged as confirmed for secure owner-finder contact.'
        : 'Match suggestion dismissed.'
    );
  }

  function handleAddSighting(e: React.FormEvent) {
    e.preventDefault();
    if (!timelineReport || !sightingLoc.trim()) return;
    const entry: Sighting = {
      id: `S-${Date.now()}`,
      reportId: timelineReport.id,
      location: sightingLoc.trim(),
      lat: timelineReport.lat + (Math.random() - 0.5) * 0.01,
      lng: timelineReport.lng + (Math.random() - 0.5) * 0.01,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      reporterLabel: user?.displayName || 'Community Member',
      notes: sightingNote.trim() || 'Sighting logged for owner review.',
      verified: false,
    };
    setSightings((prev) => [entry, ...prev]);
    setSightingLoc('');
    setSightingNote('');
    showToast('Sighting added to chronological timeline.');
  }

  function handleSubmitAdoption(e: React.FormEvent) {
    e.preventDefault();
    if (!adoptTarget || !applicantName.trim()) return;
    const app: AdoptionApplication = {
      id: `APP-${Math.floor(800 + Math.random() * 199)}`,
      applicantId: user?.uid || 'demo-user',
      listingId: adoptTarget.id,
      petName: adoptTarget.petName,
      applicantName: applicantName.trim(),
      livingSituation: livingSituation.trim() || 'Pet-friendly home',
      experience: experience.trim() || 'Committed to responsible care',
      status: 'Application received',
      createdAt: new Date().toISOString(),
    };
    setApplications((prev) => [app, ...prev]);
    setAdoptions((prev) =>
      prev.map((a) => (a.id === adoptTarget.id ? { ...a, status: 'Application received' } : a))
    );
    setAdoptTarget(null);
    setLivingSituation('');
    setExperience('');
    showToast(`Adoption application sent for ${app.petName}.`);
  }

  const filteredMissing = useMemo(() => {
    if (!smartFilter) return missingReports;
    return missingReports.filter((m) => {
      if (smartFilter.species && m.species.toLowerCase() !== smartFilter.species.toLowerCase()) return false;
      if (smartFilter.gender && m.gender.toLowerCase() !== smartFilter.gender.toLowerCase()) return false;
      if (smartFilter.color && !m.color.toLowerCase().includes(smartFilter.color.toLowerCase())) return false;
      return true;
    });
  }, [missingReports, smartFilter]);

  const filteredFound = useMemo(() => {
    if (!smartFilter) return foundReports;
    return foundReports.filter((f) => {
      if (smartFilter.species && f.species.toLowerCase() !== smartFilter.species.toLowerCase()) return false;
      if (smartFilter.gender && f.gender.toLowerCase() !== smartFilter.gender.toLowerCase()) return false;
      if (smartFilter.color && !f.color.toLowerCase().includes(smartFilter.color.toLowerCase())) return false;
      return true;
    });
  }, [foundReports, smartFilter]);

  const filteredAdoptions = useMemo(() => {
    return adoptions.filter((a) => adoptFilter === 'All' || a.species === adoptFilter);
  }, [adoptions, adoptFilter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#182124] dark:bg-[#111618] dark:text-[#F4F1EC] pb-24 md:pb-12 transition-colors">
      {/* Top Bar — clean 3-zone contract */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 dark:bg-[#111618]/90 backdrop-blur-md border-b border-[#E5DFD5] dark:border-[#243034]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => setNav('home')}
            className="text-xl font-display font-bold tracking-tight text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            PawAlert
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A6569] dark:text-[#A3B1B5]">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'explore', label: 'Explore' },
                { id: 'community', label: 'Community' },
                { id: 'profile', label: 'Profile' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setNav(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  nav === item.id
                    ? 'border-[#0F766E] dark:border-[#2DD4BF] text-[#182124] dark:text-[#F4F1EC]'
                    : 'border-transparent hover:text-[#182124] dark:hover:text-[#F4F1EC]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => {
              setReportMode('missing');
              setNav('report');
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Report Pet
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 pt-6 md:pt-8 space-y-8">
        {nav === 'home' && (
          <>
            {/* Hero Banner */}
            <section className="relative rounded-3xl overflow-hidden border border-[#E5DFD5] dark:border-[#2A373B] bg-[#182124]">
              <div className="absolute inset-0">
                <SmartImage src={IMG.hero} alt="Owner walking happily with golden retriever" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#111618]/90 via-[#111618]/65 to-[#111618]/20" />
              </div>

              <div className="relative z-10 p-7 md:p-12 lg:p-14 max-w-2xl space-y-5">
                <div className="text-xs font-medium text-[#FB923C]">
                  Smart pet safety, recovery &amp; adoption network
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.1] tracking-tight">
                  Bring missing pets home faster with your neighborhood
                </h1>
                <p className="text-sm sm:text-base text-[#E5DFD5] leading-relaxed max-w-xl">
                  Broadcast radius-based alerts, compare missing and found reports with AI matching suggestions, locate verified shelters, and keep vaccination records private.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setReportMode('missing');
                      setNav('report');
                    }}
                    className="min-h-[46px] px-6 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Report Missing Pet
                  </button>
                  <button
                    onClick={() => {
                      setNav('explore');
                      setExploreSub('matches');
                    }}
                    className="min-h-[46px] px-6 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border border-white/25 text-sm font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Review AI Matches
                  </button>
                </div>
              </div>
            </section>

            {/* Full-width 4-column Summary Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Active Missing Alerts', value: missingReports.filter((m) => m.status !== 'Recovered' && m.status !== 'Closed').length, action: () => { setNav('explore'); setExploreSub('map'); setMapLayer('missing'); } },
                { label: 'Found Reports Nearby', value: foundReports.length, action: () => { setNav('explore'); setExploreSub('map'); setMapLayer('found'); } },
                { label: 'Suggested AI Matches', value: matches.length, action: () => { setNav('explore'); setExploreSub('matches'); } },
                { label: 'Verified Shelters', value: shelters.length, action: () => { setNav('explore'); setExploreSub('shelters'); } },
              ].map((stat) => (
                <button
                  key={stat.label}
                  onClick={stat.action}
                  className="text-left rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] p-5 transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">{stat.label}</div>
                  <div className="text-3xl font-bold tabular-nums mt-1.5 text-[#182124] dark:text-[#F4F1EC]">
                    {stat.value}
                  </div>
                </button>
              ))}
            </section>

            {/* Missing Pets Near You */}
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold">Missing Pets Near You</h2>
                  <p className="text-sm text-[#5A6569] dark:text-[#A3B1B5]">
                    Verified alerts within your configured {alertRadiusKm} km neighborhood radius
                  </p>
                </div>
                <button
                  onClick={() => {
                    setNav('explore');
                    setExploreSub('map');
                  }}
                  className="text-sm font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap cursor-pointer"
                >
                  View on map
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {missingReports.slice(0, 3).map((report) => (
                  <article
                    key={report.id}
                    className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full bg-[#EFEAE1] dark:bg-[#222D31]">
                      <SmartImage src={report.photoUrl} alt={report.petName} />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                          <span className={report.status === 'Recovered' ? 'text-[#0F766E] font-semibold' : 'text-[#EA580C] font-semibold'}>
                            {report.status}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">{report.id}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#182124] dark:text-[#F4F1EC]">
                          {report.petName} — {report.breed}
                        </h3>
                        <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#EA580C]" />
                          {report.lastSeenArea}
                        </p>
                        <p className="text-xs text-[#4A5559] dark:text-[#C1CDD1] line-clamp-2 pt-1 leading-relaxed">
                          {report.identifyingMarks}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#EFEAE1] dark:border-[#243034]">
                        <button
                          onClick={() => setTimelineReport(report)}
                          className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          Sightings ({sightings.filter((s) => s.reportId === report.id).length})
                        </button>
                        <button
                          onClick={() => setPosterReport(report)}
                          className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#182124] dark:text-[#F4F1EC] hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Poster
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Found & Adoption Split */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Found Pets Reported</h2>
                  <button
                    onClick={() => {
                      setReportMode('found');
                      setNav('report');
                    }}
                    className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    Report found animal
                  </button>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
                  {foundReports.slice(0, 3).map((f) => (
                    <div key={f.id} className="p-4 flex items-center gap-4">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#EFEAE1] shrink-0">
                        <SmartImage src={f.photoUrl} alt={f.breed || f.species} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                          {f.status} · {f.id}
                        </div>
                        <div className="text-sm font-semibold truncate">
                          {f.breed} ({f.color})
                        </div>
                        <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5] truncate">
                          {f.foundArea}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Featured for Adoption</h2>
                  <button
                    onClick={() => {
                      setNav('explore');
                      setExploreSub('adoption');
                    }}
                    className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    See all listings
                  </button>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
                  {adoptions.slice(0, 3).map((a) => (
                    <div key={a.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#EFEAE1] shrink-0">
                          <SmartImage src={a.photoUrl} alt={a.petName} />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                            {a.shelterName} · {a.status}
                          </div>
                          <div className="text-sm font-semibold truncate">
                            {a.petName} — {a.breed}
                          </div>
                          <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                            {a.age} · {a.gender} · Vaccinated
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setAdoptTarget(a)}
                        className="min-h-[36px] px-3.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {nav === 'explore' && (
          <div className="space-y-6">
            {/* Smart Search Bar */}
            <form onSubmit={runSmartSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5A6569] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder='Try: "Find a white female cat reported missing near my location"'
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] text-sm focus:outline-none focus:border-[#0F766E]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="min-h-[48px] px-6 rounded-xl bg-[#0F766E] hover:bg-[#0D625C] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {searching ? 'Searching...' : 'Smart Search'}
              </button>
            </form>

            {smartFilter && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#0F766E]/8 dark:bg-[#2DD4BF]/10 border border-[#0F766E]/25 text-xs">
                <span>
                  Active filter: <strong>{smartFilter.summary || searchInput}</strong>
                  {smartFilter.species ? ` · ${smartFilter.species}` : ''}
                  {smartFilter.color ? ` · ${smartFilter.color}` : ''}
                  {smartFilter.gender ? ` · ${smartFilter.gender}` : ''}
                </span>
                <button
                  onClick={() => {
                    setSmartFilter(null);
                    setSearchInput('');
                  }}
                  className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
            )}

            {/* Segmented Explore Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE1] dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] overflow-x-auto">
                {(
                  [
                    { id: 'map', label: 'Map & Alerts' },
                    { id: 'matches', label: `AI Matches (${matches.length})` },
                    { id: 'shelters', label: 'Nearby Shelters' },
                    { id: 'adoption', label: 'Adoption' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setExploreSub(item.id)}
                    className={`min-h-[38px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      exploreSub === item.id
                        ? 'bg-white dark:bg-[#222D31] text-[#182124] dark:text-[#F4F1EC] shadow-xs'
                        : 'text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#182124] dark:hover:text-[#F4F1EC]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {exploreSub === 'map' && (
                <div className="flex items-center gap-1.5 text-xs">
                  {(['all', 'missing', 'found', 'shelters'] as const).map((layer) => (
                    <button
                      key={layer}
                      onClick={() => setMapLayer(layer)}
                      className={`min-h-[34px] px-3 rounded-lg capitalize font-medium cursor-pointer ${
                        mapLayer === layer
                          ? 'bg-[#182124] dark:bg-[#F4F1EC] text-white dark:text-[#111618]'
                          : 'bg-white dark:bg-[#182124] text-[#5A6569] dark:text-[#A3B1B5] border border-[#E5DFD5] dark:border-[#2A373B]'
                      }`}
                    >
                      {layer}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {exploreSub === 'map' && (
              <div className="space-y-6">
                <InteractiveMap
                  missingReports={filteredMissing}
                  foundReports={filteredFound}
                  shelters={shelters}
                  sightings={sightings}
                  focusCoord={focusCoord}
                  activeLayer={mapLayer}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredMissing.map((report) => (
                    <div
                      key={report.id}
                      className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#EA580C]">
                          Missing · {report.status}
                        </span>
                        <span className="font-mono text-[#5A6569] dark:text-[#A3B1B5]">
                          {report.id}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold">
                        {report.petName} — {report.breed}
                      </h3>
                      <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                        {report.lastSeenArea} · {report.lastSeenDate}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFEAE1] dark:border-[#243034]">
                        <select
                          aria-label={`Update status for ${report.petName}`}
                          value={report.status}
                          onChange={(e) => updateMissingStatus(report.id, e.target.value as MissingStatus)}
                          className="h-9 px-2 rounded-lg bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-xs"
                        >
                          <option value="Missing">Missing</option>
                          <option value="Possible Match">Possible Match</option>
                          <option value="Recovered">Recovered</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <button
                          onClick={() => setFocusCoord({ lat: report.lat, lng: report.lng })}
                          className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          Locate pin
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {exploreSub === 'matches' && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold">AI-Assisted Pet Matching</h3>
                    <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5] max-w-2xl">
                      Confidence scores are automated suggestions comparing species, breed, markings, collar details, distance, and date. PawAlert never marks a pet recovered automatically — owners and finders verify matches directly.
                    </p>
                  </div>
                  <button
                    onClick={runAiMatching}
                    disabled={matchingBusy}
                    className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D625C] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {matchingBusy ? 'Analyzing...' : 'Run AI Match Scan'}
                  </button>
                </div>

                <div className="space-y-4">
                  {matches.map((match) => {
                    const m = missingReports.find((x) => x.id === match.missingId);
                    const f = foundReports.find((x) => x.id === match.foundId);
                    if (!m || !f) return null;
                    return (
                      <div
                        key={match.id}
                        className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                            Suggestion score:{' '}
                            <strong className="text-base text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                              {match.confidenceScore}%
                            </strong>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{match.distanceKm} km apart</span>
                            <span aria-hidden="true"> · </span>
                            <span>{match.verificationState}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleVerifyMatch(match.id, 'Confirmed')}
                              className="min-h-[36px] px-3.5 rounded-lg bg-[#0F766E] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Verify Match
                            </button>
                            <button
                              onClick={() => handleVerifyMatch(match.id, 'Dismissed')}
                              className="min-h-[36px] px-3.5 rounded-lg border border-[#E5DFD5] dark:border-[#2A373B] text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618]">
                            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                              <SmartImage src={m.photoUrl} alt={m.petName} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-[#EA580C]">
                                Missing · {m.id}
                              </div>
                              <div className="text-sm font-semibold truncate">{m.petName} — {m.breed}</div>
                              <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5] truncate">
                                {m.identifyingMarks}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618]">
                            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                              <SmartImage src={f.photoUrl} alt={f.breed} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                                Found · {f.id}
                              </div>
                              <div className="text-sm font-semibold truncate">{f.breed} ({f.color})</div>
                              <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5] truncate">
                                {f.characteristics}
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#4A5559] dark:text-[#C1CDD1] leading-relaxed">
                          {match.explanation}{' '}
                          <span className="text-[#5A6569] dark:text-[#A3B1B5]">
                            ({match.matchingTraits.join(' · ')})
                          </span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {exploreSub === 'shelters' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {shelters.map((sh) => (
                  <div
                    key={sh.id}
                    className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full bg-[#EFEAE1]">
                      <SmartImage src={sh.photoUrl} alt={sh.name} />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {sh.type} · Verified
                        </div>
                        <h3 className="text-lg font-semibold">{sh.name}</h3>
                        <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                          {sh.address}
                        </p>
                        <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5] tabular-nums">
                          {sh.distanceKm} km away · {sh.hours}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-[#EFEAE1] dark:border-[#243034]">
                        <button
                          onClick={() => {
                            setFocusCoord({ lat: sh.lat, lng: sh.lng });
                            setExploreSub('map');
                            setMapLayer('shelters');
                          }}
                          className="text-xs font-medium text-[#182124] dark:text-[#F4F1EC] hover:underline cursor-pointer"
                        >
                          View on map
                        </button>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${sh.lat},${sh.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Directions
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {exploreSub === 'adoption' && (
              <div className="space-y-5">
                <div className="flex items-center gap-2">
                  {(['All', 'Dog', 'Cat'] as const).map((sp) => (
                    <button
                      key={sp}
                      onClick={() => setAdoptFilter(sp)}
                      className={`min-h-[38px] px-4 rounded-xl text-sm font-medium cursor-pointer ${
                        adoptFilter === sp
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] text-[#5A6569] dark:text-[#A3B1B5]'
                      }`}
                    >
                      {sp === 'All' ? 'All Pets' : `${sp}s`}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {filteredAdoptions.map((pet) => (
                    <div
                      key={pet.id}
                      className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[4/3] w-full bg-[#EFEAE1]">
                        <SmartImage src={pet.photoUrl} alt={pet.petName} />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                            {pet.status} · {pet.shelterName}
                          </div>
                          <h3 className="text-lg font-semibold">
                            {pet.petName} — {pet.breed}
                          </h3>
                          <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                            {pet.age} · {pet.gender} · {pet.vaccinated ? 'Vaccinated' : 'Pending'}
                          </p>
                          <p className="text-xs text-[#4A5559] dark:text-[#C1CDD1] leading-relaxed">
                            {pet.description}
                          </p>
                        </div>
                        <button
                          onClick={() => setAdoptTarget(pet)}
                          className="w-full min-h-[42px] rounded-xl bg-[#0F766E] hover:bg-[#0D625C] text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                          <Heart className="w-4 h-4" />
                          Apply to Adopt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {nav === 'report' && (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold">Submit a Pet Alert</h1>
              <p className="text-sm text-[#5A6569] dark:text-[#A3B1B5]">
                Personal phone numbers and exact home addresses are masked automatically.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE1] dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B]">
              <button
                type="button"
                onClick={() => setReportMode('missing')}
                className={`min-h-[40px] px-5 rounded-lg text-sm font-semibold cursor-pointer ${
                  reportMode === 'missing'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#5A6569] dark:text-[#A3B1B5]'
                }`}
              >
                Report Missing Pet
              </button>
              <button
                type="button"
                onClick={() => setReportMode('found')}
                className={`min-h-[40px] px-5 rounded-lg text-sm font-semibold cursor-pointer ${
                  reportMode === 'found'
                    ? 'bg-[#0F766E] text-white'
                    : 'text-[#5A6569] dark:text-[#A3B1B5]'
                }`}
              >
                Report Found Animal
              </button>
            </div>

            {dupWarning && (
              <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#EA580C]/10 border border-[#EA580C]/30 text-xs text-[#9A3412] dark:text-[#FDBA74]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{dupWarning}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmitReport}
              className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 space-y-4"
            >
              {reportMode === 'missing' && (
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    Pet Name
                  </label>
                  <input
                    required
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    placeholder="e.g., Milo"
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    Animal Type
                  </label>
                  <select
                    value={rSpecies}
                    onChange={(e) => setRSpecies(e.target.value as Species)}
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  >
                    <option value="Dog">Dog</option>
                    <option value="Cat">Cat</option>
                    <option value="Bird">Bird</option>
                    <option value="Rabbit">Rabbit</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    Breed
                  </label>
                  <input
                    value={rBreed}
                    onChange={(e) => setRBreed(e.target.value)}
                    placeholder="e.g., Golden Retriever"
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    Gender
                  </label>
                  <select
                    value={rGender}
                    onChange={(e) => setRGender(e.target.value as 'Male' | 'Female' | 'Unknown')}
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    Color
                  </label>
                  <input
                    required
                    value={rColor}
                    onChange={(e) => setRColor(e.target.value)}
                    placeholder="e.g., Golden with white patch"
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    {reportMode === 'missing' ? 'Date Last Seen' : 'Date Found'}
                  </label>
                  <input
                    type="date"
                    required
                    value={rDate}
                    onChange={(e) => setRDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                  {reportMode === 'missing' ? 'Last-Seen Area or Landmark' : 'Approximate Area Found'}
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    value={rArea}
                    onChange={(e) => setRArea(e.target.value)}
                    placeholder="Neighborhood, park gate, or cross street"
                    className="flex-1 h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  />
                  <button
                    type="button"
                    onClick={captureGps}
                    className="min-h-[44px] px-3.5 rounded-xl border border-[#E5DFD5] dark:border-[#2A373B] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <LocateFixed className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                    Use GPS
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                  Identifying Marks, Collar &amp; Details
                </label>
                <textarea
                  required
                  rows={3}
                  value={rDetails}
                  onChange={(e) => setRDetails(e.target.value)}
                  placeholder="Collar color, white chest patch, tags, temperament, or medical notes..."
                  className="w-full p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                />
              </div>

              {reportMode === 'missing' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                      Alert Radius: <span className="tabular-nums font-semibold">{rRadius} km</span>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={15}
                      value={rRadius}
                      onChange={(e) => setRRadius(Number(e.target.value))}
                      className="w-full accent-[#EA580C] mt-2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                      Reward Note (optional)
                    </label>
                    <input
                      value={rReward}
                      onChange={(e) => setRReward(e.target.value)}
                      placeholder="e.g., Reward offered"
                      className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
                    Temporary Safety Status
                  </label>
                  <input
                    value={rSafety}
                    onChange={(e) => setRSafety(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submittingReport}
                className={`w-full min-h-[48px] rounded-xl text-white text-sm font-semibold cursor-pointer ${
                  reportMode === 'missing'
                    ? 'bg-[#EA580C] hover:bg-[#C2410C]'
                    : 'bg-[#0F766E] hover:bg-[#0D625C]'
                }`}
              >
                {submittingReport
                  ? 'Publishing...'
                  : reportMode === 'missing'
                    ? 'Broadcast Missing Alert'
                    : 'Submit Found Report'}
              </button>
            </form>
          </div>
        )}

        {nav === 'community' && (
          <CommunityView
            posts={posts}
            volunteers={volunteers}
            rescueRequests={rescueRequests}
            shelters={shelters}
            onAddPost={(p) => {
              setPosts((prev) => [
                {
                  id: `POST-${Date.now()}`,
                  authorId: user?.uid || 'demo-user',
                  authorName: user?.displayName || 'Community Member',
                  category: p.category,
                  title: p.title,
                  body: p.body,
                  createdAt: new Date().toISOString().slice(0, 10),
                  likes: 1,
                },
                ...prev,
              ]);
              showToast('Story published to community feed.');
            }}
            onLikePost={(id) =>
              setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p)))
            }
            onFlagContent={(targetType, targetId, reason) => {
              setModerationReports((prev) => [
                {
                  id: `MOD-${Date.now()}`,
                  reporterId: user?.uid || 'demo-user',
                  targetType,
                  targetId,
                  reason,
                  status: 'Open',
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast('Report submitted for admin review.');
            }}
            onRegisterVolunteer={(v) => {
              setVolunteers((prev) => [{ id: `VOL-${Date.now()}`, ...v, verified: true }, ...prev]);
              showToast('Welcome to the PawAlert Volunteer Rescue Network.');
            }}
            onSubmitRescue={(rq) => {
              setRescueRequests((prev) => [
                { id: `RQ-${Date.now()}`, ...rq, status: 'Open', reportedAt: 'Just now' },
                ...prev,
              ]);
              showToast('Emergency rescue request dispatched to nearby volunteers.');
            }}
          />
        )}

        {nav === 'profile' && (
          <ProfileAndAdminView
            user={user}
            role={role}
            onRoleChange={setRole}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode((d) => !d)}
            alertRadiusKm={alertRadiusKm}
            onAlertRadiusChange={setAlertRadiusKm}
            pets={pets}
            onAddPet={(newPet) => {
              const id = `PET-${Math.floor(1100 + Math.random() * 899)}`;
              setPets((prev) => [
                { ...newPet, id, ownerId: user?.uid || 'demo-user', active: true, createdAt: new Date().toISOString() },
                ...prev,
              ]);
              showToast(`Pet profile ${id} created.`);
            }}
            vaccinations={vaccinations}
            onAddVaccination={(rec) => {
              setVaccinations((prev) => [
                { ...rec, id: `VAC-${Date.now()}`, ownerId: user?.uid || 'demo-user', createdAt: new Date().toISOString() },
                ...prev,
              ]);
              showToast('Health passport record saved.');
            }}
            notifications={notifications}
            onMarkAllRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            applications={applications}
            moderationReports={moderationReports}
            onResolveModeration={(id) => {
              setModerationReports((prev) =>
                prev.map((m) => (m.id === id ? { ...m, status: 'Resolved' } : m))
              );
              showToast('Moderation report resolved.');
            }}
            stats={{
              missing: missingReports.length,
              found: foundReports.length,
              matches: matches.length,
              adoptions: adoptions.length,
            }}
          />
        )}
      </main>

      {/* Bottom Mobile Navigation Bar: Home | Explore | Report | Community | Profile */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#182124]/95 backdrop-blur-md border-t border-[#E5DFD5] dark:border-[#2A373B] grid grid-cols-5 items-center"
      >
        <button
          onClick={() => setNav('home')}
          className={`flex flex-col items-center justify-center min-h-[48px] text-[11px] font-medium cursor-pointer ${
            nav === 'home' ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#5A6569] dark:text-[#A3B1B5]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>
        <button
          onClick={() => setNav('explore')}
          className={`flex flex-col items-center justify-center min-h-[48px] text-[11px] font-medium cursor-pointer ${
            nav === 'explore' ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#5A6569] dark:text-[#A3B1B5]'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Explore</span>
        </button>
        <button
          onClick={() => setNav('report')}
          className="flex flex-col items-center justify-center min-h-[48px] cursor-pointer"
          aria-label="Report missing or found pet"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#EA580C] text-white flex items-center justify-center shadow-md -mt-4">
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-semibold text-[#EA580C] mt-0.5">Report</span>
        </button>
        <button
          onClick={() => setNav('community')}
          className={`flex flex-col items-center justify-center min-h-[48px] text-[11px] font-medium cursor-pointer ${
            nav === 'community' ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#5A6569] dark:text-[#A3B1B5]'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Community</span>
        </button>
        <button
          onClick={() => setNav('profile')}
          className={`flex flex-col items-center justify-center min-h-[48px] text-[11px] font-medium cursor-pointer relative ${
            nav === 'profile' ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#5A6569] dark:text-[#A3B1B5]'
          }`}
        >
          <UserIcon className="w-5 h-5" />
          <span>Profile{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
        </button>
      </nav>

      {/* Lost Pet Poster Modal */}
      {posterReport && <PosterModal report={posterReport} onClose={() => setPosterReport(null)} />}

      {/* Sighting Timeline Modal */}
      {timelineReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setTimelineReport(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 space-y-5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Sighting Timeline · {timelineReport.petName}</h3>
                <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                  Report {timelineReport.id} · Last seen {timelineReport.lastSeenArea}
                </p>
              </div>
              <button
                onClick={() => setTimelineReport(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 divide-y divide-[#EFEAE1] dark:divide-[#243034]">
              {sightings
                .filter((s) => s.reportId === timelineReport.id)
                .map((s) => (
                  <div key={s.id} className="pt-3 first:pt-0 space-y-1">
                    <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                      <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                        {s.verified ? 'Verified' : 'Unverified'}
                      </span>
                      {' · '}
                      <span className="tabular-nums">{s.date}</span>
                      {' · '}
                      {s.reporterLabel}
                    </div>
                    <div className="text-sm font-semibold">{s.location}</div>
                    <div className="text-xs text-[#4A5559] dark:text-[#C1CDD1]">{s.notes}</div>
                  </div>
                ))}
            </div>

            <form onSubmit={handleAddSighting} className="pt-4 border-t border-[#E5DFD5] dark:border-[#2A373B] space-y-3">
              <div className="text-sm font-semibold">Add a Sighting</div>
              <input
                required
                value={sightingLoc}
                onChange={(e) => setSightingLoc(e.target.value)}
                placeholder="Location or landmark spotted"
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <input
                value={sightingNote}
                onChange={(e) => setSightingNote(e.target.value)}
                placeholder="Direction heading, collar condition, notes..."
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-[#0F766E] text-white text-sm font-semibold cursor-pointer"
              >
                Log Sighting
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Adoption Application Modal */}
      {adoptTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setAdoptTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Adopt {adoptTarget.petName}</h3>
                <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                  {adoptTarget.shelterName} · Verified shelter review
                </p>
              </div>
              <button
                onClick={() => setAdoptTarget(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitAdoption} className="space-y-3">
              <input
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <input
                required
                value={livingSituation}
                onChange={(e) => setLivingSituation(e.target.value)}
                placeholder="Home type (e.g., Apartment with balcony)"
                className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <textarea
                rows={3}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="Brief experience with pets and daily schedule..."
                className="w-full p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#0F766E] text-white text-sm font-semibold cursor-pointer"
              >
                Submit Application
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#182124] dark:bg-[#F4F1EC] text-white dark:text-[#111618] text-xs font-medium shadow-lg max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
