import { type AnswerSource, type BriefFinding, type BriefFrontMatter, type BriefSource, type BriefSuggestions, RESEARCH_LIMITS as L, RESEARCH_SECTIONS, type ResearchAnswer } from '@interview-prep/shared';
import { AiFailure, type AiUsed } from '../ai/index.ts';

export interface AnswerContext {
  company: string;
  title: string;
  generatedAt: string;
  /** The run's local day: every source's accessed date (D-288). */
  today: string;
  ai: AiUsed;
  /** Category ids a reported question may name. */
  categories: readonly string[];
}

/** Trimmed text cut to `max` characters with an ellipsis; '' when blank. */
export function clip(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

/** The address without its fragment, or undefined when it is not a usable http(s) address. */
export function webAddress(raw: string): string | undefined {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    url.hash = '';
    return url.href.length <= L.url ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Numbers sources in first-cited order and counts what is left out for lacking one. */
function sourceBook(today: string) {
  const byUrl = new Map<string, BriefSource>();
  let dropped = 0;
  function number(source: AnswerSource): number | undefined {
    const url = webAddress(source.url);
    if (url === undefined) return undefined;
    const known = byUrl.get(url);
    if (known) return known.n;
    const published = source.published ? clip(source.published, L.published) : '';
    const entry: BriefSource = { n: byUrl.size + 1, url, title: clip(source.title, L.title) || clip(url, L.title), accessed: today, ...(published ? { published } : {}) };
    byUrl.set(url, entry);
    return entry.n;
  }
  /** The numbers of the usable sources, or undefined (counted as left out) when there are none. */
  function cite(sources: readonly AnswerSource[]): number[] | undefined {
    const refs = [...new Set(sources.flatMap((s) => number(s) ?? []))];
    if (refs.length > 0) return refs;
    dropped += 1;
    return undefined;
  }
  return { cite, sources: () => [...byUrl.values()], dropped: () => dropped };
}

type Book = ReturnType<typeof sourceBook>;

/** Items with text and at least one usable source, at most `max`; sources are numbered only for kept items. */
function keep<T extends { sources: AnswerSource[] }, R>(items: readonly T[], max: number, book: Book, make: (item: T, refs: number[]) => R | undefined): R[] {
  const kept: R[] = [];
  for (const item of items) {
    if (kept.length >= max) break;
    const draft = make(item, []);
    if (draft === undefined) continue;
    const refs = book.cite(item.sources);
    if (refs) kept.push(make(item, refs)!);
  }
  return kept;
}

function sections(answer: ResearchAnswer, book: Book): BriefFrontMatter['sections'] {
  return RESEARCH_SECTIONS.map((id) => {
    const found = answer.sections.filter((s) => s.id === id).flatMap((s) => s.findings);
    const findings = keep(found, L.findings, book, (f, refs): BriefFinding | undefined => {
      const text = clip(f.text, L.finding);
      return text ? { text, sources: refs } : undefined;
    });
    return { id, findings };
  });
}

function valuesOf(answer: ResearchAnswer, book: Book): BriefSuggestions['values'] {
  const items = keep(answer.values, L.values, book, (v, refs) => {
    const name = clip(v.name, L.valueName);
    const description = clip(v.description, L.valueDescription);
    return name ? { name, ...(description ? { description } : {}), sources: refs } : undefined;
  });
  return items.length > 0 ? { state: 'pending', items } : undefined;
}

function personaOf(answer: ResearchAnswer, book: Book): BriefSuggestions['persona'] {
  const p = answer.persona;
  const [name, description] = p ? [clip(p.name, L.personaName), clip(p.description, L.personaDescription)] : ['', ''];
  if (!p || !name || !description) return undefined;
  const refs = book.cite(p.sources);
  const rounds = p.rounds.map((r) => clip(r, L.valueName)).filter(Boolean);
  return refs ? { state: 'pending', name, pushback: p.pushback, description, rounds, sources: refs } : undefined;
}

function questionsOf(answer: ResearchAnswer, book: Book, categories: readonly string[]): BriefSuggestions['questions'] {
  const items = keep(answer.questions, L.questions, book, (q, refs) => {
    const text = clip(q.text, L.question);
    const category = q.category !== null && categories.includes(q.category) ? { category: q.category } : {};
    return text ? { text, ...category, sources: refs } : undefined;
  });
  return items.length > 0 ? { state: 'pending', items } : undefined;
}

function hintOf(hint: ResearchAnswer['level_hint'], book: Book): BriefSuggestions['level'] {
  const text = hint ? clip(hint.text, L.hint) : '';
  if (!hint || !text) return undefined;
  const refs = book.cite(hint.sources);
  return refs ? { state: 'pending', text, sources: refs } : undefined;
}

const defined = <T extends object>(record: T): T => Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined)) as T;

/**
 * The checked brief (research R3, D-288): only http(s) sources, numbered in first-cited order and
 * dated today; findings and suggestions without one are left out and counted. Throws an
 * unusable-answer failure when no finding is left.
 */
export function checkAnswer(answer: ResearchAnswer, ctx: AnswerContext): BriefFrontMatter {
  const book = sourceBook(ctx.today);
  const found = sections(answer, book);
  if (found.every((s) => s.findings.length === 0)) throw new AiFailure('invalid_output', ctx.ai.provider, 'No research finding cites a usable source.');
  const suggestions = defined({
    values: valuesOf(answer, book),
    persona: personaOf(answer, book),
    questions: questionsOf(answer, book, ctx.categories),
    level: hintOf(answer.level_hint, book),
    process: hintOf(answer.process_hint, book),
  });
  return { company: ctx.company, title: ctx.title, generated_at: ctx.generatedAt, ai: ctx.ai, dropped: book.dropped(), sources: book.sources(), sections: found, suggestions };
}
