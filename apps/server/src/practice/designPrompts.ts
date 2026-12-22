import { DESIGN_PHASES, FIRST_PHASE, formatClock, nextPhase, phaseBudgetsMs, phaseName, type SessionLength } from '@interview-prep/shared';
import type { PromptLoader } from '../ai/index.ts';
import type { BoardParts, PhaseStatus } from './design.ts';
import type { InterviewerPrompts } from './interviewerPrompts.ts';
import type { RoleContext } from './roleContext.ts';
import type { DesignStep } from './steps.ts';

/** The system design interviewer's prompts (`prompts/interviewer/system-design.md`, `design-*.md`; contracts/files.md). */
export const DESIGN_SYSTEM_PROMPT_ID = 'interviewer/system-design';

export interface DesignSetting {
  personaName: string;
  personaDescription: string;
  pushback: string;
  levelName: string;
  levelSummary: string;
  length: SessionLength;
  role?: RoleContext | undefined;
}

export interface DesignAnswer {
  status: PhaseStatus;
  /** Null when the session has no time limit. */
  timeLeftMs: number | null;
  board: BoardParts;
  step: DesignStep;
}

const NO_TIME_LIMIT = 'no time limit';
const TIME_UP = 'The time for this interview is up.';

export function createDesignPrompts(loader: PromptLoader, interviewer: Pick<InterviewerPrompts, 'roleContext'>) {
  function phasesText(length: SessionLength): string {
    const budgets = phaseBudgetsMs(length);
    return DESIGN_PHASES.map((p, i) => `${i + 1}. ${p.name} ${formatClock(budgets.get(p.id)!)}`).join('\n');
  }

  async function board(parts: BoardParts): Promise<string> {
    const blocks = [
      parts.diagram === undefined ? '' : await loader.render('interviewer/design-diagram', { diagram: parts.diagram }),
      parts.notes === undefined ? '' : await loader.render('interviewer/design-notes', { notes: parts.notes || '(empty)' }),
    ];
    return blocks.filter(Boolean).join('\n\n');
  }

  function instruction(a: DesignAnswer): Promise<string> {
    const next = nextPhase(a.status.phase);
    const nextName = next ? phaseName(next) : phaseName('wrap-up');
    if (a.step === 'close') return loader.render('interviewer/step-close', { reason: TIME_UP });
    if (a.step === 'design-wrap-up') return loader.render('interviewer/design-step-wrap-up');
    if (a.step === 'design-over') return loader.render('interviewer/design-step-over', { phase_name: phaseName(a.status.phase), next_phase: nextName });
    return loader.render('interviewer/design-step', { next_phase: nextName });
  }

  function phaseLine(a: DesignAnswer): Promise<string> {
    return loader.render('interviewer/design-phase', {
      phase_name: phaseName(a.status.phase),
      phase_used: formatClock(a.status.usedMs),
      phase_budget: formatClock(a.status.budgetMs),
      time_left: a.timeLeftMs === null ? NO_TIME_LIMIT : formatClock(a.timeLeftMs),
      skipped: a.status.skipped.length ? a.status.skipped.map(phaseName).join(', ') : 'none',
    });
  }

  return {
    system: async (s: DesignSetting) =>
      loader.render(DESIGN_SYSTEM_PROMPT_ID, {
        persona_name: s.personaName,
        persona_description: s.personaDescription,
        pushback: s.pushback,
        level_name: s.levelName,
        level_summary: s.levelSummary,
        phases: phasesText(s.length),
        role_context: await interviewer.roleContext(s.role, s.levelName),
      }),
    open: (question: string, length: SessionLength) =>
      loader.render('interviewer/design-open', { question, phase_name: phaseName(FIRST_PHASE), phase_budget: formatClock(phaseBudgetsMs(length).get(FIRST_PHASE)!) }),
    board,
    afterAnswer: async (answer: string, a: DesignAnswer) =>
      loader.render('interviewer/design-answer', { answer, phase: await phaseLine(a), board: await board(a.board), instruction: await instruction(a) }),
  };
}

export type DesignPrompts = ReturnType<typeof createDesignPrompts>;
