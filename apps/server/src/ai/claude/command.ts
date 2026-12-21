import type { Effort } from '@interview-prep/shared';

/** What a Claude call needs besides the prompt (which always goes on stdin). */
export interface ClaudeCall {
  model: string;
  effort: Effort;
  webTools: boolean;
  /** A system prompt rendered from a file in prompts/ (repo content, never user text). */
  system: string;
}

export const CLAUDE = 'claude';
const WEB_TOOLS = 'WebSearch,WebFetch';

/** Isolation (research R2, D-070): safe mode, no tools (web tools for research), no saved session, no slash commands. */
function base(call: ClaudeCall): string[] {
  const tools = call.webTools ? ['--tools', WEB_TOOLS, '--allowedTools', WEB_TOOLS] : ['--tools', ''];
  return [
    CLAUDE, '-p', '--safe-mode', ...tools, '--disable-slash-commands', '--no-session-persistence',
    '--model', call.model, '--effort', call.effort, '--system-prompt', call.system,
  ];
}

/** One request with a structured answer: `--output-format json --json-schema`. */
export function claudeOneShotArgv(call: ClaudeCall, schemaJson: string): string[] {
  return [...base(call), '--output-format', 'json', '--json-schema', schemaJson];
}

/** A long-lived conversation: one stream-json message per turn on stdin, streamed text out. */
export function claudeConversationArgv(call: ClaudeCall): string[] {
  return [...base(call), '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages'];
}

/** One user turn for a stream-json conversation. */
export function claudeUserLine(text: string): string {
  return `${JSON.stringify({ type: 'user', message: { role: 'user', content: text } })}\n`;
}

export const claudeVersionArgv = (): string[] => [CLAUDE, '--version'];
export const claudeAuthStatusArgv = (): string[] => [CLAUDE, 'auth', 'status', '--json'];
