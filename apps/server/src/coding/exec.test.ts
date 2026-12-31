import { describe, expect, it } from 'vitest';
import { execTool } from './exec.ts';

describe('execTool', () => {
  it('reports a command stopped at its time limit as timed out, not as its exit code (M10 gate)', async () => {
    // Podman exits 1 with no message when the time limit's SIGTERM reaches it, which read as "exited with code 1".
    const result = await execTool('sleep', ['5'], { timeoutMs: 100 });
    expect(result.code).toBeNull();
    expect(result.stderr).toBe('timed out after 0.1 s.');
  });

  it('returns the exit code and output of a finished command', async () => {
    expect(await execTool('sh', ['-c', 'echo out; echo err >&2; exit 3'])).toEqual({ code: 3, stdout: 'out\n', stderr: 'err\n' });
  });
});
