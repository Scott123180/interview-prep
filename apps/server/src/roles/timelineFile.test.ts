import { describe, expect, it } from 'vitest';
import { eventLine, readTimelineText } from './timelineFile.ts';

const FILE = '/lib/roles/acme-em/timeline.jsonl';
const AT = '2026-12-18T10:00:00.000Z';

describe('readTimelineText', () => {
  it('reads every valid line in order and ignores blank lines', () => {
    const text = `${JSON.stringify({ at: AT, kind: 'created', stage: 'researching' })}\n\n${JSON.stringify({ at: AT, kind: 'note', text: 'Hi' })}\n`;
    expect(readTimelineText(text, FILE)).toEqual({ events: [{ at: AT, kind: 'created', stage: 'researching' }, { at: AT, kind: 'note', text: 'Hi' }], issues: [] });
  });

  it('skips bad JSON and invalid events, naming their line numbers', () => {
    const text = ['{nope', JSON.stringify({ at: AT, kind: 'archived' }), JSON.stringify({ at: AT, kind: 'teleported' })].join('\n');
    const read = readTimelineText(text, FILE);
    expect(read.events).toEqual([{ at: AT, kind: 'archived' }]);
    expect(read.issues.map((i) => [i.file, i.field])).toEqual([[FILE, 'line 1'], [FILE, 'line 3']]);
  });
});

describe('eventLine', () => {
  it('renders one JSON line ending in a newline', () => {
    expect(eventLine({ at: AT, kind: 'stage', from: 'applied', to: 'screening' })).toBe(`{"at":"${AT}","kind":"stage","from":"applied","to":"screening"}\n`);
  });
});
