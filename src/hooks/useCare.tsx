import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import careService from '@api/care/care.service';
import { CareSession, MedicalDocument, Patient, ShareAction } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { buildRecords, CareRecord } from '@utils/care.format';

// One caregiver, one patient (the MVP scope). Screens read everything from here.
// The patient may be one you own or one whose family you were added to (patient.role).
// ponytail: always picks the first patient and their latest session; add a switcher if a caregiver needs more.
interface CareState {
  patient: Patient | null;
  session: CareSession | null;
  documents: MedicalDocument[];
  records: CareRecord[];
  isOwner: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  logShare: (action: ShareAction, detail?: string) => void;
}

const CareContext = createContext<CareState | null>(null);

const POLL_MS = 3000;

export const CareProvider = ({ children }: { children: React.ReactNode }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [session, setSession] = useState<CareSession | null>(null);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      // Fetch everything first, then set state together, so the navigator never sees "patient but no session".
      const [p] = await careService.listPatients();
      const sessions = p ? await careService.listSessions(p.id) : [];
      const s = sessions[0] || null;
      const docs = s ? await careService.listDocuments(s.id) : [];
      setPatient(p || null);
      setSession(s);
      setDocuments(docs);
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

  // While the AI is still reading an upload, refresh so its auto category / doctor appear.
  const reading = documents.some((d) => d.status === 'processing');
  useEffect(() => {
    if (!reading) return;
    const t = setTimeout(refresh, POLL_MS);
    return () => clearTimeout(t);
  }, [reading, documents, refresh]);

  // Every share is logged on the server (Flow-Review principle). Logging never blocks the share itself.
  const logShare = useCallback(
    (action: ShareAction, detail?: string) => {
      if (patient) careService.logShare(patient.id, action, detail, session?.id).catch(() => {});
    },
    [patient, session],
  );

  const records = useMemo(() => buildRecords(documents), [documents]);

  return (
    <CareContext.Provider
      value={{
        patient,
        session,
        documents,
        records,
        isOwner: patient?.role !== 'helper',
        loading,
        error,
        refresh,
        logShare,
      }}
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
