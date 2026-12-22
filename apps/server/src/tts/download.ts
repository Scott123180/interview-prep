import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebStream } from 'node:stream/web';

/** On-press download of one Piper voice's two files (D-262, D-266); nothing else uses the network. */

export type Fetcher = (url: string) => Promise<Response>;

const REPOSITORY = 'https://huggingface.co/rhasspy/piper-voices/resolve/main';

/** `en_US-lessac-medium` → `…/en/en_US/lessac/medium/en_US-lessac-medium<suffix>` (open-language run.sh). */
export function voiceUrl(id: string, suffix: '.onnx' | '.onnx.json'): string {
  const [region = '', name = '', quality = ''] = id.split('-');
  const language = region.split('_')[0];
  return `${REPOSITORY}/${language}/${region}/${name}/${quality}/${id}${suffix}`;
}

async function fetchTo(url: string, file: string, fetch: Fetcher, onBytes: (n: number, total: number) => void): Promise<void> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`The voice server answered ${response.status} for ${url.split('/').pop()}.`);
  const total = Number(response.headers.get('content-length') ?? 0);
  let received = 0;
  const count = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      received += chunk.length;
      onBytes(received, total);
      done(null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(response.body as WebStream), count, createWriteStream(file));
}

/** Download `<id>.onnx.json` then `<id>.onnx` into `.part` files, then rename both; any failure removes them. */
export async function downloadVoice(id: string, dir: string, options: { fetch: Fetcher; onProgress?: (received: number, total: number) => void }): Promise<void> {
  const files = ['.onnx.json', '.onnx'] as const;
  const parts = files.map((s) => join(dir, `${id}${s}.part`));
  await mkdir(dir, { recursive: true });
  try {
    await fetchTo(voiceUrl(id, files[0]), parts[0]!, options.fetch, () => undefined);
    await fetchTo(voiceUrl(id, files[1]), parts[1]!, options.fetch, (n, total) => options.onProgress?.(n, total || n));
    // The model first: a voice counts as installed only once its settings file is there too.
    await rename(parts[1]!, join(dir, `${id}${files[1]}`));
    await rename(parts[0]!, join(dir, `${id}${files[0]}`));
  } catch (error) {
    await Promise.all([...parts, join(dir, `${id}.onnx`)].map((f) => rm(f, { force: true })));
    throw error;
  }
}
