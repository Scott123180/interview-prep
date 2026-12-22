import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { stubFetch } from '../test/fakeApi.tsx';
import { noVoiceView, ttsView } from './fixtures.ts';
import { AudioOutputContext } from './output.ts';
import { SpeakButton, useReadAloud } from './SpeakButton.tsx';
import { fakeOutput } from './testing.tsx';

function Replies() {
  const reader = useReadAloud();
  return (
    <>
      <SpeakButton id="a" text="First reply. Two sentences." reader={reader} />
      <SpeakButton id="b" text="Second reply." reader={reader} />
    </>
  );
}

function setup(view = ttsView()) {
  const spoken: Array<{ text: string; role: string }> = [];
  stubFetch((call) => {
    if (call.url === '/api/settings/tts') return { body: view };
    if (call.url === '/api/tts/speak') return (spoken.push(call.body as { text: string; role: string }), { body: {} });
    return undefined;
  });
  const output = fakeOutput();
  render(<AudioOutputContext.Provider value={output.output}><Replies /></AudioOutputContext.Provider>);
  return { spoken, output, user: userEvent.setup() };
}

describe('SpeakButton', () => {
  it('reads a reply aloud in the coach voice and stops', async () => {
    const { spoken, output, user } = setup();
    const [first] = await screen.findAllByRole('button', { name: 'Read this reply aloud' });
    await user.click(first!);
    await waitFor(() => expect(spoken).toEqual([{ text: 'First reply.', role: 'coach' }, { text: 'Two sentences.', role: 'coach' }]));
    await user.click(await screen.findByRole('button', { name: 'Stop reading' }));
    expect(output.playing()).toBe(false);
    expect(screen.getAllByRole('button', { name: 'Read this reply aloud' })).toHaveLength(2);
  });

  it('a second reply replaces the first', async () => {
    const { spoken, output, user } = setup();
    const buttons = await screen.findAllByRole('button', { name: 'Read this reply aloud' });
    await user.click(buttons[0]!);
    await waitFor(() => expect(output.playing()).toBe(true));
    await user.click(screen.getAllByRole('button', { name: 'Read this reply aloud' })[0]!);
    await waitFor(() => expect(spoken.at(-1)).toEqual({ text: 'Second reply.', role: 'coach' }));
    expect(screen.getAllByRole('button', { name: 'Stop reading' })).toHaveLength(1);
    act(() => output.end());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Stop reading' })).toBeNull());
  });

  it('is hidden when voices are unavailable', async () => {
    setup(noVoiceView());
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole('button', { name: 'Read this reply aloud' })).toBeNull();
  });
});
