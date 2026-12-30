/** Reference solutions for the seed coding problems (021): the seed test proves every test case is right. */
export const SEED_SOLUTIONS: Record<string, { python: string; typescript: string }> = {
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
