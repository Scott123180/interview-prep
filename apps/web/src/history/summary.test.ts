import { describe, expect, it } from 'vitest';
import { chat, entry, historyList } from './fixtures.ts';
import { summaryText } from './summary.ts';

const sessions = (n: number) => Array.from({ length: n }, (_, i) => entry({ id: `s${i}` }));
const chats = (n: number) => Array.from({ length: n }, (_, i) => chat({ id: `c${i}` }));

describe('summaryText', () => {
  it('counts sessions and coach chats', () => {
    expect(summaryText(historyList(sessions(4), { chats: chats(2), chatTotal: 2 }), {})).toBe('4 sessions · 2 coach chats');
    expect(summaryText(historyList(sessions(1), { chats: chats(1), chatTotal: 1 }), {})).toBe('1 session · 1 coach chat');
  });

  it('leaves the coach part out when the library has no conversations', () => {
    expect(summaryText(historyList(sessions(4)), {})).toBe('4 sessions');
  });

  it('says how many of each are shown when filtered', () => {
    expect(summaryText(historyList(sessions(3), { total: 4, chats: chats(1), chatTotal: 2 }), { q: 'x' })).toBe('3 of 4 sessions · 1 of 2 coach chats');
  });

  it('leaves out a kind the filters exclude entirely', () => {
    expect(summaryText(historyList(sessions(2), { total: 4, chatTotal: 2 }), { type: 'behavioral' })).toBe('2 of 4 sessions');
    expect(summaryText(historyList([], { total: 4, chats: chats(1), chatTotal: 2 }), { type: 'coach-chats' })).toBe('1 of 2 coach chats');
  });
});
