import type { SavedAudio } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import { deleteSavedAudio, getSavedAudio } from '../speech/index.ts';
import { getStt, saveStt } from '../voice/index.ts';

type Announcement = { text: string; tone: 'success' | 'error' };

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const megabytes = (bytes: number) => (bytes < 100 * 1024 ? 'under 0.1 MB' : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);

/** Keep audio (the speech to text setting), the saved audio count and delete all (D-263). */
function usePrivacy() {
  const [keepAudio, setKeepAudio] = useState<boolean>();
  const [saved, setSaved] = useState<SavedAudio>();
  const [announcement, setAnnouncement] = useState<Announcement>();
  const [busy, setBusy] = useState(false);
  const loadSaved = () => getSavedAudio().then((r) => r.ok && setSaved(r.data));
  useEffect(() => {
    void getStt().then((r) => r.ok && setKeepAudio(r.data.settings.keepAudio));
    void loadSaved();
  }, []);

  async function keep(on: boolean) {
    setKeepAudio(on);
    const result = await saveStt({ keepAudio: on });
    if (!result.ok) {
      setKeepAudio(!on);
      return setAnnouncement({ text: result.error.message, tone: 'error' });
    }
    setKeepAudio(result.data.settings.keepAudio);
    setAnnouncement({ text: on ? 'Saved: the audio of your answers is kept in the session folder.' : 'Saved: audio is deleted after transcription.', tone: 'success' });
  }

  async function deleteAll() {
    const kept = saved?.running ? ` The audio of ${plural(saved.running, 'running session')} is kept.` : '';
    if (!saved || !window.confirm(`Delete all ${plural(saved.recordings, 'saved recording')}? This cannot be undone.${kept}`)) return;
    setBusy(true);
    const result = await deleteSavedAudio();
    setBusy(false);
    if (!result.ok) return setAnnouncement({ text: result.error.message, tone: 'error' });
    const { deleted, sessions, skipped } = result.data;
    const rest = skipped > 0 ? ` ${plural(skipped, 'running session was', 'running sessions were')} skipped; end it and try again.` : '';
    setAnnouncement({ text: `Deleted ${plural(deleted, 'recording')} from ${plural(sessions, 'session')}.${rest}`, tone: 'success' });
    await loadSaved();
  }
  return { keepAudio, saved, announcement, busy, keep: (on: boolean) => void keep(on), deleteAll: () => void deleteAll() };
}

function SavedLine({ saved }: { saved: SavedAudio | undefined }) {
  if (!saved) return <p className="hint">Counting saved audio…</p>;
  if (saved.recordings === 0) return <p>No saved audio.</p>;
  return <p>{`Saved audio: ${plural(saved.recordings, 'recording')} in ${plural(saved.sessions, 'session')} (${megabytes(saved.bytes)})`}</p>;
}

/** Settings › Privacy (wireframe app-settings note 5; specs/017-spoken-voice/contracts/ui.md). */
export function PrivacySection() {
  const privacy = usePrivacy();
  const { saved, announcement } = privacy;
  return (
    <section className="card" aria-labelledby="privacy-title">
      <h2 id="privacy-title" tabIndex={-1}>Privacy</h2>
      <label className="checkbox">
        <input type="checkbox" checked={privacy.keepAudio ?? false} disabled={privacy.keepAudio === undefined} onChange={(e) => privacy.keep(e.target.checked)} />
        Keep the audio of my answers (for replay)
      </label>
      <SavedLine saved={saved} />
      <div className="actions">
        <button type="button" className="button" disabled={privacy.busy || !saved || saved.recordings === 0} onClick={privacy.deleteAll}>Delete all saved audio</button>
      </div>
      <div className="privacy-lists">
        <div>
          <h3 id="privacy-local">Stays on this computer</h3>
          <ul aria-labelledby="privacy-local">
            <li>Your voice recordings and any kept audio</li>
            <li>Speech to text</li>
            <li>The interviewer and coach voices</li>
            <li>Your library files</li>
          </ul>
        </div>
        <div>
          <h3 id="privacy-provider">Goes to the AI provider</h3>
          <ul aria-labelledby="privacy-provider">
            <li>The text of your answers and transcripts</li>
            <li>The role, plan and context you include</li>
            <li>Never audio</li>
          </ul>
        </div>
      </div>
      <p role="status" className={announcement?.tone === 'error' ? 'status status-error' : 'status status-success'}>{announcement?.text ?? ''}</p>
    </section>
  );
}
