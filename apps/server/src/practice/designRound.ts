import { type DesignSaveRequest, DesignPhaseIdSchema, type SessionLength, serializeDiagram } from '@interview-prep/shared';
import type { DesignState } from './design.ts';
import { DESIGN_SYSTEM_PROMPT_ID, type DesignPrompts } from './designPrompts.ts';
import { PracticeError } from './errors.ts';
import type { Round } from './round.ts';
import { designStep, type DesignStep, designTurnKind } from './steps.ts';
import type { SessionStore } from './store.ts';

export interface DesignRoundDeps {
  id: string;
  length: SessionLength;
  state: DesignState;
  prompts: DesignPrompts;
  store: Pick<SessionStore, 'writeDiagram' | 'writeNotes'>;
  now(): number;
}

/** A system design round (020) on the round seam: phases, diagram and notes (D-348). */
export function createDesignRound(deps: DesignRoundDeps) {
  const { state, prompts } = deps;
  const round: Round = {
    promptId: DESIGN_SYSTEM_PROMPT_ID,
    open: (question) => prompts.open(question.text, deps.length),
    async afterAnswer(answer, clock) {
      const status = state.status(clock.elapsedMs);
      const step = designStep({ timeUp: clock.timeUp, phase: status.phase, over: status.over });
      const board = state.board(false);
      const message = await prompts.afterAnswer(answer, { status, timeLeftMs: clock.timeLeftMs, board, step });
      return {
        step,
        message,
        commit(answerNumber) {
          state.markSent(board);
          state.snapshot(answerNumber);
          state.clearSuggestion();
        },
      };
    },
    turnKind: (step, marker) => designTurnKind(step as DesignStep | 'open', marker),
    onReply: (kind, marker) => {
      if (marker === 'NEXT_PHASE' && kind === 'follow-up') state.suggestNext();
    },
    resumeContext: () => prompts.board(state.board(true)),
    setPhase(id, atMs) {
      const phase = DesignPhaseIdSchema.safeParse(id);
      if (!phase.success) throw new PracticeError('invalid_request', `There is no phase "${id}" in a system design round.`, 400, 'phase');
      return state.setPhase(phase.data, atMs);
    },
    finish: async () => undefined,
    frontMatter: () => ({ design: state.frontMatter() }),
    view: (elapsedMs) => ({ design: state.view(elapsedMs) }),
  };

  /** Save the scene (deleted elements dropped) and/or the notes, and the new diagram text (FR-008, FR-018). */
  async function save(request: DesignSaveRequest): Promise<{ savedAt: string; diagram: string }> {
    if (request.scene) {
      const elements = request.scene.elements.filter((e) => e.isDeleted !== true);
      await deps.store.writeDiagram(deps.id, elements);
      state.save({ diagram: serializeDiagram(elements) });
    }
    if (request.notes !== undefined) {
      await deps.store.writeNotes(deps.id, request.notes);
      state.save({ notes: request.notes });
    }
    return { savedAt: new Date(deps.now()).toISOString(), diagram: state.frontMatter().diagram };
  }

  return { kind: 'design' as const, round, state, save };
}

export type DesignRound = ReturnType<typeof createDesignRound>;
