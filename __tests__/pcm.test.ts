import { toFloat } from '../src/utils/pcm';

// 24 kHz speech on a 48 kHz output must become twice as many samples (same duration), not play twice as fast.
test('upsamples 24 kHz speech to the device rate without changing duration', () => {
  const pcm = Int16Array.from([0, 16384, -16384, 0]);
  const out = toFloat(pcm, 24000, 48000);
  expect(out.length).toBe(8);
  expect(out[0]).toBe(0);
  expect(out[2]).toBeCloseTo(0.5);
  expect(out[1]).toBeCloseTo(0.25); // halfway between 0 and 0.5
});

test('same rate only converts to float', () => {
  expect(Array.from(toFloat(Int16Array.from([-32768, 0]), 24000, 24000))).toEqual([-1, 0]);
});
