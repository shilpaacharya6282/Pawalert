import { useState } from 'react';
import { Calendar, Download, Plus, ShieldCheck, Syringe } from 'lucide-react';
import type { PetProfile, VaccinationRecord } from '../types';
import { SmartImage } from './SmartImage';

interface HealthPassportViewProps {
  pets: PetProfile[];
  records: VaccinationRecord[];
  onAddRecord: (record: Omit<VaccinationRecord, 'id' | 'ownerId' | 'createdAt'>) => void;
}

export function HealthPassportView({ pets, records, onAddRecord }: HealthPassportViewProps) {
  const [selectedPetId, setSelectedPetId] = useState(pets[0]?.id ?? '');
  const [showForm, setShowForm] = useState(false);
  const [vaccineName, setVaccineName] = useState('');
  const [recordType, setRecordType] = useState<VaccinationRecord['recordType']>('Vaccination');
  const [administeredDate, setAdministeredDate] = useState('2026-12-14');
  const [nextDueDate, setNextDueDate] = useState('2027-12-14');
  const [clinic, setClinic] = useState('Harborview Veterinary Clinic');
  const [notes, setNotes] = useState('');

  const selectedPet = pets.find((p) => p.id === selectedPetId) ?? pets[0];
  const petRecords = records.filter((r) => r.petId === selectedPet?.id);

  function handleDownload() {
    if (!selectedPet) return;
    const lines = [
      `PAWALERT DIGITAL PET HEALTH PASSPORT`,
      `Pet: ${selectedPet.name} (${selectedPet.id})`,
      `Species / Breed: ${selectedPet.species} · ${selectedPet.breed}`,
      `Age / Gender: ${selectedPet.age} · ${selectedPet.gender}`,
      `Microchip: ${selectedPet.microchip || 'Not recorded'}`,
      `Medical Conditions: ${selectedPet.medicalConditions || 'None reported'}`,
      ``,
      `HEALTH & VACCINATION RECORDS`,
      ...petRecords.map(
        (r) =>
          `- [${r.recordType}] ${r.vaccineName} | Given: ${r.administeredDate} | Next due: ${r.nextDueDate || 'N/A'} | ${r.clinic}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PawAlert_HealthPassport_${selectedPet.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPet || !vaccineName.trim()) return;
    onAddRecord({
      petId: selectedPet.id,
      vaccineName: vaccineName.trim(),
      administeredDate,
      nextDueDate,
      clinic: clinic.trim() || 'Authorized Veterinary Clinic',
      recordType,
      notes: notes.trim(),
    });
    setVaccineName('');
    setNotes('');
    setShowForm(false);
  }

  if (!selectedPet) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-8 text-center">
        <p className="text-sm text-[#5A6569] dark:text-[#A3B1B5]">
          Add a pet profile first to manage vaccinations and digital health passports.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {pets.map((pet) => (
            <button
              key={pet.id}
              onClick={() => setSelectedPetId(pet.id)}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pet.id === selectedPet.id
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-white dark:bg-[#182124] text-[#5A6569] dark:text-[#A3B1B5] border border-[#E5DFD5] dark:border-[#2A373B] hover:border-[#0F766E]'
              }`}
            >
              {pet.name} · {pet.species}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="min-h-[40px] px-4 rounded-xl text-sm font-medium bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] text-[#182124] dark:text-[#F4F1EC] hover:border-[#0F766E] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="min-h-[40px] px-4 rounded-xl text-sm font-semibold bg-[#0F766E] hover:bg-[#0D625C] text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Record
          </button>
        </div>
      </div>

      {/* Pet Passport Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5">
        <div className="flex items-center gap-4 md:col-span-2">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#EFEAE1] shrink-0">
            <SmartImage src={selectedPet.photoUrl} alt={selectedPet.name} />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Private Digital Health Passport · {selectedPet.id}
            </div>
            <h3 className="text-xl font-semibold text-[#182124] dark:text-[#F4F1EC] truncate">
              {selectedPet.name}
            </h3>
            <p className="text-sm text-[#5A6569] dark:text-[#A3B1B5]">
              {selectedPet.breed} · {selectedPet.age} · {selectedPet.gender}
            </p>
          </div>
        </div>
        <div className="flex flex-col justify-center border-t md:border-t-0 md:border-l border-[#E5DFD5] dark:border-[#2A373B] pt-4 md:pt-0 md:pl-5 text-sm space-y-1.5">
          <div>
            <span className="text-[#5A6569] dark:text-[#A3B1B5]">Microchip: </span>
            <span className="font-mono text-xs text-[#182124] dark:text-[#F4F1EC]">
              {selectedPet.microchip || 'Unregistered'}
            </span>
          </div>
          <div>
            <span className="text-[#5A6569] dark:text-[#A3B1B5]">Conditions: </span>
            <span className="text-[#182124] dark:text-[#F4F1EC]">
              {selectedPet.medicalConditions || 'None'}
            </span>
          </div>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] p-5 grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div className="md:col-span-2 flex items-center justify-between">
            <h4 className="text-base font-semibold">Add Health or Vaccination Entry</h4>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
              Record Type
            </label>
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as VaccinationRecord['recordType'])}
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
            >
              <option value="Vaccination">Vaccination</option>
              <option value="Deworming">Deworming</option>
              <option value="Vet Visit">Vet Visit</option>
              <option value="Medication">Medication</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
              Vaccine / Treatment Name
            </label>
            <input
              required
              value={vaccineName}
              onChange={(e) => setVaccineName(e.target.value)}
              placeholder="e.g., Bordetella Booster"
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
              Administered Date
            </label>
            <input
              type="date"
              required
              value={administeredDate}
              onChange={(e) => setAdministeredDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
              Next Due / Reminder Date
            </label>
            <input
              type="date"
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
              Clinic / Veterinarian
            </label>
            <input
              value={clinic}
              onChange={(e) => setClinic(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] mb-1">
              Notes
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional lot number or vet guidance"
              className="w-full h-11 px-3 rounded-xl bg-[#FAF7F2] dark:bg-[#111618] border border-[#E5DFD5] dark:border-[#2A373B] text-sm"
            />
          </div>
          <div className="md:col-span-2 flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] px-4 rounded-xl text-sm font-medium text-[#5A6569] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 rounded-xl text-sm font-semibold bg-[#0F766E] text-white cursor-pointer"
            >
              Save Record
            </button>
          </div>
        </form>
      )}

      {/* Records List */}
      <div className="rounded-2xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] divide-y divide-[#EFEAE1] dark:divide-[#243034]">
        {petRecords.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5A6569] dark:text-[#A3B1B5]">
            No health records logged yet for {selectedPet.name}.
          </div>
        ) : (
          petRecords.map((rec) => {
            const isUpcoming = rec.nextDueDate && rec.nextDueDate <= '2027-01-10';
            return (
              <div
                key={rec.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 md:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] dark:bg-[#222D31] text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
                    <Syringe className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
                      {rec.recordType} · {rec.clinic}
                    </div>
                    <div className="text-base font-semibold text-[#182124] dark:text-[#F4F1EC]">
                      {rec.vaccineName}
                    </div>
                    {rec.notes && (
                      <div className="text-xs text-[#5A6569] dark:text-[#A3B1B5] mt-0.5">
                        {rec.notes}
                      </div>
                    )}
                  </div>
                </div>
                <div className="sm:text-right text-xs tabular-nums space-y-1 pl-13 sm:pl-0">
                  <div className="text-[#5A6569] dark:text-[#A3B1B5]">
                    Given: <span className="text-[#182124] dark:text-[#F4F1EC] font-medium">{rec.administeredDate}</span>
                  </div>
                  <div className={`inline-flex items-center gap-1 font-medium ${isUpcoming ? 'text-[#EA580C]' : 'text-[#0F766E] dark:text-[#2DD4BF]'}`}>
                    <Calendar className="w-3.5 h-3.5" />
                    Next due: {rec.nextDueDate || 'Not set'}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
