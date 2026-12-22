import type { FeedbackView, GradingStep } from '@interview-prep/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getFeedback, streamGrade } from './api.ts';

export interface FeedbackState {
  view: FeedbackView | undefined;
  loadError: string;
  /** The current step while this page is grading (or following a running grade). */
  grading: GradingStep | null;
  /** A request the server refused (not an AI failure, which is in `view.failure`). */
  error: string;
}

/** Grade on load when arriving from the live screen (D-098), or follow a grade that is running. */
const gradesOnLoad = (view: FeedbackView, auto: boolean) => view.state === 'grading' || (auto && view.state === 'none' && !view.blocked && !view.failure);

/** The feedback screen's state: the view, grading progress and errors (FR-013, FR-014). */
export function useFeedback(id: string, autoGrade: boolean) {
  const [state, setState] = useState<FeedbackState>({ view: undefined, loadError: '', grading: null, error: '' });
  const auto = useRef(autoGrade);

  const grade = useCallback(
    async (replace: boolean) => {
      setState((s) => ({ ...s, grading: s.view?.step ?? 'preparing', error: '' }));
      let ended = false;
      const result = await streamGrade(id, replace, (event) => {
        if (event.type === 'step') return setState((s) => ({ ...s, grading: event.step }));
        ended = true;
        setState((s) => ({ ...s, view: event.feedback }));
      });
      // Refused, cut short or closed without a last event: the view may be stale (e.g. the grade just finished).
      const fresh = ended ? undefined : await getFeedback(id);
      // Joining a grade that finished meanwhile is refused as report_exists: the fresh view shows the report.
      const joinedLate = !result.ok && !replace && result.error.code === 'report_exists' && fresh?.ok === true;
      setState((s) => ({ ...s, view: fresh?.ok ? fresh.data : s.view, grading: null, error: result.ok || joinedLate ? '' : result.error.message }));
    },
    [id],
  );

  useEffect(() => {
    let active = true;
    void getFeedback(id).then((result) => {
      if (!active) return;
      if (!result.ok) return setState((s) => ({ ...s, loadError: result.error.message }));
      setState((s) => ({ ...s, view: result.data }));
      if (gradesOnLoad(result.data, auto.current)) void grade(false);
      auto.current = false;
    });
    return () => {
      active = false;
    };
  }, [id, grade]);

  return { state, grade };
}
