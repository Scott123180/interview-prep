import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { type GradingContext } from './context.ts';
import { createGraderPrompts, questionsText, rubricText } from './graderPrompts.ts';
import { ANSWER_1, rubric, sessionView } from './testing.ts';

const level = { id: 'senior_em', name: 'Senior EM', summary: 'Runs several teams.', track: 'em' as const };

function context(): GradingContext {
  const view = sessionView();
  const entries = view.transcript.filter((e) => e.question === 1);
  return {
    view,
    level,
    rubric: rubric(),
    blocked: null,
    answered: [{ number: 1, id: 'people-underperformer', title: 'Managing an underperformer', signals: ['Diagnosed first'], rubric: undefined, entries, answers: [ANSWER_1] }],
  };
}

describe('rubricText', () => {
  it("lists each dimension with its id, description, the target level's expectation and its signals", () => {
    const text = rubricText(rubric(), level);

    expect(text).toContain('## structure: Structure (STAR)');
    expect(text).toContain('Expected at Senior EM: Crisp STAR across teams.');
    expect(text).toContain('- Ends with a result');
    expect(text).toContain('## specifics: Specifics and metrics');
    expect(text).toContain("Expected at Senior EM: no level-specific expectation; hold the answer to the level's bar above.");
  });
});

describe('questionsText', () => {
  it('lists each answered question with its signals and labeled transcript', () => {
    const text = questionsText(context().answered);

    expect(text).toContain('## Question 1 · Managing an underperformer');
    expect(text).toContain('- Diagnosed first');
    expect(text).toContain('Interviewer: Tell me about an underperformer.');
    expect(text).toContain('Interviewer (follow-up): What changed?');
    expect(text).toContain(`Candidate: ${ANSWER_1}`);
  });
});

describe('createGraderPrompts', () => {
  it('renders the real prompt files with the session, never the scratchpad', async () => {
    const prompts = createGraderPrompts(createPromptLoader());

    const system = await prompts.system();
    const request = await prompts.request(context());

    expect(system).toContain('word for word');
    expect(request).toContain('Interview type: Behavioral');
    expect(request).toContain('Target level: Senior EM. Runs several teams.');
    expect(request).toContain('Interviewer persona: Hiring manager');
    expect(request).toContain('## structure: Structure (STAR)');
    expect(request).toContain('## Question 1 · Managing an underperformer');
    expect(request).not.toContain('secret scratchpad notes');
  });
});
