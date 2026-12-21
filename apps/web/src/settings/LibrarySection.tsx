import type { ConfigError, LibrarySetting } from '@interview-prep/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { getLibrary, type RequestError, saveLibrary } from './libraryApi.ts';

type Status =
  | { kind: 'loading' }
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; message: string }
  | { kind: 'error'; error: RequestError };

const STATUS_ID = 'library-status';
const HELP_ID = 'library-folder-help';

function statusText(status: Status): string {
  if (status.kind === 'loading') return 'Loading the library setting…';
  if (status.kind === 'saving') return 'Saving…';
  if (status.kind === 'saved') return status.message;
  if (status.kind === 'error') return status.error.message;
  return '';
}

function ConfigWarning({ error }: { error: ConfigError }) {
  return (
    <p className="notice-warning">
      The settings file <code>{error.file}</code> has a problem in "{error.field}": {error.message} The default folder is used
      until it is fixed.
    </p>
  );
}

/** Hook: load the setting once and save new paths, tracking the status to announce. */
function useLibrarySetting() {
  const [setting, setSetting] = useState<LibrarySetting>();
  const [status, setStatus] = useState<Status>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    void getLibrary().then((result) => {
      if (!active) return;
      if (result.ok) setSetting(result.data);
      setStatus(result.ok ? { kind: 'idle' } : { kind: 'error', error: result.error });
    });
    return () => {
      active = false;
    };
  }, []);

  async function save(path: string) {
    setStatus({ kind: 'saving' });
    const result = await saveLibrary(path);
    if (!result.ok) return setStatus({ kind: 'error', error: result.error });
    setSetting(result.data);
    setStatus({ kind: 'saved', message: `Saved. Your library is ${result.data.resolvedPath}.` });
  }

  return { setting, status, save };
}

function LibraryForm({ initial, status, onSave }: { initial: string; status: Status; onSave: (path: string) => void }) {
  const [value, setValue] = useState(initial);
  const invalid = status.kind === 'error' && status.error.field === 'path';
  function submit(event: FormEvent) {
    event.preventDefault();
    onSave(value);
  }
  return (
    <form className="screen" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="library-folder">Library folder</label>
        <input id="library-folder" className="input" value={value} onChange={(e) => setValue(e.target.value)} spellCheck={false}
          autoComplete="off" aria-invalid={invalid} aria-describedby={invalid ? `${HELP_ID} ${STATUS_ID}` : HELP_ID} />
        <p id={HELP_ID} className="hint">A full path such as ~/InterviewPrep. The folder is created if it does not exist.</p>
      </div>
      <div className="actions">
        <button type="submit" className="button-primary" disabled={status.kind === 'saving'}>Save</button>
      </div>
    </form>
  );
}

/** Settings → Library (wireframe app-settings note 4). */
export function LibrarySection() {
  const { setting, status, save } = useLibrarySetting();
  const statusClass = status.kind === 'error' ? 'status status-error' : status.kind === 'saved' ? 'status status-success' : 'status';
  return (
    <section className="card" aria-labelledby="library-title">
      <h2 id="library-title">Library</h2>
      <p className="hint">
        Your questions/, stories/, plans/ and sessions/ live here as plain files you can read, edit and keep in git.
      </p>
      {setting?.configError && <ConfigWarning error={setting.configError} />}
      {setting && <LibraryForm initial={setting.path} status={status} onSave={(path) => void save(path)} />}
      <p id={STATUS_ID} role="status" className={statusClass}>{statusText(status)}</p>
      {setting && (
        <p className="hint">
          Settings are stored in <code>{setting.configFile}</code>.
        </p>
      )}
    </section>
  );
}
