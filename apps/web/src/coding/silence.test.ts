import { describe, expect, it } from 'vitest';
import { SILENT_TAG_AFTER_MS, silenceState } from './silence.ts';

describe('the silence clock (021 FR-014)', () => {
  const at = (now: number, suppressed = false) => silenceState({ lastActivityAt: 1000, now, silenceMs: 60_000, suppressed });

  it('shows the tag after 10 s and is due after the configured silence', () => {
    expect(at(1000 + SILENT_TAG_AFTER_MS - 1)).toEqual({ silentMs: 9999, showTag: false, due: false });
    expect(at(1000 + SILENT_TAG_AFTER_MS)).toMatchObject({ showTag: true, due: false });
    expect(at(61_000)).toMatchObject({ silentMs: 60_000, due: true });
  });

  it('stops while suppressed (tests running, the interviewer replying, paused)', () => {
    expect(at(500_000, true)).toEqual({ silentMs: 0, showTag: false, due: false });
  });
});
