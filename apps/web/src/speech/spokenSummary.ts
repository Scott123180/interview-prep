import { type FeedbackReport, HIRING_SIGNAL_LABELS, type ReportDimension, speakableText, splitSentences } from '@interview-prep/shared';

/** A sentence with one final stop, whatever the source ends with. */
const sentence = (text: string) => `${text.trim().replace(/[.!?]+$/, '')}.`;
const scoreOf = (d: ReportDimension) => `${d.name}, ${d.score} out of 5`;

/** Highest and lowest score; the first in rubric order wins a tie. */
function extremes(dimensions: readonly ReportDimension[]): { best: ReportDimension; worst: ReportDimension } {
  let best = dimensions[0]!;
  let worst = dimensions[0]!;
  for (const d of dimensions) {
    if (d.score > best.score) best = d;
    if (d.score < worst.score) worst = d;
  }
  return { best, worst };
}

/**
 * The spoken summary of a report, built from the report alone: no new AI call, the same every time
 * (spec FR-013, D-260).
 */
export function spokenSummary(report: FeedbackReport): string[] {
  const { best, worst } = extremes(report.dimensions);
  const rubric = report.dimensions.length === 1
    ? [sentence(`Rubric: ${scoreOf(best)}`)]
    : [sentence(`Strongest: ${scoreOf(best)}`), sentence(`To work on: ${scoreOf(worst)}`)];
  const step = report.nextSteps[0];
  return [
    'Your feedback for this session.',
    sentence(`Hiring signal: ${HIRING_SIGNAL_LABELS[report.signal]} at ${report.level.name}`),
    ...splitSentences(speakableText(report.summary)),
    ...rubric,
    ...(step ? [sentence(`First next step: ${speakableText(step)}`)] : []),
  ];
}
