/**
 * The model never sees pixels: an Excalidraw scene becomes compact text (D-005, D-330, research R2).
 * Pure and deterministic; reads only the element fields it needs and skips malformed elements.
 */

export const EMPTY_DIAGRAM = 'The diagram is empty.';
export const DIAGRAM_TEXT_MAX = 4000;
const CUT_NOTICE = ' … (cut: the diagram text is limited to 4,000 characters)';
const LABEL_MAX = 60;
const NOTE_MAX = 200;
/** How far an unattached arrow end may be from a shape's box and still connect to it. */
const SNAP_PX = 40;
const CAPS = { components: 60, connections: 80, boundaries: 15, notes: 20 } as const;

const SHAPES: Readonly<Record<string, string>> = { rectangle: 'box', ellipse: 'ellipse', diamond: 'diamond' };

interface Point {
  x: number;
  y: number;
}

interface El {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  groupIds: string[];
  frameId: string | null;
  text: string;
  containerId: string | null;
  name: string | null;
  points: [number, number][];
  startBinding: string | null;
  endBinding: string | null;
  startArrowhead: unknown;
  endArrowhead: unknown;
  dashed: boolean;
}

const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const str = (v: unknown) => (typeof v === 'string' ? v : null);
const bindingId = (v: unknown) => (v && typeof v === 'object' ? str((v as { elementId?: unknown }).elementId) : null);
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max)}…` : s);

function pointsOf(v: unknown): [number, number][] {
  if (!Array.isArray(v)) return [];
  return v.filter((p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
}

/** One element as the serializer needs it; undefined when malformed or deleted. */
function readElement(raw: unknown): El | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const e = raw as Record<string, unknown>;
  const id = str(e.id);
  const type = str(e.type);
  if (!id || !type || e.isDeleted === true || typeof e.x !== 'number' || typeof e.y !== 'number' || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return undefined;
  return {
    id, type, x: e.x, y: e.y, width: num(e.width), height: num(e.height),
    groupIds: Array.isArray(e.groupIds) ? e.groupIds.filter((g): g is string => typeof g === 'string') : [],
    frameId: str(e.frameId), text: str(e.text) ?? str(e.originalText) ?? '', containerId: str(e.containerId), name: str(e.name),
    points: pointsOf(e.points), startBinding: bindingId(e.startBinding), endBinding: bindingId(e.endBinding),
    startArrowhead: e.startArrowhead ?? null, endArrowhead: e.endArrowhead ?? null, dashed: e.strokeStyle === 'dashed' || e.strokeStyle === 'dotted',
  };
}

const centre = (e: El): Point => ({ x: e.x + e.width / 2, y: e.y + e.height / 2 });
const inside = (box: El, p: Point) => p.x >= box.x && p.x <= box.x + box.width && p.y >= box.y && p.y <= box.y + box.height;
const distance = (box: El, p: Point) => Math.hypot(Math.max(box.x - p.x, 0, p.x - box.x - box.width), Math.max(box.y - p.y, 0, p.y - box.y - box.height));

interface Scene {
  byId: Map<string, El>;
  shapes: El[];
  /** Shape or arrow id → its label. */
  labels: Map<string, string>;
  freeTexts: El[];
  claimed: Set<string>;
}

/** Bound texts label their container; a free text on top of an unlabeled shape labels the smallest one. */
function labelScene(live: El[]): Scene {
  const scene: Scene = { byId: new Map(live.map((e) => [e.id, e])), shapes: live.filter((e) => e.type in SHAPES), labels: new Map(), freeTexts: [], claimed: new Set() };
  for (const t of live.filter((e) => e.type === 'text')) {
    const value = clean(t.text);
    if (t.containerId === null) {
      if (value) scene.freeTexts.push({ ...t, text: value });
    } else if (value && scene.byId.has(t.containerId) && !scene.labels.has(t.containerId)) scene.labels.set(t.containerId, clip(value, LABEL_MAX));
  }
  for (const t of scene.freeTexts) {
    const host = scene.shapes.filter((s) => !scene.labels.has(s.id) && inside(s, centre(t))).sort((a, b) => a.width * a.height - b.width * b.height)[0];
    if (!host) continue;
    scene.labels.set(host.id, clip(t.text, LABEL_MAX));
    scene.claimed.add(t.id);
  }
  return scene;
}

interface Connection {
  from: string | null;
  to: string | null;
  symbol: string;
  label: string;
}

/** An arrow end: its bound shape (a bound label counts as its shape), else the nearest shape within reach. */
function resolveEnd(scene: Scene, bound: string | null, point: Point): string | null {
  const target = bound === null ? undefined : scene.byId.get(bound);
  if (target && target.type in SHAPES) return target.id;
  const host = target?.containerId ? scene.byId.get(target.containerId) : undefined;
  if (host && host.type in SHAPES) return host.id;
  let best: { id: string; d: number } | undefined;
  for (const s of scene.shapes) {
    const d = distance(s, point);
    if (d <= SNAP_PX && (!best || d < best.d)) best = { id: s.id, d };
  }
  return best?.id ?? null;
}

function connectionOf(scene: Scene, e: El): Connection | undefined {
  const first = e.points[0];
  const last = e.points.at(-1);
  if (!first || !last || e.points.length < 2) return undefined;
  let from = resolveEnd(scene, e.startBinding, { x: e.x + first[0], y: e.y + first[1] });
  let to = resolveEnd(scene, e.endBinding, { x: e.x + last[0], y: e.y + last[1] });
  if (e.type === 'line' && (from === null || to === null)) return undefined;
  const startHead = e.startArrowhead !== null;
  const endHead = e.endArrowhead !== null;
  const arrowSymbol = e.dashed ? '⇢' : '→';
  const symbol = startHead && endHead ? '↔' : !startHead && !endHead ? '—' : arrowSymbol;
  if (startHead && !endHead) [from, to] = [to, from];
  return { from, to, symbol, label: scene.labels.get(e.id) ?? '' };
}

/** Component names in drawing order: labels (duplicates numbered), then unlabeled shapes a connection needs. */
function nameComponents(scene: Scene, connections: readonly Connection[]): Map<string, string> {
  const needed = new Set(connections.flatMap((c) => [c.from, c.to]).filter((id): id is string => id !== null));
  const names = new Map<string, string>();
  const seen = new Map<string, number>();
  const unlabeled = new Map<string, number>();
  for (const s of scene.shapes) {
    const label = scene.labels.get(s.id);
    if (label !== undefined) {
      const n = (seen.get(label) ?? 0) + 1;
      seen.set(label, n);
      names.set(s.id, n === 1 ? label : `${label} (${n})`);
    } else if (needed.has(s.id)) {
      const kind = SHAPES[s.type]!;
      const n = (unlabeled.get(kind) ?? 0) + 1;
      unlabeled.set(kind, n);
      names.set(s.id, `Unlabeled ${kind} ${n}`);
    }
  }
  return names;
}

function frameBoundaries(live: El[], scene: Scene, names: Map<string, string>): string[] {
  let unnamed = 0;
  return live
    .filter((e) => e.type === 'frame' || e.type === 'magicframe')
    .map((f) => {
      const name = f.name && clean(f.name) ? clip(clean(f.name), LABEL_MAX) : `Frame ${(unnamed += 1)}`;
      const members = scene.shapes.filter((s) => s.frameId === f.id && names.has(s.id)).map((s) => names.get(s.id)!);
      return `${name} [${members.length ? members.join('; ') : 'empty'}]`;
    });
}

/** Outermost groups holding two or more components, named by their only free text (D-330). */
function groupBoundaries(scene: Scene, names: Map<string, string>): string[] {
  const members = new Map<string, string[]>();
  for (const s of scene.shapes) {
    const outer = s.groupIds.at(-1);
    if (outer !== undefined && names.has(s.id)) members.set(outer, [...(members.get(outer) ?? []), names.get(s.id)!]);
  }
  let unnamed = 0;
  return [...members].flatMap(([group, list]) => {
    if (list.length < 2) return [];
    const texts = scene.freeTexts.filter((t) => !scene.claimed.has(t.id) && t.groupIds.at(-1) === group);
    const only = texts.length === 1 ? texts[0]! : undefined;
    if (only) scene.claimed.add(only.id);
    return [`${only ? clip(only.text, LABEL_MAX) : `Group ${(unnamed += 1)}`} [${list.join('; ')}]`];
  });
}

const capped = (items: readonly string[], max: number) => (items.length > max ? [...items.slice(0, max), `… (+${items.length - max} more)`] : [...items]);
const section = (title: string, items: readonly string[], max: number) => (items.length ? [`${title}: ${capped(items, max).join('; ')}`] : []);

function renderConnection(c: Connection, names: Map<string, string>): string {
  const end = (id: string | null) => (id === null ? '(unconnected)' : names.get(id)!);
  return `${end(c.from)} ${c.symbol} ${end(c.to)}${c.label ? ` (${c.label})` : ''}`;
}

/** The scene as Components / Connections / Boundaries / Notes on canvas lines and counts, at most ~4,000 characters. */
export function serializeDiagram(elements: readonly unknown[]): string {
  const live = elements.map(readElement).filter((e): e is El => e !== undefined);
  const scene = labelScene(live);
  const all = live.filter((e) => e.type === 'arrow' || e.type === 'line').flatMap((e) => connectionOf(scene, e) ?? []);
  const loose = all.filter((c) => c.from === null && c.to === null);
  const connections = all.filter((c) => c.from !== null || c.to !== null);
  const names = nameComponents(scene, connections);
  const boundaries = [...frameBoundaries(live, scene, names), ...groupBoundaries(scene, names)];
  const notes = scene.freeTexts.filter((t) => !scene.claimed.has(t.id)).map((t) => `"${clip(t.text, NOTE_MAX)}"`);
  const unlabeled = scene.shapes.filter((s) => !names.has(s.id)).length;
  const images = live.filter((e) => e.type === 'image').length;
  const looseLabels = loose.filter((c) => c.label).map((c) => `"${c.label}"`);
  const lines = [
    ...section('Components', scene.shapes.filter((s) => names.has(s.id)).map((s) => names.get(s.id)!), CAPS.components),
    ...section('Connections', [...new Set(connections.map((c) => renderConnection(c, names)))], CAPS.connections),
    ...section('Boundaries', boundaries, CAPS.boundaries),
    ...section('Notes on canvas', notes, CAPS.notes),
    ...(loose.length ? [`Unconnected arrows: ${loose.length}${looseLabels.length ? ` (${looseLabels.join(', ')})` : ''}`] : []),
    ...(unlabeled ? [`Unlabeled shapes: ${unlabeled}`] : []),
    ...(images ? [`Images: ${images} (not read)`] : []),
  ];
  const text = lines.join('\n');
  if (!text) return EMPTY_DIAGRAM;
  return text.length > DIAGRAM_TEXT_MAX ? `${text.slice(0, DIAGRAM_TEXT_MAX)}${CUT_NOTICE}` : text;
}
