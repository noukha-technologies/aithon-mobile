import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Config from 'react-native-config';
import { TOKEN_KEYS } from '@constants/api.enums';

// Client for the AI voice service (contract: docs/design/VOICE_API.md).
// The AI service is separate from aithon-backend, so it gets its own base URL: VOICE_API_URL.
// Until that is set, isVoiceServiceReady is false and the app falls back to typed / keyboard-mic search.

export type VoiceLang = 'ta' | 'en';

export interface VoiceAnswer {
  transcript: string; // what the caregiver said, in the language they spoke
  replyText?: string | null; // optional spoken reply to show
  replyAudioUrl?: string | null; // optional audio of the reply, played back as "reading aloud"
}

const baseUrl = (Config.VOICE_API_URL || '').replace(/\/$/, '');
export const isVoiceServiceReady = !!baseUrl;

const voiceService = {
  // Sends one recording; the caregiver's token is forwarded so the agent can call backend tools as them.
  ask: async (audioPath: string, lang: VoiceLang, sessionId?: string): Promise<VoiceAnswer> => {
    const token = await AsyncStorage.getItem(TOKEN_KEYS.ACCESS);
    const uri = audioPath.startsWith('file://') ? audioPath : `file://${audioPath}`;
    const form = new FormData();
    form.append('audio', { uri, name: `question.${uri.endsWith('.m4a') ? 'm4a' : 'mp4'}`, type: 'audio/mp4' } as any);
    form.append('lang', lang);
    if (sessionId) form.append('sessionId', sessionId);
    const res = await axios.post(`${baseUrl}/v1/voice/ask`, form, {
      headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` },
      timeout: 60000,
    });
    // Same envelope as the backend; accept a bare body too.
    return res.data?.data ?? res.data;
  },
};

export default voiceService;
