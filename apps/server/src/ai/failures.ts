import type { FailureKind, ProviderId } from '@interview-prep/shared';

/** Who failed: one of the two CLIs, or the fake provider in test mode. */
export type FailureSource = ProviderId | 'fake';

const CLI: Record<FailureSource, { name: string; command: string }> = {
  claude: { name: 'Claude Code CLI', command: 'claude' },
  antigravity: { name: 'Antigravity CLI', command: 'agy' },
  fake: { name: 'fake provider', command: 'npm run dev' },
};

const MESSAGES: Record<FailureKind, (cli: string, command: string) => string> = {
  not_installed: (cli, command) => `The ${cli} (\`${command}\`) isn't installed on this computer. Install it, or choose another provider for this job in Settings.`,
  not_signed_in: (cli, command) => `The ${cli} isn't signed in. Run \`${command}\` in a terminal and sign in, then try again.`,
  usage_limit: (cli) => `You've reached your usage limit on the ${cli}. Wait for it to reset, or choose another model or provider for this job in Settings.`,
  model_not_offered: (cli) => `That model and effort aren't offered by your ${cli}. Choose another model or effort for this job in Settings.`,
  timeout: (cli) => `The ${cli} didn't answer in time. Try again.`,
  invalid_output: (cli) => `The ${cli} sent an answer the app couldn't use. Try again; if it keeps happening, choose another model in Settings.`,
  crashed: (cli) => `The ${cli} stopped before it finished its answer. Try again.`,
};

/** A typed AI failure (spec FR-008). `message` is the plain user message; `detail` is for logs only. */
export class AiFailure extends Error {
  readonly kind: FailureKind;
  readonly source: FailureSource;
  readonly detail: string;
  readonly userMessage: string;

  constructor(kind: FailureKind, source: FailureSource, detail: string) {
    const { name, command } = CLI[source];
    const userMessage = MESSAGES[kind](name, command);
    super(userMessage);
    this.name = 'AiFailure';
    this.kind = kind;
    this.source = source;
    this.detail = detail;
    this.userMessage = userMessage;
  }
}

export function isAiFailure(error: unknown): error is AiFailure {
  return error instanceof AiFailure;
}
