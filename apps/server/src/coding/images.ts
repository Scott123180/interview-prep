import type { CodingSetupView, ImageState } from '@interview-prep/shared';
import { type ImageSpec, imageRef } from './config.ts';
import type { RuntimeInfo } from './detect.ts';
import type { Exec } from './exec.ts';

/**
 * The language images on this machine and their setup (033, research R6): pull by digest or build
 * from the pinned Containerfile, one image at a time, only when asked (Settings or
 * `npm run coding:images`), never inside a run or a test.
 */

const SETUP_TIMEOUT_MS = 30 * 60 * 1000;
const firstLine = (text: string) => text.trim().split('\n')[0]?.trim() ?? '';

/** Whether each image is on this machine, by id (30 s each: Podman is slow while many containers start, M10 gate). */
export async function imagesPresent(exec: Exec, runtime: RuntimeInfo, images: readonly ImageSpec[]): Promise<Map<string, boolean>> {
  const found = await Promise.all(images.map(async (i) => [i.id, (await exec(runtime.bin, ['image', 'inspect', '--format', '{{.Id}}', imageRef(i)], { timeoutMs: 30_000 })).code === 0] as const));
  return new Map(found);
}

const setupArgs = (image: ImageSpec) => (image.source.kind === 'pull' ? ['pull', image.source.ref] : ['build', '-t', image.source.tag, '-f', image.source.file, image.source.dir]);

export interface ImageSetupOptions {
  images: readonly ImageSpec[];
  exec: Exec;
  /** Called after the last step, so the image states are read again. */
  onDone?: () => void;
  /** Called before each step, for the command-line script. */
  onStep?: (image: ImageSpec, index: number, total: number) => void;
}

export interface ImageSetup {
  /** Starts setting up the missing images; while one runs, a start returns at once. */
  start(runtime: RuntimeInfo): Promise<void>;
  /** Resolves when the running setup (if any) has finished. */
  settled(): Promise<void>;
  view(): CodingSetupView;
  /** setting_up or failed for an image this setup touched; undefined otherwise. */
  state(id: string): Extract<ImageState, 'setting_up' | 'failed'> | undefined;
  failure(id: string): string | undefined;
}

export function createImageSetup(options: ImageSetupOptions): ImageSetup {
  let view: CodingSetupView = { running: false, done: 0, total: 0, current: null, error: null };
  let currentId: string | null = null;
  let running: Promise<void> = Promise.resolve();
  const failures = new Map<string, string>();

  async function step(runtime: RuntimeInfo, image: ImageSpec, index: number, total: number) {
    currentId = image.id;
    view = { ...view, current: image.label };
    options.onStep?.(image, index, total);
    const result = await options.exec(runtime.bin, setupArgs(image), { timeoutMs: SETUP_TIMEOUT_MS });
    if (result.code === 0) failures.delete(image.id);
    else failures.set(image.id, firstLine(result.stderr) || `exited with code ${result.code ?? 'none'}`);
    view = { ...view, done: view.done + 1 };
  }

  async function runAll(runtime: RuntimeInfo, missing: ImageSpec[]) {
    for (const [i, image] of missing.entries()) await step(runtime, image, i, missing.length);
    currentId = null;
    const failed = missing.find((m) => failures.has(m.id));
    view = { ...view, running: false, current: null, error: failed ? `${failed.label} could not be set up: ${failures.get(failed.id)}` : null };
    options.onDone?.();
  }

  return {
    async start(runtime) {
      if (view.running) return;
      view = { running: true, done: 0, total: 0, current: null, error: null };
      const present = await imagesPresent(options.exec, runtime, options.images);
      const missing = options.images.filter((i) => !present.get(i.id));
      view = { ...view, total: missing.length, running: missing.length > 0 };
      if (missing.length > 0) running = runAll(runtime, missing);
    },
    settled: () => running,
    view: () => view,
    state: (id) => (currentId === id && view.running ? 'setting_up' : failures.has(id) ? 'failed' : undefined),
    failure: (id) => failures.get(id),
  };
}
