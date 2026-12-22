/** Quote matching against a source text (research R3, D-096; shared since D-139). */

const SINGLE_QUOTES = /[‘’‚‛′`]/;
const DOUBLE_QUOTES = /[“”„‟″]/;
const DASHES = /[‐‑‒–—―−]/;

function normalChar(c: string): string {
  if (SINGLE_QUOTES.test(c)) return "'";
  if (DOUBLE_QUOTES.test(c)) return '"';
  if (DASHES.test(c)) return '-';
  if (c === '…') return '...';
  return c.toLowerCase();
}

/** Lower case, plain quote marks and dashes, single spaces; `map[i]` is the original index of normalized char i. */
function normalize(text: string): { norm: string; map: number[] } {
  let norm = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]!;
    if (/\s/.test(c)) {
      if (norm.length > 0 && !norm.endsWith(' ')) {
        norm += ' ';
        map.push(i);
      }
      continue;
    }
    for (const n of normalChar(c)) {
      norm += n;
      map.push(i);
    }
  }
  return { norm, map };
}

/** The quote without wrapping quote marks, ellipses or trailing punctuation the grader may add. */
const trimQuote = (quote: string) => quote.trim().replace(/^["'\s.]+/, '').replace(/["'\s.,;:!?]+$/, '');

/** The exact passage of `text` the quote refers to, or undefined when the candidate did not write it. */
export function findQuote(text: string, quote: string): string | undefined {
  if (quote.trim().length >= 2 && text.includes(quote.trim())) return quote.trim();
  const wanted = trimQuote(normalize(quote).norm);
  if (wanted.length < 2) return undefined;
  const { norm, map } = normalize(text);
  const at = norm.indexOf(wanted);
  if (at < 0) return undefined;
  return text.slice(map[at], map[at + wanted.length - 1]! + 1);
}
