import { describe, expect, it } from 'vitest';
import { voiceChoices } from './availability.ts';

const unavailableOf = (available: boolean | undefined) => voiceChoices(available).map((c) => [c.value, c.unavailable]);

describe('voiceChoices', () => {
  it('marks the voice choices Checking… while speech to text is being checked', () => {
    expect(unavailableOf(undefined)).toEqual([['push-to-talk', 'Checking…'], ['hands-free', 'Checking…'], ['typing', undefined]]);
  });

  it('marks the voice choices Unavailable when speech to text cannot be used', () => {
    expect(unavailableOf(false)).toEqual([['push-to-talk', 'Unavailable'], ['hands-free', 'Unavailable'], ['typing', undefined]]);
  });

  it('offers every choice when speech to text is ready', () => {
    expect(unavailableOf(true)).toEqual([['push-to-talk', undefined], ['hands-free', undefined], ['typing', undefined]]);
  });
});
