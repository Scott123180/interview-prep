import { type Brief, type BriefFrontMatter, BriefFrontMatterSchema, type BriefSuggestions, type FileIssue, localDay, SECTION_LABELS, STALE_AFTER_DAYS } from '@interview-prep/shared';
import { stringify } from 'yaml';
import { parseFrontMatter } from '../content/index.ts';

export const RESEARCH_DIR = 'research';
const BRIEF_NAME = /^\d{4}-\d{2}-\d{2}-brief\.md$/;
const WHOLE_FILE = '(file)';
const DAY_MS = 86_400_000;

export const briefFileName = (day: string) => `${day}-brief.md`;

/** The newest brief among the folder's file names (names sort by date); others are ignored (research R4). */
export function newestBriefName(names: readonly string[]): string | undefined {
  return names.filter((n) => BRIEF_NAME.test(n)).sort().at(-1);
}

export type BriefRead = { ok: true; front: BriefFrontMatter } | { ok: false; issue: FileIssue };

/** Parse and validate a brief's front matter; the body is never read (D-287). */
export function readBriefText(text: string, file: string): BriefRead {
  const parsed = parseFrontMatter(text);
  if (!parsed.ok) return { ok: false, issue: { file, field: WHOLE_FILE, message: parsed.message } };
  const result = BriefFrontMatterSchema.safeParse(parsed.data);
  if (result.success) return { ok: true, front: result.data };
  const issue = result.error.issues[0]!;
  return { ok: false, issue: { file, field: issue.path.length > 0 ? issue.path.map(String).join('.') : WHOLE_FILE, message: issue.message } };
}

const cites = (refs: readonly number[]) => refs.map((n) => `[${n}]`).join('');
const escape = (text: string) => text.replace(/[[\]]/g, (c) => `\\${c}`);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function sectionLines(front: BriefFrontMatter): string[] {
  return front.sections.flatMap((s) => {
    const lines = s.findings.length > 0 ? s.findings.map((f) => `- ${f.text} ${cites(f.sources)}`) : ['Nothing found with a source.'];
    return [`## ${SECTION_LABELS[s.id]}`, '', ...lines, ''];
  });
}

function suggestionLines(s: BriefSuggestions): string[] {
  const lines: string[] = [];
  for (const v of s.values?.items ?? []) lines.push(`- Company values (${s.values!.state}): ${v.name}${v.description ? ` — ${v.description}` : ''} ${cites(v.sources)}`);
  if (s.persona) lines.push(`- Interviewer persona (${s.persona.state}): ${s.persona.name} — ${s.persona.description} ${cites(s.persona.sources)}`);
  for (const q of s.questions?.items ?? []) lines.push(`- Reported question (${s.questions!.state}, unverified): ${q.text} ${cites(q.sources)}`);
  if (s.level) lines.push(`- Level hint (${s.level.state}): ${s.level.text} ${cites(s.level.sources)}`);
  if (s.process) lines.push(`- Process hint (${s.process.state}): ${s.process.text} ${cites(s.process.sources)}`);
  return lines.length > 0 ? ['## Suggestions', '', ...lines, ''] : [];
}

function body(front: BriefFrontMatter): string {
  const { provider, model, effort } = front.ai;
  const dropped = front.dropped > 0 ? [`${plural(front.dropped, 'finding')} without a source ${front.dropped === 1 ? 'was' : 'were'} left out.`] : [];
  const sources = front.sources.map((s) => `${s.n}. [${escape(s.title)}](${s.url}) — ${s.published ? `${s.published}, ` : ''}accessed ${s.accessed}`);
  return [
    `# ${front.company} — research brief`,
    '',
    `Researched ${front.generated_at.slice(0, 10)} by ${provider} / ${model} (${effort}) for "${front.title}".`,
    ...dropped,
    '',
    ...sectionLines(front),
    ...suggestionLines(front.suggestions),
    '## Sources',
    '',
    ...sources,
    '',
  ].join('\n');
}

/** The brief file: the data as front matter, then a readable body generated from it (contracts/files.md). */
export function renderBriefFile(front: BriefFrontMatter): string {
  return `---\n${stringify(front, { lineWidth: 0 })}---\n${body(front)}`;
}

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Whole local days from `iso` to `now` (never negative). */
export function ageInDays(iso: string, now: number): number {
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(Date.parse(iso))) / DAY_MS));
}

/** The brief for the API: camelCase, absent suggestions as null, its age and staleness. */
export function toBrief(front: BriefFrontMatter, file: string, now: number): Brief {
  const s = front.suggestions;
  const ageDays = ageInDays(front.generated_at, now);
  return {
    company: front.company, title: front.title, generatedAt: front.generated_at, ai: front.ai, dropped: front.dropped,
    sources: front.sources.map((src) => ({ ...src, published: src.published ?? null })),
    sections: front.sections,
    suggestions: { values: s.values ?? null, persona: s.persona ?? null, questions: s.questions ?? null, level: s.level ?? null, process: s.process ?? null },
    file, ageDays, stale: ageDays > STALE_AFTER_DAYS,
  };
}

/** Today's local day for a clock value. */
export const dayOf = (ms: number) => localDay(new Date(ms));
