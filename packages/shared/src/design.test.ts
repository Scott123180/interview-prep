import { describe, expect, it } from 'vitest';
import {
  DESIGN_PHASES,
  DesignFrontMatterSchema,
  DesignSaveRequestSchema,
  designPhases,
  formatClock,
  isDesignType,
  MAX_SCENE_ELEMENTS,
  nextPhase,
  phaseBudgetsMs,
  phaseUsage,
  SceneSchema,
} from './design.ts';

const MIN = 60_000;

describe('design phases', () => {
  it('lists the seven wireframe phases in order with their base timeboxes', () => {
    expect(DESIGN_PHASES.map((p) => [p.name, p.minutes])).toEqual([
      ['Requirements', 5], ['Estimates', 5], ['API', 5], ['Data model', 5], ['High-level design', 10], ['Deep dive', 10], ['Wrap-up', 5],
    ]);
  });

  it('recognises the system design type only', () => {
    expect(isDesignType('system-design')).toBe(true);
    expect(isDesignType('behavioral')).toBe(false);
  });

  it('gives the next phase, and none after wrap-up', () => {
    expect(nextPhase('requirements')).toBe('estimates');
    expect(nextPhase('wrap-up')).toBeNull();
  });
});

describe('phaseBudgetsMs', () => {
  it('uses the base timeboxes for a 45-minute session', () => {
    expect(phaseBudgetsMs({ kind: 'minutes', minutes: 45 }).get('high-level')).toBe(10 * MIN);
  });

  it('scales the timeboxes to the session minutes in whole seconds', () => {
    const budgets = phaseBudgetsMs({ kind: 'minutes', minutes: 35 });
    expect(budgets.get('requirements')).toBe(233_000);
    expect(budgets.get('deep-dive')).toBe(467_000);
  });

  it('keeps the base timeboxes for a question-count length', () => {
    expect(phaseBudgetsMs({ kind: 'questions', count: 1 }).get('api')).toBe(5 * MIN);
  });
});

describe('phaseUsage', () => {
  it('sums each phase segment, the last one running to now', () => {
    const usage = phaseUsage([{ phase: 'requirements', atMs: 0 }, { phase: 'estimates', atMs: 4 * MIN }, { phase: 'requirements', atMs: 6 * MIN }], 7 * MIN);
    expect(usage.get('requirements')).toBe(5 * MIN);
    expect(usage.get('estimates')).toBe(2 * MIN);
    expect(usage.get('api')).toBe(0);
  });
});

describe('designPhases', () => {
  it('marks the current phase, visited ones done, jumped-over ones skipped and the rest upcoming', () => {
    const timeline = [{ phase: 'requirements' as const, atMs: 0 }, { phase: 'high-level' as const, atMs: 3 * MIN }];
    const states = designPhases(timeline, 4 * MIN, { kind: 'minutes', minutes: 45 });
    expect(states.map((p) => p.state)).toEqual(['done', 'skipped', 'skipped', 'skipped', 'current', 'upcoming', 'upcoming']);
    expect(states[4]).toMatchObject({ id: 'high-level', usedMs: MIN, budgetMs: 10 * MIN });
  });

  it('keeps a later visited phase done when the person goes back', () => {
    const timeline = [{ phase: 'requirements' as const, atMs: 0 }, { phase: 'estimates' as const, atMs: MIN }, { phase: 'requirements' as const, atMs: 2 * MIN }];
    expect(designPhases(timeline, 3 * MIN, { kind: 'minutes', minutes: 45 }).slice(0, 3).map((p) => p.state)).toEqual(['current', 'done', 'upcoming']);
  });
});

describe('schemas', () => {
  it('reads the design front matter with defaults', () => {
    const parsed = DesignFrontMatterSchema.parse({ phase: 'requirements', timeline: [{ phase: 'requirements', at_ms: 0 }] });
    expect(parsed).toEqual({ phase: 'requirements', timeline: [{ phase: 'requirements', at_ms: 0 }], diagram: '', snapshots: [] });
  });

  it('refuses a design front matter without a timeline entry', () => {
    expect(DesignFrontMatterSchema.safeParse({ phase: 'requirements', timeline: [] }).success).toBe(false);
  });

  it('refuses a save request with neither a scene nor notes', () => {
    expect(DesignSaveRequestSchema.safeParse({}).success).toBe(false);
    expect(DesignSaveRequestSchema.safeParse({ notes: 'x' }).success).toBe(true);
  });

  it('refuses scenes with too many elements and keeps unknown element keys', () => {
    const many = Array.from({ length: MAX_SCENE_ELEMENTS + 1 }, (_, i) => ({ id: `e${i}`, type: 'rectangle' }));
    expect(SceneSchema.safeParse({ elements: many }).success).toBe(false);
    expect(SceneSchema.parse({ elements: [{ id: 'a', type: 'rectangle', x: 3 }] }).elements[0]).toEqual({ id: 'a', type: 'rectangle', x: 3 });
  });
});

describe('formatClock', () => {
  it('writes minutes and zero-padded seconds', () => {
    expect([0, 5 * MIN, 727_400].map((ms) => formatClock(ms))).toEqual(['0:00', '5:00', '12:07']);
  });
});
