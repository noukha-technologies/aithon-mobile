import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import careService from '@api/care/care.service';
import { CareSession, History, Patient } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';

// One caregiver, one patient, one care session (the MVP scope). Screens read everything from here.
// ponytail: always picks the first patient and their latest session; add a switcher if a caregiver needs more.
interface CareState {
  patient: Patient | null;
  session: CareSession | null;
  history: History | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const CareContext = createContext<CareState | null>(null);

const POLL_MS = 2500;

export const CareProvider = ({ children }: { children: React.ReactNode }) => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [session, setSession] = useState<CareSession | null>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      // Fetch everything first, then set state together, so the navigator never sees "patient but no session".
      const [p] = await careService.listPatients();
      const sessions = p ? await careService.listSessions(p.id) : [];
      const s = sessions[0] || null;
      const h = s ? await careService.getHistory(s.id) : null;
      setPatient(p || null);
      setSession(s);
      setHistory(h);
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

  // Uploads come back as "processing"; keep refreshing until extraction finishes.
  const processing = history?.documents.some((d) => d.status === 'processing' || d.status === 'uploaded');
  useEffect(() => {
    if (!processing) return;
    const t = setTimeout(refresh, POLL_MS);
    return () => clearTimeout(t);
  }, [processing, history, refresh]);

  return (
    <CareContext.Provider value={{ patient, session, history, loading, error, refresh }}>
      {children}
    </CareContext.Provider>
  );
};

export const useCare = () => {
  const ctx = useContext(CareContext);
  if (!ctx) throw new Error('useCare must be used inside CareProvider');
  return ctx;
};
