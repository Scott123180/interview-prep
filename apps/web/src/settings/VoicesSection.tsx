import { type RoleVoiceSetting, type SpeechRole, TTS_SPEED_MAX, TTS_SPEED_MIN, type TtsSettingsPatch, type TtsStatus, type TtsView } from '@interview-prep/shared';
import { useEffect, useState } from 'react';
import type { RequestError } from '../api/request.ts';
import { getTts, restartTts, restoreTts, saveTts, useSpeech } from '../speech/index.ts';
import { DownloadProgress } from './DownloadProgress.tsx';
import { EngineActions } from './EngineActions.tsx';
import { type DefaultChange, RestoreDefaults } from './RestoreDefaults.tsx';

type Announcement = { text: string; tone: 'success' | 'error' | 'neutral' };
type Result = { ok: true; data: TtsView } | { ok: false; error: RequestError };
/** Save a patch; `what` names it for "Saved: …", `downloading` is said instead while a picked voice downloads. */
type Save = (patch: TtsSettingsPatch, what: string, downloading?: string) => void;

const BUSY_STATES = new Set<TtsStatus['state']>(['starting', 'downloading']);
const POLL_MS = 1000;
export const VOICES_PRIVACY = 'Voices are made on this computer. The text spoken and the audio never leave it.';
const SAMPLES: Record<SpeechRole, string> = {
  interviewer: 'Tell me about a time you had to deliver difficult news to your team.',
  coach: 'Good answer. Next time, lead with the result, then explain how you got there.',
};
const ROLE_NAMES: Record<SpeechRole, string> = { interviewer: 'Interviewer', coach: 'Coach' };
const ROLE_KEYS = { interviewer: 'interviewerVoice', coach: 'coachVoice' } as const;
const TEST_HINT = 'Plays a sample sentence in that voice at the chosen speed.';

/** An installed voice's label, else an offered voice's label, else the id. */
function labelOf(view: TtsView, id: string): string {
  return view.voices.find((v) => v.id === id)?.label ?? view.offered.find((o) => o.id === id)?.label ?? id;
}

/** What to say when a download the screen was waiting for has ended (025: picking downloads, D-433). */
function arrival(before: TtsView, after: TtsView): Announcement | undefined {
  const waited = before.status.download;
  if (!waited || waited.roles.length === 0 || after.status.download) return undefined;
  const saved = waited.roles.filter((r) => after.settings[ROLE_KEYS[r]] === waited.voice);
  if (saved.length === 0) return { text: after.status.message, tone: 'error' };
  return { text: `Saved: ${saved.join(' and ')} voice ${labelOf(after, waited.voice)}.`, tone: 'success' };
}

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
    if (!busy || !view) return;
    const timer = setTimeout(() => void getTts().then((result) => {
      if (!result.ok) return;
      const said = arrival(view, result.data);
      if (said) setAnnouncement(said);
      setView(result.data);
    }), POLL_MS);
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
    save: (patch: TtsSettingsPatch, what: string, downloading?: string) =>
      apply(() => saveTts(patch), (v) => (downloading && v.status.download?.roles.length ? downloading : `Saved: ${what}.`)),
    restart: () => apply(restartTts, (v) => `Restarted. ${v.status.message}`),
    restore: (changed: DefaultChange[]) => apply(restoreTts, () => `Defaults restored: ${changed.map((c) => c.label).join(', ')}.`),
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

/** Automatic, the installed English voices, then the offered voices to download (025, D-409, D-415). */
function RoleOptions({ role, view, value }: { role: SpeechRole; view: TtsView; value: RoleVoiceSetting }) {
  const resolved = view.status.roles[role];
  const running = view.status.download?.voice;
  const toDownload = view.offered.filter((o) => !o.installed);
  const known = value === 'auto' || view.voices.some((v) => v.id === value) || toDownload.some((o) => o.id === value);
  const note = resolved.problem?.includes('English') ? 'not English' : 'not installed';
  return (
    <>
      <option value="auto">{`Automatic (${resolved.voice && value === 'auto' ? labelOf(view, resolved.voice) : 'none installed'})`}</option>
      {view.voices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
      {toDownload.map((o) => <option key={o.id} value={o.id} disabled={running !== undefined && running !== o.id}>{`${o.label} · download, about ${o.sizeMb} MB`}</option>)}
      {!known && <option value={value}>{`${value} (${note})`}</option>}
    </>
  );
}

function RoleSelect({ role, view, onSave }: { role: SpeechRole; view: TtsView; onSave: Save }) {
  const download = view.status.download;
  const waiting = download?.roles.includes(role) ? download : undefined;
  const value: RoleVoiceSetting = waiting?.voice ?? view.settings[ROLE_KEYS[role]];
  const resolved = view.status.roles[role];
  const id = `voice-${role}`;
  const pick = (voice: string) => {
    const label = voice === 'auto' ? 'automatic' : labelOf(view, voice);
    onSave({ [ROLE_KEYS[role]]: voice }, `${role} voice ${label}`, `Downloading ${label}… it becomes the ${role} voice when it arrives.`);
  };
  return (
    <div className="field">
      <label htmlFor={id}>{`${ROLE_NAMES[role]} voice`}</label>
      <select id={id} className="input select" value={value} aria-describedby={resolved.problem && !waiting ? `${id}-problem` : undefined} onChange={(e) => pick(e.target.value)}>
        <RoleOptions role={role} view={view} value={value} />
      </select>
      {waiting && (
        <DownloadProgress label={`${ROLE_NAMES[role]} voice download`} receivedMb={waiting.receivedMb} totalMb={waiting.totalMb}
          text={`Downloading ${labelOf(view, waiting.voice)}… ${waiting.receivedMb} of ${waiting.totalMb} MB`} />
      )}
      {resolved.problem && !waiting && <p id={`${id}-problem`} className="hint status-error">{resolved.problem}</p>}
    </div>
  );
}

const SPEED_SAVE_MS = 250;

/** The slider shows the value at once and saves once it settles, not on every step of a drag. */
function SpeedSlider({ value, onSave }: { value: number; onSave: Save }) {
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
  const play = (role: SpeechRole) => {
    const voice = view.status.roles[role].voice;
    speech.speak([SAMPLES[role]], role);
    if (voice) announce({ text: `Playing a sample in ${labelOf(view, voice)}.`, tone: 'neutral' });
  };
  return (
    <>
      {(['interviewer', 'coach'] as const).map((role) => (
        <button key={role} type="button" className="button" aria-describedby="voices-test-hint" disabled={view.status.roles[role].voice === null} onClick={() => play(role)}>{`Test ${role} voice`}</button>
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

const voiceName = (view: TtsView, v: RoleVoiceSetting) => (v === 'auto' ? 'Automatic' : labelOf(view, v));

/** The restorable voice settings that differ from the defaults; the voices folder stays (025). */
function changedVoices(view: TtsView): DefaultChange[] {
  const { settings: s, defaults: d } = view;
  return [
    s.interviewerVoice !== d.interviewerVoice && { label: 'Interviewer voice', from: voiceName(view, s.interviewerVoice), to: voiceName(view, d.interviewerVoice) },
    s.coachVoice !== d.coachVoice && { label: 'Coach voice', from: voiceName(view, s.coachVoice), to: voiceName(view, d.coachVoice) },
    s.speed !== d.speed && { label: 'Speech speed', from: `${s.speed.toFixed(1)}×`, to: `${d.speed.toFixed(1)}×` },
    s.startAtLaunch !== d.startAtLaunch && { label: 'Start voices when the app starts', from: s.startAtLaunch ? 'on' : 'off', to: d.startAtLaunch ? 'on' : 'off' },
  ].filter((c): c is DefaultChange => Boolean(c));
}

function VoicesForm({ view, voices, save }: { view: TtsView; voices: ReturnType<typeof useVoiceSettings>; save: Save }) {
  return (
    <div className="speech-form">
      <div className="speech-selects">
        <RoleSelect role="interviewer" view={view} onSave={save} />
        <RoleSelect role="coach" view={view} onSave={save} />
      </div>
      <SpeedSlider value={view.settings.speed} onSave={save} />
      <EngineActions engine="voices" state={view.status.state} onRestart={() => void voices.restart()} />
      <div className="actions">
        <TestButtons view={view} announce={voices.setAnnouncement} />
        <RestoreDefaults changes={changedVoices(view)} upToDate="Voices use the defaults." onRestore={() => voices.restore(changedVoices(view))} />
      </div>
      <p id="voices-test-hint" className="hint">{TEST_HINT}</p>
    </div>
  );
}

/** Settings › Voices (wireframe app-settings note 3; specs/017-spoken-voice/contracts/ui.md, specs/025-settings-polish/contracts/ui.md). */
export function VoicesSection() {
  const voices = useVoiceSettings();
  const { view, announcement } = voices;
  const save: Save = (patch, what, downloading) => void voices.save(patch, what, downloading);
  const statusText = announcement?.text ?? (view ? '' : (voices.loadError ?? 'Checking voices…'));
  const tone = announcement?.tone ?? (voices.loadError ? 'error' : 'neutral');
  return (
    <section className="card" aria-labelledby="voices-title">
      <h2 id="voices-title" tabIndex={-1}>Voices</h2>
      {view?.testMode && <p className="notice-warning">Test mode: voices use the fake provider.</p>}
      {view && <StatusLine status={view.status} />}
      {view && <VoicesForm view={view} voices={voices} save={save} />}
      <p className="hint">{VOICES_PRIVACY}</p>
      <p role="status" className={tone === 'error' ? 'status status-error' : tone === 'success' ? 'status status-success' : 'status'}>{statusText}</p>
      {view && <VoiceFiles view={view} />}
    </section>
  );
}
