import type { CliProcess, CliSpawner, ExitInfo, SpawnOptions } from './spawner.ts';

/** A queue of stdout lines that a test feeds and a reader drains. */
class LineQueue implements AsyncIterator<string> {
  private readonly items: string[] = [];
  private readonly waiting: Array<(r: IteratorResult<string>) => void> = [];
  private ended = false;

  push(...lines: string[]): void {
    for (const line of lines) {
      const waiter = this.waiting.shift();
      if (waiter) waiter({ done: false, value: line });
      else this.items.push(line);
    }
  }

  end(): void {
    this.ended = true;
    for (const waiter of this.waiting.splice(0)) waiter({ done: true, value: undefined });
  }

  next(): Promise<IteratorResult<string>> {
    const item = this.items.shift();
    if (item !== undefined) return Promise.resolve({ done: false, value: item });
    if (this.ended) return Promise.resolve({ done: true, value: undefined });
    return new Promise((resolve) => this.waiting.push(resolve));
  }
}

export interface FakeProcessScript {
  /** Lines written at start (one-shot style). */
  stdout?: string[];
  /** Lines written after each full stdin line (conversation style), one entry per turn; a line past the last turn ends the process. */
  turns?: string[][];
  exitCode?: number;
  notFound?: boolean;
  /** Never ends on its own; only `kill` ends it. */
  hang?: boolean;
}

/** A scripted CliProcess for tests: replays recorded output and records what it was sent. */
export class FakeProcess implements CliProcess {
  readonly stdin: string[] = [];
  inputEnded = false;
  killed = false;
  readonly lines = new LineQueue();
  readonly exit: Promise<ExitInfo>;
  private finish: (exit: ExitInfo) => void = () => undefined;
  private turn = 0;

  private readonly script: FakeProcessScript;

  constructor(script: FakeProcessScript = {}) {
    this.script = script;
    this.exit = new Promise((resolve) => (this.finish = resolve));
    if (script.notFound) {
      this.close({ code: null, notFound: true });
      return;
    }
    this.lines.push(...(script.stdout ?? []));
    if (!script.turns && !script.hang && script.stdout) this.close({ code: script.exitCode ?? 0, notFound: false });
  }

  write(text: string): void {
    this.stdin.push(text);
    const turns = this.script.turns;
    if (!turns || !text.endsWith('\n')) return;
    const next = turns[this.turn];
    this.turn += 1;
    if (next) this.lines.push(...next);
    else this.close({ code: this.script.exitCode ?? 1, notFound: false }); // out of script: the process dies
  }

  endInput(): void {
    this.inputEnded = true;
    if (!this.script.hang) this.close({ code: this.script.exitCode ?? 0, notFound: false });
  }

  kill(): void {
    this.killed = true;
    this.close({ code: null, notFound: false });
  }

  private close(exit: ExitInfo): void {
    this.lines.end();
    this.finish(exit);
  }
}

/** A spawner that hands out scripted processes in order (the last one repeats) and records each call. */
export function fakeSpawner(...scripts: FakeProcessScript[]) {
  const calls: Array<{ argv: string[]; options: SpawnOptions; process: FakeProcess }> = [];
  const spawner: CliSpawner = {
    spawn(argv, options) {
      const process = new FakeProcess(scripts[Math.min(calls.length, scripts.length - 1)] ?? {});
      calls.push({ argv: [...argv], options, process });
      return process;
    },
  };
  return { spawner, calls };
}
