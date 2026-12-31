import { describe, expect, it } from 'vitest';
import { chat, entry, historyList } from './fixtures.ts';
import { recordsOf } from './records.ts';

describe('recordsOf', () => {
  it('merges sessions and coach chats newest first, ties by id', () => {
    const list = historyList(
      [entry({ id: 's-old', startedAt: '2026-12-01T10:00:00.000Z' }), entry({ id: 's-new', startedAt: '2026-12-09T10:00:00.000Z' })],
      { chats: [chat({ id: 'c-mid', startedAt: '2026-12-05T10:00:00.000Z' }), chat({ id: 'c-tie', startedAt: '2026-12-09T10:00:00.000Z' })] },
    );
    expect(recordsOf(list).map((r) => [r.kind, r.id])).toEqual([['session', 's-new'], ['chat', 'c-tie'], ['chat', 'c-mid'], ['session', 's-old']]);
  });

  it('carries each record’s plan week', () => {
    const list = historyList([entry({ planWeek: 2 })], { chats: [chat({ planWeek: 1 })] });
    expect(recordsOf(list).map((r) => r.planWeek)).toEqual([1, 2]);
  });
});
