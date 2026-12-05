import { DocumentKind, MedicalDocument, Patient } from '@api/care/care.types';
export type RecordType = 'prescription' | 'test' | 'scan' | 'discharge' | 'bill';

// Category and type lists from Flow-Review v0.2, F1-3.
export const CATEGORIES = [
  'Heart',
  'Brain & Nerves',
  'Lungs',
  'Bones & Joints',
  'Kidney',
  'Diabetes',
  'Blood tests',
  'General',
];

export const TYPE_LABELS: Record<RecordType, string> = {
  prescription: 'Prescription',
  test: 'Test report',
  scan: 'Scan / X-ray',
  discharge: 'Discharge',
  bill: 'Bill',
};

export const TYPE_TO_KIND: Record<RecordType, DocumentKind> = {
  prescription: 'prescription',
  test: 'lab_report',
  scan: 'imaging',
  discharge: 'discharge_summary',
  bill: 'bill',
};

const KIND_TO_TYPE: Record<DocumentKind, RecordType> = {
  prescription: 'prescription',
  lab_report: 'test',
  imaging: 'scan',
  discharge_summary: 'discharge',
  bill: 'bill',
  other: 'prescription',
};

export const UNKNOWN_HOSPITAL = 'Unknown hospital';
export const UNKNOWN_DOCTOR = 'Doctor not set';

// One record = one or more files (photos / PDFs) saved together.
export interface CareRecord {
  id: string;
  type: RecordType;
  category: string;
  hospital: string;
  doctor: string | null;
  date: string | null;
  note: string | null;
  addedBy: string | null;
  createdAt: string;
  files: MedicalDocument[];
}

// Files uploaded together share a recordId; older uploads without one stand alone.
export const buildRecords = (documents: MedicalDocument[]): CareRecord[] => {
  const byId = new Map<string, CareRecord>();
  for (const d of documents) {
    const id = d.recordId ?? d.id;
    const rec = byId.get(id);
    if (rec) {
      rec.files.push(d);
      continue;
    }
    byId.set(id, {
      id,
      type: KIND_TO_TYPE[d.kind] ?? 'prescription',
      // No category yet = the AI is still reading it (Auto); bills are never read.
      category: d.category ?? (d.status === 'processing' ? 'Detecting…' : 'General'),
      hospital: d.provider.name || UNKNOWN_HOSPITAL,
      doctor: d.doctorName ?? null,
      date: d.docDate,
      note: d.note ?? null,
      addedBy: d.addedBy?.name?.split(' ')[0] ?? null,
      createdAt: d.createdAt,
      files: [d],
    });
  }
  const records = [...byId.values()];
  records.forEach((r) => r.files.sort((a, b) => (a.page ?? 0) - (b.page ?? 0)));
  return records.sort((a, b) => (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt));
};

export const isPdf = (d: MedicalDocument) => d.file.mime === 'application/pdf';

// "3 photos" / "PDF" / "2 photos + PDF"
export const filesLabel = (r: CareRecord) => {
  const pdfs = r.files.filter(isPdf).length;
  const photos = r.files.length - pdfs;
  return [photos && `${photos} photo${photos > 1 ? 's' : ''}`, pdfs && (pdfs > 1 ? `${pdfs} PDFs` : 'PDF')]
    .filter(Boolean)
    .join(' + ');
};

export const formatDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No date';

export const formatShort = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '';

export const formatMonth = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '';

export const formatMade = (d: Date) =>
  `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })}`;

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export const ageOf = (dob?: string | null) =>
  dob ? Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000)) : null;

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// "68 yrs · Male · O+"
export const patientLine = (p: Patient, bloodGroup?: string | null, bloodPrefix = '') =>
  [
    ageOf(p.dob) != null && `${ageOf(p.dob)} yrs`,
    p.sex !== 'unknown' && cap(p.sex),
    bloodGroup && `${bloodPrefix}${bloodGroup}`,
  ]
    .filter(Boolean)
    .join(' · ');

export const monthsSince = (iso?: string | null) =>
  iso ? Math.floor((Date.now() - new Date(iso).getTime()) / (30.44 * 24 * 3600 * 1000)) : null;

export const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
