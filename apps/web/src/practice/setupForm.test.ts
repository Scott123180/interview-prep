import { describe, expect, it } from 'vitest';
import { collections, personas, question, scale, taxonomy } from './fixtures.ts';
import { defaultSetup, feedbackFor, LENGTH_OPTIONS, lengthForType, lengthKey, smallTalkOffered, typeOptions } from './setupForm.ts';

const options = { taxonomy, scale, personas, collections };

describe('typeOptions', () => {
  it('offers each taxonomy category, then the full loop (023)', () => {
    expect(typeOptions(taxonomy).map((t) => [t.id, t.later ?? null])).toEqual([
      ['behavioral', null],
      ['people-management', null],
      ['system-design', null],
      ['coding', null],
      ['open-ended', null],
      ['full-loop', null],
    ]);
    expect(typeOptions(taxonomy)[0]!.description).toBe('STAR stories, values, collaboration');
  });
});

describe('defaultSetup for a full loop', () => {
  it('opens on Full loop at 45 minutes per round from a type=full-loop address (D-381)', () => {
    expect(defaultSetup(options, { type: 'full-loop' })).toMatchObject({ type: 'full-loop', length: { kind: 'minutes', minutes: 45 } });
  });
});

describe('defaultSetup', () => {
  it('starts with the first available type, Senior EM, the hiring manager and its pushback, the whole category, 35 minutes and feedback at the end', () => {
    expect(defaultSetup(options)).toEqual({
      type: 'behavioral',
      level: 'senior_em',
      persona: 'hiring-manager',
      pushback: 'medium',
      source: { kind: 'category' },
      length: { kind: 'minutes', minutes: 35 },
      feedback: 'end',
    });
  });

  it('falls back to the first level and persona when the preferred ones are missing', () => {
    const fewer = { ...options, personas: [personas[0]!], scale: { tracks: { ...scale.tracks, em: { ...scale.tracks.em, levels: [scale.tracks.em.levels[0]!] } } } };
    expect(defaultSetup(fewer)).toMatchObject({ level: 'em', persona: 'bar-raiser', pushback: 'high' });
  });

  it('prefills the type and source from a question to practice', () => {
    expect(defaultSetup(options, { question: question({ id: 'under', category: 'people-management' }) })).toMatchObject({ type: 'people-management', source: { kind: 'question', question: 'under' } });
  });

  it('ignores a coding question without tests, and takes one with tests for a 45-minute round (021)', () => {
    expect(defaultSetup(options, { question: question({ id: 'g', category: 'coding' }) })).toMatchObject({ type: 'behavioral', source: { kind: 'category' } });
    const coding = { function: 'f', signature: null, languages: { python: { signature: 's', starter: 'p' }, typescript: { signature: 's', starter: 't' } }, examples: [], constraints: [], hintCount: 3, hiddenCount: 2 };
    expect(defaultSetup(options, { question: question({ id: 'g', category: 'coding', coding }) })).toMatchObject({ type: 'coding', source: { kind: 'question', question: 'g' }, length: { kind: 'minutes', minutes: 45 } });
  });

  it('takes a whole earlier setup ("Practice again")', () => {
    const earlier = { ...defaultSetup(options), type: 'open-ended', length: { kind: 'questions', count: 1 } as const };
    expect(defaultSetup(options, { setup: earlier })).toEqual(earlier);
  });
});

describe('length options', () => {
  it('lists 1, 3 and 5 questions then 15, 35, 45 and 60 minutes, keyed for radios', () => {
    expect(LENGTH_OPTIONS.map((o) => o.label)).toEqual(['1 question', '3 questions', '5 questions', '15 min', '35 min', '45 min', '60 min']);
    expect(lengthKey({ kind: 'minutes', minutes: 35 })).toBe('minutes-35');
  });
});

describe('system design length (020)', () => {
  it('uses 45 minutes in place of a question count, and keeps a chosen duration', () => {
    expect(lengthForType('system-design', { kind: 'questions', count: 3 })).toEqual({ kind: 'minutes', minutes: 45 });
    expect(lengthForType('system-design', { kind: 'minutes', minutes: 60 })).toEqual({ kind: 'minutes', minutes: 60 });
    expect(lengthForType('behavioral', { kind: 'questions', count: 3 })).toEqual({ kind: 'questions', count: 3 });
  });

  it('starts a system design question at 45 minutes', () => {
    const q = question({ id: 'design-url-shortener', category: 'system-design', subcategory: 'storage' });
    expect(defaultSetup(options, { question: q }).length).toEqual({ kind: 'minutes', minutes: 45 });
  });
});

describe('smallTalkOffered (028)', () => {
  it('offers small talk before conversation interviews only', () => {
    expect(smallTalkOffered('behavioral', undefined)).toBe(true);
    expect(smallTalkOffered('open-ended', undefined)).toBe(true);
    expect(smallTalkOffered('system-design', undefined)).toBe(false);
    expect(smallTalkOffered('coding', undefined)).toBe(false);
  });

  it('in a full loop, follows the first included round', () => {
    expect(smallTalkOffered('full-loop', 'behavioral')).toBe(true);
    expect(smallTalkOffered('full-loop', 'coding')).toBe(false);
    expect(smallTalkOffered('full-loop', null)).toBe(false);
  });
});

describe('feedbackFor (029)', () => {
  it('keeps notes and hints for conversation interviews and goes back to the end otherwise', () => {
    expect(feedbackFor('behavioral', 'hints')).toBe('hints');
    expect(feedbackFor('open-ended', 'after-each')).toBe('after-each');
    expect(feedbackFor('coding', 'hints')).toBe('end');
    expect(feedbackFor('system-design', 'after-each')).toBe('end');
    expect(feedbackFor('full-loop', 'after-each')).toBe('end');
  });
});
