import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { createDesignPrompts, type DesignSetting } from './designPrompts.ts';
import { createInterviewerPrompts } from './interviewerPrompts.ts';

const loader = createPromptLoader();
const prompts = createDesignPrompts(loader, createInterviewerPrompts(loader));
const MIN = 60_000;

const FILES: Record<string, string[]> = {
  'interviewer/system-design': ['persona_name', 'persona_description', 'pushback', 'level_name', 'level_summary', 'phases', 'role_context'],
  'interviewer/design-open': ['question', 'phase_name', 'phase_budget'],
  'interviewer/design-answer': ['answer', 'phase', 'board', 'instruction'],
  'interviewer/design-phase': ['phase_name', 'phase_used', 'phase_budget', 'time_left', 'skipped'],
  'interviewer/design-diagram': ['diagram'],
  'interviewer/design-notes': ['notes'],
  'interviewer/design-step': ['next_phase'],
  'interviewer/design-step-over': ['phase_name', 'next_phase'],
  'interviewer/design-step-wrap-up': [],
};

const setting: DesignSetting = {
  personaName: 'Staff engineer',
  personaDescription: 'Digs into trade-offs.',
  pushback: 'medium',
  levelName: 'Staff',
  levelSummary: 'Sets direction for an area.',
  length: { kind: 'minutes', minutes: 45 },
};

const status = { phase: 'estimates' as const, usedMs: 6 * MIN, budgetMs: 5 * MIN, over: true, skipped: [] };

describe('system design prompt files', () => {
  it('load as interviewer prompts declaring exactly the documented variables', async () => {
    for (const [id, variables] of Object.entries(FILES)) {
      const file = await loader.load(id);
      expect(file.job, id).toBe('interviewer');
      expect([...file.variables].sort(), id).toEqual([...variables].sort());
    }
  });
});

describe('createDesignPrompts', () => {
  it('builds the system prompt with the persona, level, the scaled timeboxes and the markers', async () => {
    const system = await prompts.system({ ...setting, length: { kind: 'minutes', minutes: 60 } });
    for (const part of ['Staff engineer', 'Digs into trade-offs.', 'Pushback: medium', 'Staff. Sets direction', 'Requirements 6:40', 'High-level design 13:20', 'Wrap-up 6:40', '[[NEXT_PHASE]]']) expect(system).toContain(part);
  });

  it('adds the role block for a role session', async () => {
    const role = { slug: 'northwind', company: 'Northwind', title: 'Staff engineer', companyLevel: 'L6', themes: [], round: 'System design' };
    expect(await prompts.system({ ...setting, role })).toContain('Company: Northwind');
    expect(await prompts.system(setting)).not.toContain('## The role');
  });

  it('opens with the question and the first phase', async () => {
    const open = await prompts.open('Design a URL shortener.', setting.length);
    expect(open).toContain('Design a URL shortener.');
    expect(open).toContain('Requirements (about 5:00)');
  });

  it('sends the answer, the phase line and the instruction, and the board only when given', async () => {
    const message = await prompts.afterAnswer('We need 100M redirects a day.', { status, timeLeftMs: 30 * MIN, board: {}, step: 'design-over' });
    expect(message).toContain('We need 100M redirects a day.');
    expect(message).toContain('Current phase: Estimates, 6:00 used of its 5:00. Time left in the interview: 30:00. Phases skipped so far: none.');
    expect(message).toContain('Estimates is over its time');
    expect(message).toContain('move on to API');
    expect(message).not.toContain('<diagram>');
    expect(message).not.toContain('<notes>');
  });

  it('includes the changed diagram and notes', async () => {
    const message = await prompts.afterAnswer('A.', { status: { ...status, over: false }, timeLeftMs: null, board: { diagram: 'Components: Client; API server', notes: '- 1.2k/s' }, step: 'design' });
    expect(message).toContain('Components: Client; API server');
    expect(message).toContain('- 1.2k/s');
    expect(message).toContain('Time left in the interview: no time limit');
    expect(message).toContain('suggest moving on\nto API');
  });

  it('names skipped phases, allows the close in Wrap-up and closes when time is up', async () => {
    const wrap = await prompts.afterAnswer('A.', { status: { ...status, phase: 'wrap-up', skipped: ['api', 'data-model'] }, timeLeftMs: MIN, board: {}, step: 'design-wrap-up' });
    expect(wrap).toContain('Phases skipped so far: API, Data model.');
    expect(wrap).toContain('[[END]]');
    expect(await prompts.afterAnswer('A.', { status, timeLeftMs: 0, board: {}, step: 'close' })).toContain('The time for this interview is up.');
  });

  it('renders the whole board for a restarted conversation', async () => {
    expect(await prompts.board({ diagram: 'Components: A' })).toContain('Components: A');
    expect(await prompts.board({})).toBe('');
  });
});
