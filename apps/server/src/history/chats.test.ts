import { describe, expect, it } from 'vitest';
import { readConversationText } from '../coach/index.ts';
import { chatSearchText, toChatEntry } from './chats.ts';
import { NO_PLAN } from './planContext.ts';
import { chatMd } from './testing.ts';

const recordOf = (text: string) => {
  const read = readConversationText(text, '/lib/coach/x.md');
  if (!read.ok) throw new Error(read.issue.message);
  return read.record;
};

describe('toChatEntry', () => {
  it('maps the title, mode name, start, message count and applied plan changes in file order', () => {
    const record = recordOf(chatMd({
      created: '2026-12-22T09:00:00.000Z',
      proposals: [
        { summary: 'Move the design mock', state: 'applied' },
        { summary: 'Drop the blog', state: 'dismissed' },
        { summary: 'A lighter week', state: 'applied' },
        { summary: 'Add a drill', state: 'pending' },
      ],
    }));
    expect(toChatEntry('2026-12-22-check-in', record, NO_PLAN)).toEqual({
      id: '2026-12-22-check-in', title: 'Next week is Christmas', mode: 'check-in', modeName: 'Weekly check-in', startedAt: '2026-12-22T09:00:00.000Z',
      messageCount: 2, planChanges: ['Move the design mock', 'A lighter week'], planWeek: null, match: null,
    });
  });

  it('counts no messages for a conversation without any', () => {
    expect(toChatEntry('x', recordOf(chatMd({ messages: [] })), NO_PLAN).messageCount).toBe(0);
  });
});

describe('chatSearchText', () => {
  it('is the title, then each message on its own line', () => {
    expect(chatSearchText(recordOf(chatMd({ title: 'T', messages: [{ who: 'You', text: 'one' }, { who: 'Coach', text: 'two' }] })))).toBe('T\none\ntwo');
  });
});
