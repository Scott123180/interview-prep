import { describe, expect, it } from 'vitest';
import { createMarkerFilter } from './markers.ts';

function run(pieces: string[]) {
  const filter = createMarkerFilter();
  const out = pieces.map((p) => filter.push(p));
  out.push(filter.end());
  return { text: out.join(''), shown: out, marker: filter.marker() };
}

describe('createMarkerFilter', () => {
  it('strips a marker that arrives in one piece, with the space after it', () => {
    expect(run(['[[FOLLOW_UP]] ', 'What ', 'happened?'])).toMatchObject({ text: 'What happened?', marker: 'FOLLOW_UP' });
  });

  it('strips a marker split over several pieces', () => {
    expect(run(['  [', '[NE', 'XT', ']]', '  ', 'Thanks. Next…'])).toMatchObject({ text: 'Thanks. Next…', marker: 'NEXT' });
  });

  it('passes text without a marker through as soon as it cannot be one', () => {
    const result = run(['Hello ', 'there.']);
    expect(result).toMatchObject({ text: 'Hello there.', marker: undefined });
    expect(result.shown[0]).toBe('Hello ');
  });

  it('gives up waiting after 16 characters without a closing bracket', () => {
    const result = run(['[[a very long thing without end', ' more']);
    expect(result.shown[0]).toBe('[[a very long thing without end');
    expect(result.marker).toBeUndefined();
  });

  it('keeps an unknown bracketed word as text', () => {
    expect(run(['[[WHAT]] hi'])).toMatchObject({ text: '[[WHAT]] hi', marker: undefined });
  });

  it('shows held-back text when the reply ends early', () => {
    expect(run(['[['])).toMatchObject({ text: '[[', marker: undefined });
  });
});

describe('the system design marker (020)', () => {
  it('strips [[NEXT_PHASE]] and reports it', () => {
    expect(run(['[[NEXT_', 'PHASE]] Shall we ', 'move on?'])).toMatchObject({ text: 'Shall we move on?', marker: 'NEXT_PHASE' });
  });
});

describe('the small talk marker (028)', () => {
  it('strips [[SMALL_TALK]] and reports it', () => {
    expect(run(['[[SMALL_', 'TALK]] Oh nice, ', 'me too.'])).toMatchObject({ text: 'Oh nice, me too.', marker: 'SMALL_TALK' });
  });
});
