import { AiFailure } from '../failures.ts';

type ClaudeEvent = Record<string, unknown>;

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

function decode(line: string): ClaudeEvent | undefined {
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as ClaudeEvent) : undefined;
  } catch {
    return undefined;
  }
}

const failure = (kind: AiFailure['kind'], detail: string) => new AiFailure(kind, 'claude', detail.slice(0, 300));

function resultFailure(event: ClaudeEvent): AiFailure {
  const text = String(event.result ?? '');
  if (event.api_error_status === 404) return failure('model_not_offered', `Error result: ${text}`);
  if (/not logged in|\/login|authenticat/i.test(text)) return failure('not_signed_in', `Error result: ${text}`);
  if (/usage limit|rate limit|limit reached/i.test(text)) return failure('usage_limit', `Error result: ${text}`);
  return failure('crashed', `Error result: ${text}`);
}

/** The failure an event reports, if any (research R6). Unknown events are not failures. */
export function claudeFailure(event: ClaudeEvent): AiFailure | null {
  if (event.type === 'assistant') {
    const error = event.error ?? record(event.message).error;
    if (error === 'authentication_failed') return failure('not_signed_in', 'Assistant error: authentication');
    if (error === 'rate_limit') return failure('usage_limit', 'Assistant error: rate limit');
  }
  if (event.type === 'rate_limit_event' && record(event.rate_limit_info).status === 'rejected') return failure('usage_limit', 'Rate limit event: rejected');
  if (event.type === 'result' && event.is_error === true) return resultFailure(event);
  return null;
}

export function isClaudeResultLine(line: string): boolean {
  return decode(line)?.type === 'result';
}

/** Decoded events: one per JSON line; a pretty-printed single object is read whole. */
function events(lines: string[]): ClaudeEvent[] {
  const perLine = lines.map(decode).filter((e): e is ClaudeEvent => e !== undefined);
  if (perLine.length > 0) return perLine;
  const whole = decode(lines.join('\n'));
  return whole ? [whole] : [];
}

function structuredOf(event: ClaudeEvent): unknown {
  if ('structured_output' in event) return event.structured_output;
  try {
    return JSON.parse(String(event.result ?? ''));
  } catch {
    throw failure('invalid_output', 'The result had no structured output and was not JSON');
  }
}

/** The structured answer of a one-shot `--output-format json` call. Throws AiFailure. */
export function claudeResult(lines: string[]): unknown {
  for (const event of events(lines)) {
    const problem = claudeFailure(event);
    if (problem) throw problem;
    if (event.type === 'result') return structuredOf(event);
  }
  throw failure('crashed', 'claude produced no result');
}

function textDelta(event: ClaudeEvent): string | undefined {
  if (event.type !== 'stream_event') return undefined;
  const delta = record(record(event.event).delta);
  return delta.type === 'text_delta' && typeof delta.text === 'string' ? delta.text : undefined;
}

/** One conversation turn: its text pieces as they arrive, ending at the turn's result. Throws AiFailure. */
export async function* claudeTurn(lines: AsyncIterable<string>): AsyncGenerator<string> {
  for await (const line of lines) {
    const event = decode(line);
    if (!event) continue;
    const problem = claudeFailure(event);
    if (problem) throw problem;
    if (event.type === 'result') return;
    const text = textDelta(event);
    if (text) yield text;
  }
  throw failure('crashed', 'The conversation ended before the reply finished');
}
