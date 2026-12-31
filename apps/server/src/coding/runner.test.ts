import { execFile } from 'node:child_process';
import { createServer, type Server } from 'node:net';
import { promisify } from 'node:util';
import { type CodingTest, type Language, parseSignature, type Signature } from '@interview-prep/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { containerService } from './containerTesting.ts';
import { createRunner, type RunInput } from './runner.ts';

// Real containers (033, research R8): a few small programs per language, run concurrently. They
// fail with the setup command when Podman/Docker or an image is missing (containerTesting.ts).

const service = await containerService({ timeout_seconds: 10, memory_mb: 128, output_kb: 16 });
/** A short time limit for the infinite-loop test only, so it is quick even when other runs are busy. */
const quick = await containerService({ timeout_seconds: 1.5, memory_mb: 128, output_kb: 16 });
/** Containers start slower while the rest of the suite runs; a run has room beyond its own limits. */
const SLOW = { timeout: 60_000 };
const tests = (pairs: [unknown[], unknown][]): CodingTest[] => pairs.map(([args, expected]) => ({ args, expected }));
const ADD = tests([[[1, 2], 3], [[2, 2], 4]]);
const SIGNATURE = (parseSignature('add(a: int, b: int) -> int') as { ok: true; signature: Signature }).signature;
const run = (language: Language, code: string, extra: Partial<RunInput> = {}) => service.runner.run({ language, code, fn: 'add', signature: SIGNATURE, compare: 'exact', examples: ADD, hidden: [], ...extra });

let server: Server;
let port: number;
let connections = 0;
beforeAll(async () => {
  server = createServer((socket) => {
    connections += 1;
    socket.end('hello');
  });
  await new Promise<void>((resolve) => server.listen(0, '0.0.0.0', resolve));
  port = (server.address() as { port: number }).port;
});
afterAll(() => void server.close());

describe.concurrent('container runner: Python', SLOW, () => {
  it('passes correct code and reports actual against expected with printed output', async () => {
    const result = await run('python', 'def add(a, b):\n    print("adding", a, b)\n    return a + b\n');
    expect(result).toMatchObject({ status: 'completed', passed: 2, total: 2, hidden: null });
    expect(result.tests[0]).toMatchObject({ name: 'Example 1', input: '1, 2', expected: '3', actual: '3', passed: true, stdout: 'adding 1 2\n', error: null });
  });

  it('reports an exception with its line, and a syntax error as a load error', async () => {
    expect((await run('python', 'def add(a, b):\n    return a / 0\n')).tests[0]!.error).toBe('ZeroDivisionError: division by zero (line 2)');
    expect(await run('python', 'def add(a, b)\n    return 1\n')).toMatchObject({ status: 'load_error', passed: 0 });
  });

  it('has no network: a connection to this computer fails and reaches nothing', async () => {
    const code = `import socket\ndef add(a, b):\n    for host in ("127.0.0.1", "10.0.2.2", "host.containers.internal"):\n        try:\n            socket.create_connection((host, ${port}), timeout=1)\n            return "connected"\n        except OSError:\n            pass\n    return a + b\n`;
    const result = await run('python', code);
    expect(result.tests[0]!.actual).toBe('3');
    expect(connections).toBe(0);
  });

  it('cannot write to the system, only to its scratch /tmp', async () => {
    const code = 'def add(a, b):\n    if a == 1:\n        open("/usr/escape.txt", "w")\n    open("/tmp/ok.txt", "w").write("x")\n    return a + b\n';
    const result = await run('python', code);
    expect(result.tests[0]!.error).toMatch(/Read-only file system|Permission denied/);
    expect(result.tests[1]!.passed).toBe(true);
  });

  it('stops a program that floods its output', async () => {
    const result = await run('python', 'while True:\n    print("x" * 1000)\n');
    expect(result.status).toBe('output_limit');
    expect(result.output.length).toBeLessThanOrEqual(8192);
  });

  it('stops a program that floods its error output too', async () => {
    const result = await run('python', 'import sys\nwhile True:\n    sys.stderr.write("x" * 1000)\n');
    expect(result.status).toBe('output_limit');
  });

  it('stops a result too large to report instead of buffering it', async () => {
    const result = await run('python', 'def add(a, b):\n    return list(range(2_000_000))\n');
    expect(result.status).toBe('output_limit');
  });

  it('turns an allocation far past the limit into a memory error for that test', async () => {
    const result = await run('python', 'def add(a, b):\n    if a == 1:\n        x = bytearray(1024 * 1024 * 1024)\n    return a + b\n');
    expect(result.tests[0]!.error).toBe('MemoryError: the code used more memory than the limit allows (line 3)');
    expect(result.tests[1]!.passed).toBe(true);
  });

  it('limits the number of processes and threads', async () => {
    const code = 'import threading, time\ndef add(a, b):\n    for _ in range(500):\n        threading.Thread(target=time.sleep, args=(2,), daemon=True).start()\n    return a + b\n';
    expect((await run('python', code)).tests[0]!.error).toMatch(/can't start new thread|Resource temporarily unavailable/);
  });

  it('reports hidden tests as counts only and compares lists in any order when asked', async () => {
    const hidden = await run('python', 'def add(a, b):\n    return a + b\n', { hidden: tests([[[5, 5], 10], [[0, 0], 1]]) });
    expect(hidden.hidden).toEqual({ passed: 1, total: 2 });
    const unordered = await run('python', 'def add(a, b):\n    return {b, a}\n', { examples: tests([[[1, 2], [1, 2]]]), compare: 'unordered' });
    expect(unordered.passed).toBe(1);
  });
});

describe.concurrent('container runner: TypeScript and JavaScript', SLOW, () => {
  it('runs TypeScript with type annotations and captures console output', async () => {
    const result = await run('typescript', 'export function add(a: number, b: number): number {\n  console.log("sum", a + b);\n  return a + b;\n}\n');
    expect(result).toMatchObject({ status: 'completed', passed: 2 });
    expect(result.tests[0]!.stdout).toBe('sum 3\n');
  });

  it('reports a thrown error with its line and a missing export as a load error', async () => {
    expect((await run('typescript', 'export function add(a: number, b: number): number {\n  throw new Error("nope");\n}\n')).tests[0]!.error).toBe('Error: nope (line 2)');
    expect(await run('typescript', 'function add(a: number, b: number) { return a + b; }\n')).toMatchObject({ status: 'load_error', message: 'Export a function named add (export function add(…) { … }).' });
  });

  it('runs JavaScript as JavaScript: type annotations do not load', async () => {
    expect(await run('javascript', 'export function add(a, b) {\n  return a + b;\n}\n')).toMatchObject({ status: 'completed', passed: 2 });
    expect((await run('javascript', 'export function add(a: number, b: number) {\n  return a + b;\n}\n')).status).toBe('load_error');
  });
});

describe.concurrent('container runner: Java, C++, Go and Ruby', SLOW, () => {
  it('compiles and runs Java, with the Solution.java line of an exception', async () => {
    expect(await run('java', 'class Solution {\n    public int add(int a, int b) {\n        return a + b;\n    }\n}\n')).toMatchObject({ status: 'completed', passed: 2 });
    const thrown = await run('java', 'class Solution {\n    public int add(int a, int b) {\n        return a / 0;\n    }\n}\n');
    expect(thrown.tests[0]!.error).toBe('ArithmeticException: / by zero (line 3)');
  });

  it('reports a Java compile error with its line, and a changed signature with the one to keep', async () => {
    const broken = await run('java', 'class Solution {\n    public int add(int a, int b) {\n        return a + ;\n    }\n}\n');
    expect(broken).toMatchObject({ status: 'load_error', passed: 0 });
    expect(broken.message).toMatch(/^Your code did not compile\.\nSolution\.java:3: error/);
    const renamed = await run('java', 'class Solution {\n    public int plus(int a, int b) {\n        return a + b;\n    }\n}\n');
    expect(renamed.message).toContain('Keep the signature: public int add(int a, int b).');
  });

  it('compiles and runs C++ with printf and cout captured, and reports compile errors', async () => {
    const result = await run('cpp', 'class Solution {\npublic:\n    int add(int a, int b) {\n        printf("p ");\n        cout << "c" << endl;\n        return a + b;\n    }\n};\n');
    expect(result).toMatchObject({ status: 'completed', passed: 2 });
    expect(result.tests[0]!.stdout).toBe('p c\n');
    const broken = await run('cpp', 'class Solution {\npublic:\n    int add(int a, int b) {\n        return a + ;\n    }\n};\n');
    expect(broken.message).toMatch(/solution\.cpp:4:\d+: error/);
  });

  it('compiles and runs Go, with the solution.go line of a panic and of a compile error', async () => {
    expect(await run('go', 'func add(a int, b int) int {\n\treturn a + b\n}\n')).toMatchObject({ status: 'completed', passed: 2 });
    const panicked = await run('go', 'func add(a int, b int) int {\n\tvar xs []int\n\treturn xs[a]\n}\n');
    expect(panicked.tests[0]!.error).toMatch(/^panic: runtime error: index out of range \[1\] with length 0 \(line 3\)$/);
    const broken = await run('go', 'func add(a int, b int) int {\n\treturn a +\n}\n');
    expect(broken.message).toMatch(/solution\.go:3(:\d+)?: syntax error/);
  });

  it('compiles Go whose top-level names match the harness\'s imports and helpers (038)', async () => {
    const code = [
      'import "strings"',
      '',
      'var json, io, regexp, debug, time = 1, 2, 3, 4, 5',
      'var fmt = " f "',
      'type os struct{}',
      'type reflect int',
      '',
      'type ListNode struct {',
      '\tVal  int',
      '\tNext *ListNode',
      '}',
      '',
      'func call(x int) int { return x }',
      '',
      'func main() {}',
      '',
      'func add(a int, b int) int {',
      '\treturn call(a) + b + json - 1 + len(strings.TrimSpace(fmt)) - 1',
      '}',
      '',
    ].join('\n');
    expect(await run('go', code)).toMatchObject({ status: 'completed', passed: 2 });
  });

  it('reads a Go nil slice as an empty list', async () => {
    const signature = (parseSignature('add(a: int, b: int) -> int[]') as { ok: true; signature: Signature }).signature;
    const result = await run('go', 'func add(a int, b int) []int {\n\treturn nil\n}\n', { signature, examples: tests([[[1, 2], []]]) });
    expect(result.tests[0]).toMatchObject({ actual: '[]', passed: true });
  });

  it('runs Ruby, with the line of an exception and a missing method as a load error', async () => {
    expect(await run('ruby', 'def add(a, b)\n  puts "r"\n  a + b\nend\n')).toMatchObject({ status: 'completed', passed: 2 });
    expect((await run('ruby', 'def add(a, b)\n  a / 0\nend\n')).tests[0]!.error).toMatch(/^ZeroDivisionError: divided by 0 \(line 2\)$/);
    expect(await run('ruby', 'def plus(a, b)\n  a + b\nend\n')).toMatchObject({ status: 'load_error', message: 'Define a method named add at the top level of your code.' });
  });
});

describe('container runner: limits and cleanup', SLOW, () => {
  it('kills an infinite loop at the time limit, keeps the tests finished before and leaves no container', async () => {
    const result = await quick.runner.run({ language: 'python', code: 'def add(a, b):\n    while a == 2:\n        pass\n    return a + b\n', fn: 'add', signature: SIGNATURE, compare: 'exact', examples: ADD, hidden: [] });
    expect(result.status).toBe('timeout');
    expect(result.message).toMatch(/^Stopped after 1\.5 s/);
    expect(result.tests.map((t) => t.passed)).toEqual([true, false]);
    expect(result.tests[1]!.error).toMatch(/time limit/);
    const { stdout } = await promisify(execFile)('podman', ['ps', '-a', '--filter', `label=interview-prep.owner=${process.pid}`, '--format', '{{.Names}}']);
    expect(stdout.trim()).toBe('');
  });

  it('answers not available, without a container, when the language cannot run', async () => {
    const runner = createRunner({ prepare: async () => ({ ok: false, message: 'Go is not set up yet.' }), limits: { timeoutMs: 1, compileTimeoutMs: 1, memoryMb: 32, outputBytes: 1, processes: 16, cpus: 1, scratchMb: 16 }, exec: async () => ({ code: 0, stdout: '', stderr: '' }) });
    const result = await runner.run({ language: 'go', code: '', fn: 'add', signature: SIGNATURE, compare: 'exact', examples: ADD, hidden: ADD });
    expect(result).toMatchObject({ status: 'runtime_missing', message: 'Go is not set up yet.', tests: [], total: 2, hidden: { passed: 0, total: 2 } });
  });
});
