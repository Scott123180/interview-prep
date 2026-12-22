import { FeedbackFrontMatterSchema, type FeedbackReport, formatClock, fromFrontMatter, HIRING_SIGNAL_LABELS, type ReportDesign, type ReportQuestion, toFrontMatter } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { parseFrontMatter } from '../content/index.ts';

export const FEEDBACK_FILE = 'feedback.md';
const GENERATED = '<!-- Generated from the front matter above, which is what the app reads. Edits below are not read back. -->';

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const list = (title: string, items: readonly string[]) => (items.length > 0 ? [`**${title}**`, items.map((i) => `- ${i}`).join('\n')] : []);

function questionSection(q: ReportQuestion): string {
  const highlights = q.highlights.map((h) => `${h.kind}: "${h.quote}"${h.note ? ` (${h.note})` : ''}`);
  const outline = q.outline.map((p, i) => `${i + 1}. **${p.label}:** ${p.text}`).join('\n');
  const parts = [`## Question ${q.number} · ${q.title} (${q.score}/5)`, q.comment, ...list('Strengths', q.strengths), ...list('Gaps', q.gaps), ...list('Highlights', highlights), '**Stronger outline**', outline];
  return parts.join('\n\n');
}

/** A system design round's phase review and diagram comments (020). */
function designSections(design: ReportDesign | undefined): string[] {
  if (!design) return [];
  const rows = design.phases.map((p) => `| ${cell(p.name)} | ${p.reached ? `${formatClock(p.used * 1000)} of ${formatClock(p.budget * 1000)}` : 'not reached'} | ${cell(p.comment)} |`);
  const comments = design.comments.length > 0 ? design.comments.map((c) => `- ${c}`).join('\n') : 'No comments on the diagram.';
  return ['## Phase review', ['| Phase | Time | Comment |', '|---|---|---|', ...rows].join('\n'), '## Diagram comments', comments];
}

/** The readable body (D-093): never read back. */
function renderBody(report: FeedbackReport, typeName: string): string {
  const { ai } = report;
  const rows = report.dimensions.map((d) => `| ${cell(d.name)} | ${d.score}/5 |`);
  return [
    GENERATED,
    `# Feedback report · ${typeName} mock`,
    `**Hiring signal:** ${HIRING_SIGNAL_LABELS[report.signal]} at ${report.level.name}`,
    report.summary,
    `AI-inferred with the ${report.rubric.name} rubric by ${ai.model} (${ai.provider}, ${ai.effort} effort) on ${report.graded.slice(0, 10)}.`,
    '## Rubric scores',
    ['| Dimension | Score |', '|---|---|', ...rows].join('\n'),
    ...designSections(report.design),
    ...report.questions.map(questionSection),
    '## Next steps',
    report.nextSteps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
  ].join('\n\n');
}

/** `sessions/<id>/feedback.md`: the report as front matter, then a generated body (contracts/files.md). */
export function renderFeedbackFile(report: FeedbackReport, typeName: string): string {
  return `---\n${stringify(toFrontMatter(report))}---\n${renderBody(report, typeName)}\n`;
}

export interface FeedbackIssue {
  file: string;
  field: string;
  message: string;
}

export type FeedbackRead = { ok: true; report: FeedbackReport } | { ok: false; issue: FeedbackIssue };

/** Validate a report file's front matter; a problem names the file and the field (FR-010). */
export function readFeedbackText(text: string, file: string): FeedbackRead {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return { ok: false, issue: { file, field: '(file)', message: parsed.message } };
  const front = FeedbackFrontMatterSchema.safeParse(parsed.data);
  if (front.success) return { ok: true, report: fromFrontMatter(front.data) };
  const issue = front.error.issues[0]!;
  return { ok: false, issue: { file, field: issue.path.join('.') || '(front matter)', message: issue.message } };
}
