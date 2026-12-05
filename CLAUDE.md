# AITHON '26 — Project Brief (agent memory)

Read this first. Every feature decision gets checked against it.

## Problem statement (AITHON '26, Coimbatore, 05 Dec 2026 — Healthcare track)

**Title:** Personal Medical History Access Across Providers

**Challenge:** How might we help family caregivers of patients receiving long-term care, or care from multiple providers, find and communicate the relevant medical history when the patient needs urgent care or sees a different provider?

**Problem:** Patient history is scattered across discharge summaries, prescriptions, consultation notes, test results and bills, from different providers, on paper, in digital systems, or both. When care moves to a new provider, the caregiver has to dig up records and explain the history from memory. The next clinician often lacks those records. The result is repeated work and uncertainty at a stressful moment.

**Primary user:** A family caregiver coordinating care across multiple providers (example: caregiver of a stroke survivor).

**Care moments:**
1. New visit with a different provider
2. Review visit with the existing provider
3. Emergency hospital visit

**Evidence (for the pitch):**
- 513 chronic-disease outpatients in India: 39.2% left some or all documents at home. Of those who brought documents, 19.9% had illegible notes, and only 32.8% had all four categories (diagnosis, medication, long-term care advice, follow-up).
- Kerala qualitative study (2023; 20 patients, 15 caregivers, 17 providers): records are hard to carry and hard to search. Caregivers carry them and value them most in emergencies.
- CMCH Coimbatore is digitising (HMIS 3.0, lifetime patient ID, ABHA-linked reports in 2026), but there's no evidence a family's *full cross-provider* history is available when needed.
- TN Health Policy Vision 2030 calls out siloed apps. India has 97.61 cr ABHA IDs and 119.95 cr linked records (Sep 2026). ABDM allows patient apps to link, view, upload and share records with consent. Scale exists, but completeness and retrievability for one family are unproven.

## Judging scope (hard rules)

- MVP = **one caregiver, one patient, more than one provider, one care moment.** Do not try to cover every condition or scenario.
- Pick a specific caregiver and care moment, and **explain why it matters**.
- Demo an **end-to-end task on synthetic records** (e.g. preparing history for a new specialist or an ER visit).
- **Show both sides:** the caregiver AND the clinician using the result. An upload screen alone fails the brief.
- Make the **paper → digital path** clear.
- **State clearly what is functional and what is simulated.** Assume NO access to hospital systems.
- Synthetic or de-identified data only. Show **privacy, consent and trust**.
- **No diagnosis or treatment advice.** The scope is finding and communicating history only.
- Prove the task gets done with less time, effort or uncertainty. Possible metrics: task completion, time to find key records, missing info flagged, caregiver effort.

## Our idea: CareBridge

- **Care moment:** A **new specialist visit**, starting with **cardiology**. The caregiver prepares the patient's cross-provider history before the appointment.
- **Caregiver (mobile app):** login → add patient → create care session (specialty, doctor, appointment) → scan paper records / upload PDFs → AI extracts facts with source snippets → caregiver **verifies** facts (confirm / edit / reject) → checklist + **gaps** ("no ECG found") → medication **conflicts** across hospitals flagged → timeline / history → summary → **share QR**.
- **Voice agent:** The AI service runs a voice assistant that the mobile app talks to directly. It calls backend "agent tools" using the caregiver's token, so it can read gaps, verify facts and add facts the caregiver says aloud.
- **Clinician:** Opens the public page `/s/:token` in a browser. No login, read-only. Sees verified facts only, can open the original documents, and gets a disclaimer. Links are time-limited (48h by default, 168h max), revocable and count views.
- **Paper → digital:** camera scan → OCR + parsing to JSON (Gemini) → facts linked to their source → caregiver verifies.
- **Privacy, consent and trust:** Only verified facts are shared, every fact shows its source, share links expire and can be revoked, and the AI service holds no medical data.

### Functional vs simulated (fill as we build)

| Piece | Status |
|---|---|
| Photo scan upload, extraction | functional (backend returns mock extraction while `AI_SERVICE_URL` is empty) |
| Camera / gallery / PDF upload from phone | functional in code (react-native-image-picker + @react-native-documents/picker); needs a native rebuild, and `pod install` on iOS |
| Verify, checklist, gaps, conflicts | functional |
| History, summary, share QR, clinician page | functional |
| Voice agent | not built in mobile yet (wireframe screen exists) |
| Family / helpers | not built (no API) |
| ABHA / ABDM record pull | simulated |
| Hospital system integration | out of scope (not assumed) |

## Repos & API

- **Mobile (this repo):** React Native 0.88 + TypeScript, Redux Toolkit + redux-persist, MMKV, React Navigation, axios, i18next. Login and sign-up are already wired to the backend.
  - API layer: `src/api/<feature>/<feature>.service.ts` + `.types.ts`. `src/api/interceptor.ts` adds the Bearer token and auto-refreshes on 401. Endpoint paths live in `src/enums/api.enums.ts`. Follow this pattern.
  - Design system: `docs/design/DESIGN_SYSTEM.md`, components: `docs/design/COMPONENTS.md`. Reuse these and don't invent new primitives.
- **AI service:** `C:/Noukha/aithon-agent-service` (Python, Gemini). Extraction, clinician summary and the live voice agent. Dev URL goes in `VOICE_API_URL`.
- **Backend:** `C:/Noukha/aithon-backend` (Express 5 + MongoDB, files stored in GridFS). The source of truth for the API is `docs/CAREBRIDGE_API.md` on branch `feature/carebridge-api`, which is not pushed to origin yet.
- **API contract (readable copy):** `docs/design/carebridge-api.html`.
  - Base URLs: local `http://localhost:5000`, shared `https://hackathon-api.noukha.in`. Demo login: `demo@carebridge.app` / `carebridge-demo` (after the backend runs `npm run seed:demo`).
  - Response envelope: `{status:"ok", data}`; errors are `{status:"error", message}`. Status codes: 202 processing, 409 nothing verified yet, 410 link expired, 413 file too large, 415 wrong file type.
  - Resources the mobile app uses: `/patients`, `/sessions` (+ `/checklist`, `/gaps`, `/history`, `/summary`, `/share`), `/sessions/:id/documents` (multipart upload, then **poll the list every 2–3 s** until nothing is `processing`), `/documents/:id`, `/facts/:id`, `/sessions/:id/facts/bulk-verify`.
  - Statuses to design for: document `processing / extracted / failed`; fact `pending / confirmed / edited / rejected`; session `collecting / ready / shared`.

### Mobile screens: follow `docs/design/Flow-Review.pdf` (v0.2) strictly

Screens and flow follow the PDF; the look follows the **1Setu customer app's design system** in **CareAI green** (`#007939`): Lexend (`src/config/fonts.config.ts`), `TYPO` roles (`src/config/typography.config.ts`), `ms`/`ws`/`hs` on a 402 x 877 frame, grey screen with white hairline cards. Red (`COLORS.danger`) is only for allergy and emergency, amber (`COLORS.warning`) only for "check with family". Bottom tab bar stays simple: four tabs, icon + label. Never hardcode a colour or font in a screen. **No AI extraction is shown**: the app files the originals and shows them. Allergies and conditions come from the profile.
Tabs: **Home (F2-1) / Records (F1-1) / Add (F1-3) / Family (F3-3)**. Stack: **Folder (F1-2), Record (F1-4/F2-4), Emergency (F2-2), DoctorMode (F2-3), Voice (F4-2), Setup, Profile**.
Data: `useCare()` in `src/hooks/useCare.tsx`. Everything is on the backend: documents live in one hidden session per patient and carry the record details (`recordId`, `page`, `category`, `doctorName`, `note`, `kind: bill`, `addedBy`). Blood group is on the patient. Family (`/patients/:id/family`) and sharing history (`/patients/:id/share-log`) have their own endpoints. Login is **phone + OTP** (`/auth/otp/request`, then `/auth/login {phone, otp}`); sign-up is name, phone, age + OTP. The OTP is **simulated: always 1234**, no SMS (backend `OTP_DEV_CODE`). Demo login: 1234567890 / 1234. `patient.role` is `owner` or `helper`; helpers can't delete records or manage family.

Known gaps vs the PDF: summary is shared as text + link, not a generated PDF. Voice is live speech-to-speech with the Saathi agent in `aithon-agent-service` (`WS /v1/voice`, react-native-audio-api; see `docs/design/VOICE_API.md`); it is voice-only (no typing box), and shows "Voice is offline" without `VOICE_API_URL` or when the service is down. Pinch zoom works on iOS only. Doctor Mode doesn't keep the screen awake.

## Agent guardrails

- Stay inside the scope above. If a feature doesn't help the caregiver find or communicate history in the chosen care moment, skip it.
- Never generate clinical advice, diagnoses or treatment suggestions in UI copy or AI prompts.
- Use synthetic patient data only. Never commit real PHI.
- Keep the functional vs simulated table up to date whenever something is built or stubbed.
