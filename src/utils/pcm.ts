// PCM16 at `inRate` → Float32 [-1, 1] at `outRate`, linear interpolation (fine for speech).
export const toFloat = (pcm: Int16Array, inRate: number, outRate: number): Float32Array<ArrayBuffer> => {
  if (inRate === outRate) return Float32Array.from(pcm, (s) => s / 0x8000);
  const ratio = inRate / outRate;
  const out = new Float32Array(Math.round(pcm.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const pos = i * ratio;
    const j = Math.floor(pos);
    const a = pcm[j] ?? 0;
    const b = pcm[j + 1] ?? a;
    out[i] = (a + (b - a) * (pos - j)) / 0x8000;
  }
  return out;
};
