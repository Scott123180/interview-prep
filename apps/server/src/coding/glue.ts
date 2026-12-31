import { type Signature, type TypeRef, typeName, typeText } from '@interview-prep/shared';

/**
 * Generated call code for the typed languages (033 research R5): it reads each JSON argument as
 * the signature's type, calls the person's function and hands the result to the harness.
 */

const JAVA_BOXED: Record<string, string> = { int: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean' };
const javaCast = (t: TypeRef) => JAVA_BOXED[typeName('java', t)] ?? typeName('java', t);

export function javaCall(s: Signature): string {
  const reads = s.params.map((p, i) => `        ${typeName('java', p.type)} a${i} = (${javaCast(p.type)}) Json.as(args.get(${i}), "${typeText(p.type)}");`);
  const args = s.params.map((_, i) => `a${i}`).join(', ');
  return ['import java.util.*;', '', 'final class Call {', '    @SuppressWarnings("unchecked")', '    static Object call(List<?> args) {', ...reads, `        return new Solution().${s.name}(${args});`, '    }', '}', ''].join('\n');
}

export function cppMain(s: Signature): string {
  const reads = s.params.map((p, i) => `  auto a${i} = ipharness::from_json<${typeName('cpp', p.type)}>(args.at(${i}));`);
  const args = s.params.map((_, i) => `a${i}`).join(', ');
  return [
    '#include <bits/stdc++.h>',
    'using namespace std;',
    '#include "harness.hpp"',
    '#include "solution.cpp"',
    '',
    'static std::string call_solution(const std::vector<ipharness::Json>& args) {',
    ...reads,
    `  return ipharness::to_json(Solution().${s.name}(${args}));`,
    '}',
    '',
    'int main() { return ipharness::run(call_solution); }',
    '',
  ].join('\n');
}

/** Go reads a node argument as a plain array and builds the nodes with the harness's builder (D-532). */
const GO_NODE_READS: Record<string, { raw: string; build: string }> = {
  ListNode: { raw: '[]int', build: 'ipharness_list' },
  TreeNode: { raw: '[]*int', build: 'ipharness_tree' },
  'ListNode[]': { raw: '[][]int', build: 'ipharness_lists' },
  'TreeNode[]': { raw: '[][]*int', build: 'ipharness_trees' },
};

const unmarshal = (name: string, i: number) => [`\tif err := ipharness_json.Unmarshal(args[${i}], &${name}); err != nil {`, '\t\treturn nil, err', '\t}'];

function goRead(type: TypeRef, i: number): string[] {
  const node = GO_NODE_READS[typeText(type)];
  if (node) return [`\tvar r${i} ${node.raw}`, ...unmarshal(`r${i}`, i), `\ta${i} := ${node.build}(r${i})`];
  return [`\tvar a${i} ${typeName('go', type)}`, ...unmarshal(`a${i}`, i)];
}

export function goCall(s: Signature): string {
  const reads = s.params.flatMap((p, i) => goRead(p.type, i));
  const args = s.params.map((_, i) => `a${i}`).join(', ');
  // The import and the function carry the harness's prefix, so the solution may use any other name (038).
  return ['package main', '', 'import ipharness_json "encoding/json"', '', 'func ipharness_call(args []ipharness_json.RawMessage) (any, error) {', ...reads, `\treturn ${s.name}(${args}), nil`, '}', ''].join('\n');
}

/** A top-level `func main(` of the solution; the harness has the program's main. */
const GO_MAIN = /^func(\s+)main(\s*\()/gm;

/**
 * The person writes only functions (and imports); the package clause is added with a line
 * directive so line numbers match. A main of their own (for trying the code locally) is renamed
 * in place so it does not clash with the harness's (038).
 */
export function goSource(code: string): string {
  const renamed = code.replace(GO_MAIN, 'func$1ipharness_main$2');
  return /^(\s*\/\/[^\n]*\n)*\s*package\s/.test(code) ? renamed : `package main\n//line solution.go:1\n${renamed}`;
}

const GO_NODE_TYPES = {
  ListNode: 'type ListNode struct {\n\tVal  int\n\tNext *ListNode\n}\n',
  TreeNode: 'type TreeNode struct {\n\tVal   int\n\tLeft  *TreeNode\n\tRight *TreeNode\n}\n',
};

/** Whether the solution declares the type at the top level, alone (`type X struct`) or in a group (`type (\n\tX struct`). */
function declaresType(code: string, name: string): boolean {
  if (new RegExp(`^type\\s+${name}\\b`, 'm').test(code)) return true;
  return [...code.matchAll(/^type\s*\(([\s\S]*?)^\)/gm)].some((group) => new RegExp(`^\\s*${name}\\b`, 'm').test(group[1] ?? ''));
}

/** nodes.go: the ListNode and TreeNode types (034, D-532) the solution does not declare itself (038). */
export function goNodes(code: string): string {
  const missing = Object.entries(GO_NODE_TYPES).filter(([name]) => !declaresType(code, name));
  return ['package main', '', ...missing.map(([, decl]) => decl)].join('\n');
}
