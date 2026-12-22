/** Fixture scenes for the diagram serializer tests (only the fields Excalidraw writes that it reads). */

type Element = Record<string, unknown> & { id: string; type: string };

interface ShapeOptions {
  type?: 'rectangle' | 'ellipse' | 'diamond';
  label?: string;
  groupIds?: string[];
  frameId?: string | null;
  isDeleted?: boolean;
}

/** A shape with its bound label text, when given (Excalidraw writes the text right after the shape). */
export function shape(id: string, x: number, y: number, options: ShapeOptions = {}): Element[] {
  const labelId = `${id}-label`;
  const box: Element = {
    id, type: options.type ?? 'rectangle', x, y, width: 160, height: 80, angle: 0, isDeleted: options.isDeleted ?? false,
    groupIds: options.groupIds ?? [], frameId: options.frameId ?? null, boundElements: options.label ? [{ id: labelId, type: 'text' }] : null,
  };
  if (!options.label) return [box];
  return [box, text(labelId, options.label, x + 20, y + 30, { containerId: id, groupIds: options.groupIds, frameId: options.frameId })];
}

export function text(id: string, value: string, x: number, y: number, options: { containerId?: string; groupIds?: string[] | undefined; frameId?: string | null | undefined } = {}): Element {
  return {
    id, type: 'text', x, y, width: value.length * 8, height: 20, angle: 0, isDeleted: false, groupIds: options.groupIds ?? [], frameId: options.frameId ?? null,
    boundElements: null, text: value, originalText: value, containerId: options.containerId ?? null,
  };
}

interface ArrowOptions {
  start?: string | null;
  end?: string | null;
  label?: string;
  type?: 'arrow' | 'line';
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  startArrowhead?: string | null;
  endArrowhead?: string | null;
}

/** An arrow from (x1, y1) to (x2, y2), bound to the given shapes. */
export function arrow(id: string, from: [number, number], to: [number, number], options: ArrowOptions = {}): Element[] {
  const labelId = `${id}-label`;
  const isArrow = (options.type ?? 'arrow') === 'arrow';
  const line: Element = {
    id, type: options.type ?? 'arrow', x: from[0], y: from[1], width: Math.abs(to[0] - from[0]), height: Math.abs(to[1] - from[1]), angle: 0, isDeleted: false, groupIds: [], frameId: null,
    boundElements: options.label ? [{ id: labelId, type: 'text' }] : null, strokeStyle: options.strokeStyle ?? 'solid',
    points: [[0, 0], [to[0] - from[0], to[1] - from[1]]],
    startBinding: options.start ? { elementId: options.start, focus: 0, gap: 4 } : null,
    endBinding: options.end ? { elementId: options.end, focus: 0, gap: 4 } : null,
    startArrowhead: options.startArrowhead === undefined ? null : options.startArrowhead,
    endArrowhead: options.endArrowhead === undefined ? (isArrow ? 'arrow' : null) : options.endArrowhead,
  };
  if (!options.label) return [line];
  return [line, text(labelId, options.label, from[0], from[1] - 20, { containerId: id })];
}

export function frame(id: string, name: string | null, x: number, y: number, width: number, height: number): Element {
  return { id, type: 'frame', x, y, width, height, angle: 0, isDeleted: false, groupIds: [], frameId: null, boundElements: null, name };
}

/** Client → Load balancer → Redirect service → Cache ⇢ KV store, as in docs/architecture.md. */
export function urlShortener(): Element[] {
  return [
    ...shape('client', 0, 200, { label: 'Client' }),
    ...shape('lb', 250, 200, { label: 'Load balancer' }),
    ...shape('redirect', 500, 100, { label: 'Redirect service' }),
    ...shape('cache', 800, 100, { label: 'Cache (Redis)' }),
    ...shape('kv', 800, 350, { label: 'KV store' }),
    ...arrow('a1', [160, 240], [250, 240], { start: 'client', end: 'lb' }),
    ...arrow('a2', [410, 240], [500, 140], { start: 'lb', end: 'redirect' }),
    ...arrow('a3', [660, 140], [800, 140], { start: 'redirect', end: 'cache' }),
    ...arrow('a4', [880, 180], [880, 350], { start: 'cache', end: 'kv', strokeStyle: 'dashed', label: 'on miss' }),
    text('note1', 'p99 < 50 ms', 0, 0),
  ];
}
