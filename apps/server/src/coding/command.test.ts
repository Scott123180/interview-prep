import { describe, expect, it } from 'vitest';
import { killArgs, runArgs, type RunSpec, stragglerArgs } from './command.ts';

const LIMITS = { timeoutMs: 5000, compileTimeoutMs: 20_000, memoryMb: 256, outputBytes: 65_536, processes: 128, cpus: 1, scratchMb: 128 };
const spec = (extra: Partial<RunSpec> = {}): RunSpec => ({
  runtime: { tool: 'podman', bin: 'podman', version: '5.7.0', rootless: true, cpuLimit: false },
  image: 'docker.io/library/python@sha256:abc',
  dir: '/tmp/interview-prep-run-x',
  name: 'interview-prep-run-0123',
  owner: 4242,
  limits: LIMITS,
  env: { NONCE: 'n1' },
  script: 'exec python harness.py',
  ...extra,
});

/** The value after a flag, for flags given as two arguments. */
const after = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

describe('runArgs', () => {
  const args = runArgs(spec());

  it('starts a fresh, self-removing container with stdin and never pulls', () => {
    expect(args.slice(0, 4)).toEqual(['run', '--rm', '-i', '--pull=never']);
    expect(after(args, '--name')).toBe('interview-prep-run-0123');
  });

  it('labels the container with the run marker and the owning process', () => {
    expect(args.filter((_, i) => args[i - 1] === '--label')).toEqual(['interview-prep.run=1', 'interview-prep.owner=4242']);
  });

  it('cuts the network, makes the system read-only and gives a sized, executable scratch /tmp', () => {
    expect(args).toContain('--network=none');
    expect(args).toContain('--read-only');
    expect(after(args, '--tmpfs')).toBe('/tmp:rw,exec,nosuid,nodev,size=128m');
  });

  it('runs as an unprivileged user without capabilities or privilege escalation', () => {
    expect(after(args, '--user')).toBe('65534:65534');
    expect(args).toContain('--cap-drop=ALL');
    expect(args).toContain('--security-opt=no-new-privileges');
  });

  it('limits memory to twice the program memory without swap, and the number of processes', () => {
    expect(args).toContain('--memory=512m');
    expect(args).toContain('--memory-swap=512m');
    expect(args).toContain('--pids-limit=128');
  });

  it('sets a CPU limit only when the tool can apply it', () => {
    expect(args.some((a) => a.startsWith('--cpus'))).toBe(false);
    const docker = runArgs(spec({ runtime: { tool: 'docker', bin: 'docker', version: '27', rootless: false, cpuLimit: true } }));
    expect(docker).toContain('--cpus=1');
  });

  it('mounts the code read-only as the work folder and passes the environment', () => {
    expect(after(args, '-v')).toBe('/tmp/interview-prep-run-x:/src:ro,Z');
    expect(after(args, '-w')).toBe('/src');
    expect(args.filter((_, i) => args[i - 1] === '-e')).toEqual(['HOME=/tmp', 'NONCE=n1']);
  });

  it('runs the script under a kill-timeout backstop of compile plus run plus 5 s', () => {
    expect(args.slice(-8)).toEqual(['docker.io/library/python@sha256:abc', 'timeout', '-s', 'KILL', '30', 'sh', '-c', 'exec python harness.py']);
  });
});

describe('cleanup commands', () => {
  it('kills and removes one container by name', () => {
    expect(killArgs('podman', 'interview-prep-run-1')).toEqual(['rm', '-f', '--time', '0', 'interview-prep-run-1']);
    expect(killArgs('docker', 'interview-prep-run-1')).toEqual(['rm', '-f', 'interview-prep-run-1']);
  });

  it('lists run containers with their owner', () => {
    expect(stragglerArgs()).toEqual(['ps', '-a', '--filter', 'label=interview-prep.run=1', '--format', '{{.ID}} {{.Labels}}']);
  });
});
