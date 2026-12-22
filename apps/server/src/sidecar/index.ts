// Public interface of the shared sidecar process code (016 speech to text, 017 text to speech).
export { type LaunchCommand, processLauncher, type SidecarFailures, type SidecarHandle, type SidecarLauncher, type SidecarRequest, type SidecarResponse } from './process.ts';
export { createManagedSidecar, type ManagedSidecar } from './managed.ts';
export { exists, findUv, hasPackage, list, sidecarPython, UV_INSTALL, uvSyncCommand } from './probe.ts';
