import { type DesignPhaseId, MAX_FOLLOW_UPS, SMALL_TALK_MAX_REPLIES } from '@interview-prep/shared';

/** The small-talk steps before question 1 (028, research R3). */
export type SmallTalkStep = 'small-talk-open' | 'small-talk' | 'small-talk-end';
/** What the interviewer may do in its next turn (research R3, D-075). */
export type Step = 'open' | 'follow-up-or-next' | 'next' | 'follow-up-or-close' | 'close' | SmallTalkStep;
export type Marker = 'FOLLOW_UP' | 'NEXT' | 'END' | 'NEXT_PHASE' | 'SMALL_TALK';
export type InterviewerTurnKind = 'question' | 'follow-up' | 'closing' | 'small-talk';

/** The step after the candidate's nth small-talk reply: chat once more or move on, then move on (028). */
export function smallTalkStep(replies: number): Exclude<SmallTalkStep, 'small-talk-open'> {
  return replies < SMALL_TALK_MAX_REPLIES ? 'small-talk' : 'small-talk-end';
}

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
  // Small talk (028): a reply that does not move on is more small talk; the last step always moves on.
  if (step === 'small-talk-open') return 'small-talk';
  if (step === 'small-talk') return marker === 'NEXT' ? 'question' : 'small-talk';
  if (step === 'small-talk-end') return 'question';
  if (marker === 'FOLLOW_UP' && MAY_FOLLOW_UP.has(step)) return 'follow-up';
  if (step === 'follow-up-or-close' || step === 'close') return 'closing';
  return 'question';
}

/** What the interviewer may do after an answer in a system design round (research R4). */
export type DesignStep = 'design' | 'design-over' | 'design-wrap-up' | 'close';

export function designStep({ timeUp, phase, over }: { timeUp: boolean; phase: DesignPhaseId; over: boolean }): DesignStep {
  if (timeUp) return 'close';
  if (phase === 'wrap-up') return 'design-wrap-up';
  return over ? 'design-over' : 'design';
}

/** One question per round: after the opening every reply is a follow-up, until the close or an end in Wrap-up. */
export function designTurnKind(step: DesignStep | 'open', marker: Marker | undefined): InterviewerTurnKind {
  if (step === 'open') return 'question';
  if (step === 'close' || (step === 'design-wrap-up' && marker === 'END')) return 'closing';
  return 'follow-up';
}

/** What the interviewer may do after an answer in a coding round (021): the design steps' shape. */
export type CodingStep = 'coding' | 'coding-over' | 'coding-wrap-up' | 'close';

export function codingStep({ timeUp, phase, over }: { timeUp: boolean; phase: string; over: boolean }): CodingStep {
  if (timeUp) return 'close';
  if (phase === 'wrap-up') return 'coding-wrap-up';
  return over ? 'coding-over' : 'coding';
}

/** One problem per round: after the opening every reply is a follow-up, until the close or an end in Wrap-up. */
export function codingTurnKind(step: CodingStep | 'open', marker: Marker | undefined): InterviewerTurnKind {
  if (step === 'open') return 'question';
  if (step === 'close' || (step === 'coding-wrap-up' && marker === 'END')) return 'closing';
  return 'follow-up';
}
