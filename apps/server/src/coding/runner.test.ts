import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CodingTest } from '@interview-prep/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findPython } from './python.ts';
import { createRunner, type RunInput } from './runner.ts';

// Real but tiny programs (constitution II: fast). Python 3 must be present on the developer machine
// (D-356); these tests fail rather than skip when it is not.

const tests = (pairs: [unknown[], unknown][]): CodingTest[] => pairs.map(([args, expected]) => ({ args, expected }));
const ADD = tests([[[1, 2], 3], [[2, 2], 4]]);
const LIMITS = { timeoutMs: 1500, memoryMb: 128, outputBytes: 16 * 1024 };

let tempRoot: string;
let server: Server;
let port: number;
let connections = 0;

beforeAll(async () => {
  tempRoot = await mkdtemp(join(tmpdir(), 'interview-prep-runner-test-'));
  server = createServer((socket) => {
    connections += 1;
    socket.end('hello');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as { port: number }).port;
});

afterAll(async () => {
  server.close();
  await rm(tempRoot, { recursive: true, force: true });
});

const runner = createRunner({ python: () => findPython({}), limits: LIMITS, tempRoot: () => tempRoot });
const run = (input: Partial<RunInput> & Pick<RunInput, 'language' | 'code'>) => runner.run({ fn: 'add', compare: 'exact', examples: ADD, hidden: [], ...input });

const PY_ADD = 'def add(a, b):\n    return a + b\n';
const TS_ADD = 'export function add(a: number, b: number): number {\n  return a + b;\n}\n';

describe.concurrent('runner: Python', () => {
  it('passes correct code and reports actual against expected', async () => {
    const result = await run({ language: 'python', code: PY_ADD });
    expect(result.status).toBe('completed');
    expect(result).toMatchObject({ passed: 2, total: 2, hidden: null });
    expect(result.tests[0]).toMatchObject({ name: 'Example 1', input: '1, 2', expected: '3', actual: '3', passed: true, error: null });
  });

  it('fails wrong code with the actual value and the printed output', async () => {
    const result = await run({ language: 'python', code: 'def add(a, b):\n    print("adding", a, b)\n    return a - b\n' });
    expect(result.passed).toBe(0);
    expect(result.tests[0]).toMatchObject({ passed: false, actual: '-1', stdout: 'adding 1 2\n' });
  });

  it('reports an exception with its line', async () => {
    const result = await run({ language: 'python', code: 'def add(a, b):\n    return a / 0\n' });
    expect(result.tests[0]!.error).toBe('ZeroDivisionError: division by zero (line 2)');
  });

  it('reports a syntax error and a missing function as load errors', async () => {
    expect(await run({ language: 'python', code: 'def add(a, b)\n    return 1\n' })).toMatchObject({ status: 'load_error', passed: 0 });
    const missing = await run({ language: 'python', code: 'def plus(a, b):\n    return a + b\n' });
    expect(missing).toMatchObject({ status: 'load_error', message: 'Define a function named add at the top level of your code.' });
  });

  it('blocks opening a socket', async () => {
    const code = `import sys\ndef add(a, b):\n    sys.modules.pop("socket", None); sys.modules.pop("_socket", None)\n    import socket\n    socket.create_connection(("127.0.0.1", ${port}), timeout=1)\n    return a + b\n`;
    const result = await run({ language: 'python', code });
    expect(result.tests[0]!.passed).toBe(false);
    expect(result.tests[0]!.error).toMatch(/blocked|halted/);
    expect(connections).toBe(0);
  });

  it('blocks the socket module at import time', async () => {
    const result = await run({ language: 'python', code: 'import socket\ndef add(a, b):\n    return a + b\n' });
    expect(result.status).toBe('load_error');
    expect(result.message).toMatch(/socket/);
  });

  it('blocks starting a process and writing outside its folder', async () => {
    const code = 'import os\ndef add(a, b):\n    if a == 1:\n        os.system("echo hi")\n    open("/tmp/interview-prep-escape.txt", "w")\n    return a + b\n';
    const result = await run({ language: 'python', code });
    expect(result.tests[0]!.error).toMatch(/os\.system is blocked/);
    expect(result.tests[1]!.error).toMatch(/Writing files outside/);
  });

  it('kills an infinite loop at the timeout and keeps the tests finished before', async () => {
    const started = Date.now();
    const result = await run({ language: 'python', code: 'def add(a, b):\n    while a == 2:\n        pass\n    return a + b\n' });
    expect(result.status).toBe('timeout');
    expect(result.tests.map((t) => t.passed)).toEqual([true, false]);
    expect(result.tests[1]!.error).toMatch(/time limit/);
    expect(Date.now() - started).toBeLessThan(LIMITS.timeoutMs + 1500);
  });

  it('caps what one test prints', async () => {
    const result = await run({ language: 'python', code: 'def add(a, b):\n    print("x" * 100000)\n    return a + b\n' });
    expect(result.status).toBe('completed');
    expect(result.tests[0]!.stdout.length).toBeLessThan(4200);
    expect(result.tests[0]!.stdout).toContain('output cut');
  });

  it('stops a program that floods its output', async () => {
    const result = await run({ language: 'python', code: 'while True:\n    print("x" * 1000)\n' });
    expect(result.status).toBe('output_limit');
    expect(result.output.length).toBeLessThanOrEqual(8192);
  });

  it('stops a test that allocates far past the memory limit with a memory error (T036)', async () => {
    const result = await run({ language: 'python', code: 'def add(a, b):\n    if a == 1:\n        x = bytearray(1024 * 1024 * 1024)\n    return a + b\n' });
    expect(result.tests[0]!.passed).toBe(false);
    expect(result.tests[0]!.error).toBe('MemoryError: the code used more memory than the limit allows (line 3)');
    expect(result.tests[1]!.passed).toBe(true);
  });

  it('reports hidden tests as counts only', async () => {
    const result = await run({ language: 'python', code: PY_ADD, hidden: tests([[[5, 5], 10], [[0, 0], 1]]) });
    expect(result.hidden).toEqual({ passed: 1, total: 2 });
    expect(result.tests).toHaveLength(2);
  });

  it('compares list results in any order when asked', async () => {
    const result = await run({ language: 'python', code: 'def add(a, b):\n    return [b, a]\n', examples: tests([[[1, 2], [1, 2]]]), compare: 'unordered' });
    expect(result.passed).toBe(1);
  });
});

describe.concurrent('runner: TypeScript', () => {
  it('passes correct code with type annotations', async () => {
    const result = await run({ language: 'typescript', code: TS_ADD });
    expect(result).toMatchObject({ status: 'completed', passed: 2, total: 2 });
  });

  it('fails wrong code and captures console output', async () => {
    const result = await run({ language: 'typescript', code: 'export function add(a: number, b: number) {\n  console.log("sum", a + b);\n  return a * 10;\n}\n' });
    expect(result.tests[0]).toMatchObject({ passed: false, actual: '10', stdout: 'sum 3\n' });
  });

  it('reports a missing export as a load error', async () => {
    const result = await run({ language: 'typescript', code: 'function add(a: number, b: number) { return a + b; }\n' });
    expect(result).toMatchObject({ status: 'load_error', message: 'Export a function named add (export function add(…) { … }).' });
  });

  it('reports a thrown error with its line', async () => {
    const result = await run({ language: 'typescript', code: 'export function add(a: number, b: number): number {\n  throw new Error("nope");\n}\n' });
    expect(result.tests[0]!.error).toBe('Error: nope (line 2)');
  });

  it('reports syntax type stripping cannot erase (an enum) as a load error (T037)', async () => {
    const result = await run({ language: 'typescript', code: 'enum Op { Add }\nexport function add(a: number, b: number) {\n  return a + b + Op.Add;\n}\n' });
    expect(result.status).toBe('load_error');
    expect(result.message).toMatch(/enum|TypeScript|strip/i);
  });

  it('refuses network access under the permission model', async () => {
    const code = `export async function add(a: number, b: number) {\n  await fetch("http://127.0.0.1:${port}/");\n  return a + b;\n}\n`;
    const result = await run({ language: 'typescript', code });
    expect(result.tests[0]!.passed).toBe(false);
    expect(result.tests[0]!.error).toMatch(/fetch failed|ERR_ACCESS_DENIED/);
    expect(connections).toBe(0);
  });

  it('refuses writing outside its folder and starting processes', async () => {
    const code = 'import { writeFileSync } from "node:fs";\nimport { execSync } from "node:child_process";\nexport function add(a: number, b: number) {\n  if (a === 1) writeFileSync("/tmp/interview-prep-escape.txt", "x");\n  else execSync("echo hi");\n  return a + b;\n}\n';
    const result = await run({ language: 'typescript', code });
    expect(result.tests[0]!.error).toMatch(/ERR_ACCESS_DENIED|permission/i);
    expect(result.tests[1]!.error).toMatch(/ERR_ACCESS_DENIED|permission/i);
  });

  it('kills an infinite loop at the timeout', async () => {
    const result = await run({ language: 'typescript', code: 'export function add(a: number, b: number) {\n  while (a === 1) {}\n  return a + b;\n}\n' });
    expect(result.status).toBe('timeout');
    expect(result.message).toMatch(/^Stopped after 1\.5 s/);
  });

  it('removes its temporary folder after every run', async () => {
    const own = await mkdtemp(join(tempRoot, 'own-'));
    const alone = createRunner({ python: () => findPython({}), limits: LIMITS, tempRoot: () => own });
    await alone.run({ language: 'typescript', code: TS_ADD, fn: 'add', compare: 'exact', examples: ADD, hidden: [] });
    expect(await readdir(own)).toEqual([]);
  });
});

describe('runner: Python missing', () => {
  it('returns a typed runtime_missing result with guidance', async () => {
    const missing = createRunner({ python: async () => undefined, limits: LIMITS, tempRoot: () => tempRoot });
    const result = await missing.run({ language: 'python', code: PY_ADD, fn: 'add', compare: 'exact', examples: ADD, hidden: [] });
    expect(result.status).toBe('runtime_missing');
    expect(result.message).toMatch(/^Python not found/);
    expect((await missing.runtimes()).python).toMatchObject({ available: false });
  });
});
