import { describe, expect, it } from 'vitest';
import { LANGUAGES } from './codingLanguages.ts';
import { checkValue, defaultValue, languageSignature, nodeResult, parseSignature, parseType, type Signature, starterCode, typeName, typeText } from './codingTypes.ts';

const sig = (text: string): Signature => {
  const parsed = parseSignature(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.signature;
};

describe('parseType', () => {
  it('reads scalars, lists to any depth and string-keyed maps', () => {
    expect(parseType('int')).toEqual({ kind: 'int' });
    expect(parseType('int[][]')).toEqual({ kind: 'list', of: { kind: 'list', of: { kind: 'int' } } });
    expect(parseType('map<string, string[]>')).toEqual({ kind: 'map', of: { kind: 'list', of: { kind: 'string' } } });
    expect(parseType('map<string,map<string,bool>>[]')).toEqual({ kind: 'list', of: { kind: 'map', of: { kind: 'map', of: { kind: 'bool' } } } });
  });

  it('names the allowed types for an unknown one', () => {
    expect(parseType('float')).toMatch(/Unknown type "float".*int, long, double, bool, string, T\[\] or map<string, T>/);
    expect(parseType('map<int, int>')).toMatch(/map keys are strings/);
  });

  it('writes types back in the neutral form', () => {
    expect(typeText(parseType('map<string,string[]>') as never)).toBe('map<string, string[]>');
  });
});

describe('parseSignature', () => {
  it('reads the name, parameters and return type', () => {
    expect(sig('twoPayments(payments: int[], refund: int) -> int[]')).toEqual({
      name: 'twoPayments',
      params: [{ name: 'payments', type: { kind: 'list', of: { kind: 'int' } } }, { name: 'refund', type: { kind: 'int' } }],
      returns: { kind: 'list', of: { kind: 'int' } },
    });
    expect(sig('noArgs() -> bool').params).toEqual([]);
  });

  it('refuses names reserved in any language, duplicates and a missing return type', () => {
    expect(parseSignature('f(type: int) -> int')).toMatchObject({ ok: false, error: expect.stringMatching(/"type" is reserved/) });
    expect(parseSignature('main(a: int) -> int')).toMatchObject({ ok: false, error: expect.stringMatching(/"main" is reserved/) });
    expect(parseSignature('f(a: int, a: int) -> int')).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) });
    expect(parseSignature('f(a: int)')).toMatchObject({ ok: false, error: expect.stringMatching(/name\(p: T, …\) -> R/) });
  });
});

describe('checkValue', () => {
  const t = (text: string) => parseType(text) as never;
  it('accepts values of the type', () => {
    expect(checkValue([[1, 2], []], t('int[][]'))).toBeNull();
    expect(checkValue({ a: ['b'] }, t('map<string, string[]>'))).toBeNull();
    expect(checkValue(2.5, t('double'))).toBeNull();
  });

  it('says where a value does not fit', () => {
    expect(checkValue([[1, 2.5]], t('int[][]'))).toBe('[0][1]: expected int, got 2.5');
    expect(checkValue({ a: 'b' }, t('map<string, string[]>'))).toBe('["a"]: expected string[], got "b"');
    expect(checkValue(true, t('int'))).toBe('expected int, got true');
    expect(checkValue(2 ** 31, t('int'))).toMatch(/outside the int range/);
    expect(checkValue(2 ** 31, t('long'))).toBeNull();
  });
});

const ROOMS = sig('minRooms(meetings: int[][]) -> int');
const ORDER = sig('buildOrder(packages: string[], deps: string[][]) -> string[]');
const MANAGER = sig('lowestCommonManager(reports: map<string, string[]>, ceo: string) -> string');

describe('languageSignature', () => {
  it('writes each language its own way', () => {
    expect(languageSignature('python', ROOMS)).toBe('def minRooms(meetings: list[list[int]]) -> int');
    expect(languageSignature('typescript', MANAGER)).toBe('function lowestCommonManager(reports: Record<string, string[]>, ceo: string): string');
    expect(languageSignature('javascript', ROOMS)).toBe('function minRooms(meetings) · meetings: number[][] · returns number');
    expect(languageSignature('java', MANAGER)).toBe('public String lowestCommonManager(Map<String, String[]> reports, String ceo)');
    expect(languageSignature('cpp', ORDER)).toBe('vector<string> buildOrder(vector<string>& packages, vector<vector<string>>& deps)');
    expect(languageSignature('go', MANAGER)).toBe('func lowestCommonManager(reports map[string][]string, ceo string) string');
    expect(languageSignature('ruby', ROOMS)).toBe('def minRooms(meetings) · meetings: Array<Array<Integer>> · returns Integer');
  });

  it('boxes scalars inside Java maps', () => {
    expect(languageSignature('java', sig('f(counts: map<string, int>) -> map<string, bool>'))).toBe('public Map<String, Boolean> f(Map<String, Integer> counts)');
  });
});

describe('starterCode', () => {
  it('writes a Python function with the comment and a default return', () => {
    expect(starterCode('python', ROOMS, 'Return the fewest rooms.')).toBe('def minRooms(meetings: list[list[int]]) -> int:\n    # Return the fewest rooms.\n    return 0\n');
  });

  it('writes a Java Solution class with java.util imported', () => {
    expect(starterCode('java', ORDER, 'Order them.')).toBe(
      'import java.util.*;\n\nclass Solution {\n    public String[] buildOrder(String[] packages, String[][] deps) {\n        // Order them.\n        return new String[0];\n    }\n}\n',
    );
  });

  it('writes a C++ Solution class and a Go function', () => {
    expect(starterCode('cpp', MANAGER, 'Find them.')).toBe('class Solution {\npublic:\n    string lowestCommonManager(unordered_map<string, vector<string>>& reports, string ceo) {\n        // Find them.\n        return "";\n    }\n};\n');
    expect(starterCode('go', ORDER, 'Order them.')).toBe('func buildOrder(packages []string, deps [][]string) []string {\n\t// Order them.\n\treturn []string{}\n}\n');
  });

  it('writes TypeScript, JavaScript with JSDoc, and Ruby with doc comments', () => {
    expect(starterCode('typescript', ROOMS, 'Count.')).toBe('export function minRooms(meetings: number[][]): number {\n  // Count.\n  return 0;\n}\n');
    expect(starterCode('javascript', ROOMS, 'Count.')).toBe('/**\n * @param {number[][]} meetings\n * @returns {number}\n */\nexport function minRooms(meetings) {\n  // Count.\n  return 0;\n}\n');
    expect(starterCode('ruby', ORDER, 'Order them.')).toBe('# @param {Array<String>} packages\n# @param {Array<Array<String>>} deps\n# @return {Array<String>}\ndef buildOrder(packages, deps)\n  # Order them.\n  []\nend\n');
  });

  it('returns each language’s default for every type', () => {
    const many = sig('f(a: int) -> map<string, double>');
    expect(starterCode('go', many, 'x')).toContain('return map[string]float64{}');
    expect(starterCode('java', many, 'x')).toContain('return new HashMap<>();');
    expect(starterCode('python', sig('f(a: int) -> bool'), 'x')).toContain('return False');
    expect(starterCode('java', sig('f(a: int) -> int[][]'), 'x')).toContain('return new int[0][];');
  });
});

// Node types (034, D-532, D-536).

describe('node types', () => {
  const t = (text: string) => parseType(text) as never;

  it('reads ListNode and TreeNode alone or in a list', () => {
    expect(parseType('ListNode')).toEqual({ kind: 'node', node: 'ListNode' });
    expect(parseType('TreeNode[]')).toEqual({ kind: 'list', of: { kind: 'node', node: 'TreeNode' } });
    expect(typeText(t('ListNode[]'))).toBe('ListNode[]');
  });

  it('refuses nodes nested deeper than one list or inside a map', () => {
    expect(parseType('ListNode[][]')).toMatch(/alone or in a list/);
    expect(parseType('map<string, TreeNode>')).toMatch(/alone or in a list/);
    expect(parseSignature('f(a: map<string, ListNode[]>) -> int')).toMatchObject({ ok: false, error: expect.stringMatching(/alone or in a list/) });
  });

  it('checks a list as its int values and a tree as level order with nulls under a root', () => {
    expect(checkValue([1, 2, 3], t('ListNode'))).toBeNull();
    expect(checkValue([], t('ListNode'))).toBeNull();
    expect(checkValue([1, null], t('ListNode'))).toBe('[1]: expected int, got null');
    expect(checkValue([3, 1, null, null, 2], t('TreeNode'))).toBeNull();
    expect(checkValue([], t('TreeNode'))).toBeNull();
    expect(checkValue([null, 1], t('TreeNode'))).toMatch(/first value is its root and cannot be null/);
    expect(checkValue([1, 'x'], t('TreeNode'))).toBe('[1]: expected int or null, got "x"');
    expect(checkValue([[1], []], t('ListNode[]'))).toBeNull();
    expect(checkValue(3, t('TreeNode'))).toMatch(/expected TreeNode/);
    expect(checkValue([1, null, 2, null, null], t('TreeNode'))).toMatch(/ends with its last node/);
    expect(checkValue([1, null, null, 3], t('TreeNode'))).toBe('[3]: this value has no parent node (a null earlier in the level order has no children)');
    expect(checkValue([1, null, 2, null, 3], t('TreeNode'))).toBeNull();
  });

  it('names node types the way each language writes them', () => {
    const names = Object.fromEntries(LANGUAGES.map((l) => [l, [typeName(l, t('ListNode')), typeName(l, t('TreeNode[]'))]]));
    expect(names).toEqual({
      python: ['ListNode | None', 'list[TreeNode | None]'],
      typescript: ['ListNode | null', '(TreeNode | null)[]'],
      javascript: ['ListNode | null', '(TreeNode | null)[]'],
      java: ['ListNode', 'TreeNode[]'],
      cpp: ['ListNode*', 'vector<TreeNode*>'],
      go: ['*ListNode', '[]*TreeNode'],
      ruby: ['ListNode', 'Array<TreeNode>'],
    });
  });

  it('returns no node by default in every language', () => {
    expect(LANGUAGES.map((l) => defaultValue(l, t('ListNode')))).toEqual(['None', 'null', 'null', 'null', 'nullptr', 'nil', 'nil']);
  });

  it('passes C++ node pointers by value and node lists by reference', () => {
    expect(languageSignature('cpp', sig('mergeLists(lists: ListNode[], head: ListNode) -> ListNode'))).toBe('ListNode* mergeLists(vector<ListNode*>& lists, ListNode* head)');
  });

  it('shows the provided node definition above the starter in every language', () => {
    const reverse = sig('reverseList(head: ListNode) -> ListNode');
    expect(starterCode('python', reverse, 'Reverse it.')).toBe(
      [
        '# Provided by the runner (do not define it again):',
        '# class ListNode:',
        '#     def __init__(self, val=0, next=None):',
        '#         self.val = val',
        '#         self.next = next',
        '',
        'def reverseList(head: ListNode | None) -> ListNode | None:',
        '    # Reverse it.',
        '    return None',
        '',
      ].join('\n'),
    );
    const depth = sig('maxDepth(root: TreeNode) -> int');
    for (const language of LANGUAGES) {
      expect(starterCode(language, depth, 'Count.'), language).toMatch(/Provided by the runner[\s\S]*TreeNode[\s\S]*(left|Left)/);
      expect(starterCode(language, depth, 'Count.'), language).not.toMatch(/ListNode/);
    }
    expect(starterCode('java', reverse, 'x')).toMatch(/^import java\.util\.\*;\n\n\/\/ Provided by the runner/);
    expect(starterCode('go', reverse, 'x')).toContain('// \tNext *ListNode');
  });

  it('leaves starters without node types unchanged', () => {
    expect(starterCode('python', ROOMS, 'x')).not.toMatch(/Provided/);
  });
});

describe('nodeResult', () => {
  const t = (text: string) => parseType(text) as never;
  it('reads a missing node as an empty array where the signature says node', () => {
    expect(nodeResult(null, t('ListNode'))).toEqual([]);
    expect(nodeResult([null, [1]], t('TreeNode[]'))).toEqual([[], [1]]);
    expect(nodeResult([1, 2], t('ListNode'))).toEqual([1, 2]);
  });

  it('leaves other values as they are', () => {
    expect(nodeResult(null, t('int[]'))).toBeNull();
    expect(nodeResult(5, t('int'))).toBe(5);
    expect(nodeResult(null, undefined)).toBeNull();
  });
});
