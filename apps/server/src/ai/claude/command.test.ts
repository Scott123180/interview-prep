import { describe, expect, it } from 'vitest';
import { claudeConversationArgv, claudeOneShotArgv, claudeUserLine } from './command.ts';

const call = { model: 'claude-opus-5-5', effort: 'high' as const, webTools: false, system: 'You grade answers.' };
const ISOLATION = ['--safe-mode', '--disable-slash-commands', '--no-session-persistence'];

describe('claudeOneShotArgv', () => {
  it('builds an isolated print-mode call with the model, effort, system prompt and schema', () => {
    expect(claudeOneShotArgv(call, '{"type":"object"}')).toEqual([
      'claude', '-p', '--safe-mode', '--tools', '', '--disable-slash-commands', '--no-session-persistence',
      '--model', 'claude-opus-5-5', '--effort', 'high', '--system-prompt', 'You grade answers.',
      '--output-format', 'json', '--json-schema', '{"type":"object"}',
    ]);
  });

  it('gives only the research job web search and fetch', () => {
    const argv = claudeOneShotArgv({ ...call, webTools: true }, '{}');
    expect(argv.slice(argv.indexOf('--tools'), argv.indexOf('--tools') + 2)).toEqual(['--tools', 'WebSearch,WebFetch']);
    expect(argv).toContain('--allowedTools');
  });

  it('enables exactly the two web tools for research, in both tool flags, and nothing else (018)', () => {
    const argv = claudeOneShotArgv({ ...call, webTools: true }, '{}');
    const toolFlags = argv.flatMap((arg, i) => (/^--(tools|allowedTools|allowed-tools|disallowedTools)$/.test(arg) ? [[arg, argv[i + 1]]] : []));
    expect(toolFlags).toEqual([['--tools', 'WebSearch,WebFetch'], ['--allowedTools', 'WebSearch,WebFetch']]);
    for (const flag of ISOLATION) expect(argv).toContain(flag);
    expect(argv).not.toContain('--dangerously-skip-permissions');
  });

  it('gives every other job no tools at all and no allow list', () => {
    const argv = claudeOneShotArgv(call, '{}');
    expect(argv[argv.indexOf('--tools') + 1]).toBe('');
    expect(argv).not.toContain('--allowedTools');
  });

  it('never uses --bare, which would switch sign-in to API keys', () => {
    expect(claudeOneShotArgv(call, '{}')).not.toContain('--bare');
    expect(claudeConversationArgv(call)).not.toContain('--bare');
  });
});

describe('claudeConversationArgv', () => {
  it('streams JSON in and out with partial messages and the same isolation', () => {
    const argv = claudeConversationArgv(call);
    for (const flag of ISOLATION) expect(argv).toContain(flag);
    expect(argv.slice(-6)).toEqual(['--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages']);
  });
});

describe('claudeUserLine', () => {
  it('is one stream-json user message per line, with the text kept off the command line', () => {
    const line = claudeUserLine('My answer: "we shipped"\nthen more');
    expect(line.endsWith('\n')).toBe(true);
    expect(line.slice(0, -1)).not.toContain('\n');
    expect(JSON.parse(line)).toEqual({ type: 'user', message: { role: 'user', content: 'My answer: "we shipped"\nthen more' } });
    expect(claudeConversationArgv(call).join(' ')).not.toContain('we shipped');
  });
});
