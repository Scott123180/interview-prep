import { describe, expect, it } from 'vitest';
import { createPromptLoader } from '../ai/index.ts';
import { createInterviewerPrompts, type InterviewSetting, plainTranscript } from './interviewerPrompts.ts';

const loader = createPromptLoader();
const prompts = createInterviewerPrompts(loader);

const FILES: Record<string, string[]> = {
  'interviewer/system': ['persona_name', 'persona_description', 'pushback', 'type_name', 'type_guidance', 'level_name', 'level_summary', 'question_count', 'max_follow_ups', 'role_context', 'story_context', 'small_talk'],
  'interviewer/small-talk-context': ['style'],
  'interviewer/small-talk-open': [],
  'interviewer/step-small-talk': ['question_number', 'question'],
  'interviewer/step-small-talk-end': ['question_number', 'question'],
  'interviewer/story-context': ['title', 'competencies'],
  'interviewer/role-context': ['company', 'title', 'company_level', 'level_name', 'themes', 'round'],
  'interviewer/open': ['question_number', 'question'],
  'interviewer/answer': ['answer', 'instruction'],
  'interviewer/step-follow-up-or-next': ['follow_ups_left', 'suggested_follow_ups', 'question_number', 'question'],
  'interviewer/step-next': ['question_number', 'question'],
  'interviewer/step-follow-up-or-close': ['follow_ups_left', 'suggested_follow_ups'],
  'interviewer/step-close': ['reason'],
  'interviewer/resume': ['transcript', 'message'],
  'interviewer/types/default': [],
  'interviewer/types/behavioral': [],
  'interviewer/types/people-management': [],
  'interviewer/types/open-ended': [],
};

const setting: InterviewSetting = {
  personaName: 'Bar raiser',
  personaDescription: 'Probes every claim.',
  pushback: 'high',
  typeId: 'behavioral',
  typeName: 'Behavioral',
  levelName: 'Senior EM',
  levelSummary: 'Runs several teams.',
  questionCount: 3,
};

const q1 = { text: 'Tell me about a disagreement.', followUps: ['Who was right?', 'What did you learn?'] };
const q2 = { text: 'Tell me about a failure.', followUps: [] };

describe('interviewer prompt files', () => {
  it('load with the 005 loader, as interviewer prompts, declaring exactly the documented variables', async () => {
    for (const [id, variables] of Object.entries(FILES)) {
      const file = await loader.load(id);
      expect(file.job, id).toBe('interviewer');
      expect([...file.variables].sort(), id).toEqual([...variables].sort());
    }
  });
});

describe('small talk prompts (028)', () => {
  it('adds the small-talk block with the persona style only when the session opens with small talk', async () => {
    expect(await prompts.system(setting)).not.toContain('[[SMALL_TALK]]');
    const system = await prompts.system({ ...setting, smallTalk: { style: 'Polite and short.' } });
    expect(system).toContain('Your style: Polite and short.');
    expect(system).toContain('[[SMALL_TALK]]');
  });

  it('falls back to the persona description when the persona has no small-talk style', async () => {
    const system = await prompts.system({ ...setting, smallTalk: { style: undefined } });
    expect(system).toContain('Your style: in the manner of the persona described above.');
  });

  it('opens with small talk and no question, then offers chatting or question 1, then requires question 1', async () => {
    expect(await prompts.smallTalkOpen()).toContain('Do not ask any interview\nquestion yet');
    const chat = await prompts.afterSmallTalk('Good, thanks!', { step: 'small-talk', question: q1 });
    expect(chat).toContain('Good, thanks!');
    expect(chat).toContain('[[SMALL_TALK]]');
    expect(chat).toContain('ask question 1');
    expect(chat).toContain(q1.text);
    const end = await prompts.afterSmallTalk('Yes, ready.', { step: 'small-talk-end', question: q1 });
    expect(end).toContain('the small talk is over');
    expect(end).not.toContain('[[SMALL_TALK]]');
    expect(end).toContain(q1.text);
  });
});

describe('createInterviewerPrompts', () => {
  it('builds the system prompt from the persona, pushback, type guidance, level and plan', async () => {
    const system = await prompts.system(setting);
    for (const part of ['Bar raiser', 'Probes every claim.', 'Pushback: high', 'Behavioral interview', 'specific story', 'Senior EM', 'Runs several teams.', '3 planned', 'at most 2 follow-ups', '[[FOLLOW_UP]]']) {
      expect(system).toContain(part);
    }
  });

  it('adds the story rehearsal block only for a story session (019)', async () => {
    expect(await prompts.system(setting)).not.toContain('rehearsing a prepared story');
    const system = await prompts.system({ ...setting, story: { title: 'On-call turnaround', competencies: ['Performance', 'Growth & mentoring'] } });
    expect(system).toContain('"On-call turnaround", which shows: Performance, Growth & mentoring');
    expect(system).toContain('under two minutes');
  });

  it('uses the default guidance for a type without its own file', async () => {
    expect(await prompts.system({ ...setting, typeId: 'leadership-strategy', typeName: 'Leadership' })).toContain('listen for concrete examples');
  });

  it('opens with the first question', async () => {
    const open = await prompts.open(q1);
    expect(open).toContain('question\n1');
    expect(open).toContain(q1.text);
  });

  it('sends the answer with the step instruction: follow-up hints and the next question', async () => {
    const message = await prompts.afterAnswer('My answer.', { step: 'follow-up-or-next', followUpsLeft: 2, current: q1, next: q2, nextNumber: 2 });
    for (const part of ['My answer.', '[[FOLLOW_UP]]', '2 follow-up(s) left', '- Who was right?', '[[NEXT]]', 'question\n2', q2.text]) expect(message).toContain(part);
  });

  it('closes with the reason when time is up or the last question is done', async () => {
    expect(await prompts.afterAnswer('A.', { step: 'close', followUpsLeft: 0, current: q1, timeUp: true })).toContain('time for this interview is up');
    expect(await prompts.afterAnswer('A.', { step: 'close', followUpsLeft: 0, current: q1 })).toContain('last question is done');
    expect(await prompts.afterAnswer('A.', { step: 'follow-up-or-close', followUpsLeft: 1, current: q2 })).toContain('(none)');
  });

  it('resumes a restarted conversation with the transcript and the pending message', async () => {
    const transcript = plainTranscript([
      { speaker: 'interviewer', kind: 'question', question: 1, text: 'Q?' },
      { speaker: 'you', kind: 'answer', question: 1, text: 'A.' },
    ]);
    expect(transcript).toBe('Interviewer: Q?\n\nCandidate: A.');
    const message = await prompts.resume(transcript, 'PENDING');
    expect(message).toContain('Interviewer: Q?');
    expect(message).toContain('PENDING');
  });
});

describe('role context (011)', () => {
  const role = { slug: 'northwind', company: 'Northwind', title: 'Senior EM', companyLevel: 'M2', round: 'Onsite', themes: [{ name: 'Incidents', keywords: ['incident', 'on-call'], quote: null, setBy: 'you' as const }] };

  it('adds the role block with company, title, both levels, themes and round', async () => {
    const system = await prompts.system({ ...setting, role });
    for (const part of ['## The role', 'Company: Northwind', 'Job title: Senior EM', "The company's level name: M2", "Level on the app's scale: Senior EM", 'Round: Onsite', '- Incidents (incident, on-call)']) expect(system).toContain(part);
  });

  it('says what is not known and leaves the block out for general practice', async () => {
    const system = await prompts.system({ ...setting, role: { ...role, companyLevel: null, round: undefined, themes: [] } });
    for (const part of ["The company's level name: not given", 'Round: not specified', '(no confirmed themes)']) expect(system).toContain(part);
    expect(await prompts.system(setting)).not.toContain('## The role');
  });
});
