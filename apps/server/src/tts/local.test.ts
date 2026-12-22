import { describe, expect, it } from 'vitest';
import type { SidecarHandle, SidecarLauncher, SidecarResponse } from '../sidecar/index.ts';
import { TtsFailure } from './failures.ts';
import { createLocalTts } from './local.ts';

type Reply = SidecarResponse | TtsFailure;
const json = (status: number, body: unknown): SidecarResponse => ({ status, json: body, contentType: 'application/json' });
const WAV = new Uint8Array([82, 73, 70, 70]);
const audio: SidecarResponse = { status: 200, json: undefined, bytes: WAV, contentType: 'audio/wav' };

function fakeLauncher(replies: Record<string, Reply[]> = {}) {
  const launched: Array<{ options: { voicesDir: string }; requests: Array<{ path: string; body?: string; contentType?: string }>; exit: (detail: string) => void; killed: boolean }> = [];
  const launcher: SidecarLauncher<{ voicesDir: string }> = {
    async launch(options) {
      let exit: (value: { code: number | null; detail: string }) => void = () => undefined;
      const exited = new Promise<{ code: number | null; detail: string }>((resolve) => (exit = resolve));
      const record = { options, requests: [] as Array<{ path: string; body?: string; contentType?: string }>, exit: (detail: string) => exit({ code: 1, detail }), killed: false };
      launched.push(record);
      const handle: SidecarHandle = {
        port: 1,
        exited,
        async request(path, init) {
          record.requests.push({ path, body: init?.body ? new TextDecoder().decode(init.body) : undefined, contentType: init?.contentType });
          const queue = replies[path] ?? [];
          const reply = queue.length > 1 ? queue.shift()! : queue[0] ?? json(200, { state: 'idle', loaded: [], error: null });
          if (reply instanceof TtsFailure) throw reply;
          return reply;
        },
        kill() {
          record.killed = true;
          exit({ code: null, detail: '' });
        },
      };
      return handle;
    },
  };
  return { launcher, launched };
}

function setup(options: { replies?: Record<string, Reply[]>; installed?: boolean } = {}) {
  const { launcher, launched } = fakeLauncher(options.replies);
  const tts = createLocalTts({
    voicesDir: async () => '/voices',
    launcher,
    probe: { installed: async () => options.installed ?? true, command: async () => 'uv sync --project /tts' },
    fetch: async () => new Response('', { status: 500 }),
  });
  return { tts, launched };
}

const REQUEST = { text: 'Tell me about a time.', voice: 'en_US-lessac-medium', speed: 1.2 };

describe('local text to speech', () => {
  it('is not installed, with the setup command, without starting anything', async () => {
    const { tts, launched } = setup({ installed: false });
    expect(await tts.status()).toEqual({ state: 'not_installed', message: expect.stringContaining('set up'), command: 'uv sync --project /tts' });
    await expect(tts.synthesize(REQUEST)).rejects.toMatchObject({ kind: 'not_installed', message: expect.stringContaining('uv sync --project /tts') });
    expect(launched).toHaveLength(0);
  });

  it('is stopped until first used, then starts the sidecar with the voices folder and posts JSON', async () => {
    const { tts, launched } = setup({ replies: { '/synthesize': [audio] } });
    expect((await tts.status()).state).toBe('stopped');
    expect(await tts.synthesize(REQUEST)).toEqual(WAV);
    expect(launched[0]!.options).toEqual({ voicesDir: '/voices' });
    expect(launched[0]!.requests[0]).toEqual({ path: '/synthesize', body: JSON.stringify(REQUEST), contentType: 'application/json' });
    expect((await tts.status()).state).toBe('ready');
  });

  it('maps the sidecar errors to typed failures', async () => {
    const error = (status: number, kind: string) => json(status, { error: { kind, message: `m-${kind}` } });
    const { tts } = setup({ replies: { '/synthesize': [error(404, 'voice_missing'), error(400, 'bad_text'), error(500, 'failed'), error(500, 'failed')] } });
    await expect(tts.synthesize(REQUEST)).rejects.toMatchObject({ kind: 'voice_missing' });
    await expect(tts.synthesize(REQUEST)).rejects.toMatchObject({ kind: 'bad_text' });
    await expect(tts.synthesize(REQUEST)).rejects.toMatchObject({ kind: 'failed', message: expect.stringContaining('m-failed') });
  });

  it('reports a crash and starts again on the next use', async () => {
    const { tts, launched } = setup({ replies: { '/synthesize': [audio] } });
    await tts.synthesize(REQUEST);
    launched[0]!.exit('Segmentation fault');
    await new Promise((r) => setTimeout(r, 0));
    expect(await tts.status()).toMatchObject({ state: 'failed', message: expect.stringContaining('stopped unexpectedly') });
    await tts.synthesize(REQUEST);
    expect(launched).toHaveLength(2);
  });

  it('synthesizes one text at a time', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const order: string[] = [];
    const { launcher } = fakeLauncher();
    const slow: SidecarLauncher<{ voicesDir: string }> = {
      async launch(o) {
        const handle = await launcher.launch(o);
        return { ...handle, request: async (path) => {
          if (path !== '/synthesize') return json(200, { state: 'idle', loaded: [], error: null });
          order.push('start');
          await gate;
          order.push('end');
          return audio;
        } };
      },
    };
    const tts = createLocalTts({ voicesDir: async () => '/v', launcher: slow, probe: { installed: async () => true, command: async () => '' }, fetch: async () => new Response('') });
    const both = Promise.all([tts.synthesize(REQUEST), tts.synthesize(REQUEST)]);
    await new Promise((r) => setTimeout(r, 10));
    expect(order).toEqual(['start']);
    release();
    await both;
    expect(order).toEqual(['start', 'end', 'start', 'end']);
  });

  it('restart stops the running sidecar and starts a new one', async () => {
    const { tts, launched } = setup({ replies: { '/synthesize': [audio] } });
    await tts.synthesize(REQUEST);
    await tts.restart();
    expect(launched[0]!.killed).toBe(true);
    expect(launched).toHaveLength(2);
  });
});
