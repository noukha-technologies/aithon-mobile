import AsyncStorage from '@react-native-async-storage/async-storage';
import Config from 'react-native-config';
import api from '@api/interceptor';
import { API_ENDPOINTS, TOKEN_KEYS } from '@constants/api.enums';
import {
  CareSession,
  ChecklistStatus,
  CreatePatientPayload,
  Fact,
  FactData,
  FactType,
  Gap,
  History,
  MedicalDocument,
  Patient,
  ShareLink,
  UploadPayload,
  Verification,
} from './care.types';

const { PATIENTS, SESSIONS, DOCUMENTS, FACTS, SHARE } = API_ENDPOINTS;

// Every success is { status: "ok", data }.
const data = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

const careService = {
  listPatients: () => data<{ patients: Patient[] }>(api.get(PATIENTS)).then((d) => d.patients),
  createPatient: (body: CreatePatientPayload) =>
    data<{ patient: Patient }>(api.post(PATIENTS, body)).then((d) => d.patient),
  updatePatient: (id: string, body: Partial<CreatePatientPayload>) =>
    data<{ patient: Patient }>(api.patch(`${PATIENTS}/${id}`, body)).then((d) => d.patient),

  listSessions: (patientId: string) =>
    data<{ sessions: CareSession[] }>(api.get(SESSIONS, { params: { patientId } })).then((d) => d.sessions),
  createSession: (body: { patientId: string; specialty: string; doctorName?: string; appointmentAt?: string }) =>
    data<{ session: CareSession; gaps: Gap[] }>(api.post(SESSIONS, body)),
  getHistory: (sessionId: string) => data<History>(api.get(`${SESSIONS}/${sessionId}/history`)),
  setChecklistItem: (sessionId: string, key: string, status: ChecklistStatus, reason?: string) =>
    data<{ gaps: Gap[] }>(api.patch(`${SESSIONS}/${sessionId}/checklist/${key}`, { status, reason })),
  generateSummary: (sessionId: string) =>
    data<{ summary: { text: string; generatedAt: string } }>(api.post(`${SESSIONS}/${sessionId}/summary`)).then(
      (d) => d.summary,
    ),

  listDocuments: (sessionId: string) =>
    data<{ documents: MedicalDocument[] }>(api.get(`${SESSIONS}/${sessionId}/documents`)).then((d) => d.documents),
  uploadDocument: (sessionId: string, { uri, name, type, ...fields }: UploadPayload) => {
    const form = new FormData();
    form.append('file', { uri, name, type } as any);
    Object.entries(fields).forEach(([k, v]) => v && form.append(k, v));
    return data<{ document: MedicalDocument }>(
      api.post(`${SESSIONS}/${sessionId}/documents`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      }),
    ).then((d) => d.document);
  },
  getDocument: (id: string) => data<{ document: MedicalDocument; facts: Fact[] }>(api.get(`${DOCUMENTS}/${id}`)),
  reextract: (id: string) => api.post(`${DOCUMENTS}/${id}/reextract`),
  deleteDocument: (id: string) => api.delete(`${DOCUMENTS}/${id}`),

  verifyFact: (id: string, verification: Verification) =>
    data<{ fact: Fact }>(api.patch(`${FACTS}/${id}`, { verification })).then((d) => d.fact),
  editFact: (id: string, editedData: Partial<FactData>) =>
    data<{ fact: Fact }>(api.patch(`${FACTS}/${id}`, { editedData })).then((d) => d.fact),
  verifyAll: (sessionId: string) => data(api.post(`${SESSIONS}/${sessionId}/facts/bulk-verify`, { all: true })),
  addFact: (sessionId: string, body: { type: FactType; data: FactData; date?: string; note?: string }) =>
    data<{ fact: Fact }>(api.post(`${SESSIONS}/${sessionId}/facts`, body)),

  createShare: (sessionId: string, ttlHours = 48) =>
    data<ShareLink>(api.post(`${SESSIONS}/${sessionId}/share`, { ttlHours })),
  listShares: (sessionId: string) =>
    data<{ shares: ShareLink[] }>(api.get(`${SESSIONS}/${sessionId}/share`)).then((d) => d.shares),
  revokeShare: (token: string) => api.delete(`${SHARE}/${token}`),

  // <Image source> for the original file. Images need the Bearer header, so this is async.
  // ponytail: token read once per render; an expired token shows a broken image until refresh.
  fileSource: async (documentId: string) => {
    const token = await AsyncStorage.getItem(TOKEN_KEYS.ACCESS);
    return {
      uri: `${Config.API_URL}${DOCUMENTS}/${documentId}/file`,
      headers: { Authorization: `Bearer ${token}` },
    };
  },
};

export default careService;
