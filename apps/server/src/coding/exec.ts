import { execFile } from 'node:child_process';

/** A finished command: its exit code (null when it could not start or was killed), output and error text. */
export interface ExecResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Runs a container tool's short command (`info`, `image inspect`, `kill`…); never throws. */
export type Exec = (bin: string, args: readonly string[], options?: { timeoutMs?: number }) => Promise<ExecResult>;

export const execTool: Exec = (bin, args, options = {}) =>
  new Promise((resolve) => {
    const timeoutMs = options.timeoutMs ?? 10_000;
    execFile(bin, [...args], { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
      // A command stopped at the time limit is a timeout, whatever it exits with: Podman exits 1, with
      // no message, when the SIGTERM reaches it (M10 gate).
      if (error && (error as { killed?: boolean }).killed) return resolve({ code: null, stdout: String(stdout), stderr: `timed out after ${timeoutMs / 1000} s.` });
      const code = error ? (typeof (error as { code?: unknown }).code === 'number' ? ((error as { code: number }).code) : null) : 0;
      resolve({ code, stdout: String(stdout), stderr: String(stderr) || (error && code === null ? error.message : '') });
    });
  });

/** No container tool at all: the app's default when no coding service is given (tests of other areas). */
export const offlineExec: Exec = async (bin) => ({ code: null, stdout: '', stderr: `spawn ${bin} ENOENT` });
