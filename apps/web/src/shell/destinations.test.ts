import { describe, expect, it } from 'vitest';
import { destinations, findDestination } from './destinations.ts';

describe('destinations', () => {
  it('lists the ten wireframe nav items in order', () => {
    expect(destinations.map((d) => d.label)).toEqual([
      'Today',
      'Roles',
      'Prep plan',
      'Practice',
      'Question bank',
      'Story bank',
      'History',
      'Coach',
      'Inbox',
      'Settings',
    ]);
  });

  it('gives each destination a unique id and a /<id> path', () => {
    const ids = destinations.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of destinations) expect(d.path).toBe(`/${d.id}`);
  });

  it('places only Settings at the bottom', () => {
    expect(destinations.filter((d) => d.bottom).map((d) => d.id)).toEqual(['settings']);
  });

  it('names the milestone each placeholder arrives in', () => {
    const milestones = Object.fromEntries(destinations.map((d) => [d.id, d.milestone]));
    expect(milestones).toEqual({
      today: 'M4',
      roles: 'M3',
      plan: 'M4',
      practice: null,
      'question-bank': null,
      'story-bank': 'M6',
      history: null,
      coach: 'M4',
      inbox: 'M3',
      settings: null,
    });
  });

  it('gives every destination a one-sentence purpose', () => {
    for (const d of destinations) expect(d.purpose).toMatch(/^[A-Z].+\.$/);
  });
});

describe('findDestination', () => {
  it('matches a destination by its own path', () => {
    expect(findDestination('/history')?.id).toBe('history');
  });

  it('matches sub-screens nested under a destination path', () => {
    expect(findDestination('/question-bank/import')?.id).toBe('question-bank');
  });

  it('matches sub-screens listed in covers', () => {
    expect(findDestination('/offers')?.id).toBe('roles');
    expect(findDestination('/feedback/abc')?.id).toBe('practice');
  });

  it('does not match a path that only shares a prefix', () => {
    expect(findDestination('/historyx')).toBeUndefined();
  });

  it('returns undefined for unknown paths', () => {
    expect(findDestination('/nowhere')).toBeUndefined();
  });
});
