import { lstat, readdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { readAppConfig, resolveConfigPath, setLibrary, writeAppConfig } from './appConfig.ts';

const tempDir = useTempDir();

describe('resolveConfigPath', () => {
  it('uses INTERVIEW_PREP_CONFIG when set', () => {
    expect(resolveConfigPath({ INTERVIEW_PREP_CONFIG: '/x/c.yaml', XDG_CONFIG_HOME: '/xdg' }, '/home/me')).toBe('/x/c.yaml');
  });

  it('uses XDG_CONFIG_HOME next', () => {
    expect(resolveConfigPath({ XDG_CONFIG_HOME: '/xdg' }, '/home/me')).toBe('/xdg/interview-prep/config.yaml');
  });

  it('falls back to ~/.config', () => {
    expect(resolveConfigPath({}, '/home/me')).toBe('/home/me/.config/interview-prep/config.yaml');
  });
});

describe('readAppConfig', () => {
  it('treats a missing file as no saved choice', async () => {
    const file = join(await tempDir(), 'config.yaml');

    const config = await readAppConfig(file);

    expect(config).toMatchObject({ file, library: undefined, error: undefined });
  });

  it('reads the library path from a valid file', async () => {
    const file = join(await tempDir(), 'config.yaml');
    await writeFile(file, 'library: /data/prep\n');

    expect((await readAppConfig(file)).library).toBe('/data/prep');
  });

  it('reports a YAML syntax error with the file and does not offer a document to edit', async () => {
    const file = join(await tempDir(), 'config.yaml');
    await writeFile(file, 'library: [unclosed\n');

    const config = await readAppConfig(file);

    expect(config.error).toMatchObject({ file, field: '(file)' });
    expect(config.document).toBeUndefined();
  });

  it('reports a wrong-typed library field by name and ignores it', async () => {
    const file = join(await tempDir(), 'config.yaml');
    await writeFile(file, 'library: 42\n');

    const config = await readAppConfig(file);

    expect(config.library).toBeUndefined();
    expect(config.error).toMatchObject({ file, field: 'library' });
    expect(config.document).toBeDefined();
  });

  it.each(['""', 'relative/prep'])('reports a hand-edited library %s that is not a full path and ignores it', async (value) => {
    const file = join(await tempDir(), 'config.yaml');
    await writeFile(file, `library: ${value}\n`);

    const config = await readAppConfig(file);

    expect(config.library).toBeUndefined();
    expect(config.error).toMatchObject({ file, field: 'library' });
    expect(config.document).toBeDefined();
  });

  it('treats an empty file as no saved choice', async () => {
    const file = join(await tempDir(), 'config.yaml');
    await writeFile(file, '');

    expect(await readAppConfig(file)).toMatchObject({ library: undefined, error: undefined });
  });
});

describe('writeAppConfig', () => {
  it('keeps unknown keys and comments when the library changes', async () => {
    const file = join(await tempDir(), 'config.yaml');
    await writeFile(file, '# mine\nlibrary: /old\nfuture: { a: 1 }\n');

    const config = await readAppConfig(file);
    await writeAppConfig(file, setLibrary(config.document, '/new'));

    const text = await readFile(file, 'utf8');
    expect(text).toContain('# mine');
    expect(text).toContain('future:');
    expect((await readAppConfig(file)).library).toBe('/new');
  });

  it('writes through a symlinked config (dotfile managers) instead of replacing the link', async () => {
    const dir = await tempDir();
    const target = join(dir, 'dotfiles-config.yaml');
    const link = join(dir, 'config.yaml');
    await writeFile(target, 'library: /old\n');
    await symlink(target, link);

    await writeAppConfig(link, setLibrary((await readAppConfig(link)).document, '/new'));

    expect((await lstat(link)).isSymbolicLink()).toBe(true);
    expect((await readAppConfig(target)).library).toBe('/new');
  });

  it('creates the parent folder and leaves no temporary files behind', async () => {
    const dir = await tempDir();
    const file = join(dir, 'nested', 'config.yaml');

    await writeAppConfig(file, setLibrary(undefined, '~/Prep'));

    expect((await readAppConfig(file)).library).toBe('~/Prep');
    expect(await readdir(join(dir, 'nested'))).toEqual(['config.yaml']);
  });
});
