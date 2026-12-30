import type { Question, SessionFrontMatter, SessionView } from '@interview-prep/shared';
import type { InterviewerTurnKind, Marker } from './steps.ts';

/** The round seam (021 research R1, D-348): what a round kind adds to 006's live session. */

export type PlannedQuestion = Pick<Question, 'id' | 'title' | 'text' | 'followUps'>;

export interface RoundClock {
  elapsedMs: number;
  /** Null when the session has no time limit. */
  timeLeftMs: number | null;
  timeUp: boolean;
}

/** The interviewer's next turn after an answer; `commit` runs once the answer is recorded. */
export interface RoundTurn {
  step: string;
  message: string;
  commit(answerNumber: number): void;
}

export interface Round {
  /** The interviewer system prompt id (`interviewer/system-design`, `interviewer/coding`). */
  readonly promptId: string;
  open(question: PlannedQuestion): Promise<string>;
  afterAnswer(answer: string, clock: RoundClock): Promise<RoundTurn>;
  turnKind(step: string, marker: Marker | undefined): InterviewerTurnKind;
  onReply(kind: InterviewerTurnKind, marker: Marker | undefined): void;
  /** What a restarted conversation gets again before the next message (the board, the code). */
  resumeContext(): Promise<string>;
  /** Make a phase current; false when it already is. Throws `invalid_request` for an unknown phase. */
  setPhase(id: string, atMs: number): boolean;
  /** Runs before an ended session is saved (End or the closing turn); must not throw. */
  finish(elapsedMs: number): Promise<void>;
  frontMatter(): Partial<Pick<SessionFrontMatter, 'design' | 'coding'>>;
  view(elapsedMs: number): Partial<Pick<SessionView, 'design' | 'coding'>>;
}
