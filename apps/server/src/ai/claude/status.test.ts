import { describe, expect, it } from 'vitest';
import { useTempDir } from '../../test-helpers.ts';
import { fakeSpawner, type FakeProcessScript } from '../process/fakeProcess.ts';
import { checkClaude } from './status.ts';

const tempDir = useTempDir();
const now = () => new Date('2026-12-21T10:00:00Z');

async function check(version: FakeProcessScript, auth: FakeProcessScript = {}) {
  const { spawner, calls } = fakeSpawner(version, auth);
  const status = await checkClaude({ spawner, env: {}, workspaceRoot: await tempDir(), now });
  return { status, argvs: calls.map((c) => c.argv) };
}

describe('checkClaude', () => {
  it('reads the version and the sign-in state without a model call', async () => {
    const { status, argvs } = await check({ stdout: ['2.1.353 (Claude Code)'] }, { stdout: ['{"loggedIn":true,"authMethod":"claude.ai","email":"me@example.com"}'] });
    expect(argvs).toEqual([['claude', '--version'], ['claude', 'auth', 'status', '--json']]);
    expect(status).toEqual({
      provider: 'claude', installed: true, version: '2.1.353', signedIn: true, problem: null,
      message: 'Signed in · 2.1.353', models: null, checkedAt: '2026-12-21T10:00:00.000Z',
    });
    expect(JSON.stringify(status)).not.toContain('example.com');
  });

  it('says how to sign in when signed out', async () => {
    const { status } = await check({ stdout: ['2.1.353 (Claude Code)'] }, { stdout: ['{"loggedIn":false}'], exitCode: 1 });
    expect(status).toMatchObject({ installed: true, signedIn: false, problem: 'not_signed_in', message: expect.stringContaining('`claude`') });
  });

  it('says it is not installed when the executable is missing', async () => {
    const { status, argvs } = await check({ notFound: true });
    expect(status).toMatchObject({ installed: false, signedIn: false, problem: 'not_installed', version: null });
    expect(argvs).toHaveLength(1);
  });

  it('treats unreadable auth output as signed out', async () => {
    const { status } = await check({ stdout: ['2.1.353'] }, { stdout: ['oops'] });
    expect(status.problem).toBe('not_signed_in');
  });
});
