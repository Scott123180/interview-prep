import type { SearchMatch } from '@interview-prep/shared';

/** At most this many characters of context, plus an ellipsis at each cut end (FR-010). */
export const SNIPPET_LENGTH = 200;
const BEFORE = 60;

type Range = { start: number; end: number };

function earliest(folded: string, terms: readonly string[]): Range | undefined {
  const hits = terms.map((t) => ({ start: folded.indexOf(t), end: folded.indexOf(t) + t.length })).filter((h) => h.start >= 0);
  return hits.sort((a, b) => a.start - b.start)[0];
}

/** A window of up to SNIPPET_LENGTH around `hit`, trimmed inward to whole words. */
function window(text: string, hit: Range): Range {
  let start = Math.max(0, hit.start - BEFORE);
  let end = Math.min(text.length, Math.max(start + SNIPPET_LENGTH, hit.end));
  if (start > 0) {
    const space = text.slice(start, hit.start).search(/\s/);
    if (space >= 0) start += space + 1;
  }
  if (end < text.length) {
    const lastSpace = text.slice(hit.end, end).search(/\s\S*$/);
    if (lastSpace >= 0) end = hit.end + lastSpace;
  }
  return { start, end };
}

function marksIn(folded: string, terms: readonly string[], offset: number): Range[] {
  const ranges: Range[] = [];
  for (const term of terms) {
    for (let at = folded.indexOf(term); at >= 0; at = folded.indexOf(term, at + term.length)) ranges.push({ start: at + offset, end: at + term.length + offset });
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  return ranges.reduce<Range[]>((merged, r) => {
    const last = merged.at(-1);
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else merged.push({ ...r });
    return merged;
  }, []);
}

/** One snippet around the earliest match with every term marked; null when nothing matches. */
export function findSnippet(text: string, folded: string, terms: readonly string[]): SearchMatch | null {
  const hit = earliest(folded, terms);
  if (!hit) return null;
  const { start, end } = window(text, hit);
  const prefix = start > 0 ? '…' : '';
  const body = text.slice(start, end).replace(/\s/g, ' ');
  return { text: `${prefix}${body}${end < text.length ? '…' : ''}`, marks: marksIn(folded.slice(start, end), terms, prefix.length) };
}
