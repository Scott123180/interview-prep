import { z } from 'zod';
import type { SessionLength } from './practiceApi.ts';
import { type PhaseDef, phaseAfter, roundBudgetsMs as budgetsOf, type RoundPhaseChange as GenericPhaseChange, roundUsage as usageOf, phaseViewSchema, roundPhases } from './phases.ts';

/** System design rounds (specs/020-system-design-round/data-model.md). */

export const DESIGN_TYPE = 'system-design';
export const isDesignType = (type: string) => type === DESIGN_TYPE;

export const DESIGN_PHASE_IDS = ['requirements', 'estimates', 'api', 'data-model', 'high-level', 'deep-dive', 'wrap-up'] as const;
export type DesignPhaseId = (typeof DESIGN_PHASE_IDS)[number];
export const DesignPhaseIdSchema = z.enum(DESIGN_PHASE_IDS);

/** The wireframe's phases and timeboxes for a 45-minute round (D-322). */
export const DESIGN_PHASES: readonly PhaseDef<DesignPhaseId>[] = [
  { id: 'requirements', name: 'Requirements', minutes: 5 },
  { id: 'estimates', name: 'Estimates', minutes: 5 },
  { id: 'api', name: 'API', minutes: 5 },
  { id: 'data-model', name: 'Data model', minutes: 5 },
  { id: 'high-level', name: 'High-level design', minutes: 10 },
  { id: 'deep-dive', name: 'Deep dive', minutes: 10 },
  { id: 'wrap-up', name: 'Wrap-up', minutes: 5 },
];
export const BASE_DESIGN_MINUTES = 45;
export const FIRST_PHASE: DesignPhaseId = 'requirements';

export const phaseName = (id: DesignPhaseId) => DESIGN_PHASES.find((p) => p.id === id)!.name;

export function nextPhase(id: DesignPhaseId): DesignPhaseId | null {
  return phaseAfter(DESIGN_PHASES, id);
}

/** Each phase's timebox: the base scaled to the session minutes, in whole seconds (research R5). */
export function phaseBudgetsMs(length: SessionLength): Map<DesignPhaseId, number> {
  return budgetsOf(DESIGN_PHASES, BASE_DESIGN_MINUTES, length);
}

export type PhaseChange = GenericPhaseChange<DesignPhaseId>;

/** Time spent in each phase: the sum of its segments, the last one running to `elapsedMs`. */
export function phaseUsage(timeline: readonly PhaseChange[], elapsedMs: number): Map<DesignPhaseId, number> {
  return usageOf(DESIGN_PHASES, timeline, elapsedMs);
}

export const DesignPhaseViewSchema = phaseViewSchema(DesignPhaseIdSchema);
export type DesignPhaseView = z.infer<typeof DesignPhaseViewSchema>;

/** Every phase with its timebox, time used and state (current, done, skipped, upcoming). */
export function designPhases(timeline: readonly PhaseChange[], elapsedMs: number, length: SessionLength): DesignPhaseView[] {
  return roundPhases(DESIGN_PHASES, BASE_DESIGN_MINUTES, timeline, elapsedMs, length);
}

/** `session.md` front matter key `design` (contracts/files.md). */
export const DesignFrontMatterSchema = z.object({
  phase: DesignPhaseIdSchema,
  timeline: z.array(z.object({ phase: DesignPhaseIdSchema, at_ms: z.number().int().min(0) })).min(1),
  diagram: z.string().default(''),
  snapshots: z.array(z.object({ answer: z.number().int().min(1), diagram: z.string() })).default([]),
});
export type DesignFrontMatter = z.infer<typeof DesignFrontMatterSchema>;

/** `SessionView.design` (present only for system design sessions). */
export const DesignViewSchema = z.object({
  phase: DesignPhaseIdSchema,
  phases: z.array(DesignPhaseViewSchema),
  suggested: DesignPhaseIdSchema.nullable(),
  diagram: z.string(),
  notes: z.string(),
});
export type DesignView = z.infer<typeof DesignViewSchema>;

export const MAX_SCENE_ELEMENTS = 5000;
export const MAX_NOTES_LENGTH = 100_000;
/** Request bodies of a diagram save. */
export const MAX_DESIGN_BODY_BYTES = 2 * 1024 * 1024;

/** One canvas element: only `id` and `type` are checked; every other key is kept as it is. */
export const SceneElementSchema = z.looseObject({ id: z.string().min(1), type: z.string().min(1) });
export type SceneElement = z.infer<typeof SceneElementSchema>;
export const SceneSchema = z.object({
  elements: z.array(SceneElementSchema).max(MAX_SCENE_ELEMENTS, `A diagram holds at most ${MAX_SCENE_ELEMENTS.toLocaleString('en')} elements.`),
});
export type Scene = z.infer<typeof SceneSchema>;

/** `sessions/<id>/diagram.excalidraw`: Excalidraw's own JSON scene (D-328). */
export const SceneFileSchema = SceneSchema.extend({ type: z.literal('excalidraw'), version: z.number().int() });

export const DesignSaveRequestSchema = z
  .object({
    scene: SceneSchema.optional(),
    notes: z.string().max(MAX_NOTES_LENGTH, `Notes are limited to ${MAX_NOTES_LENGTH.toLocaleString('en')} characters.`).optional(),
  })
  .refine((r) => r.scene !== undefined || r.notes !== undefined, { message: 'Send the diagram, the notes or both.', path: ['scene'] });
export type DesignSaveRequest = z.infer<typeof DesignSaveRequestSchema>;

export const DesignSavedSchema = z.object({ savedAt: z.string(), diagram: z.string() });
/** POST /api/sessions/:id/phase: a phase id of the session's round (design 020, coding 021); the round checks it. */
export const PhaseRequestSchema = z.object({ phase: z.string().trim().min(1).max(40) });
export const DiagramResponseSchema = z.object({ scene: SceneSchema.nullable(), issue: z.string().nullable() });
export type DiagramResponse = z.infer<typeof DiagramResponseSchema>;

/** Milliseconds as m:ss ("5:00", "12:07"). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
