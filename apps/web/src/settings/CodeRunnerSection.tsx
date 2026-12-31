import { type CodingImageView, LANGUAGE_NAMES, type RuntimesView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import type { RequestError } from '../api/request.ts';
import { checkRuntimes, getRuntimes, setUpLanguages } from '../coding/api.ts';

const POLL_MS = 1000;
type Announcement = { text: string; tone: 'success' | 'error' };
type Result = { ok: true; data: RuntimesView } | { ok: false; error: RequestError };

/** "about 480 MB" or "about 1.3 GB". */
export const aboutSize = (mb: number) => (mb >= 1000 ? `about ${(mb / 1000).toFixed(1)} GB` : `about ${mb} MB`);
const STATE_TEXT: Record<CodingImageView['state'], string> = { ready: 'Set up', missing: 'Not set up', setting_up: 'Setting up…', failed: 'Failed' };

/** The view, polled each second while a setup runs; the end of a setup is announced (033). */
function useCodeRunner() {
  const [view, setView] = useState<RuntimesView>();
  const [loadError, setLoadError] = useState<string>();
  const [announcement, setAnnouncement] = useState<Announcement>();
  useEffect(() => {
    void getRuntimes().then((r) => (r.ok ? setView(r.data) : setLoadError(r.error.message)));
  }, []);
  // A failed poll is tried again, so a passing network hiccup does not leave the setup looking stuck.
  const [retries, setRetries] = useState(0);
  useEffect(() => {
    if (!view?.setup.running) return;
    const timer = setTimeout(() => void getRuntimes().then((r) => {
      if (!r.ok) return setRetries((n) => n + 1);
      if (!r.data.setup.running) setAnnouncement(r.data.setup.error ? { text: r.data.setup.error, tone: 'error' } : { text: 'Every language is set up.', tone: 'success' });
      setView(r.data);
    }), POLL_MS);
    return () => clearTimeout(timer);
  }, [view, retries]);
  async function apply(run: () => Promise<Result>, done: (v: RuntimesView) => Announcement | undefined) {
    const result = await run();
    if (!result.ok) return setAnnouncement({ text: result.error.message, tone: 'error' });
    setView(result.data);
    setAnnouncement(done(result.data));
  }
  return {
    view, loadError, announcement,
    check: () => void apply(checkRuntimes, (v) => ({ text: `Checked: ${v.runtime.message}`, tone: v.runtime.ready ? 'success' : 'error' })),
    setUp: () => void apply(setUpLanguages, () => undefined),
  };
}

function RuntimeLine({ runtime }: { runtime: RuntimesView['runtime'] }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="speech-status">
      <p><strong>Container tool:</strong> <span className={runtime.ready ? 'status-success' : 'status-error'}>{runtime.message}</span></p>
      {runtime.command && (
        <p className="speech-command">
          <code>{runtime.command}</code>{' '}
          <button type="button" className="button" onClick={() => void navigator.clipboard?.writeText(runtime.command!).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy'}</button>
        </p>
      )}
    </div>
  );
}

function ImageTable({ images }: { images: CodingImageView[] }) {
  return (
    <div className="table-wrap"><table className="question-table code-runner-images">
      <caption className="visually-hidden">Languages and their images</caption>
      <thead><tr><th scope="col">Languages</th><th scope="col">Image</th><th scope="col">Size</th><th scope="col">Status</th></tr></thead>
      <tbody>
        {images.map((i) => (
          <tr key={i.id}>
            <th scope="row">{i.languages.map((l) => LANGUAGE_NAMES[l]).join(', ')}</th>
            <td>{i.label}</td>
            <td>{aboutSize(i.sizeMb)}</td>
            <td className={i.state === 'ready' ? 'status-success' : i.state === 'failed' ? 'status-error' : undefined}>{STATE_TEXT[i.state]}{i.message ? `: ${i.message}` : ''}</td>
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

function SetupProgress({ setup }: { setup: RuntimesView['setup'] }) {
  const text = `${setup.done} of ${setup.total} images set up${setup.current ? ` · now ${setup.current}` : ''}`;
  return (
    <div className="download-progress">
      <progress aria-label="Language setup" value={setup.done} max={Math.max(setup.total, 1)} aria-valuetext={text} />
      <span className="hint">{text}</span>
    </div>
  );
}

function Actions({ view, check, setUp }: { view: RuntimesView; check: () => void; setUp: () => void }) {
  const missing = view.images.filter((i) => i.state !== 'ready');
  const size = missing.reduce((sum, i) => sum + i.sizeMb, 0);
  return (
    <div className="actions">
      {missing.length > 0 && view.runtime.ready && (
        <button type="button" className="button-primary" disabled={view.setup.running} onClick={setUp}>{`Set up languages (${aboutSize(size)})`}</button>
      )}
      <button type="button" className="button" disabled={view.setup.running} onClick={check}>Check again</button>
    </div>
  );
}

/** Settings › Code runner (033 FR-015/FR-016): the container tool, each language's image, setup with progress. */
export function CodeRunnerSection() {
  const { view, loadError, announcement, check, setUp } = useCodeRunner();
  return (
    <section className="card" aria-labelledby="code-runner-title">
      <h2 id="code-runner-title" tabIndex={-1}>Code runner</h2>
      <p className="hint">Coding problems run in a container on this computer: no network, limited memory and time, and nothing kept after the run. Each language needs its image once.</p>
      {loadError && <p role="alert" className="status status-error">{loadError}</p>}
      {!view && !loadError && <p className="hint">Checking…</p>}
      {view && (
        <>
          <RuntimeLine runtime={view.runtime} />
          <ImageTable images={view.images} />
          {view.setup.running && <SetupProgress setup={view.setup} />}
          <Actions view={view} check={check} setUp={setUp} />
          <p className="hint">Or run <code>npm run coding:images</code> in the app folder.</p>
        </>
      )}
      <p role="status" className={announcement?.tone === 'error' ? 'status status-error' : 'status status-success'}>{announcement?.text ?? ''}</p>
    </section>
  );
}
