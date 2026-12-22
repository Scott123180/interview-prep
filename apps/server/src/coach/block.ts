import { type CoachProposalBlock, CoachProposalBlockSchema } from '@interview-prep/shared';

/**
 * The coach's `<plan-change>` block (research R3, D-226): a stream filter that never forwards the
 * block, and the check of what it held. Pure.
 */

export const OPEN_MARKER = '<plan-change>';
export const CLOSE_MARKER = '</plan-change>';

export interface RawBlock {
  body: string;
  closed: boolean;
}

export interface FilterEnd {
  /** Text not forwarded yet (a held tail, text after the block). */
  flush: string;
  /** The whole visible reply, trimmed. */
  text: string;
  block: RawBlock | null;
}

/** How many characters at the end of `text` could start the open marker. */
function heldLength(text: string): number {
  for (let n = Math.min(OPEN_MARKER.length - 1, text.length); n > 0; n -= 1) if (OPEN_MARKER.startsWith(text.slice(-n))) return n;
  return 0;
}

/** Everything after the first block's end marker, with any later block removed. */
function afterBlock(raw: string): { body: string; closed: boolean; after: string } {
  const end = raw.indexOf(CLOSE_MARKER);
  if (end < 0) return { body: raw, closed: false, after: '' };
  const after = raw.slice(end + CLOSE_MARKER.length).replace(/<plan-change>[\s\S]*?(<\/plan-change>|$)/g, '');
  return { body: raw.slice(0, end), closed: true, after };
}

export function createBlockFilter() {
  let visible = '';
  let held = '';
  let raw: string | null = null;
  return {
    /** The part of `piece` that can be shown now. */
    push(piece: string): string {
      if (raw !== null) {
        raw += piece;
        return '';
      }
      const text = held + piece;
      const open = text.indexOf(OPEN_MARKER);
      const shown = open >= 0 ? text.slice(0, open) : text.slice(0, text.length - heldLength(text));
      if (open >= 0) raw = text.slice(open + OPEN_MARKER.length);
      held = open >= 0 ? '' : text.slice(shown.length);
      visible += shown;
      return shown;
    },
    end(): FilterEnd {
      if (raw === null) return { flush: held, text: (visible + held).trim(), block: null };
      const { body, closed, after } = afterBlock(raw);
      return { flush: after, text: (visible + after).trim(), block: { body, closed } };
    },
  };
}

export type BlockRead = { ok: true; block: CoachProposalBlock } | { ok: false };

const unfenced = (body: string) => body.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');

/** The block checked as JSON and with the schema; anything else is unreadable. */
export function readBlock(raw: RawBlock): BlockRead {
  if (!raw.closed) return { ok: false };
  let json: unknown;
  try {
    json = JSON.parse(unfenced(raw.body));
  } catch {
    return { ok: false };
  }
  const parsed = CoachProposalBlockSchema.safeParse(json);
  return parsed.success ? { ok: true, block: parsed.data } : { ok: false };
}

export const UNREADABLE_BLOCK = 'The coach suggested a plan change, but it could not be read.';
