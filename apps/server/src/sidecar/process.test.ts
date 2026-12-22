import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { processLauncher, type SidecarFailures, type SidecarHandle } from './process.ts';

const FAKE = fileURLToPath(new URL('../../test-support/fake-sidecar.mjs', import.meta.url));

class Failure extends Error {
  readonly kind: string;
  readonly detail: string;

  constructor(kind: string, message: string, detail = '') {
    super(message);
    this.kind = kind;
    this.detail = detail;
  }
}

/** Failure constructors the launcher must use (each sidecar module injects its own typed ones). */
const failures: SidecarFailures = {
  notInstalled: (message, detail) => new Failure('not_installed', message, detail),
  crashed: (detail) => new Failure('crashed', 'Crashed.', detail),
  timedOut: (what) => new Failure('timeout', `Did not ${what} in time.`),
};

function launcher(mode: string, handshakeMs = 5000) {
  return processLauncher<object>({ command: () => ({ argv: [process.execPath, FAKE], cwd: process.cwd(), env: { ...process.env, FAKE_SIDECAR: mode } }), handshakeMs, failures });
}

async function withHandle<T>(mode: string, run: (h: SidecarHandle) => Promise<T>): Promise<T> {
  const handle = await launcher(mode).launch({});
  try {
    return await run(handle);
  } finally {
    handle.kill();
    await handle.exited;
  }
}

describe('processLauncher', () => {
  it('reads the port from the handshake line and reaches the sidecar', async () => {
    await withHandle('ok', async (handle) => {
      expect(handle.port).toBeGreaterThan(0);
      expect(await handle.request('/health')).toMatchObject({ status: 200, json: expect.objectContaining({ state: 'idle' }), contentType: 'application/json' });
    });
  });

  it('posts audio bytes', async () => {
    await withHandle('ok', async (handle) => {
      const { json } = await handle.request('/transcribe', { method: 'POST', body: new Uint8Array([1, 2, 3]), timeoutMs: 5000 });
      expect(json).toMatchObject({ text: 'hello', bytes: 3 });
    });
  });

  it('returns the bytes of an audio answer without parsing them', async () => {
    await withHandle('ok', async (handle) => {
      const reply = await handle.request('/synthesize', { method: 'POST', body: new TextEncoder().encode('{"text":"hi"}'), contentType: 'application/json' });
      expect(reply.contentType).toBe('audio/wav');
      expect(reply.json).toBeUndefined();
      expect(new TextDecoder().decode(reply.bytes)).toBe('RIFF:application/json:{"text":"hi"}');
    });
  });

  it('uses the injected failure for an announced not-installed event', async () => {
    await expect(launcher('not-installed').launch({})).rejects.toBeInstanceOf(Failure);
  });

  it('turns exit code 3 into not installed', async () => {
    await expect(launcher('not-installed').launch({})).rejects.toMatchObject({ kind: 'not_installed' });
  });

  it('turns a missing executable into not installed', async () => {
    const missing = processLauncher<object>({ command: () => ({ argv: ['/nonexistent/python'], cwd: process.cwd(), env: {} }), failures });
    await expect(missing.launch({})).rejects.toMatchObject({ kind: 'not_installed' });
  });

  it('turns an exit before the handshake into a crash with the error output', async () => {
    await expect(launcher('crash-at-start').launch({})).rejects.toMatchObject({ kind: 'crashed', detail: expect.stringContaining('something broke') });
  });

  it('times out when no handshake arrives and stops the process', async () => {
    await expect(launcher('silent', 300).launch({})).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('reports a crash after start on exited, and requests then fail as crashed', async () => {
    await withHandle('crash-on-transcribe', async (handle) => {
      await expect(handle.request('/transcribe', { method: 'POST', body: new Uint8Array([1]) })).rejects.toMatchObject({ kind: 'crashed' });
      expect(await handle.exited).toMatchObject({ code: 139, detail: expect.stringContaining('Segmentation fault') });
    });
  });

  it('times out a request that takes too long', async () => {
    await withHandle('ok', async (handle) => {
      await expect(handle.request('/health', { timeoutMs: 0 })).rejects.toMatchObject({ kind: 'timeout' });
    });
  });
});
