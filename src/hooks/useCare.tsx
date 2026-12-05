import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import careService from '@api/care/care.service';
import { CareSession, FamilyMember, MedicalDocument, Patient, ShareAction, ShareEvent } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { buildRecords, CareRecord } from '@utils/care.format';

// One caregiver, one patient (the MVP scope). Screens read everything from here; all of it comes from the backend.
// ponytail: always picks the first patient and their latest session; add a switcher if a caregiver needs more.
interface CareState {
  patient: Patient | null;
  session: CareSession | null;
  documents: MedicalDocument[];
  records: CareRecord[];
  family: FamilyMember[];
  shareLog: ShareEvent[];
  isOwner: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  logShare: (action: ShareAction, detail?: string) => void;
}

const CareContext = createContext<CareState | null>(null);

export const CareProvider = ({ children }: { children: React.ReactNode }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [session, setSession] = useState<CareSession | null>(null);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [shareLog, setShareLog] = useState<ShareEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      // Fetch everything first, then set state together, so the navigator never sees "patient but no session".
      const [p] = await careService.listPatients();
      const [sessions, fam, log] = p
        ? await Promise.all([careService.listSessions(p.id), careService.listFamily(p.id), careService.listShareLog(p.id)])
        : [[], [], []];
      const s = sessions[0] || null;
      const docs = s ? await careService.listDocuments(s.id) : [];
      setPatient(p || null);
      setSession(s);
      setDocuments(docs);
      setFamily(fam);
      setShareLog(log);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e, 'Could not load records'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Logs what only the phone knows (QR shown, WhatsApp sent, Doctor Mode). Link creation is logged by the backend.
  // A failed log must not block sharing, so errors are only printed.
  const patientId = patient?.id;
  const sessionId = session?.id;
  const logShare = useCallback(
    (action: ShareAction, detail?: string) => {
      if (!patientId) return;
      careService
        .addShareLog(patientId, { action, detail, sessionId })
        .then((event) => setShareLog((l) => [event, ...l]))
        .catch((e) => console.log('[Care] Share log failed:', e?.message || e));
    },
    [patientId, sessionId],
  );

  const records = useMemo(() => buildRecords(documents), [documents]);
  const isOwner = patient?.role === 'owner';

  return (
    <CareContext.Provider
      value={{ patient, session, documents, records, family, shareLog, isOwner, loading, error, refresh, logShare }}
    >
      {children}
    </CareContext.Provider>
  );
};

export const useCare = () => {
  const ctx = useContext(CareContext);
  if (!ctx) throw new Error('useCare must be used inside CareProvider');
  return ctx;
};
