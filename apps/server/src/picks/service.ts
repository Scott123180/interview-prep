import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type PicksFile, type PicksView, PICKS_FILE, PICK_LIMITS } from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import type { HistoryService } from '../history/index.ts';
import type { PlanService } from '../plan/index.ts';
import { BankError, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { activeRoleRounds, catalogOf, type PickContext, type StoryPicks } from './context.ts';
import { basisOf, readPicks, renderPicks } from './file.ts';
import { rank, type Ranked } from './score.ts';
import { pickView, shownPicks } from './view.ts';
import { createWording } from './wording.ts';

export interface PickServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  plans: Pick<PlanService, 'view'>;
  roles: Pick<RoleService, 'list' | 'get'>;
  history: Pick<HistoryService, 'facts'>;
  /** The story bank (019): story candidates come from its stories and coverage gaps. */
  stories?: { picks(): Promise<StoryPicks> };
  /** Clock for `generated_at`; tests inject a fixed one. */
  now?: () => number;
}

/** The library's state: no library, no plan (`ctx` null), or the inputs of the pick. */
interface State {
  dir: string | undefined;
  today: string;
  ctx: PickContext | null;
}

interface Evaluated {
  ranked: Ranked[];
  basis: string;
  file: PicksFile | null;
}

const PLAN_DIR = ['plans', 'main'] as const;
const notOffered = () => new BankError('not_found', 'That pick is no longer offered.', 404);

/** The coach's pick (specs/013-today-and-picks): view, refresh (one shared coach call) and Not today. */
export function createPickService(options: PickServiceOptions) {
  const { content, plans, roles, history } = options;
  const now = options.now ?? Date.now;
  const wording = createWording(options.ai);
  const queue = serialized();
  let inflight: Promise<PicksView> | null = null;

  async function load(): Promise<State> {
    const planView = await plans.view();
    const libraryDir = content.roots().libraryDir;
    const dir = libraryDir === undefined ? undefined : join(libraryDir, ...PLAN_DIR);
    if (!planView.plan || dir === undefined) return { dir, today: planView.today, ctx: null };
    const [rounds, facts, stories] = await Promise.all([activeRoleRounds(roles), history.facts(), options.stories?.picks().catch(() => undefined)]);
    // Solo coding attempts (036) never rescore the picks (FR-044, FR-045); their plan items reach the picks through the plan.
    const interviews = facts.filter((f) => !f.solo);
    return { dir, today: planView.today, ctx: { today: planView.today, plan: planView.plan, roles: rounds, facts: interviews, catalog: catalogOf(content.snapshot()), stories } };
  }

  const readFileIn = async (dir: string) => readPicks(await readFile(join(dir, PICKS_FILE), 'utf8').catch(() => undefined));
  const writeFileIn = (dir: string, file: PicksFile) => writeFileAtomic(join(dir, PICKS_FILE), renderPicks(file));

  async function evaluate(dir: string, ctx: PickContext): Promise<Evaluated> {
    const ranked = rank(ctx);
    const basis = basisOf({ today: ctx.today, plan: ctx.plan, facts: ctx.facts, top: ranked.slice(0, PICK_LIMITS.shown).map((r) => r.key) });
    return { ranked, basis, file: await readFileIn(dir) };
  }

  async function answer(state: State, evaluated?: Evaluated): Promise<PicksView> {
    const base: PicksView = {
      library: state.dir !== undefined, hasPlan: state.ctx !== null, today: state.today, pick: null, alternates: [], wording: 'template', failure: null, generatedAt: null, setAside: 0, coach: await wording.setting(),
    };
    if (!state.ctx || state.dir === undefined) return base;
    const { ranked, basis, file } = evaluated ?? (await evaluate(state.dir, state.ctx));
    const shown = shownPicks(ranked, file, basis, state.today);
    const [pick, ...alternates] = shown.list.map((r) => pickView(r, state.ctx!));
    return { ...base, pick: pick ?? null, alternates, wording: shown.wording, failure: shown.failure, generatedAt: shown.generatedAt, setAside: shown.setAside };
  }

  /** The picks now; never calls the AI (D-191). */
  const view = async () => answer(await load());

  /** Word the top 3 once; an AI failure keeps the template reasons with its message (FR-010, D-197). */
  async function word(top: Ranked[], ctx: PickContext): Promise<Pick<PicksFile, 'wording' | 'failure' | 'picks'>> {
    const toSaved = (list: Ranked[]) => list.map((r) => ({ key: r.key, title: r.title, score: r.score, parts: r.parts, reasons: r.reasons }));
    try {
      return { wording: 'coach', picks: toSaved(await wording.word(top, ctx)) };
    } catch (error) {
      if (!isAiFailure(error)) throw error;
      console.warn(`Coach's pick wording failed (${error.source}, ${error.kind}): ${error.detail}`);
      return { wording: 'template', failure: error.userMessage.slice(0, PICK_LIMITS.failure), picks: toSaved(top) };
    }
  }

  async function runRefresh(force: boolean): Promise<PicksView> {
    const state = await load();
    const dir = state.dir ?? (await writableLibrary(content.roots()));
    if (!state.ctx) return answer(state);
    const evaluated = await evaluate(dir, state.ctx);
    // Word what will be shown: picks set aside today are left out (FR-012).
    const aside = new Set(evaluated.file?.day === state.today ? evaluated.file.not_today : []);
    const top = evaluated.ranked.filter((r) => !aside.has(r.key)).slice(0, PICK_LIMITS.shown);
    if (top.length === 0 || (!force && shownPicks(evaluated.ranked, evaluated.file, evaluated.basis, state.today).wording !== 'pending')) return answer(state, evaluated);
    const worded = await word(top, state.ctx);
    const ai = await wording.setting();
    const written = await queue(async () => {
      const current = await readFileIn(dir);
      const file: PicksFile = { day: state.today, not_today: current?.day === state.today ? current.not_today : [], generated_at: new Date(now()).toISOString(), basis: evaluated.basis, ai, ...worded };
      await writeFileIn(dir, file);
      return file;
    });
    return answer(state, { ...evaluated, file: written });
  }

  /** Word today's picks when the saved ones are out of date (or always with `force`); concurrent calls share one run (FR-011). */
  function refresh(input: { force?: boolean } = {}): Promise<PicksView> {
    inflight ??= runRefresh(input.force === true).finally(() => {
      inflight = null;
    });
    return inflight;
  }

  /** Set a shown pick aside for the rest of the day; no AI call (FR-012, D-192). */
  function notToday(key: string): Promise<PicksView> {
    return queue(async () => {
      const state = await load();
      const dir = state.dir ?? (await writableLibrary(content.roots()));
      const shown = await answer(state);
      if (![shown.pick, ...shown.alternates].some((p) => p?.key === key)) throw notOffered();
      const file = await readFileIn(dir);
      const next: PicksFile = file?.day === state.today ? { ...file, not_today: [...file.not_today, key] } : { day: state.today, not_today: [key], picks: [] };
      await writeFileIn(dir, next);
      return answer(state);
    });
  }

  return { view, refresh, notToday };
}

export type PickService = ReturnType<typeof createPickService>;
