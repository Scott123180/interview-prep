import { type AnswerBy, DEFAULT_FILLERS } from '@interview-prep/shared';
import { useApi } from '../api/useApi.ts';
import { getStt, restartStt } from './api.ts';

/** Whether voice answers can be used now, and why not (spec FR-008). */
export interface SttAvailability {
  /** undefined while checking. */
  available: boolean | undefined;
  /** Why voice answers cannot be used; undefined when they can. */
  reason: string | undefined;
  /** The filler words of config/fillers.yaml, for delivery on an edited transcript. */
  fillers: readonly string[];
  restart: () => Promise<void>;
}

export function useSttAvailability(): SttAvailability {
  const { state, reload } = useApi(getStt, 'stt');
  const restart = async () => {
    await restartStt();
    reload();
  };
  if (state.kind === 'loading') return { available: undefined, reason: 'Checking speech to text…', fillers: DEFAULT_FILLERS, restart };
  if (state.kind === 'error') return { available: false, reason: `Speech to text isn't available: ${state.error.message}`, fillers: DEFAULT_FILLERS, restart };
  const { status, fillers } = state.data;
  return { available: status.available, reason: status.available ? undefined : `Speech to text isn't available: ${status.message}`, fillers, restart };
}

export const ANSWER_CHOICES: { value: AnswerBy; label: string }[] = [
  { value: 'push-to-talk', label: 'Push to talk' },
  { value: 'hands-free', label: 'Hands-free' },
  { value: 'typing', label: 'Typing' },
];

/** The answer mode actually in effect: voice falls back to typing while speech to text is unavailable. */
export const effectiveMode = (wanted: AnswerBy | undefined, available: boolean | undefined): AnswerBy =>
  available === true ? (wanted ?? 'push-to-talk') : 'typing';
