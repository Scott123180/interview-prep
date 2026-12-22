import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../App.tsx';

function renderAt(path: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return { user, nav: screen.getByRole('navigation', { name: 'App' }) };
}

describe('app shell navigation', () => {
  it('lists the ten destinations as links in the App navigation', () => {
    const { nav } = renderAt('/today');

    const labels = within(nav).getAllByRole('link').map((a) => a.textContent);

    expect(labels).toEqual(['Today', 'Roles', 'Prep plan', 'Practice', 'Question bank', 'Story bank', 'History', 'Coach', 'Inbox', 'Settings']);
  });

  it('opens Today from the root path', () => {
    const { nav } = renderAt('/');

    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
  });

  it('marks only the current destination with aria-current', async () => {
    const { user, nav } = renderAt('/today');

    await user.click(within(nav).getByRole('link', { name: 'Coach' }));

    expect(within(nav).getByRole('link', { name: 'Coach' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current');
  });

  it('marks the parent destination current on a covered sub-screen path', () => {
    const { nav } = renderAt('/offers');

    expect(within(nav).getByRole('link', { name: 'Roles' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens the Story bank, the last placeholder until 019, as a real screen', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { code: 'unreachable', message: 'Down.' } }), { status: 503 })));
    renderAt('/story-bank');

    expect(screen.getByRole('heading', { level: 1, name: 'Story bank' })).toBeInTheDocument();
    expect(screen.queryByText(/Coming in/)).toBeNull();
    vi.unstubAllGlobals();
  });

  it('names the current screen in the document title', () => {
    renderAt('/coach');

    expect(document.title).toBe('Coach · Interview Prep');
  });

  it('shows Page not found with a link to Today for unknown paths', async () => {
    const { user } = renderAt('/nowhere');

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Go to Today' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
  });

  it('offers a skip link to the main content first', () => {
    renderAt('/today');

    const skip = screen.getByRole('link', { name: 'Skip to content' });

    expect(skip).toHaveAttribute('href', '#main');
    expect(document.getElementById('main')?.tagName).toBe('MAIN');
  });

  it('toggles the compact menu and closes it after a destination is chosen', async () => {
    const { user, nav } = renderAt('/today');
    const menu = screen.getByRole('button', { name: 'Menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');

    await user.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    await user.click(within(nav).getByRole('link', { name: 'History' }));

    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the compact menu with Escape and returns focus to the Menu button', async () => {
    const { user } = renderAt('/today');
    const menu = screen.getByRole('button', { name: 'Menu' });
    await user.click(menu);

    await user.keyboard('{Escape}');

    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();
  });

  it('moves focus to the main region after navigating', async () => {
    const { user, nav } = renderAt('/today');

    await user.click(within(nav).getByRole('link', { name: 'Inbox' }));

    expect(document.getElementById('main')).toHaveFocus();
  });
});

describe('app shell under StrictMode', () => {
  it('leaves focus alone on first load', () => {
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/today']}>
          <App />
        </MemoryRouter>
      </StrictMode>,
    );

    expect(document.getElementById('main')).not.toHaveFocus();
  });
});
