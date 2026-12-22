import { describe, expect, it } from 'vitest';
import { QuestionFrontMatterSchema, PersonaFrontMatterSchema } from './content.ts';
import { FeedbackFrontMatterSchema } from './feedback.ts';
import { BriefFrontMatterSchema, ResearchAnswerSchema, ResearchEventSchema, FindingActionRequestSchema } from './research.ts';
import { RoleFileSchema, TimelineEventSchema } from './roles.ts';

const AI = { provider: 'claude', model: 'claude-opus-5-5', effort: 'medium' };
const brief = {
  company: 'Northwind Robotics',
  title: 'Senior EM',
  generated_at: '2026-11-18T09:30:00.000Z',
  ai: AI,
  dropped: 1,
  sources: [
    { n: 1, url: 'https://northwind.example/blog', title: 'Blog', accessed: '2026-11-18', published: 'Oct 2026' },
    { n: 2, url: 'https://northwind.example/values', title: 'Values', accessed: '2026-11-18' },
  ],
  sections: [{ id: 'products', findings: [{ text: 'Three robot lines.', sources: [1] }] }],
  suggestions: {
    values: { state: 'pending', items: [{ name: 'Safety first', description: 'Stop the line.', sources: [2] }] },
    level: { state: 'dismissed', text: 'M2 is two teams.', sources: [2] },
  },
};

const firstIssue = (input: unknown) => {
  const result = BriefFrontMatterSchema.safeParse(input);
  return result.success ? undefined : { path: result.error.issues[0]!.path.join('.'), message: result.error.issues[0]!.message };
};

describe('BriefFrontMatterSchema', () => {
  it('accepts a brief whose citations all name listed sources', () => {
    expect(BriefFrontMatterSchema.parse(brief).suggestions.values?.state).toBe('pending');
  });

  it('names the field of a citation that is not in the sources list', () => {
    const bad = { ...brief, sections: [{ id: 'products', findings: [{ text: 'x', sources: [7] }] }] };
    expect(firstIssue(bad)).toEqual({ path: 'sections.0.findings.0.sources.0', message: 'Source 7 is not in the sources list.' });
  });

  it('refuses a finding without sources', () => {
    expect(firstIssue({ ...brief, sections: [{ id: 'news', findings: [{ text: 'x', sources: [] }] }] })?.path).toBe('sections.0.findings.0.sources');
  });

  it('refuses a section listed twice', () => {
    const twice = { ...brief, sections: [brief.sections[0], { id: 'products', findings: [] }] };
    expect(firstIssue(twice)?.path).toBe('sections.1.id');
  });

  it('refuses an accessed date that is not a day', () => {
    expect(firstIssue({ ...brief, sources: [{ ...brief.sources[0], accessed: 'last week' }, brief.sources[1]] })?.path).toBe('sources.0.accessed');
  });

  it('refuses a source address that is not http or https', () => {
    expect(firstIssue({ ...brief, sources: [{ ...brief.sources[0], url: 'ftp://x.example' }, brief.sources[1]] })?.path).toBe('sources.0.url');
  });

  it('starts a suggestion without a state as pending', () => {
    const parsed = BriefFrontMatterSchema.parse({ ...brief, suggestions: { process: { text: 'Working session round.', sources: [1] } } });
    expect(parsed.suggestions.process?.state).toBe('pending');
  });
});

describe('ResearchAnswerSchema', () => {
  it('accepts sections, suggestions and null hints', () => {
    const answer = { sections: [{ id: 'news', findings: [] }], values: [], persona: null, questions: [], level_hint: null, process_hint: null };
    expect(ResearchAnswerSchema.parse(answer).sections[0]!.id).toBe('news');
  });

  it('refuses an unknown section id', () => {
    const answer = { sections: [{ id: 'gossip', findings: [] }], values: [], persona: null, questions: [], level_hint: null, process_hint: null };
    expect(ResearchAnswerSchema.safeParse(answer).success).toBe(false);
  });
});

describe('research events and actions', () => {
  it('parses a started event', () => {
    expect(ResearchEventSchema.parse({ type: 'started', startedAt: '2026-12-22T10:00:00.000Z' }).type).toBe('started');
  });

  it('refuses an unknown action', () => {
    expect(FindingActionRequestSchema.safeParse({ action: 'apply' }).success).toBe(false);
  });
});

describe('schemas extended by research', () => {
  const role = { company: 'Northwind', title: 'Senior EM', track: 'em' };

  it('reads accepted company values on a role and caps their sources', () => {
    const values = [{ name: 'Safety first', sources: ['https://northwind.example/values'] }];
    expect(RoleFileSchema.parse({ ...role, values }).values).toEqual(values);
    expect(RoleFileSchema.safeParse({ ...role, values: [{ name: 'X', sources: [] }] }).success).toBe(false);
  });

  it('reads the researched and research timeline events', () => {
    expect(TimelineEventSchema.parse({ at: '2026-12-22T10:00:00.000Z', kind: 'researched', sources: 12, file: '2026-12-22-brief.md' }).kind).toBe('researched');
    const accepted = { at: '2026-12-22T10:00:00.000Z', kind: 'research', action: 'accepted', finding: 'values', text: 'Safety first' };
    expect(TimelineEventSchema.parse(accepted).kind).toBe('research');
  });

  it('reads an unverified question from research with its source address', () => {
    const q = QuestionFrontMatterSchema.parse({ category: 'behavioral', subcategory: 'conflict', source: 'research', verified: false, source_url: 'https://x.example/q' });
    expect([q.source, q.verified, q.source_url]).toEqual(['research', false, 'https://x.example/q']);
    expect(QuestionFrontMatterSchema.safeParse({ category: 'a', subcategory: 'b', source_url: 'not a url' }).success).toBe(false);
  });

  it('reads a research persona tied to a role', () => {
    const p = PersonaFrontMatterSchema.parse({ name: 'Safety HM', kind: 'interviewer', source: 'research', role: 'northwind', sources: ['https://x.example'] });
    expect([p.source, p.role, p.sources]).toEqual(['research', 'northwind', ['https://x.example']]);
  });

  it('keeps the company values a report was graded with', () => {
    const fields = { session: 's', graded: '2026-12-22T10:00:00.000Z', level: { id: 'em', name: 'EM' }, rubric: { id: 'r', name: 'R' }, ai: AI, signal: 'hire', summary: 'Good.', next_steps: ['Do a.', 'Do b.'] };
    const dims = [{ id: 'structure', name: 'Structure', score: 3, comment: '' }];
    const parsed = FeedbackFrontMatterSchema.parse({ ...fields, dimensions: dims, questions: [], values: { company: 'Northwind', names: ['Safety first'] } });
    expect(parsed.values).toEqual({ company: 'Northwind', names: ['Safety first'] });
  });
});
