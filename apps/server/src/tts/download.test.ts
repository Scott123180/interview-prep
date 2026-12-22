import { readdir, readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { downloadVoice, voiceUrl } from './download.ts';

const tempDir = useTempDir();

function stream(chunks: string[], failAfter?: number): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream({
    pull(controller) {
      if (failAfter !== undefined && i === failAfter) return controller.error(new Error('connection reset'));
      if (i === chunks.length) return controller.close();
      controller.enqueue(new TextEncoder().encode(chunks[i++]!));
    },
  });
}

function fakeFetch(answers: Record<string, () => Response>) {
  const asked: string[] = [];
  const fetch = async (url: string) => {
    asked.push(url);
    const answer = Object.entries(answers).find(([end]) => url.endsWith(end));
    return answer ? answer[1]() : new Response('missing', { status: 404 });
  };
  return { fetch, asked };
}

describe('voiceUrl', () => {
  it('derives the Piper voices repository path from the voice id', () => {
    expect(voiceUrl('en_US-lessac-medium', '.onnx')).toBe('https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx');
  });
});

describe('downloadVoice', () => {
  it('downloads the settings then the model through .part files and reports progress', async () => {
    const dir = await tempDir();
    const { fetch, asked } = fakeFetch({
      '.onnx.json': () => new Response('{"language":{}}', { headers: { 'content-length': '15' } }),
      '.onnx': () => new Response(stream(['ab', 'cd']), { headers: { 'content-length': '4' } }),
    });
    const progress: Array<[number, number]> = [];
    await downloadVoice('en_US-lessac-medium', dir, { fetch, onProgress: (received, total) => progress.push([received, total]) });
    expect(asked.map((u) => u.split('/').pop())).toEqual(['en_US-lessac-medium.onnx.json', 'en_US-lessac-medium.onnx']);
    expect((await readdir(dir)).sort()).toEqual(['en_US-lessac-medium.onnx', 'en_US-lessac-medium.onnx.json']);
    expect(await readFile(`${dir}/en_US-lessac-medium.onnx`, 'utf8')).toBe('abcd');
    expect(progress.at(-1)).toEqual([4, 4]);
  });

  it('removes partial files when the model download breaks', async () => {
    const dir = await tempDir();
    const { fetch } = fakeFetch({ '.onnx.json': () => new Response('{}'), '.onnx': () => new Response(stream(['ab', 'cd'], 1)) });
    await expect(downloadVoice('en_US-amy-medium', dir, { fetch })).rejects.toThrow('connection reset');
    expect(await readdir(dir)).toEqual([]);
  });

  it('refuses an HTTP error with its status', async () => {
    const dir = await tempDir();
    const { fetch } = fakeFetch({});
    await expect(downloadVoice('en_US-amy-medium', dir, { fetch })).rejects.toThrow('404');
    expect(await readdir(dir)).toEqual([]);
  });
});
