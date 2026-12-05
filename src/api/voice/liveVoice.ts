import AsyncStorage from '@react-native-async-storage/async-storage';
import Config from 'react-native-config';
import { AudioBufferQueueSourceNode, AudioContext, AudioManager, AudioRecorder } from 'react-native-audio-api';
import api from '@api/interceptor';
import { API_ENDPOINTS, TOKEN_KEYS } from '@constants/api.enums';
import { toFloat } from '@utils/pcm';

// Live speech-to-speech with the "Saathi" agent of aithon-agent-service.
// Protocol: aithon-agent-service/app/voice/live.py (WS /v1/voice). Mic goes up as PCM16 mono 16 kHz binary frames;
// the agent's speech comes back as PCM16 mono 24 kHz binary frames; everything else is JSON.

const MIC_RATE = 16000;
const SPEECH_RATE = 24000;
const MIC_CHUNK = 1600; // 100 ms

export const voiceBaseUrl = (Config.VOICE_API_URL || '').replace(/\/$/, '');
export const isVoiceServiceReady = !!voiceBaseUrl;

export type VoiceLang = 'ta' | 'en';

export interface PendingAction {
  action_id: string;
  tool: string;
  prompt: string;
}

export type VoiceEvent =
  | { type: 'ready' }
  | { type: 'transcript'; role: 'user' | 'assistant'; text: string }
  | { type: 'turn_complete' }
  | { type: 'interrupted' }
  | { type: 'reconnecting' }
  | { type: 'error'; message: string }
  | { type: 'closed' }
  | { type: 'tool_call'; id: string; name: string; args: unknown }
  | {
    type: 'tool_result';
    status: 'ok' | 'error' | 'needs_confirmation' | string;
    tool: string;
    result: any;
    action: PendingAction | null;
  };

// Float32 [-1, 1] at any rate → PCM16 little-endian at 16 kHz (linear resample; fine for speech).
const toPcm16 = (input: Float32Array, rate: number): ArrayBuffer => {
  const ratio = rate / MIC_RATE;
  const length = Math.floor(input.length / ratio);
  const out = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    const s = Math.max(-1, Math.min(1, input[Math.floor(i * ratio)] ?? 0));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out.buffer;
};

export class LiveVoice {
  private ws: WebSocket | null = null;
  private recorder: AudioRecorder | null = null;
  private ctx: AudioContext | null = null;
  private queue: AudioBufferQueueSourceNode | null = null;
  private micOn = false;
  private micWanted = false;
  private micPermGranted = false;
  private micChunks = 0;
  private rxAudioChunks = 0;
  // Set once close() starts. A closed session never opens a socket, plays audio or reports events, so
  // switching language (old session closes, new one opens) never gives two voices at once.
  private closed = false;

  constructor(private onEvent: (e: VoiceEvent) => void) { }

  async connect(lang: VoiceLang, careSessionId?: string) {
    // Refresh an expired access token via Axios interceptor before opening the WebSocket.
    await api.get(API_ENDPOINTS.AUTH.ME).catch(() => { });
    const token = await AsyncStorage.getItem(TOKEN_KEYS.ACCESS);
    if (this.closed) return; // closed while we were refreshing the token: don't open an orphan session
    const wsUrl = `${voiceBaseUrl.replace(/^http/, 'ws')}/v1/voice`;
    console.log('[Voice] connecting', { wsUrl, isVoiceServiceReady, hasToken: !!token, lang, careSessionId });
    const ws = new WebSocket(wsUrl);
    (ws as WebSocket & { binaryType: string }).binaryType = 'arraybuffer'; // RN supports it; its types omit it
    ws.onopen = () => {
      console.log('[Voice] ws open -> sending start');
      ws.send(
        JSON.stringify({
          type: 'start',
          token,
          language: lang === 'ta' ? 'ta-IN' : 'en-IN',
          context: careSessionId ? { careSessionId } : undefined,
        }),
      );
    };
    ws.onmessage = (m) => {
      if (this.closed) return; // speech still in flight from a session we already closed
      if (typeof m.data !== 'string') {
        this.rxAudioChunks += 1;
        if (this.rxAudioChunks === 1 || this.rxAudioChunks % 20 === 0) {
          console.log('[Voice] rx audio chunk', this.rxAudioChunks, (m.data as ArrayBuffer).byteLength);
        }
        return this.play(m.data as ArrayBuffer);
      }
      const e = JSON.parse(m.data);
      console.log('[Voice] rx event', e.type, e.type === 'error' ? e.message : '');
      if (e.type === 'interrupted') this.resetPlayback(); // user barged in: drop queued speech
      if (e.type === 'tool_result') e.action = e.action ?? null;
      this.onEvent(e);
    };
    ws.onerror = (err) => {
      if (this.closed) return;
      console.warn('[Voice] ws error', err);
      this.onEvent({ type: 'error', message: 'Could not reach the voice service.' });
    };
    ws.onclose = (ev) => {
      if (this.closed) return; // our own close; must not mark the next session offline
      console.log('[Voice] ws closed', ev.code, ev.reason);
      this.onEvent({ type: 'closed' });
    };
    this.ws = ws;
  }

  private send(msg: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  // Hold to speak: stream the mic while held.
  async startMic(): Promise<boolean> {
    this.micWanted = true;
    if (!this.micPermGranted) {
      const perm = await AudioManager.requestRecordingPermissions();
      console.log('[Voice] mic permission:', perm);
      if (perm !== 'Granted') {
        this.onEvent({ type: 'error', message: 'Microphone permission is needed to speak.' });
        return false;
      }
      this.micPermGranted = true;
    }
    if (!this.micWanted) return false;
    AudioManager.setSystemOptions({
      ios: { category: 'playAndRecord', mode: 'voiceChat', options: ['defaultToSpeaker', 'allowBluetoothHFP'] },
      android: { communicationDevice: 'speaker' },
    });
    await AudioManager.setAudioSessionActivity(true).catch(() => { });
    if (!this.micWanted) return false;
    // Echo cancellation so Saathi's voice from the speaker is not sent back as the user's speech.
    this.recorder ??= new AudioRecorder({ androidInputPreset: 'voiceCommunication', iosVoiceProcessing: true });
    this.micChunks = 0;
    this.recorder.onAudioReady({ sampleRate: MIC_RATE, bufferLength: MIC_CHUNK, channelCount: 1 }, ({ buffer }) => {
      if (this.micOn && this.ws?.readyState === WebSocket.OPEN) {
        this.micChunks += 1;
        if (this.micChunks === 1 || this.micChunks % 20 === 0) {
          console.log('[Voice] tx mic chunk', this.micChunks, 'rate=', buffer.sampleRate, 'len=', buffer.length);
        }
        this.ws.send(toPcm16(buffer.getChannelData(0), buffer.sampleRate));
      }
    });
    this.micOn = true;
    await this.recorder.start();
    if (!this.micWanted) {
      await this.stopMic();
      return false;
    }
    console.log('[Voice] recorder started');
    return true;
  }

  async stopMic() {
    this.micWanted = false;
    if (!this.micOn) return;
    this.micOn = false;
    await this.recorder?.stop();
    console.log('[Voice] recorder stopped, sent chunks:', this.micChunks);
    this.send({ type: 'audio_end' });
  }

  sendText = (text: string) => this.send({ type: 'text', text });
  confirm = (actionId: string) => this.send({ type: 'confirm', action_id: actionId });
  cancel = (actionId: string) => this.send({ type: 'cancel', action_id: actionId });

  private play(data: ArrayBuffer) {
    if (this.closed) return;
    if (!this.ctx) {
      this.ctx = new AudioContext({ sampleRate: SPEECH_RATE });
      console.log('[Voice] playback context rate:', this.ctx.sampleRate);
    }
    if (!this.queue) {
      this.queue = this.ctx.createBufferQueueSource();
      this.queue.connect(this.ctx.destination);
      this.queue.start();
    }
    // Many Android devices ignore the requested 24 kHz and run the output at their native rate (often 48 kHz),
    // and the queue node does not resample: 24 kHz speech then plays twice as fast. So convert each chunk to the
    // rate the context actually runs at.
    const outRate = this.ctx.sampleRate;
    const pcm = new Int16Array(data);
    const samples = toFloat(pcm, SPEECH_RATE, outRate);
    const buffer = this.ctx.createBuffer(1, samples.length, outRate);
    buffer.copyToChannel(samples, 0);
    this.queue.enqueueBuffer(buffer);
  }

  private resetPlayback() {
    this.queue?.stop();
    this.queue = null;
  }

  async close() {
    this.closed = true;
    this.send({ type: 'stop' });
    await this.stopMic().catch(() => { });
    this.resetPlayback();
    this.ws?.close();
    this.ws = null;
    await this.ctx?.close().catch(() => { });
    this.ctx = null;
  }
}
