import { describe, expect, it } from 'vitest';
import { blockedReason, defaultMessageMode, withTranscript } from './messageMode.ts';

const open = { library: true, needs: null, loading: false, subjectMissing: false, replying: false } as const;

describe('defaultMessageMode', () => {
  it('is push to talk when speech to text is ready and nothing is prefilled', () => {
    expect(defaultMessageMode(true, false)).toBe('push-to-talk');
  });

  it('is typing when a suggested first message is prefilled, so it stays visible', () => {
    expect(defaultMessageMode(true, true)).toBe('typing');
  });

  it('is typing while speech to text is checked or unavailable', () => {
    expect(defaultMessageMode(undefined, false)).toBe('typing');
    expect(defaultMessageMode(false, false)).toBe('typing');
  });
});

describe('blockedReason', () => {
  it('is undefined when the coach can take a message', () => {
    expect(blockedReason(open)).toBeUndefined();
  });

  it('names the first thing in the way, library folder first', () => {
    expect(blockedReason({ ...open, library: false, replying: true })).toBe('Choose a library folder in Settings first.');
    expect(blockedReason({ ...open, needs: 'session' })).toBe('Pick a session to debrief first.');
    expect(blockedReason({ ...open, needs: 'question' })).toBe('Open a question to prep first.');
    expect(blockedReason({ ...open, loading: true })).toBe('Loading the conversation…');
    expect(blockedReason({ ...open, subjectMissing: true })).toBe("This conversation's subject was deleted.");
    expect(blockedReason({ ...open, replying: true })).toBe('The coach is replying…');
  });
});

describe('withTranscript', () => {
  it('uses the transcript when there is no draft', () => {
    expect(withTranscript('', 'Plan my week.')).toBe('Plan my week.');
  });

  it('adds the transcript after a draft, separated by a space', () => {
    expect(withTranscript('Hi coach.', ' Plan my week. ')).toBe('Hi coach. Plan my week.');
  });

  it('keeps the draft for a blank transcript', () => {
    expect(withTranscript('Hi coach.', '  ')).toBe('Hi coach.');
  });
});
