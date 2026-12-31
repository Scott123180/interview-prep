import { parseSignature, type Signature } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { harnessConfig, harnessValue } from './runner.ts';

const sig = (text: string) => (parseSignature(text) as { ok: true; signature: Signature }).signature;
const tests = [{ args: [[1, 2], 3], expected: [2, 1] }];

describe('harness config (034)', () => {
  it('sends the parameter types when the problem has a neutral signature', () => {
    const config = harnessConfig({ fn: 'rotate', signature: sig('rotate(head: ListNode, k: int) -> ListNode'), examples: tests, hidden: [] }, 64);
    expect(config).toEqual({ fn: 'rotate', tests: [[[1, 2], 3]], memory_bytes: 64 * 2 * 1024 * 1024, types: ['ListNode', 'int'], returns: 'ListNode' });
  });

  it('sends no types for a problem in the 021 form', () => {
    expect(harnessConfig({ fn: 'f', signature: null, examples: tests, hidden: [] }, 64)).not.toHaveProperty('types');
    expect(harnessConfig({ fn: 'f', signature: null, examples: tests, hidden: [] }, 64)).not.toHaveProperty('returns');
  });
});

describe('harness values', () => {
  it('reads a missing node as an empty list where the signature returns a node', () => {
    expect(harnessValue(null, sig('f(head: ListNode) -> ListNode'))).toEqual([]);
    expect(harnessValue(null, sig('f(n: int) -> int[]'))).toBeNull();
    expect(harnessValue(null, null)).toBeNull();
  });
});
