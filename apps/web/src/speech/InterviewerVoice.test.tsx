import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { TtsAvailability } from './availability.ts';
import { InterviewerVoice, type InterviewerVoiceProps } from './InterviewerVoice.tsx';

const tts: TtsAvailability = { available: true, reason: undefined, coach: true, view: undefined, reload: () => {} };
const voice = { speaking: false, blocked: false, error: undefined, replay: vi.fn(), stop: vi.fn() } as unknown as InterviewerVoiceProps['voice'];

function props(over: Partial<InterviewerVoiceProps> = {}): InterviewerVoiceProps {
  return { tts, enabled: false, onToggle: vi.fn(), voice, hidden: false, onHide: vi.fn(), recording: false, hasTurn: true, ...over };
}

describe('InterviewerVoice', () => {
  it('says the voice is off in the full panel', () => {
    render(<InterviewerVoice {...props()} />);
    expect(screen.getByRole('checkbox', { name: "Speak the interviewer's turns" })).not.toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('The interviewer voice is off.');
  });

  it('fits the coding dock in one short row: Voice, Replay, Hide text, and no "voice is off" line (036 gate)', async () => {
    const onHide = vi.fn();
    render(<InterviewerVoice {...props({ compact: true, onHide })} />);
    expect(screen.getByRole('checkbox', { name: 'Voice' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Replay' })).toBeEnabled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole('button', { name: 'Hide text' }));
    expect(onHide).toHaveBeenCalledWith(true);
  });

  it('still shows why voices cannot be used in the compact row', () => {
    render(<MemoryRouter><InterviewerVoice {...props({ compact: true, tts: { ...tts, available: false, reason: 'No voice is set up.' } })} /></MemoryRouter>);
    expect(screen.getByRole('status')).toHaveTextContent('No voice is set up.');
  });
});
