import { FAILURE_KINDS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { AiFailure, isAiFailure } from './failures.ts';

describe('AiFailure', () => {
  it('names the Claude Code CLI and a next step for every kind', () => {
    for (const kind of FAILURE_KINDS) {
      const failure = new AiFailure(kind, 'claude', 'technical detail');
      expect(failure.userMessage).toContain('Claude Code CLI');
      expect(failure.userMessage).toMatch(/Try again|Settings|Install|terminal|Wait/);
    }
  });

  it('names the Antigravity CLI for Gemini failures', () => {
    for (const kind of FAILURE_KINDS) expect(new AiFailure(kind, 'antigravity', 'x').userMessage).toContain('Antigravity CLI');
  });

  it('tells a signed-out person which command signs them in', () => {
    expect(new AiFailure('not_signed_in', 'claude', '').userMessage).toContain('`claude`');
    expect(new AiFailure('not_signed_in', 'antigravity', '').userMessage).toContain('`agy`');
  });

  it('keeps the technical detail off the user message', () => {
    const failure = new AiFailure('crashed', 'antigravity', 'rpc error: secret internals');
    expect(failure.userMessage).not.toContain('rpc error');
    expect(failure.detail).toBe('rpc error: secret internals');
    expect(failure.message).toBe(failure.userMessage);
  });

  it('is recognized by isAiFailure and nothing else is', () => {
    expect(isAiFailure(new AiFailure('timeout', 'fake', ''))).toBe(true);
    expect(isAiFailure(new Error('x'))).toBe(false);
  });
});
