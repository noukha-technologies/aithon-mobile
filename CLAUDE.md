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

## Our idea (DRAFT — team to confirm/edit)

> Placeholder until the team writes down its actual idea. Replace this section.

- **Persona:** Priya, 34, caring for her father (68, stroke survivor, also has hypertension and diabetes). He has seen 3 providers: a government hospital (stroke admission), a private neurologist, and a local GP and lab.
- **Care moment:** Emergency hospital visit. This is the highest stakes, there's the least time, and the ER doctor has never met the patient.
- **Flow:**
  1. **Capture:** Priya photographs paper records (discharge summary, prescriptions, lab reports) or uploads PDFs.
  2. **Extract:** AI pulls out structured facts (diagnoses, current meds and doses, allergies, key labs, procedures, provider and date). Each fact links back to its source page. Low-confidence fields are flagged for Priya to confirm.
  3. **Timeline:** One merged, deduplicated history across providers. Gaps are surfaced, e.g. "no lipid panel since Mar".
  4. **Emergency summary:** A one-screen handover card with meds, allergies, conditions, last vitals/labs, treating doctors and contacts. It works offline.
  5. **Share with consent:** A time-limited QR code or link. The clinician opens a read-only view (no app install) and can tap any fact to see the original document. Access is logged and revocable.
- **Clinician side:** A web view of the summary with source links. That's the "clinician interacts" proof.
- **Metric to demo:** Time to answer "what meds is he on and since when?" with a paper folder vs. the app.

### Functional vs simulated (fill as we build)

| Piece | Status |
|---|---|
| Record capture (camera/upload) | functional |
| AI extraction from synthetic docs | functional |
| Timeline + summary | functional |
| QR/link share + clinician view | functional |
| ABHA / ABDM record pull | simulated |
| Hospital system integration | out of scope (not assumed) |

## Tech context

- This repo: React Native 0.88 mobile app (TypeScript, Redux Toolkit + redux-persist, MMKV, React Navigation, axios, i18next). Login and sign-up are already wired to the backend.
- Design system: `docs/design/DESIGN_SYSTEM.md`, components: `docs/design/COMPONENTS.md`. Reuse these and don't invent new primitives.
- Source layout: `src/{api,views,navigation,redux,config,services,...}`.

## Agent guardrails

- Stay inside the scope above. If a feature doesn't help the caregiver find or communicate history in the chosen care moment, skip it.
- Never generate clinical advice, diagnoses or treatment suggestions in UI copy or AI prompts.
- Use synthetic patient data only. Never commit real PHI.
- Keep the functional vs simulated table up to date whenever something is built or stubbed.
