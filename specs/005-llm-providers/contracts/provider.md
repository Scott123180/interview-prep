# Contract: the AI layer (server module `apps/server/src/ai/`)

Public interface (`ai/index.ts`), the only thing other server modules import.

```ts
type AiJob = 'interviewer' | 'coach' | 'grader' | 'planner' | 'extraction' | 'research';

interface JobAi {
  /** One request, structured answer validated with `schema`. Throws AiFailure. */
  complete<T>(request: { promptId: string; system: string; prompt: string; schema: z.ZodType<T>; timeoutMs?: number }): Promise<T>;
  /** A conversation on one long-lived process. */
  openConversation(request: { promptId: string; system: string }): LlmConversation;
}

interface LlmConversation {
  /** Stream the reply to one user message as text pieces. Throws AiFailure. One turn at a time. */
  send(message: string, options?: { timeoutMs?: number }): AsyncIterable<string>;
  /** Stop the process (and remove its folder). Idempotent. */
  close(): Promise<void>;
}

interface AiRuntime {
  forJob(job: AiJob): JobAi;          // reads the job's setting at call time
  prompts: PromptLoader;              // load(id), render(id, variables)
  view(): Promise<AiSettingsView>;
  refresh(): Promise<AiSettingsView>;
  saveJob(job: AiJob, setting: JobSetting): Promise<AiSettingsView>;
  test(job: AiJob): Promise<AiTestResult>;
}

function createAiRuntime(options: {
  env: AppEnv;               // AI_PROVIDER, AI_FAKE_SCRIPT
  personalFile: string;      // <config dir>/ai.yaml
  defaultsFile?: string;     // repo config/ai.yaml
  promptsDir?: string;       // repo prompts/
  spawner?: CliSpawner;      // tests inject a fake
  fakeScript?: FakeScript;   // tests inject scripts
}): AiRuntime;
```

Provider level (internal, used by `forJob`):

```ts
interface LlmProvider {
  readonly id: ProviderId | 'fake';
  complete<T>(request: CompleteRequest<T>): Promise<T>;
  openConversation(request: ConversationRequest): LlmConversation;
}
interface CompleteRequest<T> { model: string; effort: Effort; webTools: boolean; promptId: string;
  system: string; prompt: string; schema: z.ZodType<T>; timeoutMs: number }
interface ConversationRequest { model: string; effort: Effort; webTools: boolean; promptId: string;
  system: string; turnTimeoutMs: number }
```

Rules: no provider ever calls another; a failure is thrown as `AiFailure` and never retried
elsewhere; the prompt and turns go to stdin only; every process is killed when its deadline passes
or the consumer stops iterating.
