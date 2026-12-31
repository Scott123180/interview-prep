import { Hono } from 'hono';
import type { AiRuntime } from './ai/index.ts';
import type { ContentLibrary } from './content/index.ts';
import { apiError } from './errors.ts';
import { aiRoutes } from './routes/ai.ts';
import { contentRoutes } from './routes/content.ts';
import { healthRoutes } from './routes/health.ts';
import { createCollectionStore, createQuestionWriter } from './questionBank/index.ts';
import { libraryRoutes } from './routes/library.ts';
import { createImporter } from './questionImport/index.ts';
import { importRoutes } from './routes/import.ts';
import { createPracticeService, createSavedAudio } from './practice/index.ts';
import { practiceRoutes } from './routes/practice.ts';
import { codingRoutes } from './routes/coding.ts';
import { type CodeRunner, type CodingService, createCodingService, offlineExec } from './coding/index.ts';
import { type CodingConfig, DEFAULT_CODING_CONFIG } from '@interview-prep/shared';
import { audioRoutes } from './routes/audio.ts';
import { createFeedbackService } from './feedback/index.ts';
import { feedbackRoutes } from './routes/feedback.ts';
import { questionBankRoutes } from './routes/questionBank.ts';
import { createHistoryService } from './history/index.ts';
import { historyRoutes } from './routes/history.ts';
import { createRoleService } from './roles/index.ts';
import { roleRoutes } from './routes/roles.ts';
import { createResearchService } from './research/index.ts';
import { researchRoutes } from './routes/research.ts';
import { createInbox } from './inbox/index.ts';
import { createOfferService } from './offers/index.ts';
import { offerRoutes } from './routes/offers.ts';
import { createStoryService } from './stories/index.ts';
import { storyRoutes } from './routes/stories.ts';
import type { HistoryService } from './history/index.ts';
import { keyPointsOf } from '@interview-prep/shared';
import { inboxRoutes } from './routes/inbox.ts';
import type { Timers, WatchSource } from './content/index.ts';
import { createPlanService, type PlanService } from './plan/index.ts';
import { planRoutes } from './routes/plan.ts';
import { createPickService } from './picks/index.ts';
import { createTodayService } from './today/index.ts';
import { pickRoutes } from './routes/picks.ts';
import { todayRoutes } from './routes/today.ts';
import { createTrendsService } from './trends/index.ts';
import { createLoopService } from './loops/index.ts';
import { loopRoutes } from './routes/loops.ts';
import { trendsRoutes } from './routes/trends.ts';
import { createSoloService } from './solo/index.ts';
import { soloRoutes } from './routes/solo.ts';
import { createCoachService } from './coach/index.ts';
import { coachRoutes } from './routes/coach.ts';
import type { SttRuntime } from './stt/index.ts';
import { sttRoutes } from './routes/stt.ts';
import type { TtsRuntime } from './tts/index.ts';
import { ttsRoutes } from './routes/tts.ts';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export type AppEnv = Readonly<Record<string, string | undefined>>;

export interface AppDeps {
  /** Environment variables (INTERVIEW_PREP_CONFIG, XDG_CONFIG_HOME). Injected so tests stay isolated. */
  env: AppEnv;
  /** The user's home folder, used to expand `~`. */
  homeDir: string;
  /** The content index (built-in content plus the library folder). */
  content: ContentLibrary;
  /** The AI layer (feature 005): providers per job, Settings view, tests. */
  ai: AiRuntime;
  /** Clock and randomness for practice sessions; tests inject fixed ones. */
  practice?: { now?: () => number; random?: () => number };
  /** Clock for role timestamps and next dates; tests inject a fixed one. */
  roles?: { now?: () => number };
  /** The inbox's clock and watched-folder source (010); without a source nothing is watched. */
  inbox?: { now?: () => number; watchSource?: WatchSource; timers?: Timers };
  /** The plan's clock (012); defaults to the roles clock. */
  plan?: { now?: () => number };
  /** The coach's clock (015); defaults to the plan clock. */
  coach?: { now?: () => number };
  /** Speech to text (016); without it, voice answers and Settings › Speech to text answer 503. */
  stt?: SttRuntime;
  /** Voices (017); without it, Settings › Voices and speaking answer 503. */
  tts?: TtsRuntime;
  /**
   * Coding rounds (021, 033): the container service (runner, Settings › Code runner, setup) and
   * `config/coding.yaml`. Without a service no container tool is used: runs answer "not available".
   * A runner replaces the service's runner (tests).
   */
  coding?: { service?: CodingService; runner?: CodeRunner; config?: CodingConfig };
}

/** Build the API. Routes are tested in-process with `app.request()`; no port is opened. */
export function createApp(deps: AppDeps): Hono {
  const app = new Hono();
  // DNS-rebinding guard: the server binds to loopback, so only loopback host names are legitimate.
  app.use('*', async (c, next) => {
    if (!LOCAL_HOSTS.has(new URL(c.req.url).hostname)) {
      return c.json(apiError('forbidden_host', 'This app only answers requests addressed to localhost.'), 403);
    }
    await next();
  });
  app.route('/api', healthRoutes);
  app.route('/api', libraryRoutes(deps));
  app.route('/api', aiRoutes(deps.ai));
  app.route('/api', sttRoutes(deps.stt));
  app.route('/api', ttsRoutes(deps.tts));
  const collections = createCollectionStore(deps.content);
  app.route('/api', contentRoutes(deps.content, collections.smartFilter));
  const writer = createQuestionWriter(deps.content);
  app.route('/api', questionBankRoutes({ writer, collections }));
  const importer = createImporter({ content: deps.content, writer, collections, ai: deps.ai });
  app.route('/api', importRoutes(importer));
  const roles = createRoleService({ content: deps.content, ai: deps.ai, now: deps.roles?.now });
  // History is built after practice, which needs stories: the story view reads its facts late (plan Complexity Tracking).
  const late: { history?: HistoryService } = {};
  const stories = createStoryService({ content: deps.content, roles, now: deps.roles?.now, facts: () => late.history?.facts() ?? Promise.resolve([]) });
  const codingConfig = deps.coding?.config ?? DEFAULT_CODING_CONFIG;
  const codingService = deps.coding?.service ?? createCodingService({ config: codingConfig, images: [], exec: offlineExec });
  const runner = deps.coding?.runner ?? codingService.runner;
  const practice = createPracticeService({ content: deps.content, ai: deps.ai, smartFilter: collections.smartFilter, roles, stories, stt: deps.stt, coding: { runner, config: codingConfig }, ...deps.practice });
  app.route('/api', practiceRoutes(practice));
  app.route('/api', codingRoutes(practice, codingService));
  app.route('/api', audioRoutes(createSavedAudio({ libraryDir: () => deps.content.roots().libraryDir, isRunning: practice.isRunning })));
  const roleValues = async (slug: string) => {
    const detail = await roles.get(slug).catch(() => undefined);
    return detail && { company: detail.role.company, values: detail.role.values };
  };
  const gradingStory = async (slug: string) => {
    const story = await stories.story(slug);
    return story && { slug: story.slug, title: story.title, points: keyPointsOf(story) };
  };
  const feedback = createFeedbackService({ content: deps.content, ai: deps.ai, practice, roleValues, story: gradingStory, now: deps.practice?.now });
  app.route('/api', feedbackRoutes(feedback));
  // History reads the plan's view for plan weeks (030); the plan service is built later and reads history's facts.
  const latePlans: { plans?: PlanService } = {};
  const history = createHistoryService({ content: deps.content, practice, feedback, roles, plan: async () => (latePlans.plans ? (await latePlans.plans.view()).plan : null) });
  late.history = history;
  app.route('/api', storyRoutes({ stories, content: deps.content, feedback, practice }));
  app.route('/api', historyRoutes(history));
  app.route('/api', loopRoutes(createLoopService({ content: deps.content, practice, history, roles, now: deps.practice?.now })));
  app.route('/api', roleRoutes(roles));
  const offers = createOfferService({ content: deps.content, roles, ai: deps.ai, now: deps.roles?.now });
  app.route('/api', offerRoutes(offers));
  app.route('/api', researchRoutes(createResearchService({ content: deps.content, ai: deps.ai, roles, importer, writer, collections, now: deps.roles?.now })));
  const inbox = createInbox({ content: deps.content, ai: deps.ai, roles, importer, stories, offers, now: deps.inbox?.now ?? deps.roles?.now, ...deps.inbox });
  app.route('/api', inboxRoutes(inbox));
  const planNow = deps.plan?.now ?? deps.roles?.now;
  const plans = createPlanService({ content: deps.content, ai: deps.ai, roles, history, inbox, now: planNow });
  latePlans.plans = plans;
  app.route('/api', planRoutes(plans));
  const picks = createPickService({ content: deps.content, ai: deps.ai, plans, roles, history, stories, now: planNow });
  app.route('/api', pickRoutes(picks));
  app.route('/api', trendsRoutes(createTrendsService({ content: deps.content, history, plans })));
  // Solo coding (036): attempts are session files; the plan's target level drives "Only my level".
  const targetLevel = async () => {
    const intake = (await plans.intake()).intake;
    return intake?.targetLevels.ic ?? intake?.targetLevels.em;
  };
  app.route('/api', soloRoutes(createSoloService({ content: deps.content, history, targetLevel, runner: () => runner, ai: deps.ai, now: deps.practice?.now })));
  const coach = createCoachService({ content: deps.content, ai: deps.ai, plans, roles, history, feedback, inbox, stories, offers, now: deps.coach?.now ?? planNow });
  app.route('/api', coachRoutes(coach));
  app.route('/api', todayRoutes(createTodayService({ plans, roles, history, inbox, coach })));
  app.notFound((c) => c.json(apiError('not_found', `No API route for ${c.req.method} ${c.req.path}.`), 404));
  app.onError((error, c) => {
    console.error(error);
    return c.json(apiError('internal_error', `Something went wrong on the app server: ${error.message}`), 500);
  });
  return app;
}
