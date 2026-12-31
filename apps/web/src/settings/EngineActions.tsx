import { useId } from 'react';

type Engine = 'speech' | 'voices';

const RESTART: Record<Engine, { label: string; hint: string }> = {
  speech: { label: 'Restart speech to text', hint: 'Stops the local speech engine and starts it again. Use it if speech to text stopped answering.' },
  voices: { label: 'Restart voices', hint: 'Stops the local voice engine and starts it again. Use it if voices stopped playing.' },
};

/**
 * The engine's own action, shown only when it helps (025, D-435): Check again after running the
 * setup command, or a named restart when the engine failed. Both re-probe and restart the sidecar.
 */
export function EngineActions({ engine, state, onRestart }: { engine: Engine; state: string; onRestart: () => void }) {
  const hintId = useId();
  if (state === 'not_installed') return <div className="actions"><button type="button" className="button" onClick={onRestart}>Check again</button></div>;
  if (state !== 'failed') return null;
  const { label, hint } = RESTART[engine];
  return (
    <div className="engine-actions">
      <div className="actions"><button type="button" className="button" aria-describedby={hintId} onClick={onRestart}>{label}</button></div>
      <p id={hintId} className="hint">{hint}</p>
    </div>
  );
}
