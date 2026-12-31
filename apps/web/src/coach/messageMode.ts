import type { AnswerBy } from '@interview-prep/shared';

/** How you message the coach (027): the live screen's three answer modes. */
export type MessageMode = AnswerBy;

/** Push to talk when speech to text is ready and no suggested first message is prefilled (D-453). */
export const defaultMessageMode = (available: boolean | undefined, hasStarter: boolean): MessageMode =>
  available === true && !hasStarter ? 'push-to-talk' : 'typing';

export interface BlockInputs {
  library: boolean;
  /** The subject a new conversation still needs. */
  needs: 'session' | 'question' | null;
  loading: boolean;
  subjectMissing: boolean;
  replying: boolean;
}

/** Why a message cannot be sent now, shown on the mic; undefined when it can. */
export function blockedReason({ library, needs, loading, subjectMissing, replying }: BlockInputs): string | undefined {
  if (!library) return 'Choose a library folder in Settings first.';
  if (needs === 'session') return 'Pick a session to debrief first.';
  if (needs === 'question') return 'Open a question to prep first.';
  if (loading) return 'Loading the conversation…';
  if (subjectMissing) return "This conversation's subject was deleted.";
  if (replying) return 'The coach is replying…';
  return undefined;
}

/** The typed draft with a transcript added after it (switching to Typing, FR-010). */
export function withTranscript(draft: string, transcript: string): string {
  const heard = transcript.trim();
  if (!heard) return draft;
  return draft.trim() ? `${draft.trimEnd()} ${heard}` : heard;
}
