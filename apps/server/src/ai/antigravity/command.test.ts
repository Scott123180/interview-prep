import { describe, expect, it } from 'vitest';
import { agyArgv, agyMessage, CONTAINMENT_SETTINGS, FORBIDDEN_FLAGS } from './command.ts';

const call = { model: 'gemini-4-hydrogen', effort: 'high' as const };

describe('agyArgv', () => {
  it('builds a locked-down stream-json call with the model family and effort', () => {
    expect(agyArgv(call)).toEqual([
      'agy', '-p=', '--model', 'gemini-4-hydrogen', '--effort', 'high',
      '--input-format', 'stream-json', '--output-format', 'stream-json',
      '--sandbox', '--disable-slash-commands', '--settings', CONTAINMENT_SETTINGS,
    ]);
  });

  it('adds the schema for one-shot calls only', () => {
    expect(agyArgv(call, '{"type":"object"}').slice(-2)).toEqual(['--json-schema', '{"type":"object"}']);
    expect(agyArgv(call)).not.toContain('--json-schema');
  });

  it('denies every tool category in the per-call settings', () => {
    expect(JSON.parse(CONTAINMENT_SETTINGS)).toEqual({
      permissions: { deny: ['command(*)', 'read_file(*)', 'write_file(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)'] },
    });
  });

  it('never passes a forbidden flag', () => {
    for (const argv of [agyArgv(call), agyArgv(call, '{}')]) {
      expect(argv.filter((arg) => FORBIDDEN_FLAGS.has(arg.split('=')[0]!))).toEqual([]);
    }
    expect([...FORBIDDEN_FLAGS]).toEqual(expect.arrayContaining(['--add-dir', '--dangerously-skip-permissions', '--continue', '--print-timeout', '--log-file', '--mode']));
  });
});

describe('agyMessage', () => {
  it('is one NDJSON user message keyed by event, so the prompt never reaches argv', () => {
    const line = agyMessage('Tell me about "a conflict"\nyou solved');
    expect(line.endsWith('\n')).toBe(true);
    expect(line.slice(0, -1)).not.toContain('\n');
    expect(JSON.parse(line)).toEqual({ event: 'user', message: { role: 'user', content: 'Tell me about "a conflict"\nyou solved' } });
    expect(agyArgv(call).join(' ')).not.toContain('conflict');
  });
});
