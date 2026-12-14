export type UserRole = 'owner' | 'finder' | 'shelter' | 'admin';

export type Species = 'Dog' | 'Cat' | 'Bird' | 'Rabbit' | 'Other';

export type MissingStatus = 'Missing' | 'Possible Match' | 'Recovered' | 'Closed';

export type FoundStatus = 'Reported' | 'Possible Match' | 'Reunited';

export type AdoptionStatus =
  | 'Available'
  | 'Application received'
  | 'Under review'
  | 'Approved'
  | 'Adopted';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  role: UserRole;
  city: string;
  alertRadiusKm: number;
  createdAt: string;
}

export interface PetProfile {
  id: string;
  ownerId: string;
  name: string;
  species: Species;
  breed: string;
  age: string;
  gender: 'Male' | 'Female' | 'Unknown';
  color: string;
  identifyingMarks: string;
  microchip?: string;
  medicalConditions?: string;
  photoUrl: string;
  contactPreference: string;
  active: boolean;
  createdAt: string;
}

export interface MissingReport {
  id: string;
  ownerId: string;
  petName: string;
  species: Species;
  breed: string;
  gender: 'Male' | 'Female' | 'Unknown';
  color: string;
  identifyingMarks: string;
  lastSeenArea: string;
  lat: number;
  lng: number;
  lastSeenDate: string;
  alertRadiusKm: number;
  reward?: string;
  status: MissingStatus;
  photoUrl: string;
  reporterLabel: string;
  createdAt: string;
}

export interface FoundReport {
  id: string;
  reporterId: string;
  species: Species;
  breed: string;
  gender: 'Male' | 'Female' | 'Unknown';
  color: string;
  characteristics: string;
  foundArea: string;
  lat: number;
  lng: number;
  foundDate: string;
  safetyStatus: string;
  status: FoundStatus;
  photoUrl: string;
  reporterLabel: string;
  createdAt: string;
}

export interface PetMatch {
  id: string;
  missingId: string;
  foundId: string;
  confidenceScore: number;
  distanceKm: number;
  matchingTraits: string[];
  explanation: string;
  verificationState: 'Pending' | 'Confirmed' | 'Dismissed';
}

export interface Sighting {
  id: string;
  reportId: string;
  location: string;
  lat: number;
  lng: number;
  date: string;
  reporterLabel: string;
  notes: string;
  verified: boolean;
}

export interface Shelter {
  id: string;
  name: string;
  type: 'Animal Shelter' | 'Veterinary Clinic' | 'Rescue NGO';
  address: string;
  distanceKm: number;
  hours: string;
  phoneMasked: string;
  lat: number;
  lng: number;
  verified: boolean;
  photoUrl: string;
  services: string[];
}

export interface AdoptionListing {
  id: string;
  shelterId: string;
  shelterName: string;
  petName: string;
  species: Species;
  breed: string;
  age: string;
  gender: 'Male' | 'Female';
  color: string;
  vaccinated: boolean;
  neutered: boolean;
  description: string;
  status: AdoptionStatus;
  photoUrl: string;
  city: string;
}

export interface AdoptionApplication {
  id: string;
  applicantId: string;
  listingId: string;
  petName: string;
  applicantName: string;
  livingSituation: string;
  experience: string;
  status: Exclude<AdoptionStatus, 'Available'>;
  createdAt: string;
}

export interface VaccinationRecord {
  id: string;
  ownerId: string;
  petId: string;
  vaccineName: string;
  administeredDate: string;
  nextDueDate: string;
  clinic: string;
  recordType: 'Vaccination' | 'Deworming' | 'Vet Visit' | 'Medication';
  notes: string;
  createdAt: string;
}

export interface VolunteerProfile {
  id: string;
  name: string;
  area: string;
  radiusKm: number;
  availability: string;
  verified: boolean;
}

export interface RescueRequest {
  id: string;
  title: string;
  urgency: 'Critical' | 'High' | 'Standard';
  area: string;
  description: string;
  status: 'Open' | 'Volunteer Assigned' | 'Resolved';
  reportedAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  category: 'Rescue Story' | 'Adoption Story' | 'Pet Care' | 'Welfare Update';
  title: string;
  body: string;
  createdAt: string;
  likes: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  type: 'match' | 'alert' | 'health' | 'adoption';
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: 'MissingReport' | 'FoundReport' | 'CommunityPost' | 'Shelter';
  targetId: string;
  reason: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}
