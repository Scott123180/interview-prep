import type { TranscriptEntry } from '@interview-prep/shared';

/** The STAR answer-shape tracker: fixed cue phrases, no AI (research R7, D-077, FR-018). */
export interface AnswerShape {
  situation: boolean;
  task: boolean;
  action: boolean;
  result: boolean;
}

export const STAR_CUES: Readonly<Record<keyof AnswerShape, readonly string[]>> = {
  situation: ['situation', 'at the time', 'context', 'background', 'we were', 'back when', 'the team was'],
  task: ['my goal', 'my task', 'i needed to', 'i had to', 'responsible for', 'my job was', 'the goal was', 'objective'],
  action: ['i decided', 'i started', 'i set up', 'i met', 'i proposed', 'i worked', 'i led', 'i built', 'i talked', 'i asked', 'so i', 'first i', 'then i'],
  result: ['as a result', 'in the end', 'the result', 'outcome', 'we shipped', 'we reduced', 'we increased', '%', 'percent', 'learned', 'ended up'],
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERNS = Object.fromEntries(
  Object.entries(STAR_CUES).map(([part, cues]) => [part, new RegExp(cues.map((c) => (/^\w/.test(c) ? `\\b${escape(c)}` : escape(c))).join('|'), 'i')]),
) as Record<keyof AnswerShape, RegExp>;

export function answerShape(text: string): AnswerShape {
  return {
    situation: PATTERNS.situation.test(text),
    task: PATTERNS.task.test(text),
    action: PATTERNS.action.test(text),
    result: PATTERNS.result.test(text),
  };
}

export const wordCount = (text: string) => text.match(/\S+/g)?.length ?? 0;

/** The question of the nth answer (from 1) and whether it answered a follow-up (026). */
export function answerContext(transcript: readonly TranscriptEntry[], n: number): { question: number | null; followUp: boolean } {
  let seen = 0;
  for (let i = 0; i < transcript.length; i += 1) {
    const entry = transcript[i]!;
    if (entry.speaker !== 'you' || ++seen !== n) continue;
    return { question: entry.question, followUp: transcript[i - 1]?.kind === 'follow-up' };
  }
  return { question: null, followUp: false };
}
