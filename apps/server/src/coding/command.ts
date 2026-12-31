import type { RunLimits } from './config.ts';
import type { RuntimeInfo } from './detect.ts';

/** The container tool's command lines for coding runs (033, research R2, D-523). Pure: tested without containers. */

export const RUN_LABEL = 'interview-prep.run=1';
export const OWNER_LABEL = 'interview-prep.owner';
/** The unprivileged user runs use; numeric, so images without a `nobody` entry work too. */
const RUN_USER = '65534:65534';
const BACKSTOP_SLACK_SECONDS = 5;

export interface RunSpec {
  runtime: RuntimeInfo;
  image: string;
  /** The run's folder on the host, mounted read-only at /src. */
  dir: string;
  name: string;
  /** The server's process id, so leftovers of a dead server can be told from runs in progress. */
  owner: number;
  limits: RunLimits;
  env: Readonly<Record<string, string>>;
  /** The shell script that compiles (if needed), prints the start marker and runs the harness. */
  script: string;
}

const env = (vars: Readonly<Record<string, string>>) => Object.entries({ HOME: '/tmp', ...vars }).flatMap(([k, v]) => ['-e', `${k}=${v}`]);

/** `run` arguments: a fresh locked-down container, limited, removed afterwards. */
export function runArgs(spec: RunSpec): string[] {
  const { limits } = spec;
  const memory = `${limits.memoryMb * 2}m`;
  const backstop = Math.ceil((limits.compileTimeoutMs + limits.timeoutMs) / 1000) + BACKSTOP_SLACK_SECONDS;
  return [
    'run', '--rm', '-i', '--pull=never',
    '--name', spec.name,
    '--label', RUN_LABEL, '--label', `${OWNER_LABEL}=${spec.owner}`,
    '--network=none', '--read-only',
    '--tmpfs', `/tmp:rw,exec,nosuid,nodev,size=${limits.scratchMb}m`,
    '--user', RUN_USER, '--cap-drop=ALL', '--security-opt=no-new-privileges',
    `--memory=${memory}`, `--memory-swap=${memory}`, `--pids-limit=${limits.processes}`,
    ...(spec.runtime.cpuLimit ? [`--cpus=${limits.cpus}`] : []),
    // Z relabels the folder for SELinux hosts (Fedora, RHEL); elsewhere it is ignored.
    '-v', `${spec.dir}:/src:ro,Z`, '-w', '/src',
    ...env(spec.env),
    spec.image,
    'timeout', '-s', 'KILL', String(backstop), 'sh', '-c', spec.script,
  ];
}

/** Stops and removes a run's container at once (time, output or protocol limit); Docker's `rm -f` kills without waiting. */
export const killArgs = (tool: RuntimeInfo['tool'], name: string) => (tool === 'podman' ? ['rm', '-f', '--time', '0', name] : ['rm', '-f', name]);

/** Lists every run container with its labels, for removing leftovers of dead servers. */
export const stragglerArgs = () => ['ps', '-a', '--filter', `label=${RUN_LABEL}`, '--format', '{{.ID}} {{.Labels}}'];
