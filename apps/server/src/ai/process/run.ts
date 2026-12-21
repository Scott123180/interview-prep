import type { CliProcess, ExitInfo } from './spawner.ts';

export interface RunResult {
  lines: string[];
  exit: ExitInfo;
  timedOut: boolean;
}

/** Thrown when a conversation turn runs past its deadline; the process has been killed. */
export class ProcessTimeout extends Error {
  constructor(timeoutMs: number) {
    super(`Timed out after ${timeoutMs} ms`);
  }
}

/** One-shot: write `stdin`, close it, collect every stdout line; kill at the deadline. */
export async function runToEnd(proc: CliProcess, stdin: string, timeoutMs: number): Promise<RunResult> {
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, timeoutMs);
  try {
    if (stdin) proc.write(stdin);
    proc.endInput();
    const lines: string[] = [];
    for (let next = await proc.lines.next(); !next.done; next = await proc.lines.next()) lines.push(next.value);
    return { lines, exit: await proc.exit, timedOut };
  } finally {
    clearTimeout(timer);
  }
}

/** Reads a long-lived process's stdout turn by turn: each `until` stops after the turn's last line. */
export class LineReader {
  private readonly proc: CliProcess;

  constructor(proc: CliProcess) {
    this.proc = proc;
  }

  async *until(isLast: (line: string) => boolean, timeoutMs: number): AsyncGenerator<string> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const next = await this.nextBefore(deadline, timeoutMs);
      if (next.done) return;
      yield next.value;
      if (isLast(next.value)) return;
    }
  }

  private async nextBefore(deadline: number, timeoutMs: number): Promise<IteratorResult<string>> {
    let timer: NodeJS.Timeout | undefined;
    const expired = new Promise<'expired'>((resolve) => (timer = setTimeout(() => resolve('expired'), Math.max(0, deadline - Date.now()))));
    try {
      const result = await Promise.race([this.proc.lines.next(), expired]);
      if (result !== 'expired') return result;
      this.proc.kill();
      throw new ProcessTimeout(timeoutMs);
    } finally {
      clearTimeout(timer);
    }
  }
}
