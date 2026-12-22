import { type RoleVoiceSetting, type SpeechRole, TTS_SPEED_MAX, TTS_SPEED_MIN, type TtsSettingsPatch, type TtsStatus, type TtsView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import type { RequestError } from '../api/request.ts';
import { downloadVoice, getTts, restartTts, saveTts, useSpeech } from '../speech/index.ts';

type Announcement = { text: string; tone: 'success' | 'error' | 'neutral' };
type Result = { ok: true; data: TtsView } | { ok: false; error: RequestError };

const BUSY_STATES = new Set<TtsStatus['state']>(['starting', 'downloading']);
const POLL_MS = 1000;
export const VOICES_PRIVACY = 'Voices are made on this computer. The text spoken and the audio never leave it.';
const SAMPLES: Record<SpeechRole, string> = {
  interviewer: 'Tell me about a time you had to deliver difficult news to your team.',
  coach: 'Good answer. Next time, lead with the result, then explain how you got there.',
};
const ROLE_NAMES: Record<SpeechRole, string> = { interviewer: 'Interviewer', coach: 'Coach' };

/** Load the view, poll while starting or downloading, and apply saves and actions. */
function useVoiceSettings() {
  const [view, setView] = useState<TtsView>();
  const [loadError, setLoadError] = useState<string>();
  const [announcement, setAnnouncement] = useState<Announcement>();
  useEffect(() => {
    let active = true;
    void getTts().then((result) => {
      if (!active) return;
      if (result.ok) setView(result.data);
      else setLoadError(result.error.message);
    });
    return () => {
      active = false;
    };
  }, []);
  const busy = view !== undefined && BUSY_STATES.has(view.status.state);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => void getTts().then((result) => result.ok && setView(result.data)), POLL_MS);
    return () => clearTimeout(timer);
  }, [busy, view]);

  async function apply(run: () => Promise<Result>, done: (view: TtsView) => string) {
    const result = await run();
    if (!result.ok) return setAnnouncement({ text: result.error.message, tone: 'error' });
    setView(result.data);
    setAnnouncement({ text: done(result.data), tone: 'success' });
  }
  return {
    view,
    loadError,
    announcement,
    setAnnouncement,
    save: (patch: TtsSettingsPatch, what: string) => apply(() => saveTts(patch), () => `Saved: ${what}.`),
    restart: () => apply(restartTts, (v) => `Restarted. ${v.status.message}`),
    download: (voice: string) => apply(() => downloadVoice(voice), (v) => v.status.message),
  };
}

function StatusLine({ status }: { status: TtsStatus }) {
  const [copied, setCopied] = useState(false);
  const tone = status.state === 'failed' || status.state === 'not_installed' || status.state === 'no_voice' ? 'status-error' : status.state === 'ready' ? 'status-success' : '';
  return (
    <div className="speech-status">
      <p><strong>Status:</strong> <span className={tone}>{status.message}</span></p>
      {status.command && (
        <p className="speech-command">
          <code>{status.command}</code>{' '}
          <button type="button" className="button" onClick={() => void navigator.clipboard?.writeText(status.command!).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy'}</button>
        </p>
      )}
    </div>
  );
}

/** Download voice: the offered English voices not installed yet, one at a time, only on press (D-262). */
function DownloadVoice({ view, onDownload }: { view: TtsView; onDownload: (voice: string) => void }) {
  const missing = view.offered.filter((v) => !v.installed);
  const [choice, setChoice] = useState(missing[0]?.id ?? '');
  const picked = missing.find((v) => v.id === choice) ?? missing[0];
  if (!picked) return null;
  const downloading = view.status.state === 'downloading';
  return (
    <div className="speech-selects">
      <div className="field">
        <label htmlFor="voice-download">Voice to download</label>
        <select id="voice-download" className="input select" value={picked.id} onChange={(e) => setChoice(e.target.value)}>
          {missing.map((v) => <option key={v.id} value={v.id}>{`${v.label} · about ${v.sizeMb} MB`}</option>)}
        </select>
        <p className="hint">Downloaded from the Piper voices collection into <code>{view.settings.voicesDir}</code>.</p>
      </div>
      <div className="actions">
        <button type="button" className={view.voices.some((v) => v.english) ? 'button' : 'button-primary'} disabled={downloading} onClick={() => onDownload(picked.id)}>{`Download voice (about ${picked.sizeMb} MB)`}</button>
      </div>
    </div>
  );
}

function RoleSelect({ role, view, onSave }: { role: SpeechRole; view: TtsView; onSave: (patch: TtsSettingsPatch, what: string) => void }) {
  const key = role === 'interviewer' ? 'interviewerVoice' : 'coachVoice';
  const value: RoleVoiceSetting = view.settings[key];
  const resolved = view.status.roles[role];
  const labelOf = (id: string) => view.voices.find((v) => v.id === id)?.label ?? id;
  const gone = value !== 'auto' && !view.voices.some((v) => v.id === value);
  const id = `voice-${role}`;
  return (
    <div className="field">
      <label htmlFor={id}>{`${ROLE_NAMES[role]} voice`}</label>
      <select id={id} className="input select" value={value} aria-describedby={resolved.problem ? `${id}-problem` : undefined}
        onChange={(e) => onSave({ [key]: e.target.value }, `${role} voice ${e.target.value === 'auto' ? 'automatic' : labelOf(e.target.value)}`)}>
        <option value="auto">{`Automatic (${resolved.voice && value === 'auto' ? labelOf(resolved.voice) : 'none installed'})`}</option>
        {view.voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        {gone && <option value={value}>{`${value} (not installed)`}</option>}
      </select>
      {resolved.problem && <p id={`${id}-problem`} className="hint status-error">{resolved.problem}</p>}
    </div>
  );
}

const SPEED_SAVE_MS = 250;

/** The slider shows the value at once and saves once it settles, not on every step of a drag. */
function SpeedSlider({ value, onSave }: { value: number; onSave: (patch: TtsSettingsPatch, what: string) => void }) {
  // The moved value, and the saved value it was moved from: a new saved value replaces the draft.
  const [draft, setDraft] = useState<{ speed: number; from: number }>();
  const current = draft && draft.from === value ? draft.speed : value;
  useEffect(() => {
    if (!draft || draft.from !== value || draft.speed === value) return;
    const timer = setTimeout(() => onSave({ speed: draft.speed }, `speech speed ${draft.speed.toFixed(1)}×`), SPEED_SAVE_MS);
    return () => clearTimeout(timer);
  }, [draft, value, onSave]);
  const shown = `${current.toFixed(1)}×`;
  return (
    <div className="field">
      <label htmlFor="voice-speed">Speech speed</label>
      <div className="voice-speed">
        <input id="voice-speed" type="range" min={TTS_SPEED_MIN} max={TTS_SPEED_MAX} step={0.1} value={current} aria-valuetext={shown}
          onChange={(e) => setDraft({ speed: Math.round(Number(e.target.value) * 10) / 10, from: value })} />
        <span aria-hidden="true">{shown}</span>
      </div>
    </div>
  );
}

function TestButtons({ view, announce }: { view: TtsView; announce: (a: Announcement) => void }) {
  const speech = useSpeech();
  const { error } = speech.state;
  useEffect(() => {
    if (error) announce({ text: `Couldn't speak: ${error}`, tone: 'error' });
  }, [error, announce]);
  return (
    <>
      {(['interviewer', 'coach'] as const).map((role) => (
        <button key={role} type="button" className="button" disabled={view.status.roles[role].voice === null} onClick={() => speech.speak([SAMPLES[role]], role)}>{`Test ${role} voice`}</button>
      ))}
    </>
  );
}

function VoiceFiles({ view }: { view: TtsView }) {
  return (
    <>
      {view.configErrors.map((e) => (
        <p key={`${e.file}:${e.field}`} className="notice-warning"><code>{e.file}</code> has a problem in "{e.field}": {e.message} The default is used until it is fixed.</p>
      ))}
      <p className="hint">Voice settings are stored in <code>{view.personalFile}</code>; the defaults are in <code>config/tts.yaml</code>.</p>
    </>
  );
}

/** Settings › Voices (wireframe app-settings note 3; specs/017-spoken-voice/contracts/ui.md). */
export function VoicesSection() {
  const voices = useVoiceSettings();
  const { view, announcement } = voices;
  const save = (patch: TtsSettingsPatch, what: string) => void voices.save(patch, what);
  const statusText = announcement?.text ?? (view ? '' : (voices.loadError ?? 'Checking voices…'));
  const tone = announcement?.tone ?? (voices.loadError ? 'error' : 'neutral');
  return (
    <section className="card" aria-labelledby="voices-title">
      <h2 id="voices-title" tabIndex={-1}>Voices</h2>
      {view?.testMode && <p className="notice-warning">Test mode: voices use the fake provider.</p>}
      {view && <StatusLine status={view.status} />}
      {view && <DownloadVoice view={view} onDownload={(voice) => void voices.download(voice)} />}
      {view && (
        <div className="speech-form">
          <div className="speech-selects">
            <RoleSelect role="interviewer" view={view} onSave={save} />
            <RoleSelect role="coach" view={view} onSave={save} />
          </div>
          <SpeedSlider value={view.settings.speed} onSave={save} />
          <div className="actions">
            <TestButtons view={view} announce={voices.setAnnouncement} />
            <button type="button" className="button" onClick={() => void voices.restart()}>Restart</button>
          </div>
        </div>
      )}
      <p className="hint">{VOICES_PRIVACY}</p>
      <p role="status" className={tone === 'error' ? 'status status-error' : tone === 'success' ? 'status status-success' : 'status'}>{statusText}</p>
      {view && <VoiceFiles view={view} />}
    </section>
  );
}
