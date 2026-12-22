import { describe, expect, it } from 'vitest';
import { createSilenceDetector } from './silence.ts';

/** Feed levels every 100 ms from time 0; returns the first time the detector says "end", or null. */
function feed(levels: number[]): number | null {
  const detector = createSilenceDetector();
  for (let i = 0; i < levels.length; i += 1) if (detector.push(levels[i]!, i * 100) === 'end') return i * 100;
  return null;
}

const repeat = (level: number, count: number) => Array<number>(count).fill(level);

describe('silence detector (hands-free)', () => {
  it('ends after 3 s of quiet once speech was heard', () => {
    const levels = [...repeat(0.005, 5), ...repeat(0.2, 10), ...repeat(0.005, 31)];
    expect(feed(levels)).toBe(4500);
  });

  it('never ends before any speech', () => {
    expect(feed(repeat(0.005, 100))).toBeNull();
  });

  it('measures the background over the first half second, so steady noise is not speech', () => {
    const noisy = [...repeat(0.05, 5), ...repeat(0.06, 60)];
    expect(feed(noisy)).toBeNull();
  });

  it('needs at least the minimum level to count as speech in a silent room', () => {
    const levels = [...repeat(0, 5), ...repeat(0.015, 10), ...repeat(0, 40)];
    expect(feed(levels)).toBeNull();
  });

  it('a short pause inside the answer does not end it', () => {
    const levels = [...repeat(0.005, 5), ...repeat(0.2, 5), ...repeat(0.005, 20), ...repeat(0.2, 5), ...repeat(0.005, 10)];
    expect(feed(levels)).toBeNull();
  });
});
