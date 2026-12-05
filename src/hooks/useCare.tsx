import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import careService from '@api/care/care.service';
import { CareSession, MedicalDocument, Patient } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { buildRecords, CareRecord } from '@utils/care.format';
import { loadStore, RecordStore, saveStore } from '@utils/recordStore';

// One caregiver, one patient (the MVP scope). Screens read everything from here.
// Files come from the backend; category / doctor / note / family / sharing history come from this phone.
// ponytail: always picks the first patient and their latest session; add a switcher if a caregiver needs more.
interface CareState {
  patient: Patient | null;
  session: CareSession | null;
  documents: MedicalDocument[];
  records: CareRecord[];
  store: RecordStore;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  updateStore: (fn: (s: RecordStore) => RecordStore) => void;
  logShare: (text: string) => void;
}

const CareContext = createContext<CareState | null>(null);

export const CareProvider = ({ children }: { children: React.ReactNode }) => {
  const userId = useAppSelector(selectUser)?.id ?? 'anonymous';
  const [patient, setPatient] = useState<Patient | null>(null);
  const [session, setSession] = useState<CareSession | null>(null);
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [store, setStore] = useState<RecordStore>(() => loadStore(userId));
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

  const updateStore = useCallback(
    (fn: (s: RecordStore) => RecordStore) =>
      setStore((prev) => {
        const next = fn(prev);
        saveStore(userId, next);
        return next;
      }),
    [userId],
  );

  const logShare = useCallback(
    (text: string) => updateStore((s) => ({ ...s, log: [{ text, at: new Date().toISOString() }, ...s.log].slice(0, 50) })),
    [updateStore],
  );

  const records = useMemo(() => buildRecords(documents, store.meta), [documents, store.meta]);

  return (
    <CareContext.Provider
      value={{ patient, session, documents, records, store, loading, error, refresh, updateStore, logShare }}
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
