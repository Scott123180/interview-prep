import { describe, expect, it } from 'vitest';
import { useTempDir } from '../../test-helpers.ts';
import { runToEnd } from './run.ts';
import { nodeSpawner, scrubEnv } from './spawner.ts';

// Real child processes, but only Node itself: no test ever starts claude or agy (constitution II).
const node = process.execPath;
const tempDir = useTempDir();

describe('nodeSpawner', () => {
  it('feeds stdin and reads stdout line by line', async () => {
    const cwd = await tempDir();
    const script = "process.stdin.on('data', (d) => process.stdout.write(String(d).toUpperCase())); process.stdin.on('end', () => process.exit(0));";
    const proc = nodeSpawner.spawn([node, '-e', script], { cwd, env: {} });
    const result = await runToEnd(proc, 'one\ntwo\n', 5000);
    expect(result.lines).toEqual(['ONE', 'TWO']);
    expect(result.exit).toEqual({ code: 0, notFound: false });
  });

  it('reports the exit code', async () => {
    const cwd = await tempDir();
    const result = await runToEnd(nodeSpawner.spawn([node, '-e', 'process.exit(3)'], { cwd, env: {} }), '', 5000);
    expect(result.exit.code).toBe(3);
  });

  it('reports a missing executable instead of throwing', async () => {
    const cwd = await tempDir();
    const result = await runToEnd(nodeSpawner.spawn(['interview-prep-no-such-cli'], { cwd, env: { PATH: '/nonexistent' } }), '', 5000);
    expect(result.exit.notFound).toBe(true);
  });

  it('kills a child that hangs past its deadline', async () => {
    const cwd = await tempDir();
    const proc = nodeSpawner.spawn([node, '-e', 'setInterval(() => {}, 1000)'], { cwd, env: {} });
    const result = await runToEnd(proc, '', 100);
    expect(result.timedOut).toBe(true);
    expect(result.exit.code).toBeNull();
  });

  it('runs the child in the given folder with only the given environment', async () => {
    const cwd = await tempDir();
    const script = 'console.log(process.cwd()); console.log(process.env.ONLY_THIS ?? "missing"); console.log(process.env.HOME ?? "no home")';
    const result = await runToEnd(nodeSpawner.spawn([node, '-e', script], { cwd, env: { ONLY_THIS: 'yes' } }), '', 5000);
    expect(result.lines[0]).toContain(cwd.split('/').at(-1));
    expect(result.lines.slice(1)).toEqual(['yes', 'no home']);
  });
});

describe('scrubEnv', () => {
  it('drops variables that could switch billing or attach to a parent session', () => {
    const env = scrubEnv({
      PATH: '/bin',
      HOME: '/home/me',
      CLAUDE_CONFIG_DIR: '/cfg',
      ANTHROPIC_API_KEY: 'k',
      CLAUDE_CODE_USE_BEDROCK: '1',
      CLAUDECODE: '1',
      GEMINI_API_KEY: 'g',
      GOOGLE_API_KEY: 'g',
      GOOGLE_GENAI_USE_VERTEXAI: '1',
      GOOGLE_APPLICATION_CREDENTIALS: '/x.json',
      UNDEFINED: undefined,
    });
    expect(env).toEqual({ PATH: '/bin', HOME: '/home/me', CLAUDE_CONFIG_DIR: '/cfg' });
  });
});
