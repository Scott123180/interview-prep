import { type CodingConfig, type CodingImageView, type Language, LANGUAGE_NAMES, LANGUAGES, type RuntimeStatus, type RuntimesView } from '@interview-prep/shared';
import { stragglerArgs, killArgs, OWNER_LABEL } from './command.ts';
import { type ImageSpec, imageRef, LANGUAGE_IMAGE, runLimits } from './config.ts';
import { type Detection, detectRuntime, type RuntimeInfo, runtimeView } from './detect.ts';
import { type Exec, execTool } from './exec.ts';
import { createImageSetup, imagesPresent } from './images.ts';
import { type CodeRunner, createRunner, type Prepared } from './runner.ts';

/**
 * The coding service (033): the container runner, the status Settings shows, the image setup and
 * Check again. Detection and image presence are cached and read again after a setup, a Check
 * again, or a container that could not start.
 */

export interface CodingService {
  runner: CodeRunner;
  view(): Promise<RuntimesView>;
  /** Detects the tool and reads the images again. */
  check(): Promise<RuntimesView>;
  /** Starts setting up the missing images; `no_runtime` when no tool works. */
  setup(): Promise<{ started: boolean; view: RuntimesView } | { started: false; noRuntime: true; view: RuntimesView }>;
  /** Removes run containers left by app processes that are gone. */
  cleanup(): Promise<number>;
  /** The running setup, for the command-line script. */
  settled(): Promise<void>;
}

export interface CodingServiceOptions {
  config: CodingConfig;
  images: readonly ImageSpec[];
  exec?: Exec;
  tempRoot?: () => string;
  /** For the command-line script: called before each setup step. */
  onStep?: (image: ImageSpec, index: number, total: number) => void;
  /** How the tool check waits between tries (detect.ts); tests pass one that returns at once. */
  wait?: (ms: number) => Promise<void>;
}

export const notSetUpMessage = (language: Language) =>
  `${LANGUAGE_NAMES[language]} is not set up yet. Open Settings › Code runner and press Set up languages (or run npm run coding:images).`;
export const NO_RUNTIME_MESSAGE = 'Code runs in a container, and no container tool works here. Install Podman (or make Docker usable), then set up the languages in Settings › Code runner.';

/** Whether the process that started a container is still alive (so its run may be in progress). */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Run containers whose owner process is gone, from `ps` lines like `abc123 map[interview-prep.owner:42 …]`. */
export function deadContainers(psOutput: string, isAlive: (pid: number) => boolean = alive): string[] {
  const owner = new RegExp(`${OWNER_LABEL.replace('.', '\\.')}[=:](\\d+)`);
  return psOutput
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const pid = owner.exec(line)?.[1];
      return pid && !isAlive(Number(pid)) ? [line.split(/\s+/)[0]!] : [];
    });
}

export function createCodingService(options: CodingServiceOptions): CodingService {
  const exec = options.exec ?? execTool;
  const images = options.images;
  let detection: Promise<Detection> | undefined;
  let present: Promise<Map<string, boolean>> | undefined;
  // A working tool is remembered; a failed check is not, so the next request checks again (M10 gate).
  const detect = () =>
    (detection ??= detectRuntime(options.config.runtime, exec, options.wait ? { wait: options.wait } : {}).then((d) => {
      if (!d.ok) detection = undefined;
      return d;
    }));
  const runtime = async (): Promise<RuntimeInfo | undefined> => {
    const d = await detect();
    return d.ok ? d.info : undefined;
  };
  const presence = async () => {
    const r = await runtime();
    return r ? (present ??= imagesPresent(exec, r, images)) : new Map<string, boolean>();
  };
  const forget = () => {
    detection = undefined;
    present = undefined;
  };
  const setupState = createImageSetup({ images, exec, onDone: () => (present = undefined), ...(options.onStep ? { onStep: options.onStep } : {}) });
  const imageOf = (language: Language) => images.find((i) => i.id === LANGUAGE_IMAGE[language]);

  async function prepare(language: Language): Promise<Prepared> {
    const r = await runtime();
    if (!r) return { ok: false, message: NO_RUNTIME_MESSAGE };
    const image = imageOf(language);
    if (!image || !(await presence()).get(image.id)) return { ok: false, message: notSetUpMessage(language) };
    return { ok: true, runtime: r, image: imageRef(image) };
  }

  const runner = createRunner({ prepare, onStartFailure: forget, limits: runLimits(options.config), exec, ...(options.tempRoot ? { tempRoot: options.tempRoot } : {}) });

  function imageView(image: ImageSpec, ready: boolean): CodingImageView {
    // An image found on the machine is ready, even when an earlier setup of it failed.
    const touched = setupState.state(image.id);
    const state = touched === 'setting_up' ? touched : ready ? 'ready' : (touched ?? 'missing');
    const message = state === 'failed' ? (setupState.failure(image.id) ?? null) : null;
    return { id: image.id, label: image.label, languages: image.languages, sizeMb: image.sizeMb, state, message };
  }

  async function view(): Promise<RuntimesView> {
    const d = await detect();
    const have = await presence();
    const languages = Object.fromEntries(
      LANGUAGES.map((l): [Language, RuntimeStatus] => {
        const image = imageOf(l);
        const available = d.ok && image !== undefined && have.get(image.id) === true;
        return [l, { available, version: image?.label ?? null, message: available ? null : d.ok ? notSetUpMessage(l) : NO_RUNTIME_MESSAGE }];
      }),
    ) as Record<Language, RuntimeStatus>;
    return { runtime: runtimeView(d), languages, images: images.map((i) => imageView(i, have.get(i.id) === true)), setup: setupState.view() };
  }

  return {
    runner,
    view,
    async check() {
      if (!setupState.view().running) forget();
      return view();
    },
    async setup() {
      const r = await runtime();
      if (!r) return { started: false, noRuntime: true, view: await view() };
      await setupState.start(r);
      return { started: setupState.view().running, view: await view() };
    },
    async cleanup() {
      const r = await runtime();
      if (!r) return 0;
      const listed = await exec(r.bin, stragglerArgs(), { timeoutMs: 15_000 });
      const dead = listed.code === 0 ? deadContainers(listed.stdout) : [];
      await Promise.all(dead.map((id) => exec(r.bin, killArgs(r.tool, id), { timeoutMs: 15_000 })));
      return dead.length;
    },
    settled: () => setupState.settled(),
  };
}
