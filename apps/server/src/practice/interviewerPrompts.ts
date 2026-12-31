import { MAX_FOLLOW_UPS, type TranscriptEntry } from '@interview-prep/shared';
import { PromptError, type PromptLoader } from '../ai/index.ts';
import type { RoleContext } from './roleContext.ts';
import type { SmallTalkStep, Step } from './steps.ts';

/** Interviewer behavior lives in prompts/interviewer/ (FR-015, contracts/files.md). */
export const SYSTEM_PROMPT_ID = 'interviewer/system';
const ROLE_PROMPT_ID = 'interviewer/role-context';
const STORY_PROMPT_ID = 'interviewer/story-context';

/** The story a session rehearses (019): only its title and competency names reach the interviewer. */
export interface StoryContext {
  title: string;
  competencies: string[];
}

export interface InterviewSetting {
  personaName: string;
  personaDescription: string;
  pushback: string;
  typeId: string;
  typeName: string;
  levelName: string;
  levelSummary: string;
  questionCount: number;
  /** The role the session is for (011); absent for general practice. */
  role?: RoleContext | undefined;
  /** The story the session rehearses (019); absent otherwise. */
  story?: StoryContext | undefined;
  /** The session opens with small talk, in the persona's style when it has one (028); absent otherwise. */
  smallTalk?: { style: string | undefined } | undefined;
}

export interface PromptQuestion {
  text: string;
  followUps: readonly string[];
}

export interface AfterAnswer {
  step: Exclude<Step, 'open'>;
  followUpsLeft: number;
  current: PromptQuestion;
  next?: PromptQuestion | undefined;
  nextNumber?: number | undefined;
  timeUp?: boolean | undefined;
}

const bullets = (items: readonly string[]) => (items.length ? items.map((f) => `- ${f}`).join('\n') : '(none)');

/** The transcript as plain lines, for a restarted conversation (research R4). */
export function plainTranscript(entries: readonly TranscriptEntry[]): string {
  return entries.map((e) => `${e.speaker === 'you' ? 'Candidate' : 'Interviewer'}: ${e.text}`).join('\n\n');
}

export function createInterviewerPrompts(loader: PromptLoader) {
  async function guidance(typeId: string): Promise<string> {
    try {
      return await loader.render(`interviewer/types/${typeId}`);
    } catch (error) {
      if (error instanceof PromptError && error.field === '(file)') return loader.render('interviewer/types/default');
      throw error;
    }
  }

  /** The role block (prompts/interviewer/role-context.md, D-161); empty for general practice. */
  function roleContext(role: RoleContext | undefined, levelName: string): Promise<string> {
    if (!role) return Promise.resolve('');
    const themes = role.themes.length ? role.themes.map((t) => `- ${t.name} (${t.keywords.join(', ')})`).join('\n') : '(no confirmed themes)';
    return loader.render(ROLE_PROMPT_ID, {
      company: role.company,
      title: role.title,
      company_level: role.companyLevel ?? 'not given',
      level_name: levelName,
      themes,
      round: role.round ?? 'not specified',
    });
  }

  /** The story rehearsal block (prompts/interviewer/story-context.md); empty for other sessions. */
  function storyContext(s: InterviewSetting): Promise<string> {
    if (!s.story) return Promise.resolve('');
    return loader.render(STORY_PROMPT_ID, { title: s.story.title, competencies: s.story.competencies.join(', ') || 'not tagged' });
  }

  /** The small-talk block (prompts/interviewer/small-talk-context.md, 028); empty without small talk. */
  function smallTalkContext(s: InterviewSetting): Promise<string> {
    if (!s.smallTalk) return Promise.resolve('');
    return loader.render('interviewer/small-talk-context', { style: s.smallTalk.style ?? 'in the manner of the persona described above.' });
  }

  async function system(s: InterviewSetting): Promise<string> {
    return loader.render(SYSTEM_PROMPT_ID, {
      persona_name: s.personaName,
      persona_description: s.personaDescription,
      pushback: s.pushback,
      type_name: s.typeName,
      type_guidance: await guidance(s.typeId),
      level_name: s.levelName,
      level_summary: s.levelSummary,
      question_count: String(s.questionCount),
      max_follow_ups: String(MAX_FOLLOW_UPS),
      role_context: await roleContext(s.role, s.levelName),
      story_context: await storyContext(s),
      small_talk: await smallTalkContext(s),
    });
  }

  function instruction(a: AfterAnswer): Promise<string> {
    const followUps = { follow_ups_left: String(a.followUpsLeft), suggested_follow_ups: bullets(a.current.followUps) };
    const next = { question_number: String(a.nextNumber ?? ''), question: a.next?.text ?? '' };
    if (a.step === 'follow-up-or-next') return loader.render('interviewer/step-follow-up-or-next', { ...followUps, ...next });
    if (a.step === 'next') return loader.render('interviewer/step-next', next);
    if (a.step === 'follow-up-or-close') return loader.render('interviewer/step-follow-up-or-close', followUps);
    const reason = a.timeUp ? 'the time for this interview is up.' : 'the last question is done.';
    return loader.render('interviewer/step-close', { reason: `${reason[0]!.toUpperCase()}${reason.slice(1)}` });
  }

  return {
    system,
    roleContext,
    open: (question: PromptQuestion) => loader.render('interviewer/open', { question_number: '1', question: question.text }),
    afterAnswer: async (answer: string, a: AfterAnswer) => loader.render('interviewer/answer', { answer, instruction: await instruction(a) }),
    smallTalkOpen: () => loader.render('interviewer/small-talk-open'),
    /** After a small-talk reply: chat once more or ask question 1, or ask question 1 (028). */
    afterSmallTalk: async (answer: string, a: { step: Exclude<SmallTalkStep, 'small-talk-open'>; question: PromptQuestion }) =>
      loader.render('interviewer/answer', { answer, instruction: await loader.render(`interviewer/step-${a.step}`, { question_number: '1', question: a.question.text }) }),
    resume: (transcript: string, message: string) => loader.render('interviewer/resume', { transcript, message }),
  };
}

export type InterviewerPrompts = ReturnType<typeof createInterviewerPrompts>;
