import { cutText, GRADE_LIMITS, type Grade } from '@interview-prep/shared';

export { cutText };

/** The report's limits applied to a grade (026, D-442): first items kept, the summary cut. */

type GradeQuestion = Grade['questions'][number];

const capQuestion = (q: GradeQuestion): GradeQuestion => ({
  ...q,
  strengths: q.strengths.slice(0, GRADE_LIMITS.strengths),
  gaps: q.gaps.slice(0, GRADE_LIMITS.gaps),
  highlights: q.highlights.slice(0, GRADE_LIMITS.highlights),
  outline: q.outline.slice(0, GRADE_LIMITS.outline),
});

/** The grade within the report's limits; a grade already within them comes back equal. */
export function capGrade(grade: Grade): Grade {
  return {
    ...grade,
    summary: cutText(grade.summary, GRADE_LIMITS.summary),
    dimensions: grade.dimensions.map((d) => ({ ...d, evidence: d.evidence.slice(0, GRADE_LIMITS.evidence) })),
    questions: grade.questions.map(capQuestion),
    nextSteps: grade.nextSteps.slice(0, GRADE_LIMITS.nextSteps),
    ...(grade.storyPoints ? { storyPoints: grade.storyPoints.slice(0, GRADE_LIMITS.storyPoints) } : {}),
  };
}
