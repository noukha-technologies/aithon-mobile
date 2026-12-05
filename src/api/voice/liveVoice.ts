import AsyncStorage from '@react-native-async-storage/async-storage';
import Config from 'react-native-config';
import { AudioBufferQueueSourceNode, AudioContext, AudioManager, AudioRecorder } from 'react-native-audio-api';
import { TOKEN_KEYS } from '@constants/api.enums';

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

  constructor(private onEvent: (e: VoiceEvent) => void) {}

  async connect(lang: VoiceLang, careSessionId?: string) {
    const token = await AsyncStorage.getItem(TOKEN_KEYS.ACCESS);
    const ws = new WebSocket(`${voiceBaseUrl.replace(/^http/, 'ws')}/v1/voice`);
    (ws as WebSocket & { binaryType: string }).binaryType = 'arraybuffer'; // RN supports it; its types omit it
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          type: 'start',
          token,
          language: lang === 'ta' ? 'ta-IN' : 'en-IN',
          context: careSessionId ? { careSessionId } : undefined,
        }),
      );
    ws.onmessage = (m) => {
      if (typeof m.data !== 'string') return this.play(m.data as ArrayBuffer);
      const e = JSON.parse(m.data);
      if (e.type === 'interrupted') this.resetPlayback(); // user barged in: drop queued speech
      if (e.type === 'tool_result') e.action = e.action ?? null;
      this.onEvent(e);
    };
    ws.onerror = () => this.onEvent({ type: 'error', message: 'Could not reach the voice service.' });
    ws.onclose = () => this.onEvent({ type: 'closed' });
    this.ws = ws;
  }

  private send(msg: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  // Hold to speak: stream the mic while held.
  async startMic(): Promise<boolean> {
    if ((await AudioManager.requestRecordingPermissions()) !== 'Granted') return false;
    // Echo cancellation so Saathi's voice from the speaker is not sent back as the user's speech.
    this.recorder ??= new AudioRecorder({ androidInputPreset: 'voiceCommunication', iosVoiceProcessing: true });
    this.recorder.onAudioReady({ sampleRate: MIC_RATE, bufferLength: MIC_CHUNK, channelCount: 1 }, ({ buffer }) => {
      if (this.micOn && this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(toPcm16(buffer.getChannelData(0), buffer.sampleRate));
      }
    });
    this.micOn = true;
    await this.recorder.start();
    return true;
  }

  async stopMic() {
    if (!this.micOn) return;
    this.micOn = false;
    await this.recorder?.stop();
    this.send({ type: 'audio_end' });
  }

  sendText = (text: string) => this.send({ type: 'text', text });
  confirm = (actionId: string) => this.send({ type: 'confirm', action_id: actionId });
  cancel = (actionId: string) => this.send({ type: 'cancel', action_id: actionId });

  private play(data: ArrayBuffer) {
    this.ctx ??= new AudioContext();
    if (!this.queue) {
      this.queue = this.ctx.createBufferQueueSource();
      this.queue.connect(this.ctx.destination);
      this.queue.start();
    }
    const pcm = new Int16Array(data);
    const buffer = this.ctx.createBuffer(1, pcm.length, SPEECH_RATE);
    const samples = new Float32Array(pcm.length);
    for (let i = 0; i < pcm.length; i++) samples[i] = pcm[i] / 0x8000;
    buffer.copyToChannel(samples, 0);
    this.queue.enqueueBuffer(buffer);
  }

  private resetPlayback() {
    this.queue?.stop();
    this.queue = null;
  }

  async close() {
    this.send({ type: 'stop' });
    await this.stopMic().catch(() => {});
    this.resetPlayback();
    this.ws?.close();
    this.ws = null;
    await this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
