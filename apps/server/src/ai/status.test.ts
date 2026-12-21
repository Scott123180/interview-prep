import type { ProviderStatus } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createStatusService, fakeStatuses } from './status.ts';

function status(provider: ProviderStatus['provider'], message: string): ProviderStatus {
  return { provider, installed: true, version: '1', signedIn: true, problem: null, message, models: null, checkedAt: 'now' };
}

function counted() {
  const counts = { claude: 0, antigravity: 0 };
  const service = createStatusService({
    claude: async () => status('claude', `claude check ${++counts.claude}`),
    antigravity: async () => status('antigravity', `agy check ${++counts.antigravity}`),
  });
  return { service, counts };
}

describe('status service', () => {
  it('checks both CLIs on first use, in Settings order', async () => {
    const { service, counts } = counted();
    expect((await service.get()).map((s) => s.message)).toEqual(['claude check 1', 'agy check 1']);
    expect(counts).toEqual({ claude: 1, antigravity: 1 });
  });

  it('reuses the last check until refreshed', async () => {
    const { service, counts } = counted();
    await Promise.all([service.get(), service.get()]);
    await service.get();
    expect(counts).toEqual({ claude: 1, antigravity: 1 });
    expect((await service.refresh()).map((s) => s.message)).toEqual(['claude check 2', 'agy check 2']);
    expect((await service.get())[0]!.message).toBe('claude check 2');
  });

  it('checks again after a check that threw', async () => {
    let calls = 0;
    const service = createStatusService({
      claude: async () => {
        calls += 1;
        if (calls === 1) throw new Error('boom');
        return status('claude', 'ok');
      },
      antigravity: async () => status('antigravity', 'ok'),
    });
    await expect(service.get()).rejects.toThrow('boom');
    expect((await service.get())[0]!.message).toBe('ok');
  });
});

describe('fakeStatuses', () => {
  it('reports both fake CLIs as installed and signed in, with Gemini models', () => {
    const [claude, agy] = fakeStatuses(new Date('2026-12-21T10:00:00Z'));
    expect(claude).toMatchObject({ provider: 'claude', installed: true, signedIn: true, problem: null, models: null });
    expect(agy!.models?.map((m) => m.id)).toEqual(['gemini-4-hydrogen', 'gemini-helium']);
  });
});
