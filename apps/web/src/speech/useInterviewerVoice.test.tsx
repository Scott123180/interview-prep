import type { TranscriptEntry } from '@interview-prep/shared';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { stubFetch } from '../test/fakeApi.tsx';
import { AudioOutputContext } from './output.ts';
import { fakeOutput } from './testing.tsx';
import { useInterviewerVoice, type InterviewerVoiceInput } from './useInterviewerVoice.ts';

const asked = (text: string, question = 1): TranscriptEntry => ({ speaker: 'interviewer', kind: 'question', question, text });
const answer = (text: string, question = 1): TranscriptEntry => ({ speaker: 'you', kind: 'answer', question, text });

function setup(first: InterviewerVoiceInput, reply: () => { status?: number; body?: unknown } | undefined = () => undefined) {
  const spoken: string[] = [];
  stubFetch((call) => {
    if (call.url !== '/api/tts/speak') return undefined;
    spoken.push((call.body as { text: string }).text);
    return reply() ?? { body: {} };
  });
  const fake = fakeOutput();
  const wrapper = ({ children }: { children: ReactNode }) => <AudioOutputContext.Provider value={fake.output}>{children}</AudioOutputContext.Provider>;
  const hook = renderHook((input: InterviewerVoiceInput) => useInterviewerVoice(input), { initialProps: first, wrapper });
  return { ...hook, spoken, fake };
}

const finish = async (fake: ReturnType<typeof fakeOutput>) => {
  for (let i = 0; i < 10 && fake.playing(); i += 1) {
    act(() => fake.end());
    await new Promise((r) => setTimeout(r, 0));
  }
};

describe('useInterviewerVoice', () => {
  it('does not speak the turns already there when the page opens', async () => {
    const { spoken } = setup({ enabled: true, entries: [asked('Tell me about a time.')], streaming: null });
    await new Promise((r) => setTimeout(r, 10));
    expect(spoken).toEqual([]);
  });

  it('speaks complete sentences while the turn streams and the rest when it ends', async () => {
    const entries = [asked('Hello.'), answer('An answer.')];
    const { rerender, spoken, fake, result } = setup({ enabled: true, entries, streaming: null });
    rerender({ enabled: true, entries, streaming: '' });
    rerender({ enabled: true, entries, streaming: 'Thanks. Now tell me' });
    await waitFor(() => expect(spoken).toEqual(['Thanks.']));
    expect(result.current.speaking).toBe(true);
    rerender({ enabled: true, entries, streaming: 'Thanks. Now tell me about a conflict. What' });
    await waitFor(() => expect(spoken).toEqual(['Thanks.', 'Now tell me about a conflict.']));
    const done = [...entries, asked('Thanks. Now tell me about a conflict. What happened', 2)];
    rerender({ enabled: true, entries: done, streaming: null });
    await waitFor(() => expect(spoken).toEqual(['Thanks.', 'Now tell me about a conflict.', 'What happened']));
    await finish(fake);
    await waitFor(() => expect(result.current.speaking).toBe(false));
  });

  it('speaks a turn that arrives whole (a reply that finished while the page was away)', async () => {
    const { rerender, spoken } = setup({ enabled: true, entries: [asked('Hello.')], streaming: null });
    rerender({ enabled: true, entries: [asked('Hello.'), answer('Hi.'), asked('Next one. Go on.', 2)], streaming: null });
    await waitFor(() => expect(spoken).toEqual(['Next one.', 'Go on.']));
  });

  it('speaks nothing when off, and turning it off stops playback', async () => {
    const entries = [asked('Hello.')];
    const { rerender, spoken, fake } = setup({ enabled: false, entries, streaming: null });
    rerender({ enabled: false, entries, streaming: 'One. Two. ' });
    rerender({ enabled: false, entries: [...entries, asked('One. Two.')], streaming: null });
    await new Promise((r) => setTimeout(r, 10));
    expect(spoken).toEqual([]);
    rerender({ enabled: true, entries: [...entries, asked('One. Two.')], streaming: '' });
    rerender({ enabled: true, entries: [...entries, asked('One. Two.')], streaming: 'Three. ' });
    await waitFor(() => expect(fake.log.plays).toBe(1));
    rerender({ enabled: false, entries: [...entries, asked('One. Two.')], streaming: 'Three. ' });
    expect(fake.log.stops).toBe(1);
  });

  it('holds the words while availability is checked, then speaks them', async () => {
    const { rerender, spoken } = setup({ enabled: false, pending: true, entries: [], streaming: null });
    rerender({ enabled: false, pending: true, entries: [], streaming: 'Hello. Tell me' });
    await new Promise((r) => setTimeout(r, 10));
    expect(spoken).toEqual([]);
    rerender({ enabled: true, pending: false, entries: [], streaming: 'Hello. Tell me' });
    await waitFor(() => expect(spoken).toEqual(['Hello.']));
  });

  it('speaks a whole turn that finished while availability was checked', async () => {
    const { rerender, spoken } = setup({ enabled: false, pending: true, entries: [], streaming: null });
    rerender({ enabled: false, pending: true, entries: [], streaming: 'Hello. Tell me about it.' });
    rerender({ enabled: false, pending: true, entries: [asked('Hello. Tell me about it.')], streaming: null });
    rerender({ enabled: true, pending: false, entries: [asked('Hello. Tell me about it.')], streaming: null });
    await waitFor(() => expect(spoken).toEqual(['Hello.', 'Tell me about it.']));
  });

  it('replays the last interviewer turn', async () => {
    const entries = [asked('Hello.'), answer('Hi.'), asked('First part.', 2), { ...asked('Second part.', 2), kind: 'follow-up' as const }];
    const { result, spoken } = setup({ enabled: true, entries, streaming: null });
    act(() => result.current.replay());
    await waitFor(() => expect(spoken).toEqual(['First part.', 'Second part.']));
  });

  it('reports a failure with its message', async () => {
    const { result, rerender } = setup({ enabled: true, entries: [], streaming: null }, () => ({ status: 503, body: { error: { code: 'tts_failed', message: 'No English voice is installed.' } } }));
    rerender({ enabled: true, entries: [], streaming: 'Hello there. ' });
    await waitFor(() => expect(result.current.error).toBe('No English voice is installed.'));
    expect(result.current.speaking).toBe(false);
  });
});
