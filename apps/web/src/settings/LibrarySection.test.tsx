import type { LibrarySetting } from '@interview-prep/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LibrarySection } from './LibrarySection.tsx';

const setting: LibrarySetting = {
  path: '~/InterviewPrep',
  resolvedPath: '/home/me/InterviewPrep',
  exists: false,
  isDefault: true,
  configFile: '/home/me/.config/interview-prep/config.yaml',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function stubFetch(...responses: Array<Response | Error | Promise<Response>>) {
  const fetchMock = vi.fn();
  for (const r of responses) fetchMock.mockImplementationOnce(async () => (r instanceof Error ? Promise.reject(r) : r));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function renderLoaded() {
  const user = userEvent.setup();
  render(<LibrarySection />);
  const input = await screen.findByRole('textbox', { name: 'Library folder' });
  return { user, input, status: screen.getByRole('status') };
}

describe('LibrarySection', () => {
  it('shows the saved library folder and where settings are stored', async () => {
    stubFetch(json(setting));

    const { input } = await renderLoaded();

    expect(screen.getByRole('region', { name: 'Library' })).toBeInTheDocument();
    expect(input).toHaveValue('~/InterviewPrep');
    expect(screen.getByText(setting.configFile)).toBeInTheDocument();
  });

  it('saves a new folder and announces Saved', async () => {
    const fetchMock = stubFetch(json(setting), json({ ...setting, path: '/data/prep', resolvedPath: '/data/prep', exists: true, isDefault: false }));
    const { user, input, status } = await renderLoaded();

    await user.clear(input);
    await user.type(input, '/data/prep');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/^Saved\./)).toBe(status);
    expect(fetchMock).toHaveBeenLastCalledWith('/api/settings/library', expect.objectContaining({ method: 'PUT', body: JSON.stringify({ path: '/data/prep' }) }));
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });

  it('disables Save while saving', async () => {
    let finish: (r: Response) => void = () => undefined;
    stubFetch(json(setting), new Promise<Response>((resolve) => (finish = resolve)));
    const { user } = await renderLoaded();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    finish(json(setting));
    expect(await screen.findByText(/^Saved\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('shows a path error from the server and marks the field invalid', async () => {
    const message = 'Use a full path that starts with / or ~/.';
    stubFetch(json(setting), json({ error: { code: 'not_absolute', message, field: 'path' } }, 400));
    const { user, input, status } = await renderLoaded();

    await user.clear(input);
    await user.type(input, 'relative');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain(status.id);
  });

  it('says the server is not responding when it cannot be reached', async () => {
    stubFetch(new TypeError('Failed to fetch'));

    render(<LibrarySection />);

    expect(await screen.findByText(/The app server is not responding/)).toBeInTheDocument();
  });

  it('treats a non-JSON error page as the server not responding', async () => {
    stubFetch(new Response('Bad gateway', { status: 502 }));

    render(<LibrarySection />);

    expect(await screen.findByText(/The app server is not responding/)).toBeInTheDocument();
  });

  it('warns when the settings file has a problem, naming the file and field', async () => {
    stubFetch(json({ ...setting, configError: { file: setting.configFile, field: 'library', message: 'Invalid input' } }));

    await renderLoaded();

    expect(screen.getByText(/has a problem in "library"/)).toHaveTextContent(setting.configFile);
  });

  it('shows only the library controls in this feature', async () => {
    stubFetch(json(setting));

    await renderLoaded();

    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Save']);
    expect(screen.queryByText(/provider|voice|privacy|export|re-scan/i)).toBeNull();
  });
});
