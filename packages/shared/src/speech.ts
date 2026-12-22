/** Turning interviewer, coach and report text into speakable sentences (017, research R3, R4). */

/** The most text one speak request may carry. */
export const MAX_SPEAK_CHARS = 1000;
/** Longer sentences are cut at a comma or a space before this many characters. */
export const SENTENCE_MAX = 400;

const ABBREVIATIONS = new Set(['e.g', 'i.e', 'etc', 'vs', 'mr', 'mrs', 'ms', 'dr', 'st', 'approx']);
/** Sentence-ending punctuation, closing quotes or brackets, then whitespace. */
const BOUNDARY = /[.!?]+["'”’)\]]*\s+/g;

/** Text without Markdown marks, brackets or links, in one line. */
export function speakableText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, 'link')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*`~]+/g, '')
    .replace(/\[([^\]]*)\]/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function isAbbreviation(text: string, punctuationAt: number): boolean {
  const word = /([\p{L}.]+)$/u.exec(text.slice(0, punctuationAt))?.[1]?.toLowerCase() ?? '';
  return ABBREVIATIONS.has(word.replace(/\.$/, ''));
}

/** End offsets (after the whitespace) of each sentence boundary in the text. */
function boundaries(text: string): number[] {
  const ends: number[] = [];
  for (const match of text.matchAll(BOUNDARY)) {
    if (!isAbbreviation(text, match.index)) ends.push(match.index + match[0].length);
  }
  return ends;
}

/** A sentence over the limit, cut at the last comma (else space) before it. */
function cutLong(sentence: string): string[] {
  const pieces: string[] = [];
  let rest = sentence;
  while (rest.length > SENTENCE_MAX) {
    const head = rest.slice(0, SENTENCE_MAX);
    const comma = head.lastIndexOf(', ');
    const at = comma > SENTENCE_MAX / 2 ? comma + 1 : head.lastIndexOf(' ') > 0 ? head.lastIndexOf(' ') : SENTENCE_MAX;
    pieces.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  return rest ? [...pieces, rest] : pieces;
}

function clean(pieces: readonly string[]): string[] {
  return pieces.map(speakableText).filter((p) => /[\p{L}\p{N}]/u.test(p)).flatMap(cutLong);
}

/** Every sentence of a finished text, the last one with or without its punctuation. */
export function splitSentences(text: string): string[] {
  const ends = boundaries(text);
  const starts = [0, ...ends];
  return clean(starts.map((start, i) => text.slice(start, ends[i] ?? text.length)));
}

/** The complete sentences of streaming text after `from`, and the offset where the rest begins. */
export function takeSentences(text: string, from: number): { sentences: string[]; next: number } {
  const ends = boundaries(text).filter((end) => end > from);
  if (ends.length === 0) return { sentences: [], next: from };
  const starts = [from, ...ends.slice(0, -1)];
  return { sentences: clean(starts.map((start, i) => text.slice(start, ends[i]))), next: ends.at(-1)! };
}
