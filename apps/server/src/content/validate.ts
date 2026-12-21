import type { LoadIssue, Question } from '@interview-prep/shared';
import { parseQuestion, type SourceFile } from './parse.ts';
import { questionProblems } from './references.ts';
import type { ContentSnapshot } from './snapshot.ts';

export { slugify } from './parse.ts';

/** A question file checked exactly as the loader would check it: `question` is set only when it is valid. */
export interface QuestionCheck {
  question?: Question;
  issues: LoadIssue[];
}

/**
 * Parse one question file and check its references against the snapshot's taxonomy, scale and
 * rubrics. Writers render a file and run it through this before writing it (D-043).
 */
export function validateQuestionSource(snapshot: ContentSnapshot, src: SourceFile): QuestionCheck {
  const parsed = parseQuestion(src);
  if (!parsed.value) return { issues: parsed.issues };
  const issues = questionProblems(parsed.value, { taxonomy: snapshot.taxonomy, scale: snapshot.scale, rubricIds: new Set(snapshot.rubrics.map((r) => r.id)) });
  return issues.length > 0 ? { issues } : { question: parsed.value, issues };
}
