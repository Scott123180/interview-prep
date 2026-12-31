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

export function goCall(s: Signature): string {
  const reads = s.params.flatMap((p, i) => [`\tvar a${i} ${typeName('go', p.type)}`, `\tif err := json.Unmarshal(args[${i}], &a${i}); err != nil {`, '\t\treturn nil, err', '\t}']);
  const args = s.params.map((_, i) => `a${i}`).join(', ');
  return ['package main', '', 'import "encoding/json"', '', 'func call(args []json.RawMessage) (any, error) {', ...reads, `\treturn ${s.name}(${args}), nil`, '}', ''].join('\n');
}

/** The person writes only functions (and imports); the package clause is added with a line directive so line numbers match. */
export function goSource(code: string): string {
  return /^(\s*\/\/[^\n]*\n)*\s*package\s/.test(code) ? code : `package main\n//line solution.go:1\n${code}`;
}
