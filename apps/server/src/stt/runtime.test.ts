import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_FILLERS, DEFAULT_STT_SETTINGS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import type { SttProvider } from './provider.ts';
import { createSttRuntime } from './runtime.ts';

const tempDir = useTempDir();

function spyProvider(): SttProvider & { stops: number } {
  const status = async () => ({ state: 'stopped' as const, message: 'Stopped.', model: 'small', device: null, available: true });
  const spy = {
    id: 'local' as const,
    stops: 0,
    status,
    start: status,
    download: status,
    restart: status,
    transcribe: async () => { throw new Error('unused'); },
    async stop() { spy.stops += 1; },
  };
  return spy;
}

describe('createSttRuntime', () => {
  it('uses the fake provider in test mode', async () => {
    const stt = await createSttRuntime({ env: { STT_PROVIDER: 'fake' }, homeDir: '/nowhere', personalFile: join(await tempDir(), 'stt.yaml') });
    expect(stt.testMode).toBe(true);
    const view = await stt.view();
    expect(view).toMatchObject({ testMode: true, status: { state: 'ready' }, settings: DEFAULT_STT_SETTINGS, fillers: DEFAULT_FILLERS });
    expect(view.models).toHaveLength(5);
  });

  it('saves settings to the personal file and stops a running engine when the model changes', async () => {
    const provider = spyProvider();
    const personalFile = join(await tempDir(), 'stt.yaml');
    const stt = await createSttRuntime({ env: {}, homeDir: '/nowhere', personalFile, provider });
    await stt.save({ ...DEFAULT_STT_SETTINGS, keepAudio: true });
    expect(provider.stops).toBe(0);
    expect(await stt.keepAudio()).toBe(true);
    const view = await stt.save({ ...DEFAULT_STT_SETTINGS, keepAudio: true, model: 'base' });
    expect(provider.stops).toBe(1);
    expect(view.settings.model).toBe('base');
    expect(await readFile(personalFile, 'utf8')).toContain('model: base');
  });

  it('shows the defaults and restores only model, device and start at launch (025)', async () => {
    const provider = spyProvider();
    const personalFile = join(await tempDir(), 'stt.yaml');
    const stt = await createSttRuntime({ env: {}, homeDir: '/nowhere', personalFile, provider });
    await stt.save({ model: 'base', device: 'cpu', startAtLaunch: true, keepAudio: true });
    expect((await stt.view()).defaults).toEqual(DEFAULT_STT_SETTINGS);
    const view = await stt.restoreDefaults();
    expect(view.settings).toEqual({ ...DEFAULT_STT_SETTINGS, keepAudio: true });
    expect(provider.stops).toBe(2);
    expect(await readFile(personalFile, 'utf8')).toContain('keep_audio: true');
  });

  it('does not stop the engine when a restore leaves model and device as they were (025)', async () => {
    const provider = spyProvider();
    const stt = await createSttRuntime({ env: {}, homeDir: '/nowhere', personalFile: join(await tempDir(), 'stt.yaml'), provider });
    await stt.save({ startAtLaunch: true });
    await stt.restoreDefaults();
    expect(provider.stops).toBe(0);
  });

  it('reads the fake script from STT_FAKE_SCRIPT', async () => {
    const dir = await tempDir();
    const script = join(dir, 'stt.yaml');
    await (await import('node:fs/promises')).writeFile(script, 'transcripts:\n  - text: scripted words\n');
    const stt = await createSttRuntime({ env: { STT_PROVIDER: 'fake', STT_FAKE_SCRIPT: script }, homeDir: '/nowhere', personalFile: join(dir, 'p.yaml') });
    expect((await stt.transcribe(new Uint8Array([1]))).text).toBe('scripted words');
  });
});
