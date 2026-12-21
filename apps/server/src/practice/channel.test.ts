import { describe, expect, it } from 'vitest';
import { createChannel } from './channel.ts';

async function drain<T>(iterable: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of iterable) out.push(item);
  return out;
}

describe('createChannel', () => {
  it('keeps items pushed before reading and ends when closed', async () => {
    const channel = createChannel<number>();
    channel.push(1);
    channel.push(2);
    channel.close();
    expect(await drain(channel)).toEqual([1, 2]);
  });

  it('delivers items pushed while a reader waits, in order', async () => {
    const channel = createChannel<string>();
    const reading = drain(channel);
    channel.push('a');
    await Promise.resolve();
    channel.push('b');
    channel.close();
    expect(await reading).toEqual(['a', 'b']);
  });

  it('ignores pushes after close', async () => {
    const channel = createChannel<number>();
    channel.close();
    channel.push(1);
    expect(await drain(channel)).toEqual([]);
  });
});
