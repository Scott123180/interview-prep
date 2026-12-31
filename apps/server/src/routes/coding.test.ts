import { join } from 'node:path';
import { ApiErrorSchema, DEFAULT_CODING_CONFIG, RuntimesViewSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { createCodingService, type Exec, type ImageSpec } from '../coding/index.ts';
import { emptyContent, fakeAi, useTempDir } from '../test-helpers.ts';

// Settings › Code runner through the API (033 contracts/api.md) with a fake container tool.

const tempDir = useTempDir();
const PODMAN_INFO = JSON.stringify({ version: { Version: '5.7.0' }, host: { security: { rootless: true }, cgroupControllers: ['memory', 'pids'] } });
const IMAGES: ImageSpec[] = ['python', 'node', 'java', 'cpp', 'go', 'ruby'].map((id) => ({ id, label: id, sizeMb: 10, languages: [], source: { kind: 'pull', ref: `${id}@sha256:1` } }));

function tool(options: { works: boolean; have: Set<string> }): Exec {
  return async (_bin, args) => {
    if (args[0] === 'info') return options.works ? { code: 0, stdout: PODMAN_INFO, stderr: '' } : { code: null, stdout: '', stderr: 'spawn ENOENT' };
    if (args[0] === 'image') return { code: options.have.has(args.at(-1)!) ? 0 : 125, stdout: '', stderr: '' };
    if (args[0] === 'pull') options.have.add(args.at(-1)!);
    return { code: 0, stdout: '', stderr: '' };
  };
}

async function setupApp(options: { works: boolean; have: Set<string> }) {
  const dir = await tempDir();
  const service = createCodingService({ config: DEFAULT_CODING_CONFIG, images: IMAGES, exec: tool(options) });
  const app = createApp({ env: {}, homeDir: dir, content: await emptyContent(), ai: await fakeAi(join(dir, 'ai.yaml')), coding: { service } });
  return { app, service };
}
const post = (app: ReturnType<typeof createApp>, path: string) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });

describe('the code runner API', () => {
  it('reports the container tool, the languages and the images', async () => {
    const { app } = await setupApp({ works: true, have: new Set(['python@sha256:1']) });
    const view = RuntimesViewSchema.parse(await (await app.request('/api/coding/runtimes')).json());
    expect(view.runtime).toMatchObject({ tool: 'podman', version: '5.7.0', rootless: true, ready: true });
    expect(view.languages.python.available).toBe(true);
    expect(view.languages.go.available).toBe(false);
    expect(view.images.map((i) => i.state)).toEqual(['ready', 'missing', 'missing', 'missing', 'missing', 'missing']);
  });

  it('starts the setup with 202 and shows every image ready once it is done', async () => {
    const { app, service } = await setupApp({ works: true, have: new Set() });
    const res = await post(app, '/api/coding/setup');
    expect(res.status).toBe(202);
    expect(RuntimesViewSchema.parse(await res.json()).setup).toMatchObject({ running: true, total: 6 });
    await service.settled();
    const after = RuntimesViewSchema.parse(await (await app.request('/api/coding/runtimes')).json());
    expect(after.images.every((i) => i.state === 'ready')).toBe(true);
    expect((await post(app, '/api/coding/setup')).status).toBe(200);
  });

  it('refuses the setup with 409 no_runtime when no container tool works', async () => {
    const { app } = await setupApp({ works: false, have: new Set() });
    const res = await post(app, '/api/coding/setup');
    expect(res.status).toBe(409);
    expect(ApiErrorSchema.parse(await res.json()).error).toMatchObject({ code: 'no_runtime', message: expect.stringMatching(/No container tool works/) });
  });

  it('reads the images again on Check again', async () => {
    const have = new Set<string>();
    const { app } = await setupApp({ works: true, have });
    await app.request('/api/coding/runtimes');
    have.add('ruby@sha256:1');
    const checked = RuntimesViewSchema.parse(await (await post(app, '/api/coding/check')).json());
    expect(checked.languages.ruby.available).toBe(true);
  });
});
