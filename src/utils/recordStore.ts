import { createMMKV } from 'react-native-mmkv';

// Details the backend does not store yet (category, doctor, note, bill type, multi-file records,
// blood group, family, sharing history). Kept on this phone only, per user, in its own MMKV file
// so logout (which clears the main store) does not wipe them.
// ponytail: not synced between caregivers' phones; move to the backend when it gets these fields.

export type RecordType = 'prescription' | 'test' | 'scan' | 'discharge' | 'bill';

export interface DocMeta {
  recordId: string;
  page: number;
  type: RecordType;
  category: string;
  doctor: string | null;
  note: string | null;
  addedBy: string | null;
}

export interface FamilyMember {
  name: string;
  relation: string;
  city: string;
  role: 'Owner' | 'Helper';
}

export interface ShareEvent {
  text: string;
  at: string;
}

interface Store {
  meta: Record<string, DocMeta>;
  bloodGroup: string | null;
  family: FamilyMember[];
  log: ShareEvent[];
}

const empty: Store = { meta: {}, bloodGroup: null, family: [], log: [] };
const mmkv = createMMKV({ id: 'care-records' });

export const loadStore = (userId: string): Store => {
  const raw = mmkv.getString(userId);
  return raw ? { ...empty, ...JSON.parse(raw) } : empty;
};

export const saveStore = (userId: string, store: Store) => mmkv.set(userId, JSON.stringify(store));

export type { Store as RecordStore };
