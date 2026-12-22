import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { processLauncher, type SidecarHandle } from './sidecar.ts';

const FAKE = fileURLToPath(new URL('../../test-support/fake-sidecar.mjs', import.meta.url));

function launcher(mode: string, handshakeMs = 5000) {
  return processLauncher({ command: () => ({ argv: [process.execPath, FAKE], cwd: process.cwd(), env: { ...process.env, FAKE_SIDECAR: mode } }), handshakeMs });
}

async function withHandle<T>(mode: string, run: (h: SidecarHandle) => Promise<T>): Promise<T> {
  const handle = await launcher(mode).launch({ model: 'small', device: 'auto' });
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
      expect(await handle.request('/health')).toEqual({ status: 200, json: expect.objectContaining({ state: 'idle' }) });
    });
  });

  it('posts audio bytes', async () => {
    await withHandle('ok', async (handle) => {
      const { json } = await handle.request('/transcribe', { method: 'POST', body: new Uint8Array([1, 2, 3]), timeoutMs: 5000 });
      expect(json).toMatchObject({ text: 'hello', bytes: 3 });
    });
  });

  it('turns exit code 3 into not installed', async () => {
    await expect(launcher('not-installed').launch({ model: 'small', device: 'auto' })).rejects.toMatchObject({ kind: 'not_installed' });
  });

  it('turns a missing executable into not installed', async () => {
    const missing = processLauncher({ command: () => ({ argv: ['/nonexistent/python'], cwd: process.cwd(), env: {} }) });
    await expect(missing.launch({ model: 'small', device: 'auto' })).rejects.toMatchObject({ kind: 'not_installed' });
  });

  it('turns an exit before the handshake into a crash with the error output', async () => {
    await expect(launcher('crash-at-start').launch({ model: 'small', device: 'auto' })).rejects.toMatchObject({ kind: 'crashed', detail: expect.stringContaining('something broke') });
  });

  it('times out when no handshake arrives and stops the process', async () => {
    await expect(launcher('silent', 300).launch({ model: 'small', device: 'auto' })).rejects.toMatchObject({ kind: 'timeout' });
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
