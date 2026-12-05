# Voice: mobile ↔ aithon-agent-service ("Saathi")

Screen: Flow-Review v0.2 **F4-2** (`src/views/screens/VoiceScreen.tsx`). Client: `src/api/voice/liveVoice.ts`.
Server: `aithon-agent-service`, `PACK=carebridge`. The protocol source of truth is `app/voice/live.py`.

## Config

`VOICE_API_URL` in the env file holds the agent service's base URL, e.g. `https://life-plays-merry-liked.trycloudflare.com` (a dev tunnel whose address changes when it restarts).
The app opens `wss://…/v1/voice`. If the value is empty, or the socket closes, search runs on the phone (typed).
Changing the value needs a native rebuild (react-native-config).

## Live session (`WS /v1/voice`)

1. Open the socket and send, within 10 s:
   `{"type":"start","token":"<backend access token>","language":"en-IN"|"ta-IN","context":{"careSessionId":"<session id>"}}`.
   The token is the caregiver's aithon-backend token. The agent calls backend tools with it, so it only sees this caregiver's records.
2. Server → `{"type":"ready"}`, then Saathi greets the caregiver ("Vanakkam, I'm Saathi…").
3. **Hold to speak**: the mic streams **PCM16 LE, mono, 16 kHz** binary frames (100 ms chunks, with echo cancellation on).
   On release the app sends `{"type":"audio_end"}`.
4. Server → speech as **PCM16 mono 24 kHz** binary frames, played through a gapless queue.
   `{"type":"interrupted"}` means the user talked over Saathi, so the app drops the queued speech.
5. Server → `{"type":"transcript","role":"user"|"assistant","text"}` arrives in pieces; the app joins them into chat bubbles until `turn_complete`.
6. Server → `{"type":"tool_result","tool","status","result","action"}`:
   - `find_records` with `status: ok`: `result.matches[].id` are document ids. The app shows the records they belong to, with **Open** and **Share with doctor**.
   - `status: needs_confirmation`: `action.prompt` is shown with **Confirm** / **Cancel**, which send `{"type":"confirm"|"cancel","action_id"}`.
7. Typed text goes up as `{"type":"text","text"}` in the same conversation.
8. Closing the screen sends `{"type":"stop"}` and closes the socket. Switching language starts a new session.

Close codes: 4401 bad token, 4503 no Gemini credentials on the server, 4400 bad start message. The app then falls back to on-phone search.

## Rules

Saathi finds and reads records. It gives no diagnosis or treatment advice (enforced by the pack persona). Actions that change data (verify facts, add a fact, create a share link) always ask for confirmation.
