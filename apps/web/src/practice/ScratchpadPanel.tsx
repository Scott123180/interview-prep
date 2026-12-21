import { useEffect, useRef, useState } from 'react';
import { saveScratchpad } from './api.ts';

const SAVE_DELAY_MS = 800;

/** Saves the latest text about a second after the last change, and once more when the screen closes. */
function useDebouncedSave(id: string) {
  const [status, setStatus] = useState('');
  const pending = useRef<string | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // One save at a time, in order: a slow earlier save must never land after a later one.
  const queue = useRef<Promise<void>>(Promise.resolve());
  function save() {
    clearTimeout(timer.current);
    const value = pending.current;
    if (value === undefined) return queue.current;
    pending.current = undefined;
    queue.current = queue.current.then(async () => {
      const result = await saveScratchpad(id, value);
      setStatus(result.ok ? 'Saved' : result.error.message);
    });
    return queue.current;
  }
  useEffect(() => () => void save(), []); // eslint-disable-line react-hooks/exhaustive-deps -- flush once on close
  function schedule(value: string) {
    setStatus('');
    pending.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), SAVE_DELAY_MS);
  }
  return { status, schedule };
}

/** Private notes, saved about a second after typing stops and when the screen closes (FR-019). */
export function ScratchpadPanel({ id, initial }: { id: string; initial: string }) {
  const [text, setText] = useState(initial);
  const { status, schedule } = useDebouncedSave(id);
  return (
    <section className="card" aria-labelledby="scratchpad-title">
      <h2 id="scratchpad-title">Scratchpad</h2>
      <label htmlFor="scratchpad" className="visually-hidden">Scratchpad</label>
      <textarea id="scratchpad" className="input textarea" rows={6} value={text} aria-describedby="scratchpad-help" onChange={(e) => { setText(e.target.value); schedule(e.target.value); }} />
      <p id="scratchpad-help" className="hint">Private notes, saved with the session and never sent to the interviewer.</p>
      <p role="status" className="hint">{status}</p>
    </section>
  );
}
