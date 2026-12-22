import type { RoleSummary } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { readChangeLog } from './changeLog.ts';
import { makeItem } from './testing.ts';
import { buildView } from './view.ts';

const AI = { provider: 'fake' as const, model: 'claude-opus-5-5', effort: 'low' as const };
const ROLE: RoleSummary = { slug: 'larkspur', company: 'Larkspur Systems', title: 'EM', track: 'em', stage: 'applied', levelName: null, level: null, pending: false, next: null, lesson: null, archived: false };
const line = (id: string, item: string) => JSON.stringify({ id, at: '2026-12-21T10:00:00.000Z', item, suggestion: 's1', role: 'larkspur', type: 'stage', summary: `Change ${id}`, before: 'applied', after: 'screening' });

describe('buildView', () => {
  it('orders items newest first and names each change by its item and role', () => {
    const older = makeItem({ id: 'a', title: 'Older', received: '2026-12-20T10:00:00.000Z' });
    const newer = makeItem({ id: 'b', title: 'Newer', received: '2026-12-21T10:00:00.000Z' });
    const log = readChangeLog([line('c1', 'a'), line('c2', 'gone'), JSON.stringify({ id: 'c3', at: '2026-12-21T11:00:00.000Z', undo: 'c1' })].join('\n'), 'changes.jsonl');
    const view = buildView({ libraryDir: '/lib', folder: '/lib/inbox', items: [older, newer], issues: [], log, roles: [ROLE], extraction: AI });
    expect(view.items.map((i) => i.id)).toEqual(['b', 'a']);
    expect(view.changes).toEqual([
      expect.objectContaining({ id: 'c2', itemTitle: null, roleName: 'Larkspur Systems · EM', undoneAt: null }),
      expect.objectContaining({ id: 'c1', itemTitle: 'Older', undoneAt: '2026-12-21T11:00:00.000Z' }),
    ]);
    expect(view.roles).toEqual([{ slug: 'larkspur', company: 'Larkspur Systems', title: 'EM', stage: 'applied', archived: false }]);
    expect(view).toMatchObject({ library: true, folder: '/lib/inbox', extraction: AI });
  });

  it('keeps only the last 20 changes', () => {
    const log = readChangeLog(Array.from({ length: 25 }, (_, i) => line(`c${i + 1}`, 'a')).join('\n'), 'f');
    const view = buildView({ libraryDir: undefined, folder: undefined, items: [], issues: [], log, roles: [], extraction: AI });
    expect(view.changes).toHaveLength(20);
    expect(view.changes[0]!.id).toBe('c25');
    expect(view).toMatchObject({ library: false, folder: null });
  });
});
