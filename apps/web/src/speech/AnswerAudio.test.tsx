import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnswerAudio } from './AnswerAudio.tsx';

describe('AnswerAudio', () => {
  it('plays the kept recording from the session folder, loading it only when asked', () => {
    render(<AnswerAudio sessionId="2026-12-09-behavioral-hiring-manager" file="answer-2.webm" />);
    const figure = screen.getByRole('figure', { name: 'Your answer, recorded' });
    const audio = figure.querySelector('audio')!;
    expect(audio).toHaveAttribute('src', '/api/sessions/2026-12-09-behavioral-hiring-manager/audio/answer-2.webm');
    expect(audio).toHaveAttribute('preload', 'none');
    expect(audio).toHaveAttribute('controls');
    expect(audio).toHaveAccessibleName('Your recorded answer 2');
  });

  it('says when the recording is no longer there', () => {
    render(<AnswerAudio sessionId="s-1" file="answer-1.wav" />);
    fireEvent.error(screen.getByRole('figure').querySelector('audio')!);
    expect(screen.getByText('This recording is no longer in the session folder.')).toBeInTheDocument();
  });
});
