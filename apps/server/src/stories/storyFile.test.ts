import { describe, expect, it } from 'vitest';
import { readStoryText, renderStoryFile } from './storyFile.ts';

const FILE = '/lib/stories/on-call.md';
const TEXT = `---
title: On-call turnaround
competencies: [performance]
tracks: [em]
metrics: [0 missed pages]
strength: 4
last_rehearsed: 2026-12-20
source: feedback
source_ref: 2026-12-09-behavioral
color: blue
---
## Situation

Team of six.

## Result

Zero missed pages.
`;

describe('readStoryText', () => {
  it('reads front matter and the four parts', () => {
    const read = readStoryText(TEXT, FILE, 'on-call');
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.story).toMatchObject({ slug: 'on-call', title: 'On-call turnaround', situation: 'Team of six.', task: '', result: 'Zero missed pages.', strength: 4, lastRehearsed: '2026-12-20', source: 'feedback', sourceRef: '2026-12-09-behavioral', draft: false, file: FILE });
    expect(read.extra).toEqual({ color: 'blue' });
  });

  it('names the file and the field of an invalid value', () => {
    const read = readStoryText(TEXT.replace('strength: 4', 'strength: 9'), FILE, 'on-call');
    expect(read).toEqual({ ok: false, issue: { file: FILE, field: 'strength', message: 'Use 1 to 5.' } });
  });

  it('reports a file without front matter or title', () => {
    expect(readStoryText('Just text', FILE, 'x')).toMatchObject({ ok: false, issue: { field: '(file)' } });
    expect(readStoryText('---\ntracks: [em]\n---\n', FILE, 'x')).toMatchObject({ ok: false, issue: { field: 'title', message: 'Required.' } });
  });
});

describe('renderStoryFile', () => {
  it('writes the fields in a fixed order, keeps extra keys and the four sections, and reads back', () => {
    const read = readStoryText(TEXT, FILE, 'on-call');
    if (!read.ok) throw new Error('fixture');
    const text = renderStoryFile({ ...read.story, draft: true }, read.extra);
    expect(text.indexOf('title:')).toBeLessThan(text.indexOf('competencies:'));
    expect(text).toContain('color: blue');
    expect(text).toContain('draft: true');
    expect(text).toContain('## Task');
    const again = readStoryText(text, FILE, 'on-call');
    expect(again.ok && again.story).toMatchObject({ ...read.story, draft: true });
  });

  it('leaves out empty optional fields', () => {
    const read = readStoryText('---\ntitle: T\n---\n## Action\nDid it.\n', FILE, 't');
    if (!read.ok) throw new Error('fixture');
    const text = renderStoryFile(read.story, {});
    expect(text).not.toMatch(/strength|last_rehearsed|draft|source_ref|metrics/);
  });
});
