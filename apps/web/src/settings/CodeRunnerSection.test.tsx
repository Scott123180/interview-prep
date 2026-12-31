import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { runtimesView } from '../practice/fixtures.ts';
import { stubFetch } from '../test/fakeApi.tsx';
import { aboutSize, CodeRunnerSection } from './CodeRunnerSection.tsx';

function setup(replies: Record<string, (() => { status?: number; body: unknown }) | Array<() => { status?: number; body: unknown }>>) {
  const queues = Object.fromEntries(Object.entries(replies).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v]));
  const calls = stubFetch((call) => {
    const reply = queues[`${call.method} ${call.url}`];
    if (!reply) return undefined;
    if (Array.isArray(reply)) return (reply.length > 1 ? reply.shift()! : reply[0]!)();
    return reply();
  });
  render(<CodeRunnerSection />);
  return { calls, user: userEvent.setup() };
}

const region = () => screen.getByRole('region', { name: 'Code runner' });

describe('Settings › Code runner (033)', () => {
  it('names the container tool and lists every language with its image, size and status', async () => {
    setup({ 'GET /api/coding/runtimes': () => ({ body: runtimesView() }) });
    expect(await screen.findByText('Podman 5.7.0, rootless: ready.')).toBeInTheDocument();
    const rows = within(region()).getAllByRole('row').slice(1).map((r) => r.textContent);
    expect(rows).toEqual([
      'PythonPythonabout 48 MBSet up', 'TypeScript, JavaScriptTypeScript and JavaScriptabout 175 MBSet up', 'JavaJavaabout 311 MBSet up',
      'C++C++about 388 MBSet up', 'GoGoabout 265 MBSet up', 'RubyRubyabout 80 MBSet up',
    ]);
    expect(within(region()).queryByRole('button', { name: /Set up languages/ })).toBeNull();
    expect(within(region()).getByRole('button', { name: 'Check again' })).toBeEnabled();
  });

  it('says what to install, with Copy, when no container tool works', async () => {
    const none = runtimesView(['python', 'node', 'java', 'cpp', 'go', 'ruby'], { runtime: { tool: null, version: null, rootless: false, cpuLimit: false, ready: false, message: 'No container tool works, so code cannot run. Install Podman.', command: 'sudo apt install podman' } });
    const { user } = setup({ 'GET /api/coding/runtimes': () => ({ body: none }) });
    expect(await screen.findByText('No container tool works, so code cannot run. Install Podman.')).toBeInTheDocument();
    expect(within(region()).queryByRole('button', { name: /Set up languages/ })).toBeNull();
    await user.click(within(region()).getByRole('button', { name: 'Copy' }));
    expect(await navigator.clipboard.readText()).toBe('sudo apt install podman');
  });

  it('sets up the missing images with progress, then announces every language ready', async () => {
    const missing = runtimesView(['java', 'go']);
    const running = runtimesView(['go'], { setup: { running: true, done: 1, total: 2, current: 'Go', error: null } });
    const { calls, user } = setup({
      'GET /api/coding/runtimes': [() => ({ body: missing }), () => ({ body: running }), () => ({ body: runtimesView() })],
      'POST /api/coding/setup': () => ({ status: 202, body: { ...missing, setup: { running: true, done: 0, total: 2, current: 'Java', error: null } } }),
    });
    await user.click(await screen.findByRole('button', { name: 'Set up languages (about 576 MB)' }));
    expect(calls.some((c) => c.method === 'POST' && c.url === '/api/coding/setup')).toBe(true);
    expect(screen.getByRole('progressbar', { name: 'Language setup' })).toHaveAttribute('aria-valuetext', '0 of 2 images set up · now Java');
    expect(await screen.findByText('1 of 2 images set up · now Go', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await within(region()).findByText('Every language is set up.', {}, { timeout: 3000 })).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('names the image and the error when the setup fails, and keeps the button to retry', async () => {
    const failed = runtimesView(['go']);
    failed.images[4] = { ...failed.images[4]!, state: 'failed', message: 'pull: network unreachable' };
    const { user } = setup({
      'GET /api/coding/runtimes': [() => ({ body: runtimesView(['go']) }), () => ({ body: { ...failed, setup: { running: false, done: 0, total: 1, current: null, error: 'Go could not be set up: pull: network unreachable' } } })],
      'POST /api/coding/setup': () => ({ status: 202, body: { ...runtimesView(['go']), setup: { running: true, done: 0, total: 1, current: 'Go', error: null } } }),
    });
    await user.click(await screen.findByRole('button', { name: 'Set up languages (about 265 MB)' }));
    expect(await within(region()).findByText('Go could not be set up: pull: network unreachable', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(within(region()).getByText('Failed: pull: network unreachable')).toBeInTheDocument();
    expect(within(region()).getByRole('button', { name: 'Set up languages (about 265 MB)' })).toBeEnabled();
  });

  it('checks again and says what it found', async () => {
    const { user } = setup({ 'GET /api/coding/runtimes': () => ({ body: runtimesView(['ruby']) }), 'POST /api/coding/check': () => ({ body: runtimesView() }) });
    await user.click(await screen.findByRole('button', { name: 'Check again' }));
    expect(await within(region()).findByText('Checked: Podman 5.7.0, rootless: ready.')).toHaveAttribute('role', 'status');
    expect(within(region()).queryByRole('button', { name: /Set up languages/ })).toBeNull();
  });

  it('writes sizes in MB or GB', () => {
    expect(aboutSize(48)).toBe('about 48 MB');
    expect(aboutSize(1267)).toBe('about 1.3 GB');
  });
});
