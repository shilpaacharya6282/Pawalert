import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  CheckCircle2,
  LogIn,
  LogOut,
  Moon,
  Plus,
  Shield,
  Sun,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AdoptionApplication,
  AppNotification,
  ModerationReport,
  PetProfile,
  Species,
  UserRole,
  VaccinationRecord,
} from '../types';
import { HealthPassportView } from './HealthPassportView';
import { SmartImage } from './SmartImage';
import { IMG } from '../data/seedData';

interface ProfileAndAdminViewProps {
  user: User | null;
  role: UserRole;
  onRoleChange: (r: UserRole) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  alertRadiusKm: number;
  onAlertRadiusChange: (km: number) => void;
  pets: PetProfile[];
  onAddPet: (pet: Omit<PetProfile, 'id' | 'ownerId' | 'createdAt' | 'active'>) => void;
  vaccinations: VaccinationRecord[];
  onAddVaccination: (rec: Omit<VaccinationRecord, 'id' | 'ownerId' | 'createdAt'>) => void;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  applications: AdoptionApplication[];
  moderationReports: ModerationReport[];
  onResolveModeration: (id: string) => void;
  stats: {
    missing: number;
    found: number;
    matches: number;
    adoptions: number;
  };
}

const ROLE_OPTIONS: { id: UserRole; label: string; desc: string }[] = [
  { id: 'owner', label: 'Pet Owner', desc: 'Profiles, health passport & missing alerts' },
  { id: 'finder', label: 'Finder / Member', desc: 'Report found pets & assist reunions' },
  { id: 'shelter', label: 'Shelter / NGO', desc: 'Manage adoption listings & intake' },
  { id: 'admin', label: 'Administrator', desc: 'Moderation, verification & analytics' },
];

export function ProfileAndAdminView({
  user,
  role,
  onRoleChange,
  onSignIn,
  onSignOut,
  darkMode,
  onToggleDark,
  alertRadiusKm,
  onAlertRadiusChange,
  pets,
  onAddPet,
  vaccinations,
  onAddVaccination,
  notifications,
  onMarkAllRead,
  applications,
  moderationReports,
  onResolveModeration,
  stats,
}: ProfileAndAdminViewProps) {
  const [tab, setTab] = useState<'pets' | 'passport' | 'alerts' | 'settings' | 'admin'>('pets');
  const [showAddPet, setShowAddPet] = useState(false);

  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState<Species>('Dog');
  const [petBreed, setPetBreed] = useState('');
  const [petAge, setPetAge] = useState('');
  const [petGender, setPetGender] = useState<'Male' | 'Female' | 'Unknown'>('Male');
  const [petColor, setPetColor] = useState('');
  const [petMarks, setPetMarks] = useState('');
  const [petMicrochip, setPetMicrochip] = useState('');

  function handleCreatePet(e: React.FormEvent) {
    e.preventDefault();
    if (!petName.trim()) return;
    onAddPet({
      name: petName.trim(),
      species: petSpecies,
      breed: petBreed.trim() || 'Mixed Breed',
      age: petAge.trim() || 'Unknown',
      gender: petGender,
      color: petColor.trim() || 'Mixed',
      identifyingMarks: petMarks.trim() || 'None listed',
      microchip: petMicrochip.trim(),
      medicalConditions: 'None reported',
      photoUrl: petSpecies === 'Cat' ? IMG.tabby : IMG.beagle,
      contactPreference: 'In-app secure message only',
    });
    setPetName('');
    setPetBreed('');
    setPetAge('');
    setPetColor('');
    setPetMarks('');
    setPetMicrochip('');
    setShowAddPet(false);
  }

  const chartData = [
    { name: 'Missing', count: stats.missing },
    { name: 'Found', count: stats.found },
    { name: 'Matches', count: stats.matches },
    { name: 'Adoption', count: stats.adoptions },
  ];

  return (
    <div className="space-y-6">
      {/* Account & Role Header */}
      <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0F766E] text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
            {(user?.displayName || 'Guest')[0].toUpperCase()}
          </div>
          <div className="space-y-0.5">
            <h2 className="text-xl font-semibold text-[#182124] dark:text-[#F4F1EC]">
              {user?.displayName || 'Maya Lin (Preview Mode)'}
            </h2>
            <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
              {user?.email || 'Sign in with Google to sync records across devices'} · Active role:{' '}
              <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {ROLE_OPTIONS.find((r) => r.id === role)?.label}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onToggleDark}
            aria-label="Toggle dark mode"
            className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF7F2] dark:bg-[#222D31] border border-[#E5DFD5] dark:border-[#2A373B] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#FB923C]" /> : <Moon className="w-4 h-4 text-[#0F766E]" />}
            {darkMode ? 'Light' : 'Dark'}
          </button>

          {user ? (
            <button
              onClick={onSignOut}
              className="min-h-[42px] px-4 rounded-xl border border-[#E5DFD5] dark:border-[#2A373B] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="min-h-[42px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D625C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          )}
        </div>
      </div>

      {/* Role Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {ROLE_OPTIONS.map((r) => (
          <button
            key={r.id}
            onClick={() => {
              onRoleChange(r.id);
              if (r.id === 'admin') setTab('admin');
            }}
            className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
              role === r.id
                ? 'bg-[#0F766E]/8 dark:bg-[#2DD4BF]/10 border-[#0F766E] dark:border-[#2DD4BF]'
                : 'bg-white dark:bg-[#182124] border-[#E5DFD5] dark:border-[#2A373B] hover:border-[#0F766E]/50'
            }`}
          >
            <div className="text-sm font-semibold text-[#182124] dark:text-[#F4F1EC]">{r.label}</div>
            <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5] mt-0.5 leading-snug">
              {r.desc}
            </div>
          </button>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE1] dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] overflow-x-auto">
        {(
          [
            { id: 'pets', label: 'My Pets' },
            { id: 'passport', label: 'Health Passport' },
            { id: 'alerts', label: `Alerts (${notifications.filter((n) => !n.read).length})` },
            { id: 'settings', label: 'Settings & Privacy' },
            { id: 'admin', label: 'Admin Console' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-[38px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-white dark:bg-[#222D31] text-[#182124] dark:text-[#F4F1EC] shadow-xs'
                : 'text-[#5A6569] dark:text-[#A3B1B5] hover:text-[#182124] dark:hover:text-[#F4F1EC]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'pets' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Registered Pet Profiles</h3>
            <button
              onClick={() => setShowAddPet((v) => !v)}
              className="min-h-[40px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D625C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Pet
            </button>
          </div>

          {showAddPet && (
            <form
              onSubmit={handleCreatePet}
              className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <input
                required
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="Pet name"
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <select
                value={petSpecies}
                onChange={(e) => setPetSpecies(e.target.value as Species)}
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              >
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Bird">Bird</option>
                <option value="Rabbit">Rabbit</option>
                <option value="Other">Other</option>
              </select>
              <input
                value={petBreed}
                onChange={(e) => setPetBreed(e.target.value)}
                placeholder="Breed"
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={petAge}
                  onChange={(e) => setPetAge(e.target.value)}
                  placeholder="Age (e.g., 2 yrs)"
                  className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                />
                <select
                  value={petGender}
                  onChange={(e) => setPetGender(e.target.value as 'Male' | 'Female' | 'Unknown')}
                  className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>
              <input
                value={petColor}
                onChange={(e) => setPetColor(e.target.value)}
                placeholder="Color"
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <input
                value={petMicrochip}
                onChange={(e) => setPetMicrochip(e.target.value)}
                placeholder="Microchip number (optional)"
                className="h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm font-mono"
              />
              <input
                value={petMarks}
                onChange={(e) => setPetMarks(e.target.value)}
                placeholder="Identifying marks or collar details"
                className="md:col-span-2 h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
              />
              <div className="md:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPet(false)}
                  className="min-h-[40px] px-4 text-sm text-[#5A6569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pets.map((pet) => (
              <div
                key={pet.id}
                className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-40 h-44 sm:h-auto shrink-0 bg-[#EFEAE1]">
                  <SmartImage src={pet.photoUrl} alt={pet.name} />
                </div>
                <div className="p-5 flex-1 space-y-2">
                  <div className="text-xs font-mono text-[#5A6569] dark:text-[#A3B1B5]">
                    {pet.id} · {pet.species}
                  </div>
                  <h4 className="text-lg font-semibold text-[#182124] dark:text-[#F4F1EC]">
                    {pet.name}
                  </h4>
                  <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                    {pet.breed} · {pet.age} · {pet.gender}
                  </p>
                  <p className="text-xs text-[#3E494D] dark:text-[#C1CDD1] leading-relaxed">
                    {pet.identifyingMarks}
                  </p>
                  <div className="pt-1 text-[11px] text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                    {pet.contactPreference}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {applications.length > 0 && (
            <div className="space-y-3 pt-2">
              <h4 className="text-base font-semibold">My Adoption Applications</h4>
              <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
                {applications.map((app) => (
                  <div key={app.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold">{app.petName}</div>
                      <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                        {app.livingSituation} · Submitted by {app.applicantName}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap">
                      {app.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'passport' && (
        <HealthPassportView
          pets={pets}
          records={vaccinations}
          onAddRecord={onAddVaccination}
        />
      )}

      {tab === 'alerts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#EA580C]" />
              Notifications &amp; Match Alerts
            </h3>
            <button
              onClick={onMarkAllRead}
              className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex items-start justify-between gap-4 ${n.read ? 'opacity-70' : ''}`}
              >
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#182124] dark:text-[#F4F1EC]">
                    {n.title}
                  </div>
                  <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">{n.body}</div>
                </div>
                <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5] whitespace-nowrap">
                  {n.timeLabel}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold">Alert Preferences &amp; Privacy</h3>
            <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5] mt-1">
              Personal phone numbers and exact home locations are always masked from public listings.
            </p>
          </div>

          <div className="space-y-2 max-w-md">
            <label className="text-sm font-medium flex justify-between">
              <span>Emergency alert radius</span>
              <span className="font-mono text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                {alertRadiusKm} km
              </span>
            </label>
            <input
              type="range"
              min={1}
              max={20}
              value={alertRadiusKm}
              onChange={(e) => onAlertRadiusChange(Number(e.target.value))}
              className="w-full accent-[#0F766E]"
            />
          </div>

          <div className="flex items-center justify-between py-4 border-t border-[#EFEAE1] dark:border-[#243034]">
            <div>
              <div className="text-sm font-medium">Appearance</div>
              <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                Switch between soft daylight cream and calm dark mode
              </div>
            </div>
            <button
              onClick={onToggleDark}
              className="min-h-[40px] px-4 rounded-xl border border-[#E5DFD5] dark:border-[#2A373B] text-sm font-medium cursor-pointer"
            >
              {darkMode ? 'Use Light Mode' : 'Use Dark Mode'}
            </button>
          </div>
        </div>
      )}

      {tab === 'admin' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Missing Reports', value: stats.missing },
              { label: 'Found Reports', value: stats.found },
              { label: 'Suggested Matches', value: stats.matches },
              { label: 'Adoption Listings', value: stats.adoptions },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5"
              >
                <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">{k.label}</div>
                <div className="text-2xl font-bold tabular-nums mt-1 text-[#182124] dark:text-[#F4F1EC]">
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-6">
            <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
              Platform Activity Overview
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F766E" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
            <div className="p-5 font-semibold text-base">Moderation Queue</div>
            {moderationReports.map((m) => (
              <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                    {m.targetType} · {m.targetId} · {m.status}
                  </div>
                  <div className="text-sm font-medium mt-0.5">{m.reason}</div>
                </div>
                {m.status === 'Open' ? (
                  <button
                    onClick={() => onResolveModeration(m.id)}
                    className="min-h-[38px] px-4 rounded-xl bg-[#0F766E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark Resolved
                  </button>
                ) : (
                  <span className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
                    Resolved
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
