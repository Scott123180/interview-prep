import type { FailureKind } from '@interview-prep/shared';
import { AiFailure } from '../failures.ts';

// Matched case-insensitively against the CLI's error text, in this order (research R6).
const MATCHERS: ReadonlyArray<[FailureKind, readonly string[]]> = [
  ['not_signed_in', ['not logged into antigravity', 'not signed in', 'unauthenticated']],
  ['model_not_offered', ['is not recognized as a known model', 'invalid model selection', 'conflicts with --effort']],
  ['usage_limit', ['exhausted your quota', 'usage limit reached', 'individual quota reached', 'resource_exhausted']],
];
const DETAIL_CHARS = 200;

/** The error's first line, without the CLI's list of available models. */
function firstLine(error: string): string {
  const line = error.split('Available models:')[0]!.trim().split('\n')[0]?.trim() ?? '';
  return line.slice(0, DETAIL_CHARS) || 'no error text';
}

/** The failure an `ERROR` result stands for; unmatched errors are crashes (no fallback either way). */
export function agyErrorFailure(result: Record<string, unknown>): AiFailure {
  const error = String(result.error ?? '');
  const lower = error.toLowerCase();
  const kind = MATCHERS.find(([, phrases]) => phrases.some((phrase) => lower.includes(phrase)))?.[0] ?? 'crashed';
  return new AiFailure(kind, 'antigravity', firstLine(error));
}
