import { readFile, stat, writeFile } from 'node:fs/promises';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ApiErrorSchema, LibrarySettingSchema } from '@interview-prep/shared';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.ts';
import { emptyContent, fakeAi, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup() {
  const dir = await tempDir();
  const home = join(dir, 'home');
  const configFile = join(dir, 'config', 'config.yaml');
  const content = await emptyContent();
  const setLibraryDir = vi.spyOn(content, 'setLibraryDir');
  const app = createApp({ env: { INTERVIEW_PREP_CONFIG: configFile }, homeDir: home, content, ai: await fakeAi() });
  const get = async () => app.request('/api/settings/library');
  const put = async (body: unknown) =>
    app.request('/api/settings/library', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { dir, home, configFile, get, put, app, setLibraryDir };
}

describe('GET /api/settings/library', () => {
  it('returns the default ~/InterviewPrep when nothing is saved, without creating anything', async () => {
    const { get, home, configFile } = await setup();

    const setting = LibrarySettingSchema.parse(await (await get()).json());

    expect(setting).toEqual({ path: '~/InterviewPrep', resolvedPath: join(home, 'InterviewPrep'), exists: false, isDefault: true, configFile });
  });

  it('falls back to the default and reports the file and field when the config is invalid', async () => {
    const { get, configFile } = await setup();
    await mkdir(join(configFile, '..'), { recursive: true });
    await writeFile(configFile, 'library: 42\n');

    const setting = LibrarySettingSchema.parse(await (await get()).json());

    expect(setting.isDefault).toBe(true);
    expect(setting.configError).toMatchObject({ file: configFile, field: 'library' });
  });
});

describe('PUT /api/settings/library', () => {
  it('creates the folder, stores the path as typed and returns the new setting', async () => {
    const { put, get, dir, configFile } = await setup();
    const target = join(dir, 'my library');

    const res = await put({ path: `  ${target}  ` });

    expect(res.status).toBe(200);
    expect(LibrarySettingSchema.parse(await res.json())).toMatchObject({ path: target, resolvedPath: target, exists: true, isDefault: false });
    expect((await stat(target)).isDirectory()).toBe(true);
    expect(await readFile(configFile, 'utf8')).toContain(target);
    expect(LibrarySettingSchema.parse(await (await get()).json()).path).toBe(target);
  });

  it('reloads content from the new folder after saving', async () => {
    const { put, home, setLibraryDir } = await setup();

    await put({ path: '~/Prep' });

    expect(setLibraryDir).toHaveBeenCalledWith(join(home, 'Prep'));
  });

  it('leaves content alone when the path is rejected', async () => {
    const { put, setLibraryDir } = await setup();

    await put({ path: 'relative/path' });

    expect(setLibraryDir).not.toHaveBeenCalled();
  });

  it('accepts a ~/ path and expands it against the home folder', async () => {
    const { put, home } = await setup();

    const setting = LibrarySettingSchema.parse(await (await put({ path: '~/Prep' })).json());

    expect(setting).toMatchObject({ path: '~/Prep', resolvedPath: join(home, 'Prep'), exists: true });
  });

  it('rejects a body without a path as invalid_request', async () => {
    const { put } = await setup();

    const res = await put({ folder: '/x' });

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error).toMatchObject({ code: 'invalid_request', field: 'path' });
  });

  it('rejects a body that is not JSON as invalid_request', async () => {
    const { app } = await setup();

    const res = await app.request('/api/settings/library', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{' });

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('invalid_request');
  });

  it('rejects a relative path and leaves the stored choice unchanged', async () => {
    const { put, configFile } = await setup();

    const res = await put({ path: 'relative/path' });

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error).toMatchObject({ code: 'not_absolute', field: 'path' });
    await expect(stat(configFile)).rejects.toThrow();
  });

  it('rejects a path that is a file', async () => {
    const { put, dir } = await setup();
    const file = join(dir, 'file.txt');
    await writeFile(file, 'x');

    const res = await put({ path: file });

    expect(res.status).toBe(400);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('not_a_directory');
  });

  it('answers 422 not_writable when the folder cannot be created', async () => {
    const { put, dir } = await setup();
    const locked = join(dir, 'locked');
    await mkdir(locked, { mode: 0o500 });

    const res = await put({ path: join(locked, 'library') });

    expect(res.status).toBe(422);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('not_writable');
  });

  it('refuses to overwrite a config file that is not valid YAML', async () => {
    const { put, dir, configFile } = await setup();
    await mkdir(join(configFile, '..'), { recursive: true });
    await writeFile(configFile, 'library: [broken\n');

    const res = await put({ path: join(dir, 'lib') });

    expect(res.status).toBe(409);
    const error = ApiErrorSchema.parse(await res.json()).error;
    expect(error.code).toBe('config_invalid');
    expect(error.message).toContain(configFile);
    expect(await readFile(configFile, 'utf8')).toBe('library: [broken\n');
  });

  it('replaces a wrong-typed library field and keeps the other keys', async () => {
    const { put, dir, configFile } = await setup();
    await mkdir(join(configFile, '..'), { recursive: true });
    await writeFile(configFile, 'library: 42\nother: kept\n');

    const res = await put({ path: join(dir, 'lib') });

    expect(res.status).toBe(200);
    expect(await readFile(configFile, 'utf8')).toContain('other: kept');
  });
});

describe('unexpected failures', () => {
  it('answer 500 with a structured internal_error when the config cannot be written', async () => {
    const dir = await tempDir();
    const lockedConfigDir = join(dir, 'cfg');
    await mkdir(lockedConfigDir, { mode: 0o500 });
    const app = createApp({ env: { INTERVIEW_PREP_CONFIG: join(lockedConfigDir, 'config.yaml') }, homeDir: dir, content: await emptyContent(), ai: await fakeAi() });
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await app.request('/api/settings/library', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: join(dir, 'lib') }),
    });

    expect(res.status).toBe(500);
    expect(ApiErrorSchema.parse(await res.json()).error.code).toBe('internal_error');
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
