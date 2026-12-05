# Voice service contract (mobile ↔ AI service)

Status: **backend pending**. The mobile side is built against this contract (`src/api/voice/voice.service.ts`).
Screen: Flow-Review v0.2 **F4-2** (`src/views/screens/VoiceScreen.tsx`).

## Mobile config

`VOICE_API_URL` in `.env.development` / `.env.staging` / `.env.production`, e.g. `https://hackathon-ai.noukha.in`.
Empty means the service is not connected: the app still records and plays back the clip, and search falls back to typing or the keyboard mic.
Changing it needs a native rebuild (react-native-config).

## `POST {VOICE_API_URL}/v1/voice/ask`

Headers: `Authorization: Bearer <caregiver access token>` (the same token the app uses for aithon-backend). Forward it when the agent calls backend tools.

Multipart body:

| Field | Required | Notes |
|---|---|---|
| `audio` | yes | One recording. Android sends AAC in MP4 (`.mp4`); iOS sends AAC in M4A (`.m4a`). Mime `audio/mp4`. Usually under 15 s. |
| `lang` | yes | `ta` (Tamil) or `en` (English): the language picked in the app. Speech may mix both. |
| `sessionId` | no | The patient's care session id in aithon-backend. |

Response: the same envelope as the backend (`{ "status": "ok", "data": { ... } }`). A bare body also works.

```json
{
  "transcript": "Hospital A, Dr. Kumar, March MRI report",
  "replyText": "MRI brain, 10 March 2025, from Hospital A",
  "replyAudioUrl": "https://.../reply.mp3"
}
```

| Field | Required | Use |
|---|---|---|
| `transcript` | yes | What was said, as text in the spoken language. The app matches it to records on the phone (hospital, doctor, category, type, date). |
| `replyText` | no | Shown under the match as "Reading aloud: …". |
| `replyAudioUrl` | no | Played right away as the read-aloud. Any format Android MediaPlayer / iOS AVPlayer can stream (mp3, m4a). |

Errors: a non-2xx status makes the app show "Could not understand that. Try again or type it."

## Why matching stays on the phone

Category, doctor, note and record type are stored on the phone for now (see `CLAUDE.md`), so the service only needs to turn speech into text. Once the backend stores those fields, the service can return matched `documentIds` as well.

## Rules

Return no diagnosis or treatment advice. The service finds and reads records only. Store no audio or medical data after answering.
