import { type AiJob, type AiSettingsView, type AiTestResult, CLAUDE_MODELS, type JobSetting, jobSettingProblem, WEB_TOOL_JOBS } from '@interview-prep/shared';
import { z } from 'zod';
import type { AppEnv } from '../app.ts';
import { createAntigravityProvider } from './antigravity/provider.ts';
import { checkAntigravity } from './antigravity/status.ts';
import { createClaudeProvider } from './claude/provider.ts';
import { checkClaude } from './claude/status.ts';
import { createFakeProvider, type FakeScript, loadFakeScript } from './fake/provider.ts';
import { type FailureSource, isAiFailure } from './failures.ts';
import { type CliSpawner, nodeSpawner } from './process/spawner.ts';
import { WORKSPACE_ROOT } from './process/workspace.ts';
import { createPromptLoader, type PromptLoader, PROMPTS_DIR } from './prompts.ts';
import { type LlmConversation, type LlmProvider, TIME_LIMITS } from './provider.ts';
import { DEFAULTS_FILE, loadAiSettings, resetJobSettings, saveJobSetting } from './settings.ts';
import { createStatusService, fakeStatuses, type StatusService } from './status.ts';
import { jobRows } from './view.ts';

/** What feature code gets for one job (contracts/provider.md). */
export interface JobAi {
  complete<T>(request: { promptId: string; system: string; prompt: string; schema: z.ZodType<T>; timeoutMs?: number }): Promise<T>;
  openConversation(request: { promptId: string; system: string; turnTimeoutMs?: number }): LlmConversation;
  /** The provider, model and effort this job uses now (`fake` in test mode), e.g. to record in a session file. */
  setting(): Promise<AiUsed>;
}

export interface AiUsed {
  provider: FailureSource;
  model: string;
  effort: JobSetting['effort'];
}

export interface AiRuntime {
  readonly testMode: boolean;
  /** The fake provider in test mode (tests read its call log). */
  readonly fake: ReturnType<typeof createFakeProvider> | undefined;
  readonly prompts: PromptLoader;
  forJob(job: AiJob): JobAi;
  view(): Promise<AiSettingsView>;
  refresh(): Promise<AiSettingsView>;
  saveJob(job: AiJob, setting: JobSetting): Promise<AiSettingsView>;
  /** Every job back to the repo defaults (025). */
  restoreDefaults(): Promise<AiSettingsView>;
  test(job: AiJob): Promise<AiTestResult>;
}

export interface AiRuntimeOptions {
  /** AI_PROVIDER=fake selects test mode; AI_FAKE_SCRIPT names a YAML script for it. */
  env: AppEnv;
  personalFile: string;
  defaultsFile?: string;
  promptsDir?: string;
  spawner?: CliSpawner;
  fakeScript?: FakeScript;
  workspaceRoot?: string;
}

/** A setting the app refuses to save, naming the field (422). */
export class AiJobSettingError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.field = field;
  }
}

export const TEST_PROMPT_ID = 'system/test';
const TEST_MESSAGE = 'Connection check.';
const TestReply = z.object({ reply: z.string() });

type Providers = Record<JobSetting['provider'], LlmProvider>;

async function buildProviders(options: AiRuntimeOptions, prompts: PromptLoader): Promise<{ providers: Providers; fake?: ReturnType<typeof createFakeProvider> }> {
  if (options.env.AI_PROVIDER === 'fake') {
    const script = options.fakeScript ?? (options.env.AI_FAKE_SCRIPT ? await loadFakeScript(options.env.AI_FAKE_SCRIPT) : undefined);
    const fake = createFakeProvider(script);
    return { providers: { claude: fake, antigravity: fake }, fake };
  }
  const shared = { spawner: options.spawner ?? nodeSpawner, env: options.env, workspaceRoot: options.workspaceRoot ?? WORKSPACE_ROOT };
  const preamble = () => prompts.render('system/text-only');
  return { providers: { claude: createClaudeProvider(shared), antigravity: createAntigravityProvider({ ...shared, preamble }) } };
}

function statusService(options: AiRuntimeOptions, testMode: boolean): StatusService {
  if (testMode) return createStatusService({ claude: async () => fakeStatuses()[0]!, antigravity: async () => fakeStatuses()[1]! });
  const shared = { spawner: options.spawner ?? nodeSpawner, env: options.env, workspaceRoot: options.workspaceRoot ?? WORKSPACE_ROOT };
  return createStatusService({ claude: () => checkClaude(shared), antigravity: () => checkAntigravity(shared) });
}

/** A conversation that resolves the job's provider and setting when its first message is sent. */
function lazyConversation(open: () => Promise<LlmConversation>): LlmConversation {
  let inner: Promise<LlmConversation> | undefined;
  let closed = false;
  return {
    async *send(message, options) {
      if (closed && !inner) throw new Error('The conversation was closed');
      inner ??= open();
      yield* (await inner).send(message, options);
    },
    async close() {
      closed = true;
      if (inner) await (await inner).close();
    },
  };
}

/** The AI layer: providers chosen per job from the settings files; never a fallback (constitution V). */
export async function createAiRuntime(options: AiRuntimeOptions): Promise<AiRuntime> {
  const testMode = options.env.AI_PROVIDER === 'fake';
  const files = { defaultsFile: options.defaultsFile ?? DEFAULTS_FILE, personalFile: options.personalFile };
  const prompts = createPromptLoader(options.promptsDir ?? PROMPTS_DIR);
  const { providers, fake } = await buildProviders(options, prompts);
  const statuses = statusService(options, testMode);
  let saving: Promise<unknown> = Promise.resolve();

  async function resolve(job: AiJob) {
    const setting = (await loadAiSettings(files)).jobs[job];
    return { provider: providers[setting.provider], choice: { ...setting, webTools: WEB_TOOL_JOBS.includes(job) } };
  }

  function forJob(job: AiJob): JobAi {
    return {
      async complete(request) {
        const { provider, choice } = await resolve(job);
        return provider.complete({ ...choice, ...request, timeoutMs: request.timeoutMs ?? TIME_LIMITS.completeMs });
      },
      async setting() {
        const { provider, choice } = await resolve(job);
        return { provider: provider.id, model: choice.model, effort: choice.effort };
      },
      openConversation(request) {
        return lazyConversation(async () => {
          const { provider, choice } = await resolve(job);
          return provider.openConversation({ ...choice, ...request, turnTimeoutMs: request.turnTimeoutMs ?? TIME_LIMITS.turnMs });
        });
      },
    };
  }

  async function render(providerStatuses: Promise<AiSettingsView['providers']>): Promise<AiSettingsView> {
    const [settings, current] = await Promise.all([loadAiSettings(files), providerStatuses]);
    return {
      testMode,
      providers: current,
      jobs: jobRows(settings.jobs, current, testMode, settings.defaults),
      claudeModels: [...CLAUDE_MODELS],
      personalFile: files.personalFile,
      defaultsFile: files.defaultsFile,
      configErrors: settings.errors,
    };
  }

  async function saveJob(job: AiJob, setting: JobSetting): Promise<AiSettingsView> {
    const problem = jobSettingProblem(job, setting);
    if (problem) throw new AiJobSettingError(problem.field, problem.message);
    const write = saving.then(() => saveJobSetting(files.personalFile, job, setting));
    saving = write.catch(() => undefined);
    await write;
    return render(statuses.get());
  }

  async function restoreDefaults(): Promise<AiSettingsView> {
    const write = saving.then(() => resetJobSettings(files.personalFile));
    saving = write.catch(() => undefined);
    await write;
    return render(statuses.get());
  }

  async function test(job: AiJob): Promise<AiTestResult> {
    const started = performance.now();
    const system = await prompts.render(TEST_PROMPT_ID);
    const elapsed = () => Math.round(performance.now() - started);
    try {
      await forJob(job).complete({ promptId: TEST_PROMPT_ID, system, prompt: TEST_MESSAGE, schema: TestReply, timeoutMs: TIME_LIMITS.testMs });
      return { job, ok: true, failure: null, message: 'Works.', durationMs: elapsed() };
    } catch (error) {
      if (!isAiFailure(error)) throw error;
      console.warn(`AI test for ${job} failed (${error.source}, ${error.kind}): ${error.detail}`);
      return { job, ok: false, failure: error.kind, message: error.userMessage, durationMs: elapsed() };
    }
  }

  return { testMode, fake, prompts, forJob, view: () => render(statuses.get()), refresh: () => render(statuses.refresh()), saveJob, restoreDefaults, test };
}
