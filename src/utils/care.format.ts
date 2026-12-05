import { DocumentKind, MedicalDocument, Patient } from '@api/care/care.types';
import { DocMeta, RecordType } from './recordStore';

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

// Backend has no "bill" kind; bills go up as "other" and the type lives on the phone.
export const TYPE_TO_KIND: Record<RecordType, DocumentKind> = {
  prescription: 'prescription',
  test: 'lab_report',
  scan: 'imaging',
  discharge: 'discharge_summary',
  bill: 'other',
};

const KIND_TO_TYPE: Record<DocumentKind, RecordType> = {
  prescription: 'prescription',
  lab_report: 'test',
  imaging: 'scan',
  discharge_summary: 'discharge',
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

export const buildRecords = (documents: MedicalDocument[], meta: Record<string, DocMeta>): CareRecord[] => {
  const byId = new Map<string, CareRecord>();
  for (const d of documents) {
    const m = meta[d.id];
    const id = m?.recordId ?? d.id;
    const rec = byId.get(id);
    if (rec) {
      rec.files.push(d);
      continue;
    }
    byId.set(id, {
      id,
      type: m?.type ?? KIND_TO_TYPE[d.kind],
      category: m?.category ?? 'General',
      hospital: d.provider.name || UNKNOWN_HOSPITAL,
      doctor: m?.doctor ?? null,
      date: d.docDate,
      note: m?.note ?? null,
      addedBy: m?.addedBy ?? null,
      createdAt: d.createdAt,
      files: [d],
    });
  }
  const records = [...byId.values()];
  records.forEach((r) => r.files.sort((a, b) => (meta[a.id]?.page ?? 0) - (meta[b.id]?.page ?? 0)));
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
