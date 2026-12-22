import { z } from 'zod';
import type { SessionLength } from './practiceApi.ts';

/** System design rounds (specs/020-system-design-round/data-model.md). */

export const DESIGN_TYPE = 'system-design';
export const isDesignType = (type: string) => type === DESIGN_TYPE;

export const DESIGN_PHASE_IDS = ['requirements', 'estimates', 'api', 'data-model', 'high-level', 'deep-dive', 'wrap-up'] as const;
export type DesignPhaseId = (typeof DESIGN_PHASE_IDS)[number];
export const DesignPhaseIdSchema = z.enum(DESIGN_PHASE_IDS);

/** The wireframe's phases and timeboxes for a 45-minute round (D-322). */
export const DESIGN_PHASES: readonly { id: DesignPhaseId; name: string; minutes: number }[] = [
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
const phaseIndex = (id: DesignPhaseId) => DESIGN_PHASE_IDS.indexOf(id);

export function nextPhase(id: DesignPhaseId): DesignPhaseId | null {
  return DESIGN_PHASE_IDS[phaseIndex(id) + 1] ?? null;
}

/** Each phase's timebox: the base scaled to the session minutes, in whole seconds (research R5). */
export function phaseBudgetsMs(length: SessionLength): Map<DesignPhaseId, number> {
  const scale = length.kind === 'minutes' ? length.minutes / BASE_DESIGN_MINUTES : 1;
  return new Map(DESIGN_PHASES.map((p) => [p.id, Math.round(p.minutes * scale * 60) * 1000]));
}

export interface PhaseChange {
  phase: DesignPhaseId;
  /** Elapsed session time (pauses excluded) when the phase became current. */
  atMs: number;
}

/** Time spent in each phase: the sum of its segments, the last one running to `elapsedMs`. */
export function phaseUsage(timeline: readonly PhaseChange[], elapsedMs: number): Map<DesignPhaseId, number> {
  const usage = new Map<DesignPhaseId, number>(DESIGN_PHASE_IDS.map((id) => [id, 0]));
  timeline.forEach((entry, i) => {
    const end = timeline[i + 1]?.atMs ?? elapsedMs;
    usage.set(entry.phase, usage.get(entry.phase)! + Math.max(0, end - entry.atMs));
  });
  return usage;
}

export const PHASE_STATES = ['current', 'done', 'skipped', 'upcoming'] as const;
export type PhaseState = (typeof PHASE_STATES)[number];

export const DesignPhaseViewSchema = z.object({
  id: DesignPhaseIdSchema,
  name: z.string(),
  budgetMs: z.number().int().min(0),
  usedMs: z.number().int().min(0),
  state: z.enum(PHASE_STATES),
});
export type DesignPhaseView = z.infer<typeof DesignPhaseViewSchema>;

/** Every phase with its timebox, time used and state (current, done, skipped, upcoming). */
export function designPhases(timeline: readonly PhaseChange[], elapsedMs: number, length: SessionLength): DesignPhaseView[] {
  const current = timeline.at(-1)?.phase ?? FIRST_PHASE;
  const visited = new Set(timeline.map((t) => t.phase));
  const furthest = Math.max(...[...visited].map(phaseIndex), phaseIndex(current));
  const budgets = phaseBudgetsMs(length);
  const usage = phaseUsage(timeline, elapsedMs);
  return DESIGN_PHASES.map((p, i) => {
    const state: PhaseState = p.id === current ? 'current' : visited.has(p.id) ? 'done' : i < furthest ? 'skipped' : 'upcoming';
    return { id: p.id, name: p.name, budgetMs: budgets.get(p.id)!, usedMs: Math.round(usage.get(p.id)!), state };
  });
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
export const PhaseRequestSchema = z.object({ phase: DesignPhaseIdSchema });
export const DiagramResponseSchema = z.object({ scene: SceneSchema.nullable(), issue: z.string().nullable() });
export type DiagramResponse = z.infer<typeof DiagramResponseSchema>;

/** Milliseconds as m:ss ("5:00", "12:07"). */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
