import type { Highlight, HighlightKind } from '@interview-prep/shared';

export type Segment = { text: string } | { text: string; kind: HighlightKind; note: string };

/** An answer split around its highlights (research R7): first occurrence of each, overlaps dropped. */
export function highlightSegments(text: string, highlights: readonly Highlight[]): Segment[] {
  const found = highlights
    .map((h) => ({ h, start: text.indexOf(h.quote) }))
    .filter((f) => f.start >= 0 && f.h.quote.length > 0)
    .sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let at = 0;
  for (const { h, start } of found) {
    if (start < at) continue;
    if (start > at) segments.push({ text: text.slice(at, start) });
    segments.push({ text: h.quote, kind: h.kind, note: h.note });
    at = start + h.quote.length;
  }
  if (at < text.length) segments.push({ text: text.slice(at) });
  return segments;
}
