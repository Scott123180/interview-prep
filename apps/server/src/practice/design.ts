import { createHash } from 'node:crypto';
import {
  type DesignFrontMatter,
  type DesignPhaseId,
  type DesignView,
  designPhases,
  EMPTY_DIAGRAM,
  FIRST_PHASE,
  nextPhase,
  type PhaseChange,
  type SessionLength,
} from '@interview-prep/shared';

/** What changed on the board since the interviewer last saw it (research R3). */
export interface BoardParts {
  diagram?: string;
  notes?: string;
}

/** The current phase and its timing, for the interviewer's message. */
export interface PhaseStatus {
  phase: DesignPhaseId;
  usedMs: number;
  budgetMs: number;
  over: boolean;
  skipped: DesignPhaseId[];
}

const hashOf = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

/** A system design session's phases, diagram text, notes and what the interviewer has seen (data-model.md). */
export function createDesignState(init: { length: SessionLength }) {
  const timeline: PhaseChange[] = [{ phase: FIRST_PHASE, atMs: 0 }];
  const snapshots: DesignFrontMatter['snapshots'] = [];
  let suggested: DesignPhaseId | null = null;
  let diagram = EMPTY_DIAGRAM;
  let notes = '';
  let snapshotted = EMPTY_DIAGRAM;
  // Empty notes are never worth sending; the empty diagram is, once.
  const sent: { diagram: string | undefined; notes: string } = { diagram: undefined, notes: hashOf('') };

  const phase = () => timeline.at(-1)!.phase;
  const phases = (elapsedMs: number) => designPhases(timeline, elapsedMs, init.length);

  function setPhase(id: DesignPhaseId, atMs: number): boolean {
    if (id === phase()) return false;
    timeline.push({ phase: id, atMs: Math.max(atMs, timeline.at(-1)!.atMs) });
    suggested = null;
    return true;
  }

  function board(full: boolean): BoardParts {
    const parts: BoardParts = {};
    if (full || hashOf(diagram) !== sent.diagram) parts.diagram = diagram;
    if (full ? notes !== '' : hashOf(notes) !== sent.notes) parts.notes = notes;
    return parts;
  }

  function markSent(parts: BoardParts): void {
    if (parts.diagram !== undefined) sent.diagram = hashOf(parts.diagram);
    if (parts.notes !== undefined) sent.notes = hashOf(parts.notes);
  }

  function status(elapsedMs: number): PhaseStatus {
    const all = phases(elapsedMs);
    const current = all.find((p) => p.state === 'current')!;
    return { phase: current.id, usedMs: current.usedMs, budgetMs: current.budgetMs, over: current.usedMs > current.budgetMs, skipped: all.filter((p) => p.state === 'skipped').map((p) => p.id) };
  }

  return {
    phase,
    setPhase,
    board,
    markSent,
    status,
    suggestNext: () => void (suggested = nextPhase(phase())),
    clearSuggestion: () => void (suggested = null),
    save(update: BoardParts): void {
      if (update.diagram !== undefined) diagram = update.diagram;
      if (update.notes !== undefined) notes = update.notes;
    },
    snapshot(answer: number): void {
      if (diagram === snapshotted) return;
      snapshotted = diagram;
      snapshots.push({ answer, diagram });
    },
    notes: () => notes,
    frontMatter: (): DesignFrontMatter => ({ phase: phase(), timeline: timeline.map((t) => ({ phase: t.phase, at_ms: t.atMs })), diagram, snapshots: [...snapshots] }),
    view: (elapsedMs: number): DesignView => ({ phase: phase(), phases: phases(elapsedMs), suggested, diagram, notes }),
  };
}

export type DesignState = ReturnType<typeof createDesignState>;
