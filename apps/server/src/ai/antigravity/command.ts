import type { Effort } from '@interview-prep/shared';

export const AGY = 'agy';

const DENIED = ['command(*)', 'read_file(*)', 'write_file(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)'];
/** Per-call settings, never saved: every tool category denied (research R3). */
export const CONTAINMENT_SETTINGS = JSON.stringify({ permissions: { deny: DENIED } });

/** Flags that would widen what the agent can reach, resume state, or add a second timing authority. Never passed. */
export const FORBIDDEN_FLAGS: ReadonlySet<string> = new Set([
  '--add-dir', '--dangerously-skip-permissions', '--continue', '-c', '--conversation', '-r', '--resume',
  '--agent', '--project', '--new-project', '--remote-agent', '--remote-control', '--prompt-interactive', '-i',
  '--mode', '--log-file', '--print-timeout', '--hub', '--hub-port', '--server',
]);

export interface AgyCall {
  /** Model family, e.g. `gemini-4-hydrogen` (D-064). */
  model: string;
  effort: Effort;
}

/** The locked-down command line; the prompt goes on stdin as stream-json (one-shot adds the schema). */
export function agyArgv(call: AgyCall, schemaJson?: string): string[] {
  return [
    AGY, '-p=', '--model', call.model, '--effort', call.effort,
    '--input-format', 'stream-json', '--output-format', 'stream-json',
    '--sandbox', '--disable-slash-commands', '--settings', CONTAINMENT_SETTINGS,
    ...(schemaJson === undefined ? [] : ['--json-schema', schemaJson]),
  ];
}

/** One user message on stdin: the CLI keys stdin messages by `event`. */
export function agyMessage(content: string): string {
  return `${JSON.stringify({ event: 'user', message: { role: 'user', content } })}\n`;
}

export const agyVersionArgv = (): string[] => [AGY, '--version'];
export const agyModelsArgv = (): string[] => [AGY, 'models'];
export const agyUsageArgv = (): string[] => [AGY, 'usage'];
