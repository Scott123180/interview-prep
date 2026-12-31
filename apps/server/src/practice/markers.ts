import type { Marker } from './steps.ts';

const MARKERS: readonly Marker[] = ['FOLLOW_UP', 'NEXT', 'END', 'NEXT_PHASE', 'SMALL_TALK'];
const MAX_HELD = 16;

export interface MarkerFilter {
  /** The part of `piece` to show now (text that might still be a marker is held back). */
  push(piece: string): string;
  /** Whatever is still held back when the reply ends. */
  end(): string;
  marker(): Marker | undefined;
}

type Decision = { held: true } | { held: false; marker?: Marker; rest: string };

function decide(buffer: string): Decision {
  const text = buffer.trimStart();
  if (text === '' || '[['.startsWith(text)) return { held: true };
  if (!text.startsWith('[[')) return { held: false, rest: text };
  const close = text.indexOf(']]');
  if (close === -1) return text.length < MAX_HELD ? { held: true } : { held: false, rest: text };
  const name = text.slice(2, close) as Marker;
  return MARKERS.includes(name) ? { held: false, marker: name, rest: text.slice(close + 2).trimStart() } : { held: false, rest: text };
}

/** Removes a leading turn marker (`[[FOLLOW_UP]]`, `[[NEXT]]`, `[[END]]`) from a streamed reply (FR-019a). */
export function createMarkerFilter(): MarkerFilter {
  let buffer = '';
  let decided = false;
  let trimming = false;
  let found: Marker | undefined;
  function push(piece: string): string {
    if (decided) {
      if (!trimming) return piece;
      const shown = piece.trimStart();
      trimming = shown === '';
      return shown;
    }
    buffer += piece;
    const decision = decide(buffer);
    if (decision.held) return '';
    decided = true;
    found = decision.marker;
    trimming = found !== undefined && decision.rest === '';
    return decision.rest;
  }
  return {
    push,
    end: () => (decided ? '' : buffer.trimStart()),
    marker: () => found,
  };
}
