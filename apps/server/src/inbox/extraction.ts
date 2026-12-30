import { type AiSuggestion, type ExtractionAnswer, ExtractionAnswerSchema, findQuote as findPassage, hasTerms, INBOX_LIMITS, type InboxItem, type Role, type Suggestion } from '@interview-prep/shared';
import type { AiRuntime, PromptLoader } from '../ai/index.ts';

export const INBOX_PROMPT_ID = 'extraction/inbox-system';
const REQUEST_PROMPT_ID = 'extraction/inbox-item';
/** One structured answer at low effort; long items take longer to read. */
export const EXTRACTION_TIMEOUT_MS = 120_000;

/** What the prompt says about a role. */
export type RoleLine = Pick<Role, 'slug' | 'company' | 'title' | 'stage' | 'levelName'>;

const SOURCE_WORDS: Record<InboxItem['source'], string> = { paste: 'pasted text', drop: 'a dropped file', watch: 'a file saved in the inbox folder' };

/** One line per role: `- slug: Company · Title (stage: x; their level: y)`. */
export function rolesText(roles: readonly RoleLine[]): string {
  if (roles.length === 0) return '(no roles yet)';
  return roles.map((r) => `- ${r.slug}: ${r.company} · ${r.title} (stage: ${r.stage}${r.levelName ? `; their level: ${r.levelName}` : ''})`).join('\n');
}

/** A competency a story candidate may name (019). */
export type CompetencyLine = { id: string; name: string };

const competenciesText = (list: readonly CompetencyLine[]) => (list.length === 0 ? '(none)' : list.map((c) => `- ${c.id}: ${c.name}`).join('\n'));

/** The request for one item: its title, source, today, the roles, the story competencies and the text (FR-010). */
export function extractionRequest(prompts: PromptLoader, item: InboxItem, roles: readonly RoleLine[], today: string, competencies: readonly CompetencyLine[] = []): Promise<string> {
  const source = `${SOURCE_WORDS[item.source]}${item.fileName ? ` (${item.fileName})` : ''}`;
  return prompts.render(REQUEST_PROMPT_ID, { title: item.title, source, today, roles: rolesText(roles), competencies: competenciesText(competencies), text: item.text });
}

export interface CheckedAnswer {
  summary: string;
  role: { slug: string; quote: string } | null;
  suggestions: Suggestion[];
  dropped: number;
}

const STATE = { state: 'pending' as const, change: null, collection: null };

/** The exact passage, only while it still fits the stored quote limit (whitespace in the text can make it longer than the AI's quote). */
function findQuote(text: string, quote: string): string | undefined {
  const found = findPassage(text, quote);
  return found !== undefined && found.length <= INBOX_LIMITS.quote ? found : undefined;
}

/** The suggestion with its quotes replaced by the exact passages, or null and how many quotes failed. */
function checked(s: AiSuggestion, text: string): { suggestion: AiSuggestion | null; dropped: number } {
  if (s.kind === 'questions') {
    const found = s.questions.map((q) => ({ ...q, quote: findQuote(text, q.quote) })).filter((q): q is typeof q & { quote: string } => q.quote !== undefined);
    const dropped = s.questions.length - found.length;
    return { suggestion: found.length > 0 ? { ...s, quote: found[0]!.quote, questions: found } : null, dropped };
  }
  const quote = findQuote(text, s.quote);
  return quote === undefined ? { suggestion: null, dropped: 1 } : { suggestion: { ...s, quote }, dropped: 0 };
}

/** A story candidate keeps only known competency ids, each once (a repeated id would make the draft story file invalid). */
export function withKnownCompetencies<S extends AiSuggestion>(s: S, competencyIds: ReadonlySet<string>): S {
  return s.kind === 'story-candidate' ? { ...s, competencies: [...new Set(s.competencies.filter((c) => competencyIds.has(c)))] } as S : s;
}

/** Keep what the text supports (FR-012): quotes found, a known role, no new role once one matched. */
export function checkAnswer(answer: ExtractionAnswer, text: string, roleSlugs: ReadonlySet<string>, firstId: number, competencyIds: ReadonlySet<string> = new Set()): CheckedAnswer {
  const roleQuote = answer.role && roleSlugs.has(answer.role.slug) ? findQuote(text, answer.role.quote) : undefined;
  const role = answer.role && roleQuote !== undefined ? { slug: answer.role.slug, quote: roleQuote } : null;
  let dropped = 0;
  const kept: AiSuggestion[] = [];
  for (const s of answer.suggestions) {
    if (s === null) { dropped += 1; continue; }
    if (s.kind === 'new-role' && role) continue;
    // Offer terms that state nothing could never be applied.
    if (s.kind === 'offer' && !hasTerms(s)) { dropped += 1; continue; }
    const result = checked(withKnownCompetencies(s, competencyIds), text);
    dropped += result.dropped;
    if (result.suggestion) kept.push(result.suggestion);
  }
  const suggestions = kept.map((s, i) => ({ ...s, id: `s${firstId + i}`, ...STATE }) as Suggestion);
  return { summary: answer.summary, role, suggestions, dropped };
}

/** One `extraction` job call per item; failures are thrown as typed AiFailures (no fallback). */
export function createExtraction(ai: AiRuntime) {
  const job = ai.forJob('extraction');
  return {
    setting: () => job.setting(),
    async extract(item: InboxItem, roles: readonly RoleLine[], today: string, competencies: readonly CompetencyLine[] = []): Promise<ExtractionAnswer> {
      const [system, prompt] = await Promise.all([ai.prompts.render(INBOX_PROMPT_ID), extractionRequest(ai.prompts, item, roles, today, competencies)]);
      return job.complete({ promptId: INBOX_PROMPT_ID, system, prompt, schema: ExtractionAnswerSchema, timeoutMs: EXTRACTION_TIMEOUT_MS });
    },
  };
}
