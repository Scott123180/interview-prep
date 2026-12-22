import { describe, expect, it } from 'vitest';
import { checkStoryPoints, storyText } from './storyPoints.ts';

const story = { slug: 'on-call', title: 'On-call turnaround', points: [{ number: 1, label: 'Situation' as const, text: 'Six-person team.' }, { number: 2, label: 'Metric' as const, text: '0 missed pages' }] };

describe('storyText', () => {
  it('lists the numbered key points under a Story rehearsal heading', () => {
    const text = storyText(story);
    expect(text).toContain('# Story rehearsal');
    expect(text).toContain('"On-call turnaround"');
    expect(text).toContain('1. Situation: Six-person team.');
    expect(text).toContain('2. Metric: 0 missed pages');
  });

  it('is empty for other sessions', () => {
    expect(storyText(undefined)).toBe('');
  });
});

describe('checkStoryPoints', () => {
  it('maps judged points, drops unknown numbers and marks the rest not judged', () => {
    const checked = checkStoryPoints(story, [{ number: 2, landed: false, note: 'Say the number.' }, { number: 7, landed: true, note: 'x' }]);
    expect(checked).toEqual({
      slug: 'on-call', title: 'On-call turnaround',
      points: [{ label: 'Situation', text: 'Six-person team.', landed: null, note: 'not judged' }, { label: 'Metric', text: '0 missed pages', landed: false, note: 'Say the number.' }],
    });
  });

  it('marks every point not judged without an answer', () => {
    expect(checkStoryPoints(story, undefined).points.every((p) => p.landed === null)).toBe(true);
  });
});
