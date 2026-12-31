import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStartClock } from './useStartClock.ts';

// The question counts as delivered when it is on screen (026, D-444; 031). A test, or a person,
// can react as soon as the DOM changes, which is before React runs passive effects; the ready time
// must already be taken by then. Rendered outside act so React schedules effects as in the app.

type Clock = ReturnType<typeof useStartClock>;

function Probe({ onClock }: { onClock: (clock: Clock) => void }) {
  const clock = useStartClock(1, true);
  onClock(clock);
  return <p>Question 1</p>;
}

const actEnvironment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
afterEach(() => {
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

describe('useStartClock', () => {
  it('takes the ready time when the question is committed to the screen, not when effects run later', async () => {
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
    let now = 1_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const container = document.createElement('div');
    let clock: Clock | undefined;
    const shown = new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        // The first moment anyone can see the question: from here on, time counts.
        now = 5_000;
        observer.disconnect();
        resolve();
      });
      observer.observe(container, { childList: true, subtree: true });
    });
    const root = createRoot(container);

    root.render(<Probe onClock={(c) => (clock = c)} />);
    await shown;
    await vi.waitFor(() => expect(container.textContent).toBe('Question 1'));
    await new Promise<void>((resolve) => setImmediate(resolve));
    now = 9_000;
    clock!.start();

    expect(clock!.take()).toBe(8_000);
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    act(() => root.unmount());
  });
});
