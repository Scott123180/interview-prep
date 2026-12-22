/**
 * Phrase matching shared by role practice (011): theme scores on the server and round names in
 * the browser use the same rule (research R3).
 */

/** Compatibility forms folded, lower case, punctuation and symbols as spaces, spacing collapsed. */
export function foldText(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Where the folded phrase starts a word of the folded text (offset in the folded text), or -1. */
function wordStart(foldedText: string, phrase: string): number {
  const folded = foldText(phrase);
  if (!folded) return -1;
  const at = ` ${foldedText}`.indexOf(` ${folded}`);
  return at;
}

/** Whether the phrase starts a word of the text ("scal" starts "Scaling"; not "rescaling"). */
export const startsWord = (text: string, phrase: string): boolean => wordStart(foldText(text), phrase) !== -1;

/** The earliest position in the folded text where one of the phrases starts a word, or -1. */
export function firstWordStart(text: string, phrases: readonly string[]): number {
  const folded = foldText(text);
  const found = phrases.map((p) => wordStart(folded, p)).filter((at) => at !== -1);
  return found.length > 0 ? Math.min(...found) : -1;
}
