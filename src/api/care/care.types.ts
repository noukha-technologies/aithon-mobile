// Shapes from aithon-backend docs/CAREBRIDGE_API.md. Ids are strings, dates are ISO strings.

export type Sex = 'male' | 'female' | 'other' | 'unknown';

export interface Patient {
  id: string;
  name: string;
  dob: string | null;
  sex: Sex;
  relation: string | null;
  knownConditions: string[];
  allergies: string[];
  noKnownAllergies: boolean;
  bloodGroup: string | null;
  role: 'owner' | 'helper'; // the caller's role for this patient
}

export interface CreatePatientPayload {
  name: string;
  dob?: string;
  sex?: Sex;
  relation?: string;
  knownConditions?: string[];
  allergies?: string[];
  noKnownAllergies?: boolean;
  bloodGroup?: string | null;
}

export type ChecklistStatus = 'pending' | 'found' | 'missing' | 'skipped';

export interface ChecklistItem {
  key: string;
  label: string;
  required: boolean;
  status: ChecklistStatus;
  manual: boolean;
  reason: string | null;
  prompt: string | null;
  documentIds: string[];
}

export interface Gap {
  key: string;
  label: string;
  required: boolean;
  reason: string | null;
  prompt: string | null;
}

export type SessionStatus = 'collecting' | 'reviewing' | 'ready' | 'shared';

export interface CareSession {
  id: string;
  patientId: string;
  specialty: string;
  doctorName: string | null;
  appointmentAt: string | null;
  status: SessionStatus;
  checklist?: ChecklistItem[];
}

export type DocumentKind = 'prescription' | 'lab_report' | 'discharge_summary' | 'imaging' | 'bill' | 'other';
export type ProviderType = 'hospital' | 'lab' | 'clinic' | 'pharmacy' | 'other';
export type DocumentStatus = 'uploaded' | 'processing' | 'extracted' | 'failed';

export interface MedicalDocument {
  id: string;
  sessionId: string;
  kind: DocumentKind;
  source: 'scan' | 'pdf' | 'digital';
  provider: { name: string | null; type: ProviderType };
  docDate: string | null;
  // Flow-Review record details. One record = several files sharing recordId, ordered by page.
  recordId: string | null;
  page: number | null;
  category: string | null;
  doctorName: string | null;
  note: string | null;
  addedBy: { id: string; name: string } | null;
  file: { name: string; mime: string; size: number };
  status: DocumentStatus;
  error: string | null;
  factCount: number;
  createdAt: string;
}

export type FactType =
  | 'medication'
  | 'diagnosis'
  | 'lab_result'
  | 'procedure'
  | 'allergy'
  | 'vital'
  | 'admission'
  | 'followup';

export type Verification = 'pending' | 'confirmed' | 'edited' | 'rejected';

export interface FactData {
  name: string;
  dose?: string;
  frequency?: string;
  route?: string;
  value?: string;
  unit?: string;
  refRange?: string;
  flag?: 'high' | 'low' | 'normal';
  notes?: string;
}

export interface Fact {
  id: string;
  documentId: string | null;
  type: FactType;
  data: FactData;
  date: string | null;
  confidence: number | null;
  source: { page?: number; snippet?: string; by: 'extraction' | 'caregiver' } | null;
  verification: Verification;
}

export interface NamedEntry {
  name: string;
  notes?: string | null;
  date: string | null;
  provider: string | null;
}

export interface Medication {
  name: string;
  dose: string | null;
  frequency: string | null;
  lastSeen: string | null;
  provider: string | null;
  hasConflict: boolean;
}

export interface MedicationConflict {
  name: string;
  message: string;
  variants: { dose: string | null; frequency: string | null; provider: string | null; date: string | null }[];
}

export interface Lab {
  name: string;
  latest: { value: string; unit: string | null; flag: string | null; refRange: string | null; date: string | null; provider: string | null };
}

export interface TimelineDay {
  date: string | null;
  events: {
    factId: string;
    type: FactType;
    title: string;
    detail: string | null;
    provider: string | null;
    documentId: string | null;
    verification: Verification;
  }[];
}

export interface History {
  patient: Patient | null;
  session: CareSession;
  summary: { text: string; generatedAt: string } | null;
  diagnoses: NamedEntry[];
  allergies: NamedEntry[];
  admissions: NamedEntry[];
  procedures: NamedEntry[];
  followups: NamedEntry[];
  medications: Medication[];
  medicationConflicts: MedicationConflict[];
  labs: Lab[];
  vitals: { name: string; value: string; unit: string | null; date: string | null; provider: string | null }[];
  timeline: TimelineDay[];
  gaps: Gap[];
  providers: { name: string; type: ProviderType }[];
  documents: MedicalDocument[];
  counts: { documents: number; facts: number; pendingVerification: number };
}

export interface ShareLink {
  token: string;
  url: string;
  expiresAt: string;
  revokedAt?: string | null;
  active?: boolean;
  views?: number;
  lastViewedAt?: string | null;
}

export interface UploadPayload {
  uri: string;
  name: string;
  type: string;
  kind?: DocumentKind;
  source?: 'scan' | 'pdf' | 'digital';
  providerName?: string;
  providerType?: ProviderType;
  docDate?: string;
  recordId?: string;
  page?: number;
  category?: string;
  doctorName?: string;
  note?: string;
}

export interface FamilyMember {
  userId: string;
  name: string;
  phone: string;
  role: 'owner' | 'helper';
  relation: string | null;
  city: string | null;
  addedAt: string;
  isYou: boolean;
}

export type ShareAction = 'link_created' | 'qr_shown' | 'whatsapp_sent' | 'pdf_sent' | 'doctor_mode_opened' | 'other';

export interface ShareEvent {
  id: string;
  action: ShareAction;
  detail: string | null;
  by: { id: string; name: string };
  text: string; // ready to show, e.g. "Doctor Mode opened by Lakshmi"
  at: string;
}
