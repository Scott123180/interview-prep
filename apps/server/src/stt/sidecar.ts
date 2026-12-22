import type { SttDevice, SttModel } from '@interview-prep/shared';
import { type LaunchCommand, processLauncher as sharedLauncher, type SidecarFailures, type SidecarHandle, type SidecarLauncher as SharedLauncher } from '../sidecar/index.ts';
import { crashed, SttFailure, timedOut } from './failures.ts';

/** The speech-to-text sidecar process (contracts/sidecar.md) on the shared launcher (017, D-259). */

export type { LaunchCommand, SidecarHandle };
export type SidecarLauncher = SharedLauncher<{ model: SttModel; device: SttDevice }>;

const STT_FAILURES: SidecarFailures = {
  notInstalled: (message, detail) => new SttFailure('not_installed', message, detail),
  crashed,
  timedOut,
};

export function processLauncher(options: { command: (settings: { model: SttModel; device: SttDevice }) => LaunchCommand; handshakeMs?: number }): SidecarLauncher {
  return sharedLauncher({ ...options, failures: STT_FAILURES });
}
