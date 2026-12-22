import { PROVIDER_IDS, type ProviderId, type ProviderStatus } from '@interview-prep/shared';
import { FAKE_GEMINI_MODELS } from './fake/provider.ts';

export type StatusChecks = Record<ProviderId, () => Promise<ProviderStatus>>;

export interface StatusService {
  /** The cached statuses, checking both CLIs on first use (spec FR-015). */
  get(): Promise<ProviderStatus[]>;
  /** Check both CLIs again. */
  refresh(): Promise<ProviderStatus[]>;
}

export function createStatusService(checks: StatusChecks): StatusService {
  let current: Promise<ProviderStatus[]> | undefined;
  function refresh(): Promise<ProviderStatus[]> {
    const checking = Promise.all(PROVIDER_IDS.map((id) => checks[id]()));
    current = checking;
    checking.catch(() => {
      if (current === checking) current = undefined;
    });
    return checking;
  }
  return { get: () => current ?? refresh(), refresh };
}

/** Test mode (D-065): both CLIs "installed and signed in", with a scripted Gemini model list. */
export function fakeStatuses(now = new Date()): ProviderStatus[] {
  const base = { installed: true, version: 'fake', signedIn: true, problem: null, message: 'Fake CLI (test mode)', checkedAt: now.toISOString() };
  return [
    { ...base, provider: 'claude', models: null },
    { ...base, provider: 'antigravity', models: FAKE_GEMINI_MODELS },
  ];
}
