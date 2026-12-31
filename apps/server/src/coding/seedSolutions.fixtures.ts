import type { Language } from '@interview-prep/shared';

/** Reference solutions for the seed coding problems (021, 033): the seed test proves every test case is right in every language. */
const PYTHON_AND_TYPESCRIPT: Record<string, { python: string; typescript: string }> = {
  'coding-compress-runs': {
    python: `def compress(s):
    pieces, i = [], 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        pieces += [s[i], str(j - i)]
        i = j
    out = "".join(pieces)
    return out if len(out) < len(s) else s
`,
    typescript: `export function compress(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j < s.length && s[j] === s[i]) j++;
    out += s[i] + String(j - i);
    i = j;
  }
  return out.length < s.length ? out : s;
}
`,
  },
  'coding-two-payments': {
    python: `def twoPayments(payments, refund):
    seen = {}
    for j, x in enumerate(payments):
        if refund - x in seen:
            return [seen[refund - x], j]
        seen.setdefault(x, j)
    return []
`,
    typescript: `export function twoPayments(payments: number[], refund: number): number[] {
  const seen = new Map<number, number>();
  for (const [j, x] of payments.entries()) {
    const i = seen.get(refund - x);
    if (i !== undefined) return [i, j];
    if (!seen.has(x)) seen.set(x, j);
  }
  return [];
}
`,
  },
  'coding-merge-meetings': {
    python: `def mergeMeetings(meetings):
    out = []
    for s, e in sorted(meetings):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
`,
    typescript: `export function mergeMeetings(meetings: number[][]): number[][] {
  const out: number[][] = [];
  for (const [s, e] of [...meetings].sort((a, b) => a[0]! - b[0]!)) {
    const last = out.at(-1);
    if (last && s! <= last[1]!) last[1] = Math.max(last[1]!, e!);
    else out.push([s!, e!]);
  }
  return out;
}
`,
  },
  'coding-meeting-rooms': {
    python: `def minRooms(meetings):
    starts = sorted(m[0] for m in meetings)
    ends = sorted(m[1] for m in meetings)
    rooms = best = j = 0
    for s in starts:
        while ends[j] <= s:
            rooms -= 1
            j += 1
        rooms += 1
        best = max(best, rooms)
    return best
`,
    typescript: `export function minRooms(meetings: number[][]): number {
  const starts = meetings.map((m) => m[0]!).sort((a, b) => a - b);
  const ends = meetings.map((m) => m[1]!).sort((a, b) => a - b);
  let rooms = 0, best = 0, j = 0;
  for (const s of starts) {
    while (ends[j]! <= s) { rooms--; j++; }
    rooms++;
    best = Math.max(best, rooms);
  }
  return best;
}
`,
  },
  'coding-build-order': {
    python: `import heapq

def buildOrder(packages, deps):
    needs = {p: [] for p in packages}
    indegree = {p: 0 for p in packages}
    for a, b in deps:
        needs[a].append(b)
        indegree[b] += 1
    ready = [p for p in packages if indegree[p] == 0]
    heapq.heapify(ready)
    out = []
    while ready:
        p = heapq.heappop(ready)
        out.append(p)
        for q in needs[p]:
            indegree[q] -= 1
            if indegree[q] == 0:
                heapq.heappush(ready, q)
    return out if len(out) == len(packages) else []
`,
    typescript: `export function buildOrder(packages: string[], deps: string[][]): string[] {
  const needs = new Map(packages.map((p) => [p, [] as string[]]));
  const indegree = new Map(packages.map((p) => [p, 0]));
  for (const [a, b] of deps) {
    needs.get(a!)!.push(b!);
    indegree.set(b!, indegree.get(b!)! + 1);
  }
  const ready = packages.filter((p) => indegree.get(p) === 0);
  const out: string[] = [];
  while (ready.length > 0) {
    ready.sort();
    const p = ready.shift()!;
    out.push(p);
    for (const q of needs.get(p)!) {
      indegree.set(q, indegree.get(q)! - 1);
      if (indegree.get(q) === 0) ready.push(q);
    }
  }
  return out.length === packages.length ? out : [];
}
`,
  },
  'coding-lowest-common-manager': {
    python: `def lowestCommonManager(reports, ceo, a, b):
    answer = None
    def walk(p):
        nonlocal answer
        found = (p == a) + (p == b) + sum(walk(r) for r in reports.get(p, []))
        if found == 2 and answer is None:
            answer = p
        return found
    walk(ceo)
    return answer
`,
    typescript: `export function lowestCommonManager(reports: Record<string, string[]>, ceo: string, a: string, b: string): string {
  let answer: string | undefined;
  const walk = (p: string): number => {
    let found = Number(p === a) + Number(p === b);
    for (const r of reports[p] ?? []) found += walk(r);
    if (found === 2 && answer === undefined) answer = p;
    return found;
  };
  walk(ceo);
  return answer!;
}
`,
  },
  'coding-fewest-batches': {
    python: `def fewestCalls(sizes, n):
    inf = float("inf")
    best = [0] + [inf] * n
    for t in range(1, n + 1):
        for s in sizes:
            if s <= t and best[t - s] + 1 < best[t]:
                best[t] = best[t - s] + 1
    return best[n] if best[n] < inf else -1
`,
    typescript: `export function fewestCalls(sizes: number[], n: number): number {
  const best = [0, ...Array<number>(n).fill(Infinity)];
  for (let t = 1; t <= n; t++) for (const s of sizes) if (s <= t) best[t] = Math.min(best[t]!, best[t - s]! + 1);
  return best[n] === Infinity ? -1 : best[n]!;
}
`,
  },
};

/** The other languages (033): JavaScript, Java, C++, Go and Ruby. */
const MORE: Record<string, Omit<Record<Language, string>, 'python' | 'typescript'>> = {
  'coding-compress-runs': {
    javascript: `export function compress(s) {
  let out = '';
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j < s.length && s[j] === s[i]) j++;
    out += s[i] + String(j - i);
    i = j;
  }
  return out.length < s.length ? out : s;
}
`,
    java: `class Solution {
    public String compress(String s) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); ) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            out.append(s.charAt(i)).append(j - i);
            i = j;
        }
        return out.length() < s.length() ? out.toString() : s;
    }
}
`,
    cpp: `class Solution {
public:
    string compress(string s) {
        string out;
        for (size_t i = 0; i < s.size();) {
            size_t j = i;
            while (j < s.size() && s[j] == s[i]) j++;
            out += s[i];
            out += to_string(j - i);
            i = j;
        }
        return out.size() < s.size() ? out : s;
    }
};
`,
    go: `import "strconv"

func compress(s string) string {
	out := ""
	for i := 0; i < len(s); {
		j := i
		for j < len(s) && s[j] == s[i] {
			j++
		}
		out += string(s[i]) + strconv.Itoa(j-i)
		i = j
	}
	if len(out) < len(s) {
		return out
	}
	return s
}
`,
    ruby: `def compress(s)
  out = s.chars.chunk_while { |a, b| a == b }.map { |run| "#{run[0]}#{run.size}" }.join
  out.size < s.size ? out : s
end
`,
  },
  'coding-two-payments': {
    javascript: `export function twoPayments(payments, refund) {
  const seen = new Map();
  for (const [j, x] of payments.entries()) {
    if (seen.has(refund - x)) return [seen.get(refund - x), j];
    if (!seen.has(x)) seen.set(x, j);
  }
  return [];
}
`,
    java: `import java.util.*;

class Solution {
    public int[] twoPayments(int[] payments, int refund) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int j = 0; j < payments.length; j++) {
            Integer i = seen.get(refund - payments[j]);
            if (i != null) return new int[] {i, j};
            seen.putIfAbsent(payments[j], j);
        }
        return new int[0];
    }
}
`,
    cpp: `class Solution {
public:
    vector<int> twoPayments(vector<int>& payments, int refund) {
        unordered_map<int, int> seen;
        for (int j = 0; j < (int)payments.size(); j++) {
            auto it = seen.find(refund - payments[j]);
            if (it != seen.end()) return {it->second, j};
            seen.emplace(payments[j], j);
        }
        return {};
    }
};
`,
    go: `func twoPayments(payments []int, refund int) []int {
	seen := map[int]int{}
	for j, x := range payments {
		if i, ok := seen[refund-x]; ok {
			return []int{i, j}
		}
		if _, ok := seen[x]; !ok {
			seen[x] = j
		}
	}
	return []int{}
}
`,
    ruby: `def twoPayments(payments, refund)
  seen = {}
  payments.each_with_index do |x, j|
    return [seen[refund - x], j] if seen.key?(refund - x)
    seen[x] = j unless seen.key?(x)
  end
  []
end
`,
  },
  'coding-merge-meetings': {
    javascript: `export function mergeMeetings(meetings) {
  const out = [];
  for (const [s, e] of [...meetings].sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}
`,
    java: `import java.util.*;

class Solution {
    public int[][] mergeMeetings(int[][] meetings) {
        int[][] sorted = meetings.clone();
        Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> out = new ArrayList<>();
        for (int[] m : sorted) {
            if (!out.isEmpty() && m[0] <= out.get(out.size() - 1)[1]) {
                int[] last = out.get(out.size() - 1);
                last[1] = Math.max(last[1], m[1]);
            } else {
                out.add(new int[] {m[0], m[1]});
            }
        }
        return out.toArray(new int[0][]);
    }
}
`,
    cpp: `class Solution {
public:
    vector<vector<int>> mergeMeetings(vector<vector<int>>& meetings) {
        vector<vector<int>> sorted = meetings, out;
        sort(sorted.begin(), sorted.end());
        for (auto& m : sorted) {
            if (!out.empty() && m[0] <= out.back()[1]) out.back()[1] = max(out.back()[1], m[1]);
            else out.push_back({m[0], m[1]});
        }
        return out;
    }
};
`,
    go: `import "sort"

func mergeMeetings(meetings [][]int) [][]int {
	sorted := append([][]int{}, meetings...)
	sort.Slice(sorted, func(a, b int) bool { return sorted[a][0] < sorted[b][0] })
	out := [][]int{}
	for _, m := range sorted {
		if n := len(out); n > 0 && m[0] <= out[n-1][1] {
			out[n-1][1] = max(out[n-1][1], m[1])
		} else {
			out = append(out, []int{m[0], m[1]})
		}
	}
	return out
}
`,
    ruby: `def mergeMeetings(meetings)
  meetings.sort_by(&:first).each_with_object([]) do |(s, e), out|
    if out.any? && s <= out[-1][1]
      out[-1][1] = [out[-1][1], e].max
    else
      out << [s, e]
    end
  end
end
`,
  },
  'coding-meeting-rooms': {
    javascript: `export function minRooms(meetings) {
  const starts = meetings.map((m) => m[0]).sort((a, b) => a - b);
  const ends = meetings.map((m) => m[1]).sort((a, b) => a - b);
  let rooms = 0, best = 0, j = 0;
  for (const s of starts) {
    while (ends[j] <= s) { rooms--; j++; }
    rooms++;
    best = Math.max(best, rooms);
  }
  return best;
}
`,
    java: `import java.util.*;

class Solution {
    public int minRooms(int[][] meetings) {
        int n = meetings.length;
        int[] starts = new int[n], ends = new int[n];
        for (int i = 0; i < n; i++) { starts[i] = meetings[i][0]; ends[i] = meetings[i][1]; }
        Arrays.sort(starts);
        Arrays.sort(ends);
        int rooms = 0, best = 0, j = 0;
        for (int s : starts) {
            while (ends[j] <= s) { rooms--; j++; }
            rooms++;
            best = Math.max(best, rooms);
        }
        return best;
    }
}
`,
    cpp: `class Solution {
public:
    int minRooms(vector<vector<int>>& meetings) {
        vector<int> starts, ends;
        for (auto& m : meetings) { starts.push_back(m[0]); ends.push_back(m[1]); }
        sort(starts.begin(), starts.end());
        sort(ends.begin(), ends.end());
        int rooms = 0, best = 0;
        size_t j = 0;
        for (int s : starts) {
            while (ends[j] <= s) { rooms--; j++; }
            rooms++;
            best = max(best, rooms);
        }
        return best;
    }
};
`,
    go: `import "sort"

func minRooms(meetings [][]int) int {
	starts, ends := []int{}, []int{}
	for _, m := range meetings {
		starts = append(starts, m[0])
		ends = append(ends, m[1])
	}
	sort.Ints(starts)
	sort.Ints(ends)
	rooms, best, j := 0, 0, 0
	for _, s := range starts {
		for ends[j] <= s {
			rooms--
			j++
		}
		rooms++
		best = max(best, rooms)
	}
	return best
}
`,
    ruby: `def minRooms(meetings)
  starts = meetings.map(&:first).sort
  ends = meetings.map(&:last).sort
  rooms = best = j = 0
  starts.each do |s|
    while ends[j] <= s
      rooms -= 1
      j += 1
    end
    rooms += 1
    best = [best, rooms].max
  end
  best
end
`,
  },
  'coding-build-order': {
    javascript: `export function buildOrder(packages, deps) {
  const needs = new Map(packages.map((p) => [p, []]));
  const indegree = new Map(packages.map((p) => [p, 0]));
  for (const [a, b] of deps) {
    needs.get(a).push(b);
    indegree.set(b, indegree.get(b) + 1);
  }
  const ready = packages.filter((p) => indegree.get(p) === 0);
  const out = [];
  while (ready.length > 0) {
    ready.sort();
    const p = ready.shift();
    out.push(p);
    for (const q of needs.get(p)) {
      indegree.set(q, indegree.get(q) - 1);
      if (indegree.get(q) === 0) ready.push(q);
    }
  }
  return out.length === packages.length ? out : [];
}
`,
    java: `import java.util.*;

class Solution {
    public String[] buildOrder(String[] packages, String[][] deps) {
        Map<String, List<String>> needs = new HashMap<>();
        Map<String, Integer> indegree = new HashMap<>();
        for (String p : packages) { needs.put(p, new ArrayList<>()); indegree.put(p, 0); }
        for (String[] d : deps) { needs.get(d[0]).add(d[1]); indegree.merge(d[1], 1, Integer::sum); }
        PriorityQueue<String> ready = new PriorityQueue<>();
        for (String p : packages) if (indegree.get(p) == 0) ready.add(p);
        List<String> out = new ArrayList<>();
        while (!ready.isEmpty()) {
            String p = ready.poll();
            out.add(p);
            for (String q : needs.get(p)) if (indegree.merge(q, -1, Integer::sum) == 0) ready.add(q);
        }
        return out.size() == packages.length ? out.toArray(new String[0]) : new String[0];
    }
}
`,
    cpp: `class Solution {
public:
    vector<string> buildOrder(vector<string>& packages, vector<vector<string>>& deps) {
        unordered_map<string, vector<string>> needs;
        unordered_map<string, int> indegree;
        for (auto& p : packages) { needs[p]; indegree[p] = 0; }
        for (auto& d : deps) { needs[d[0]].push_back(d[1]); indegree[d[1]]++; }
        priority_queue<string, vector<string>, greater<string>> ready;
        for (auto& p : packages) if (indegree[p] == 0) ready.push(p);
        vector<string> out;
        while (!ready.empty()) {
            string p = ready.top();
            ready.pop();
            out.push_back(p);
            for (auto& q : needs[p]) if (--indegree[q] == 0) ready.push(q);
        }
        return out.size() == packages.size() ? out : vector<string>{};
    }
};
`,
    go: `import "sort"

func buildOrder(packages []string, deps [][]string) []string {
	needs := map[string][]string{}
	indegree := map[string]int{}
	for _, p := range packages {
		indegree[p] = 0
	}
	for _, d := range deps {
		needs[d[0]] = append(needs[d[0]], d[1])
		indegree[d[1]]++
	}
	ready := []string{}
	for _, p := range packages {
		if indegree[p] == 0 {
			ready = append(ready, p)
		}
	}
	out := []string{}
	for len(ready) > 0 {
		sort.Strings(ready)
		p := ready[0]
		ready = ready[1:]
		out = append(out, p)
		for _, q := range needs[p] {
			indegree[q]--
			if indegree[q] == 0 {
				ready = append(ready, q)
			}
		}
	}
	if len(out) != len(packages) {
		return []string{}
	}
	return out
}
`,
    ruby: `def buildOrder(packages, deps)
  needs = packages.to_h { |p| [p, []] }
  indegree = packages.to_h { |p| [p, 0] }
  deps.each do |a, b|
    needs[a] << b
    indegree[b] += 1
  end
  ready = packages.select { |p| indegree[p].zero? }
  out = []
  until ready.empty?
    ready.sort!
    p = ready.shift
    out << p
    needs[p].each do |q|
      indegree[q] -= 1
      ready << q if indegree[q].zero?
    end
  end
  out.size == packages.size ? out : []
end
`,
  },
  'coding-lowest-common-manager': {
    javascript: `export function lowestCommonManager(reports, ceo, a, b) {
  let answer;
  const walk = (p) => {
    let found = Number(p === a) + Number(p === b);
    for (const r of reports[p] ?? []) found += walk(r);
    if (found === 2 && answer === undefined) answer = p;
    return found;
  };
  walk(ceo);
  return answer;
}
`,
    java: `import java.util.*;

class Solution {
    private String answer;

    public String lowestCommonManager(Map<String, String[]> reports, String ceo, String a, String b) {
        answer = null;
        walk(reports, ceo, a, b);
        return answer;
    }

    private int walk(Map<String, String[]> reports, String p, String a, String b) {
        int found = (p.equals(a) ? 1 : 0) + (p.equals(b) ? 1 : 0);
        for (String r : reports.getOrDefault(p, new String[0])) found += walk(reports, r, a, b);
        if (found == 2 && answer == null) answer = p;
        return found;
    }
}
`,
    cpp: `class Solution {
    string answer;
    int walk(unordered_map<string, vector<string>>& reports, const string& p, const string& a, const string& b) {
        int found = (p == a) + (p == b);
        if (reports.count(p)) for (auto& r : reports[p]) found += walk(reports, r, a, b);
        if (found == 2 && answer.empty()) answer = p;
        return found;
    }
public:
    string lowestCommonManager(unordered_map<string, vector<string>>& reports, string ceo, string a, string b) {
        answer.clear();
        walk(reports, ceo, a, b);
        return answer;
    }
};
`,
    go: `func lowestCommonManager(reports map[string][]string, ceo string, a string, b string) string {
	answer := ""
	var walk func(p string) int
	walk = func(p string) int {
		found := 0
		if p == a {
			found++
		}
		if p == b {
			found++
		}
		for _, r := range reports[p] {
			found += walk(r)
		}
		if found == 2 && answer == "" {
			answer = p
		}
		return found
	}
	walk(ceo)
	return answer
}
`,
    ruby: `def lowestCommonManager(reports, ceo, a, b)
  answer = nil
  walk = lambda do |p|
    found = (p == a ? 1 : 0) + (p == b ? 1 : 0)
    (reports[p] || []).each { |r| found += walk.call(r) }
    answer = p if found == 2 && answer.nil?
    found
  end
  walk.call(ceo)
  answer
end
`,
  },
  'coding-fewest-batches': {
    javascript: `export function fewestCalls(sizes, n) {
  const best = [0, ...Array(n).fill(Infinity)];
  for (let t = 1; t <= n; t++) for (const s of sizes) if (s <= t) best[t] = Math.min(best[t], best[t - s] + 1);
  return best[n] === Infinity ? -1 : best[n];
}
`,
    java: `import java.util.*;

class Solution {
    public int fewestCalls(int[] sizes, int n) {
        int[] best = new int[n + 1];
        Arrays.fill(best, Integer.MAX_VALUE);
        best[0] = 0;
        for (int t = 1; t <= n; t++)
            for (int s : sizes)
                if (s <= t && best[t - s] != Integer.MAX_VALUE) best[t] = Math.min(best[t], best[t - s] + 1);
        return best[n] == Integer.MAX_VALUE ? -1 : best[n];
    }
}
`,
    cpp: `class Solution {
public:
    int fewestCalls(vector<int>& sizes, int n) {
        vector<int> best(n + 1, INT_MAX);
        best[0] = 0;
        for (int t = 1; t <= n; t++)
            for (int s : sizes)
                if (s <= t && best[t - s] != INT_MAX) best[t] = min(best[t], best[t - s] + 1);
        return best[n] == INT_MAX ? -1 : best[n];
    }
};
`,
    go: `func fewestCalls(sizes []int, n int) int {
	const inf = 1 << 60
	best := make([]int, n+1)
	for t := 1; t <= n; t++ {
		best[t] = inf
		for _, s := range sizes {
			if s <= t && best[t-s]+1 < best[t] {
				best[t] = best[t-s] + 1
			}
		}
	}
	if best[n] >= inf {
		return -1
	}
	return best[n]
}
`,
    ruby: `def fewestCalls(sizes, n)
  inf = Float::INFINITY
  best = [0] + [inf] * n
  (1..n).each do |t|
    sizes.each { |s| best[t] = [best[t], best[t - s] + 1].min if s <= t }
  end
  best[n] == inf ? -1 : best[n]
end
`,
  },
};

export const SEED_SOLUTIONS: Record<string, Record<Language, string>> = Object.fromEntries(
  Object.entries(PYTHON_AND_TYPESCRIPT).map(([id, both]) => [id, { ...both, ...MORE[id]! }]),
);
