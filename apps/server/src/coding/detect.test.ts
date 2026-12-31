import { describe, expect, it } from 'vitest';
import { detectRuntime, runtimeView } from './detect.ts';
import type { Exec, ExecResult } from './exec.ts';

const PODMAN_INFO = JSON.stringify({ version: { Version: '5.7.0' }, host: { security: { rootless: true }, cgroupControllers: ['memory', 'pids'] } });
const DOCKER_INFO = JSON.stringify({ ServerVersion: '27.2.1', SecurityOptions: ['name=seccomp,profile=builtin', 'name=cgroupns'], ServerErrors: null });
const DOCKER_DENIED = JSON.stringify({ ServerVersion: '', ServerErrors: ['permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock: dial unix: connect: permission denied'] });
const MISSING: ExecResult = { code: null, stdout: '', stderr: 'spawn podman ENOENT' };

/** An exec that answers `<tool> info` from a table; records the calls. */
function fakeExec(answers: Partial<Record<'podman' | 'docker', ExecResult>>): Exec & { calls: string[] } {
  const calls: string[] = [];
  const exec = (async (bin: string, args: readonly string[]) => {
    calls.push(`${bin} ${args.join(' ')}`);
    return answers[bin as 'podman' | 'docker'] ?? MISSING;
  }) as Exec & { calls: string[] };
  exec.calls = calls;
  return exec;
}
const ok = (stdout: string): ExecResult => ({ code: 0, stdout, stderr: '' });

describe('detectRuntime', () => {
  it('prefers rootless Podman and reads its version and cgroup controllers', async () => {
    const found = await detectRuntime('auto', fakeExec({ podman: ok(PODMAN_INFO), docker: ok(DOCKER_INFO) }));
    expect(found).toEqual({ ok: true, info: { tool: 'podman', bin: 'podman', version: '5.7.0', rootless: true, cpuLimit: false } });
    expect(runtimeView(found)).toMatchObject({ tool: 'podman', ready: true, message: 'Podman 5.7.0, rootless: ready. CPU is limited by the time limit only (this Podman cannot set a CPU limit).' });
  });

  it('applies a CPU limit when Podman has the cpu controller', async () => {
    const info = JSON.stringify({ version: { Version: '5.2.0' }, host: { security: { rootless: false }, cgroupControllers: ['cpu', 'memory', 'pids'] } });
    expect(await detectRuntime('auto', fakeExec({ podman: ok(info) }))).toMatchObject({ ok: true, info: { rootless: false, cpuLimit: true } });
  });

  it('falls back to Docker when Podman is missing', async () => {
    const found = await detectRuntime('auto', fakeExec({ docker: ok(DOCKER_INFO) }));
    expect(found).toMatchObject({ ok: true, info: { tool: 'docker', version: '27.2.1', rootless: false, cpuLimit: true } });
    expect(runtimeView(found).message).toBe('Docker 27.2.1: ready.');
  });

  it('counts Docker without a reachable daemon as not working, and says why', async () => {
    const found = await detectRuntime('auto', fakeExec({ docker: ok(DOCKER_DENIED) }));
    expect(found.ok).toBe(false);
    const view = runtimeView(found);
    expect(view).toMatchObject({ tool: null, ready: false, command: expect.stringContaining('podman') });
    expect(view.message).toMatch(/No container tool works/);
    expect(view.message).toMatch(/Docker: permission denied while trying to connect/);
    expect(view.message).toMatch(/Podman: not installed/);
  });

  it('uses only the forced tool', async () => {
    const exec = fakeExec({ podman: ok(PODMAN_INFO), docker: ok(DOCKER_INFO) });
    expect(await detectRuntime('docker', exec)).toMatchObject({ ok: true, info: { tool: 'docker' } });
    expect(exec.calls).toEqual(["docker info --format {{json .}}"]);
  });

  it('reports a tool whose info fails with its first error line', async () => {
    const found = await detectRuntime('podman', fakeExec({ podman: { code: 125, stdout: '', stderr: 'Error: cannot connect\nmore' } }));
    expect(runtimeView(found).message).toContain('Podman: Error: cannot connect');
  });
});
