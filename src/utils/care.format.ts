import { DocumentKind, FactType, Patient, ProviderType } from '@api/care/care.types';

export const KIND_LABELS: Record<DocumentKind, string> = {
  prescription: 'Prescription',
  lab_report: 'Test report',
  imaging: 'Scan / X-ray',
  discharge_summary: 'Discharge',
  other: 'Record',
};

export const PROVIDER_TYPE_LABELS: Record<ProviderType, string> = {
  hospital: 'Hospital',
  lab: 'Lab',
  clinic: 'Clinic',
  pharmacy: 'Pharmacy',
  other: 'Other',
};

export const FACT_TYPE_LABELS: Record<FactType, string> = {
  medication: 'Medicine',
  diagnosis: 'Condition',
  lab_result: 'Test result',
  procedure: 'Procedure',
  allergy: 'Allergy',
  vital: 'Vital',
  admission: 'Admission',
  followup: 'Follow-up',
};

export const formatDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No date';

export const formatDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '';

export const ageOf = (dob?: string | null) =>
  dob ? Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000)) : null;

export const patientLine = (p: Patient) =>
  [ageOf(p.dob) != null && `${ageOf(p.dob)} yrs`, p.sex !== 'unknown' && p.sex[0].toUpperCase() + p.sex.slice(1)]
    .filter(Boolean)
    .join(' · ');

// "high"/"low" flags are shown as text, never as advice.
export const factTitle = (d: { name: string; value?: string; unit?: string; dose?: string; frequency?: string }) =>
  [d.name, d.value, d.unit, d.dose, d.frequency].filter(Boolean).join(' ');

export const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
