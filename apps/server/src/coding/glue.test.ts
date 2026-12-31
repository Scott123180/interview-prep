import { parseSignature, type Signature } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { cppMain, goCall, goSource, javaCall } from './glue.ts';

const sig = (text: string) => (parseSignature(text) as { ok: true; signature: Signature }).signature;
const MANAGER = sig('lowestCommonManager(reports: map<string, string[]>, ceo: string) -> string');
const ROOMS = sig('minRooms(meetings: int[][]) -> int');

describe('javaCall', () => {
  it('reads each argument as its Java type and calls the Solution method', () => {
    expect(javaCall(MANAGER)).toBe(
      [
        'import java.util.*;',
        '',
        'final class Call {',
        '    @SuppressWarnings("unchecked")',
        '    static Object call(List<?> args) {',
        '        Map<String, String[]> a0 = (Map<String, String[]>) Json.as(args.get(0), "map<string, string[]>");',
        '        String a1 = (String) Json.as(args.get(1), "string");',
        '        return new Solution().lowestCommonManager(a0, a1);',
        '    }',
        '}',
        '',
      ].join('\n'),
    );
  });

  it('casts scalars through their boxed type', () => {
    expect(javaCall(sig('f(n: int, x: double, ok: bool) -> long'))).toContain('int a0 = (Integer) Json.as(args.get(0), "int");');
  });
});

describe('cppMain', () => {
  it('includes the precompiled header first, then the harness, the solution and the call', () => {
    const main = cppMain(ROOMS);
    expect(main.split('\n').slice(0, 4)).toEqual(['#include <bits/stdc++.h>', 'using namespace std;', '#include "harness.hpp"', '#include "solution.cpp"']);
    expect(main).toContain('  auto a0 = ipharness::from_json<vector<vector<int>>>(args.at(0));');
    expect(main).toContain('  return ipharness::to_json(Solution().minRooms(a0));');
    expect(main).toContain('int main() { return ipharness::run(call_solution); }');
  });
});

describe('Go', () => {
  it('unmarshals each argument into its Go type and calls the function', () => {
    const call = goCall(MANAGER);
    expect(call).toContain('\tvar a0 map[string][]string\n\tif err := json.Unmarshal(args[0], &a0); err != nil {\n\t\treturn nil, err\n\t}');
    expect(call).toContain('\treturn lowestCommonManager(a0, a1), nil');
  });

  it('adds the package clause with a line directive, unless the code has its own', () => {
    expect(goSource('func f() int {\n\treturn 1\n}\n')).toBe('package main\n//line solution.go:1\nfunc f() int {\n\treturn 1\n}\n');
    expect(goSource('// notes\npackage main\n\nfunc f() {}\n')).toBe('// notes\npackage main\n\nfunc f() {}\n');
  });
});

describe('node types (034, D-532)', () => {
  const MERGE = sig('mergeAll(lists: ListNode[], root: TreeNode) -> ListNode');

  it('reads Java node arguments through Json.as with their class', () => {
    const call = javaCall(MERGE);
    expect(call).toContain('        ListNode[] a0 = (ListNode[]) Json.as(args.get(0), "ListNode[]");');
    expect(call).toContain('        TreeNode a1 = (TreeNode) Json.as(args.get(1), "TreeNode");');
  });

  it('reads C++ node arguments as pointers', () => {
    const main = cppMain(MERGE);
    expect(main).toContain('  auto a0 = ipharness::from_json<vector<ListNode*>>(args.at(0));');
    expect(main).toContain('  auto a1 = ipharness::from_json<TreeNode*>(args.at(1));');
  });

  it('reads Go node arguments as plain arrays and builds the nodes', () => {
    const call = goCall(MERGE);
    expect(call).toContain('\tvar r0 [][]int\n\tif err := json.Unmarshal(args[0], &r0); err != nil {\n\t\treturn nil, err\n\t}\n\ta0 := ipharness_lists(r0)');
    expect(call).toContain('\tvar r1 []*int\n\tif err := json.Unmarshal(args[1], &r1); err != nil {\n\t\treturn nil, err\n\t}\n\ta1 := ipharness_tree(r1)');
    expect(call).toContain('\treturn mergeAll(a0, a1), nil');
  });
});
