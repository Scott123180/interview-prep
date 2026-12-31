import { mkdir, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createChatIndex } from './chatIndex.ts';
import { chatMd, writeChats } from './testing.ts';

const tempDir = useTempDir();
const A = '2026-12-22-check-in-next-week';
const B = '2026-12-23-ask-pitch';

async function setup(files: Record<string, string>) {
  const libraryDir = await tempDir();
  await writeChats(libraryDir, files);
  const readText = vi.fn((file: string) => readFile(file, 'utf8'));
  const index = createChatIndex({ libraryDir: () => libraryDir, readText });
  return { libraryDir, index, readText };
}

const ids = (chats: { id: string }[]) => chats.map((c) => c.id).sort();

describe('createChatIndex', () => {
  it('lists each readable conversation with its record and folded search text', async () => {
    const { index } = await setup({ [`${A}.md`]: chatMd({ title: 'Café plans' }) });
    const [chat] = await index.load();
    expect(chat!.id).toBe(A);
    expect(chat!.record.front.mode).toBe('check-in');
    expect(chat!.record.messages).toHaveLength(2);
    expect(chat!.text.split('\n')[0]).toBe('Café plans');
    expect(chat!.text).toContain('canary drill');
    expect(chat!.folded.startsWith('cafe plans')).toBe(true);
  });

  it('re-reads only a file that changed', async () => {
    const { index, libraryDir, readText } = await setup({ [`${A}.md`]: chatMd(), [`${B}.md`]: chatMd({ mode: 'ask' }) });
    await index.load();
    expect(readText).toHaveBeenCalledTimes(2);
    await index.load();
    expect(readText).toHaveBeenCalledTimes(2);
    const file = join(libraryDir, 'coach', `${B}.md`);
    await writeFile(file, chatMd({ mode: 'ask', title: 'Pitch, edited' }));
    await utimes(file, new Date(), new Date(Date.now() + 5_000));
    const chats = await index.load();
    expect(readText).toHaveBeenCalledTimes(3);
    expect(chats.find((c) => c.id === B)!.record.front.title).toBe('Pitch, edited');
  });

  it('drops a removed file', async () => {
    const { index, libraryDir } = await setup({ [`${A}.md`]: chatMd(), [`${B}.md`]: chatMd() });
    await index.load();
    await rm(join(libraryDir, 'coach', `${A}.md`));
    expect(ids(await index.load())).toEqual([B]);
  });

  it('skips invalid files, names the app cannot open, hidden and non-Markdown files', async () => {
    const { index, libraryDir } = await setup({
      [`${A}.md`]: chatMd(),
      'broken.md': '---\nmode: gossip\n---\n',
      'Bad Name.md': chatMd(),
      '.hidden.md': chatMd(),
      'notes.txt': 'x',
    });
    await mkdir(join(libraryDir, 'coach', 'folder.md'));
    expect(ids(await index.load())).toEqual([A]);
  });

  it('answers nothing without a library or a coach folder', async () => {
    expect(await createChatIndex({ libraryDir: () => undefined }).load()).toEqual([]);
    expect(await createChatIndex({ libraryDir: () => '/nonexistent-library-folder' }).load()).toEqual([]);
  });
});
