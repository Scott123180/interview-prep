import type { TtsView } from '@interview-prep/shared';
import { useApi } from '../api/useApi.ts';
import { getTts } from './api.ts';

/** Whether voices can be used now, and why not (spec FR-005, FR-020). */
export interface TtsAvailability {
  /** undefined while checking. */
  available: boolean | undefined;
  /** Why voices cannot be used; undefined when they can. */
  reason: string | undefined;
  /** The coach role has a voice (Read aloud, Listen to feedback). */
  coach: boolean;
  view: TtsView | undefined;
  reload: () => void;
}

export function useTtsAvailability(): TtsAvailability {
  const { state, reload } = useApi(getTts, 'tts');
  if (state.kind === 'loading') return { available: undefined, reason: 'Checking voices…', coach: false, view: undefined, reload };
  if (state.kind === 'error') return { available: false, reason: `Voices aren't available: ${state.error.message}`, coach: false, view: undefined, reload };
  const { status } = state.data;
  const problem = status.roles.interviewer.problem ?? status.message;
  return {
    available: status.available,
    reason: status.available ? undefined : `Voices aren't available: ${problem}`,
    coach: status.available && status.roles.coach.voice !== null,
    view: state.data,
    reload,
  };
}
