import { CONTAINER_TOOL_NAMES, type ContainerRuntimeView, type ContainerTool } from '@interview-prep/shared';
import type { Exec, ExecResult } from './exec.ts';

/**
 * Finds the container tool coding runs use (033, research R1): Podman first, then Docker, unless
 * config/coding.yaml forces one. A tool works when its `info` reaches its engine.
 */

export interface RuntimeInfo {
  tool: ContainerTool;
  bin: string;
  version: string;
  rootless: boolean;
  /** Whether `--cpus` can be applied (rootless Podman needs the cpu cgroup controller delegated). */
  cpuLimit: boolean;
}

export type Detection = { ok: true; info: RuntimeInfo } | { ok: false; problems: { tool: ContainerTool; message: string }[] };

const INFO_ARGS: Record<ContainerTool, string[]> = { podman: ['info', '--format', 'json'], docker: ['info', '--format', '{{json .}}'] };
const INSTALL = 'sudo apt install podman';
const firstLine = (text: string) => text.trim().split('\n')[0]?.trim() ?? '';

type Parsed = { ok: true; version: string; rootless: boolean; cpuLimit: boolean } | { ok: false; message: string };

function parsePodman(info: Record<string, unknown>): Parsed {
  const host = (info.host ?? {}) as { security?: { rootless?: boolean }; cgroupControllers?: string[] };
  const version = (info.version as { Version?: string } | undefined)?.Version;
  if (!version) return { ok: false, message: 'its info has no version.' };
  return { ok: true, version, rootless: host.security?.rootless === true, cpuLimit: (host.cgroupControllers ?? []).includes('cpu') };
}

function parseDocker(info: Record<string, unknown>): Parsed {
  const errors = (info.ServerErrors as string[] | null | undefined) ?? [];
  if (errors.length > 0 || !info.ServerVersion) return { ok: false, message: firstLine(errors[0] ?? 'the Docker daemon is not reachable.') };
  const security = (info.SecurityOptions as string[] | null | undefined) ?? [];
  return { ok: true, version: String(info.ServerVersion), rootless: security.some((s) => s.includes('name=rootless')), cpuLimit: info.CpuCfsQuota !== false };
}

function interpret(tool: ContainerTool, result: ExecResult): Parsed {
  if (result.code === null && /ENOENT/.test(result.stderr)) return { ok: false, message: 'not installed.' };
  if (result.code !== 0) return { ok: false, message: firstLine(result.stderr) || `exited with code ${result.code ?? 'none'}.` };
  try {
    const info = JSON.parse(result.stdout) as Record<string, unknown>;
    return tool === 'podman' ? parsePodman(info) : parseDocker(info);
  } catch {
    return { ok: false, message: 'its info could not be read.' };
  }
}

export async function detectRuntime(preference: 'auto' | ContainerTool, exec: Exec): Promise<Detection> {
  const tools: ContainerTool[] = preference === 'auto' ? ['podman', 'docker'] : [preference];
  const problems: { tool: ContainerTool; message: string }[] = [];
  for (const tool of tools) {
    const parsed = interpret(tool, await exec(tool, INFO_ARGS[tool], { timeoutMs: 10_000 }));
    if (parsed.ok) return { ok: true, info: { tool, bin: tool, version: parsed.version, rootless: parsed.rootless, cpuLimit: parsed.cpuLimit } };
    problems.push({ tool, message: parsed.message });
  }
  return { ok: false, problems };
}

/** The status line of Settings › Code runner (data-model.md ContainerRuntimeView). */
export function runtimeView(detection: Detection): ContainerRuntimeView {
  if (!detection.ok) {
    const why = detection.problems.map((p) => `${CONTAINER_TOOL_NAMES[p.tool]}: ${p.message}`).join(' ');
    const message = `No container tool works, so code cannot run. Install Podman (recommended, it runs without root) or make Docker usable for your user, then press Check again. ${why}`;
    return { tool: null, version: null, rootless: false, cpuLimit: false, ready: false, message, command: INSTALL };
  }
  const { tool, version, rootless, cpuLimit } = detection.info;
  const cpu = cpuLimit ? '' : ` CPU is limited by the time limit only (this ${CONTAINER_TOOL_NAMES[tool]} cannot set a CPU limit).`;
  return { tool, version, rootless, cpuLimit, ready: true, message: `${CONTAINER_TOOL_NAMES[tool]} ${version}${rootless ? ', rootless' : ''}: ready.${cpu}`, command: null };
}
