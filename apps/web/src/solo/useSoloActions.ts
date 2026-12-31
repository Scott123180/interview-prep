import { filterProblems, type Language, nextProblem, type RunMode, type RunResult, type SoloAttemptView } from '@interview-prep/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { attemptAction, getProblems, runAttempt } from './api.ts';
import { soloFilters } from './prefs.ts';
import type { useSoloDraft } from './useSoloDraft.ts';

type Draft = ReturnType<typeof useSoloDraft>;
type Action = 'hints' | 'approach' | 'reference' | 'review';

/** Run, Submit, hints, approach, reference and review for one attempt; each records its time (D-562). */
export function useSoloActions(question: string, draft: Draft, elapsed: () => number, onAttempt: (a: SoloAttemptView) => void) {
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState({ action: '', message: '' });
  const navigate = useNavigate();

  async function run(mode: RunMode): Promise<RunResult | null> {
    if (running) return null;
    setRunning(true);
    const body = draft.take();
    await draft.flush();
    const id = await draft.ensure();
    const result = id === null ? null : await runAttempt(id, { mode, ...body, elapsedMs: elapsed() });
    setRunning(false);
    if (!result?.ok) {
      setError({ action: 'run', message: result && !result.ok ? result.error.message : 'The attempt could not be saved, so the code did not run.' });
      return null;
    }
    setError({ action: '', message: '' });
    setLastRun(result.data.result);
    onAttempt(result.data.attempt);
    return result.data.result;
  }

  async function act(action: Action): Promise<void> {
    setBusy(action);
    await draft.flush();
    const id = await draft.ensure();
    const result = id === null ? null : await attemptAction(id, action, elapsed());
    setBusy(null);
    if (result?.ok) {
      setError({ action: '', message: '' });
      onAttempt(result.data);
    } else setError({ action, message: result && !result.ok ? result.error.message : 'The attempt could not be saved.' });
  }

  async function next(): Promise<void> {
    const list = await getProblems();
    if (!list.ok) return setError({ action: 'next', message: list.error.message });
    const rows = filterProblems(list.data.problems, soloFilters.get(), list.data.level?.id ?? null);
    const target = nextProblem(rows, list.data.patterns.map((p) => p.id), question);
    if (!target) return setError({ action: 'next', message: 'No other unsolved problem matches your filters on Solve problems.' });
    navigate(`/solo/${encodeURIComponent(target.id)}`);
  }

  const again = (language: Language) => navigate(`/solo/${encodeURIComponent(question)}?language=${language}&fresh=1`);
  return { running, lastRun, busy, error, run, act, next, again };
}
