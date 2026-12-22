import { describe, expect, it } from 'vitest';
import { readNdjson } from './ndjson.ts';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function all(chunks: string[]): Promise<unknown[]> {
  const out: unknown[] = [];
  for await (const value of readNdjson(streamOf(chunks))) out.push(value);
  return out;
}

describe('readNdjson', () => {
  it('parses one JSON value per line, across chunk boundaries', async () => {
    expect(await all(['{"a":', '1}\n{"b"', ':2}\n'])).toEqual([{ a: 1 }, { b: 2 }]);
  });

  it('reads a last line without a newline and skips empty lines', async () => {
    expect(await all(['{"a":1}\n\n', '{"b":2}'])).toEqual([{ a: 1 }, { b: 2 }]);
  });

  it('keeps multi-byte characters split across chunks', async () => {
    const bytes = new TextEncoder().encode('{"t":"é"}\n');
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 7));
        controller.enqueue(bytes.slice(7));
        controller.close();
      },
    });
    const out: unknown[] = [];
    for await (const value of readNdjson(stream)) out.push(value);
    expect(out).toEqual([{ t: 'é' }]);
  });
});
