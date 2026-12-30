import type { CoachFrontMatter, CoachMessage } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { conversationId, readConversationText, renderConversation, titleOf } from './conversationFile.ts';

const front: CoachFrontMatter = {
  mode: 'ask', title: 'How should I split my time?', created: '2026-12-22T10:00:00.000Z', updated: '2026-12-22T10:01:00.000Z',
  sources: { plan: true, roles: null, sessions: false, inbox: false, stories: false }, ai: { provider: 'fake', model: 'claude-opus-5-5', effort: 'medium' },
  proposals: [{ id: 'c1', message: 1, summary: 'Drop the blog', changes: [{ op: 'drop', item: 'i4' }], state: 'pending' }],
};
const messages: CoachMessage[] = [
  { who: 'you', at: '2026-12-22T10:00:00.000Z', text: 'How should I split my time?\n\n# not a heading\n## nor this', stopped: false },
  { who: 'coach', at: '2026-12-22T10:00:30.000Z', text: 'Focus on design.\n\\# keep the backslash', stopped: false },
  { who: 'coach', at: '2026-12-22T10:01:00.000Z', text: 'Half a', stopped: true },
];

describe('conversation file (D-229)', () => {
  it('renders readable Markdown and reads it back unchanged', () => {
    const text = renderConversation({ front, messages });
    expect(text).toContain('# How should I split my time?\n\n## You · 2026-12-22T10:00:00.000Z\n\nHow should I split my time?\n\n\\# not a heading\n\\## nor this');
    expect(text).toContain('## Coach · 2026-12-22T10:01:00.000Z · stopped\n\nHalf a');
    const read = readConversationText(text, '/lib/coach/x.md');
    expect(read).toEqual({ ok: true, record: { front: expect.objectContaining({ mode: 'ask', sources: front.sources, proposals: front.proposals }), messages } });
  });

  it('names the file and field of a bad front matter or body', () => {
    const bad = renderConversation({ front, messages }).replace('mode: ask', 'mode: negotiate');
    expect(readConversationText(bad, '/lib/coach/x.md')).toEqual({ ok: false, issue: { file: '/lib/coach/x.md', field: 'mode', message: expect.any(String) } });
    expect(readConversationText('no front matter', '/f.md')).toMatchObject({ ok: false, issue: { field: '(file)' } });
    const body = renderConversation({ front, messages }).replace('## You · 2026-12-22T10:00:00.000Z', '## You · yesterday');
    expect(readConversationText(body, '/f.md')).toMatchObject({ ok: false, issue: { field: 'body' } });
  });

  it('refuses a proposal pointing past the messages', () => {
    const text = renderConversation({ front: { ...front, proposals: [{ ...front.proposals[0]!, message: 9 }] }, messages });
    expect(readConversationText(text, '/f.md')).toMatchObject({ ok: false, issue: { field: 'proposals.0.message' } });
  });
});

describe('ids and titles', () => {
  it('makes the id from the day, mode and first six words, and avoids a clash', () => {
    expect(conversationId('2026-12-22', 'check-in', 'How should I split my time this week? Thanks', new Set())).toBe('2026-12-22-check-in-how-should-i-split-my-time');
    expect(conversationId('2026-12-22', 'ask', 'Hi!', new Set(['2026-12-22-ask-hi', '2026-12-22-ask-hi-2']))).toBe('2026-12-22-ask-hi-3');
    expect(conversationId('2026-12-22', 'ask', '¿¿??', new Set())).toBe('2026-12-22-ask-chat');
    expect(conversationId('2026-12-22', 'ask', 'a'.repeat(60), new Set())).toBe(`2026-12-22-ask-${'a'.repeat(40)}`);
  });

  it('titles a conversation by its first line, cut at 80 characters', () => {
    expect(titleOf('First line\nsecond')).toBe('First line');
    expect(titleOf('x'.repeat(100))).toBe(`${'x'.repeat(79)}…`);
  });
});
