import { describe, expect, it } from 'vitest';
import { useTempDir } from '../../test-helpers.ts';
import { fakeSpawner, type FakeProcessScript } from '../process/fakeProcess.ts';
import { checkAntigravity } from './status.ts';

const tempDir = useTempDir();
const now = () => new Date('2026-12-21T10:00:00Z');
const VERSION = { stdout: ['1.6.1'] };
const USAGE = { stdout: ['Gemini Models\tWeekly Limit Remaining\t100%\t2026-12-26T21:49:32Z'] };
const MODELS = { stdout: ['Fetching available models...', 'gemini-helium-low\tGemini Helium (Low)'] };

async function check(...scripts: FakeProcessScript[]) {
  const { spawner, calls } = fakeSpawner(...scripts);
  const status = await checkAntigravity({ spawner, env: {}, workspaceRoot: await tempDir(), now });
  return { status, argvs: calls.map((c) => c.argv) };
}

describe('checkAntigravity', () => {
  it('reads version, usage and models without a model call', async () => {
    const { status, argvs } = await check(VERSION, USAGE, MODELS);
    expect(argvs).toEqual([['agy', '--version'], ['agy', 'usage'], ['agy', 'models']]);
    expect(status).toEqual({
      provider: 'antigravity', installed: true, version: '1.6.1', signedIn: true, problem: null,
      message: 'Signed in · 1.6.1', models: [{ id: 'gemini-helium', label: 'Gemini Helium', efforts: ['low'] }],
      checkedAt: '2026-12-21T10:00:00.000Z',
    });
  });

  it('says it is not installed when the executable is missing', async () => {
    const { status } = await check({ notFound: true });
    expect(status).toMatchObject({ installed: false, problem: 'not_installed', models: null, message: expect.stringContaining('`agy`') });
  });

  it('says how to sign in when usage cannot be read', async () => {
    const { status } = await check(VERSION, { stdout: ['not logged in'], exitCode: 1 });
    expect(status).toMatchObject({ signedIn: false, problem: 'not_signed_in', models: null });
  });

  it('reports a used-up limit', async () => {
    const { status } = await check(VERSION, { stdout: ['Gemini Models\tFive Hour Limit Remaining\t0%\t2026-12-21T22:36:26Z'] }, MODELS);
    expect(status).toMatchObject({ signedIn: true, problem: 'usage_limit', message: expect.stringContaining('2026-12-21T22:36:26Z') });
  });

  it('says when the model list could not be read', async () => {
    const { status } = await check(VERSION, USAGE, { stdout: [], exitCode: 2 });
    expect(status).toMatchObject({ problem: null, models: null, message: expect.stringContaining('model list') });
  });
});
