import type { LoopRoundView, LoopView } from '@interview-prep/shared';
import { useState } from 'react';
import { streamGrade } from '../feedback/index.ts';

/** Ended, answered rounds without a report, in round order (FR-018). */
export const ungraded = (loop: LoopView): LoopRoundView[] => loop.rounds.filter((r) => r.gradable);

export interface GradeLoopState {
  /** The round being graded. */
  grading: LoopRoundView | null;
  error: string;
}

/** Grade one round; a failure's message, or '' (a round with nothing to grade is skipped). */
async function gradeRound(session: string): Promise<string> {
  let failure = '';
  const result = await streamGrade(session, false, (event) => {
    if (event.type === 'failure') failure = event.failure.message;
  });
  if (failure) return failure;
  if (result.ok || result.error.code === 'report_exists' || result.error.code === 'nothing_to_grade') return '';
  return result.error.message;
}

/** Grade the loop's ungraded rounds one at a time with 007's grading (research R7); stops at a failure. */
export function useGradeLoop(onDone: () => void) {
  const [state, setState] = useState<GradeLoopState>({ grading: null, error: '' });
  async function grade(loop: LoopView) {
    for (const round of ungraded(loop)) {
      setState({ grading: round, error: '' });
      const error = await gradeRound(round.session!);
      if (error) {
        setState({ grading: null, error });
        return onDone();
      }
    }
    setState({ grading: null, error: '' });
    onDone();
  }
  return { state, grade: (loop: LoopView) => void grade(loop) };
}
