/**
 * Search folding (research R2): lowercase, no accents, and exactly one output character per input
 * character, so positions in the folded text are positions in the original.
 */
export function foldText(text: string): string {
  let folded = '';
  for (const ch of text) {
    const simple = ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    // Astral characters count two UTF-16 units; keep them as they are so offsets stay aligned.
    folded += ch.length === 1 && simple.length >= 1 ? simple[0] : ch;
  }
  return folded;
}

/** The distinct folded words of a search; none when it holds no letters or digits. */
export function searchTerms(query: string): string[] {
  return [...new Set(foldText(query).split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 0))];
}
