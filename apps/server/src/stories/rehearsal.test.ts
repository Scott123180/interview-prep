import type { Persona, Question, Scale } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { rehearsalSetup } from './rehearsal.ts';
import { makeStory } from './testing.ts';

const q = (id: string, category: string, subcategory: string) => ({ id, category, subcategory }) as Question;
const persona = (id: string, extra: Partial<Persona> = {}) => ({ id, name: id, kind: 'interviewer', pushback: 'high', description: '', ...extra }) as Persona;
const scale = {
  tracks: {
    em: { name: 'EM', levels: [{ id: 'em', name: 'EM', summary: '' }, { id: 'senior_em', name: 'Senior EM', summary: '' }, { id: 'director', name: 'Director', summary: '' }] },
    ic: { name: 'IC', levels: [{ id: 'senior', name: 'Senior', summary: '' }, { id: 'staff', name: 'Staff', summary: '' }] },
  },
} as unknown as Scale;
const content = {
  questions: [q('perf-b', 'people-management', 'performance'), q('perf-a', 'people-management', 'performance'), q('conflict-a', 'behavioral', 'conflict'), q('lead-a', 'behavioral', 'leadership'), q('cache', 'system-design', 'performance')],
  personas: [persona('bar-raiser'), persona('hiring-manager', { pushback: 'medium' })],
  scale,
};

describe('rehearsalSetup', () => {
  it('asks a question of the first competency that has one, never practiced first, then by id', () => {
    const result = rehearsalSetup(makeStory({ competencies: ['mentoring-x', 'performance', 'conflict'] }), content, new Set(['perf-a']))!;
    expect(result).toMatchObject({ fallback: false, competency: 'performance' });
    expect(result.setup).toEqual({
      type: 'people-management', level: 'senior_em', persona: 'hiring-manager', pushback: 'medium', source: { kind: 'question', question: 'perf-b' },
      length: { kind: 'questions', count: 1 }, feedback: 'end', story: { slug: 'on-call' },
    });
  });

  it('never asks a type without a live screen and falls back to a behavioral question', () => {
    const result = rehearsalSetup(makeStory({ competencies: ['customer-obsession'] }), { ...content, questions: content.questions.filter((x) => x.id !== 'perf-a' && x.id !== 'perf-b') }, new Set())!;
    expect(result).toMatchObject({ fallback: true, competency: 'customer-obsession' });
    expect(result.setup.source).toEqual({ kind: 'question', question: 'conflict-a' });
  });

  it('uses the senior level of a single track, Practice default otherwise, and the first general persona without a hiring manager', () => {
    expect(rehearsalSetup(makeStory({ tracks: ['ic'] }), content, new Set())!.setup.level).toBe('senior');
    expect(rehearsalSetup(makeStory({ tracks: [] }), content, new Set())!.setup.level).toBe('senior_em');
    const noManager = { ...content, personas: [persona('research-one', { role: 'acme' }), persona('bar-raiser')] };
    expect(rehearsalSetup(makeStory(), noManager, new Set())!.setup).toMatchObject({ persona: 'bar-raiser', pushback: 'high' });
  });

  it('passes the answer mode and voice through', () => {
    expect(rehearsalSetup(makeStory(), content, new Set(), { answerBy: 'push-to-talk', interviewerVoice: true })!.setup).toMatchObject({ answerBy: 'push-to-talk', interviewerVoice: true });
  });

  it('answers null without any behavioral or people-management question', () => {
    expect(rehearsalSetup(makeStory(), { ...content, questions: [q('cache', 'system-design', 'performance')] }, new Set())).toBeNull();
  });
});
