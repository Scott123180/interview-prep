import { describe, expect, it } from 'vitest';
import { pathOf, readSelection, sourceLabel, visibleFiles } from './selection.ts';

/** A File as the browser gives it, with the folder path a folder pick sets. */
function file(name: string, text = 'x', relativePath = ''): File {
  const f = new File([text], name);
  if (relativePath) Object.defineProperty(f, 'webkitRelativePath', { value: relativePath });
  return f;
}

function sized(name: string, size: number): File {
  const f = file(name);
  Object.defineProperty(f, 'size', { value: size });
  return f;
}

describe('visibleFiles', () => {
  it('drops hidden files and anything inside a hidden folder', () => {
    const files = [file('a.md'), file('.DS_Store'), file('b.md', 'x', 'notes/.git/b.md'), file('c.md', 'x', 'notes/c.md')];

    expect(visibleFiles(files).map(pathOf)).toEqual(['a.md', 'notes/c.md']);
  });
});

describe('sourceLabel', () => {
  it('names the folder, the single file, or the first file and how many more', () => {
    expect(sourceLabel([file('a.md', 'x', 'notes/a.md'), file('b.md', 'x', 'notes/sub/b.md')])).toBe('notes');
    expect(sourceLabel([file('em.csv')])).toBe('em.csv');
    expect(sourceLabel([file('a.csv'), file('b.yaml'), file('c.md')])).toBe('a.csv and 2 more');
  });
});

describe('readSelection', () => {
  it('reads supported files as text with their relative paths', async () => {
    const result = await readSelection([file('a.csv', 'text\nQ', 'notes/a.csv'), file('b.YAML', 'text: Q')]);

    expect(result).toEqual({ ok: true, files: [{ path: 'notes/a.csv', size: 6, text: 'text\nQ' }, { path: 'b.YAML', size: 7, text: 'text: Q' }] });
  });

  it('sends unsupported and oversized files without reading them, so they are listed', async () => {
    const result = await readSelection([file('notes.txt', 'hi'), sized('big.csv', 1_000_001)]);

    expect(result).toEqual({ ok: true, files: [{ path: 'notes.txt', size: 2 }, { path: 'big.csv', size: 1_000_001 }] });
  });

  it('refuses more than 200 files', async () => {
    const result = await readSelection(Array.from({ length: 201 }, (_, i) => file(`${i}.md`)));

    expect(result).toEqual({ ok: false, message: 'You chose 201 files; one import reads at most 200. Choose fewer files.' });
  });

  it('refuses more than 5 MB of files to read', async () => {
    const result = await readSelection(Array.from({ length: 6 }, (_, i) => sized(`${i}.csv`, 900_000)));

    expect(result).toEqual({ ok: false, message: 'These files hold more than 5 MB, the most one import reads. Choose fewer files.' });
  });
});
