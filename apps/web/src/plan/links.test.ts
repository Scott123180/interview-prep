import { describe, expect, it } from 'vitest';
import { linkLabel, practiceLink, storyLink } from './links.ts';

describe('storyLink (019, D-310)', () => {
  it('opens the item’s story to rehearse it, or the story bank, and nothing for other kinds', () => {
    expect(storyLink({ kind: 'story', story: 'on-call' })).toBe('/story-bank/on-call');
    expect(storyLink({ kind: 'story' })).toBe('/story-bank');
    expect(storyLink({ kind: 'drill' })).toBeNull();
    expect([linkLabel({ kind: 'story', story: 'x' }), linkLabel({ kind: 'story' }), linkLabel({ kind: 'mock' })]).toEqual(['Rehearse', 'Story bank', 'Practice']);
  });
});

const base = { layer: 'foundation', question: null, category: null, round: null };

describe('practiceLink', () => {
  it('opens Practice on the item’s question, or its category', () => {
    expect(practiceLink({ ...base, question: 'behavioral-led-incident', category: 'behavioral' })).toBe('/practice?question=behavioral-led-incident');
    expect(practiceLink({ ...base, category: 'system-design' })).toBe('/practice?type=system-design');
  });

  it('practices for the role of an overlay item, with its round or none', () => {
    expect(practiceLink({ ...base, layer: 'northwind', category: 'behavioral', round: 'Onsite' })).toBe('/practice?role=northwind&round=Onsite&type=behavioral');
    expect(practiceLink({ ...base, layer: 'northwind', question: 'q1', category: 'behavioral' })).toBe('/practice?role=northwind&round=&question=q1');
  });

  it('has no link without a question or category, or for an inactive role', () => {
    expect(practiceLink(base)).toBeNull();
    expect(practiceLink({ ...base, layer: 'northwind', category: 'behavioral' }, false)).toBe('/practice?type=behavioral');
  });
});
