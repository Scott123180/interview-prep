import { MAX_FOLLOW_UPS } from '@interview-prep/shared';

/** What the interviewer may do in its next turn (research R3, D-075). */
export type Step = 'open' | 'follow-up-or-next' | 'next' | 'follow-up-or-close' | 'close';
export type Marker = 'FOLLOW_UP' | 'NEXT' | 'END';
export type InterviewerTurnKind = 'question' | 'follow-up' | 'closing';

export interface Progress {
  /** Questions asked so far (the current one included). */
  asked: number;
  planned: number;
  /** Follow-ups asked on the current question. */
  followUps: number;
  timeUp: boolean;
}

/** The step after an answer: at most MAX_FOLLOW_UPS follow-ups, then the next question or the closing. */
export function nextStep({ asked, planned, followUps, timeUp }: Progress): Step {
  if (timeUp) return 'close';
  const more = asked < planned;
  if (followUps < MAX_FOLLOW_UPS) return more ? 'follow-up-or-next' : 'follow-up-or-close';
  return more ? 'next' : 'close';
}

const MAY_FOLLOW_UP: ReadonlySet<Step> = new Set(['follow-up-or-next', 'follow-up-or-close']);

/** The kind of the interviewer's turn: its marker when the step allows it, else the step's progress. */
export function turnKind(step: Step, marker: Marker | undefined): InterviewerTurnKind {
  if (marker === 'FOLLOW_UP' && MAY_FOLLOW_UP.has(step)) return 'follow-up';
  if (step === 'follow-up-or-close' || step === 'close') return 'closing';
  return 'question';
}
