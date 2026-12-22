import { mkdir, readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  type BriefFrontMatter,
  type CollectionSummary,
  type CompanyValue,
  type ConfirmItem,
  type FindingAction,
  type FindingKind,
  type PreviewResponse,
  type ResearchEvent,
  ResearchAnswerSchema,
  type ResearchQuestionsResult,
  type ResearchView,
  type Role,
  type RoleDetail,
  type TurnFailure,
} from '@interview-prep/shared';
import { type AiRuntime, isAiFailure } from '../ai/index.ts';
import type { ContentLibrary } from '../content/index.ts';
import { type Channel, createChannel } from '../practice/index.ts';
import { BankError, type CollectionStore, type QuestionWriter, serialized, writableLibrary, writeFileAtomic } from '../questionBank/index.ts';
import type { Importer } from '../questionImport/index.ts';
import type { RoleService } from '../roles/index.ts';
import { checkAnswer } from './answer.ts';
import { type BriefRead, briefFileName, dayOf, newestBriefName, readBriefText, renderBriefFile, RESEARCH_DIR, toBrief } from './briefFile.ts';
import { personaBaseId, personaFileText } from './personaFile.ts';
import { reportedBatch, reportedCollectionName, reportedDescription, reportedEntries } from './reported.ts';
import { RESEARCH_PROMPT_ID, researchRequest } from './request.ts';
import { acceptQuestions, type Step, transition } from './suggestions.ts';

/** Web research takes minutes (D-289). */
export const RESEARCH_TIMEOUT_MS = 900_000;
const ROLE_VALUES_MAX = 12;
const VALUE_SOURCES_MAX = 6;

export interface ResearchServiceOptions {
  content: ContentLibrary;
  ai: AiRuntime;
  roles: RoleService;
  importer: Pick<Importer, 'previewRecords'>;
  writer: QuestionWriter;
  collections: CollectionStore;
  now?: () => number;
}

interface Running {
  startedAt: string;
  subscribers: Set<Channel<ResearchEvent>>;
}

interface Newest {
  file: string;
  read: BriefRead;
}

interface Ready {
  detail: RoleDetail;
  file: string;
  front: BriefFrontMatter;
}

const noBrief = () => new BankError('no_brief', 'Research this company first: there is no brief to act on.', 409);

function toFailure(error: unknown): TurnFailure {
  if (isAiFailure(error)) {
    console.warn(`Research failed (${error.source}, ${error.kind}): ${error.detail}`);
    return { kind: error.kind, message: error.userMessage };
  }
  console.error(error);
  return { kind: 'crashed', message: `Research could not finish: ${error instanceof Error ? error.message : String(error)}` };
}

async function newestIn(folder: string): Promise<Newest | undefined> {
  const dir = join(folder, RESEARCH_DIR);
  const name = newestBriefName(await readdir(dir).catch(() => []));
  if (name === undefined) return undefined;
  const file = join(dir, name);
  return { file, read: readBriefText(await readFile(file, 'utf8'), file) };
}

/** Accepted values as role values: each with its source addresses (D-290). */
function roleValues(front: BriefFrontMatter): CompanyValue[] {
  const url = new Map(front.sources.map((s) => [s.n, s.url]));
  return (front.suggestions.values?.items ?? []).slice(0, ROLE_VALUES_MAX).map((v) => ({
    name: v.name,
    ...(v.description ? { description: v.description } : {}),
    sources: v.sources.slice(0, VALUE_SOURCES_MAX).map((n) => url.get(n)!),
  }));
}

/** The role after a suggestion move: values accepted or removed change it, the rest leave it as is. */
function roleAfter(role: Role, kind: FindingKind, action: FindingAction, front: BriefFrontMatter): Role {
  if (kind !== 'values') return role;
  if (action === 'accept') return { ...role, values: roleValues(front) };
  return action === 'remove' ? { ...role, values: [] } : role;
}

/** Company research for a role (contracts/api.md): runs, the newest brief, and its suggestions. */
export function createResearchService(options: ResearchServiceOptions) {
  const { content, ai, roles, importer, writer, collections } = options;
  const now = options.now ?? Date.now;
  const job = ai.forJob('research');
  const queue = serialized();
  const active = new Map<string, Running>();
  const starting = new Map<string, Promise<Running>>();
  const failures = new Map<string, TurnFailure>();
  const iso = () => new Date(now()).toISOString();

  async function view(slug: string): Promise<ResearchView> {
    const detail = await roles.get(slug);
    const [newest, setting] = await Promise.all([newestIn(dirname(detail.file)), job.setting()]);
    const read = newest?.read;
    const running = active.get(slug);
    return {
      slug, company: detail.role.company,
      state: read === undefined ? 'none' : read.ok ? 'ready' : 'invalid',
      brief: read?.ok ? toBrief(read.front, newest!.file, now()) : null,
      issue: read && !read.ok ? read.issue : null,
      running: running ? { startedAt: running.startedAt } : null,
      failure: failures.get(slug) ?? null,
      research: setting, folder: `roles/${slug}/${RESEARCH_DIR}/`, values: detail.role.values,
    };
  }

  /** The newest brief, which must be valid, for a suggestion move. */
  async function ready(slug: string): Promise<Ready> {
    const detail = await roles.get(slug);
    const newest = await newestIn(dirname(detail.file));
    if (!newest?.read.ok) throw noBrief();
    return { detail, file: newest.file, front: newest.read.front };
  }

  async function writeBrief(file: string, front: BriefFrontMatter): Promise<void> {
    await writableLibrary(content.roots());
    await mkdir(dirname(file), { recursive: true });
    await writeFileAtomic(file, renderBriefFile(front));
  }

  /** One research call, checked and saved as today's brief, with a "researched" line (FR-001–FR-010). */
  async function produce(slug: string): Promise<void> {
    const { role, track } = await roles.get(slug);
    const today = dayOf(now());
    const categories = content.snapshot().taxonomy.categories;
    const [system, prompt, setting] = await Promise.all([ai.prompts.render(RESEARCH_PROMPT_ID), researchRequest(ai.prompts, { role, track, categories, today }), job.setting()]);
    const answer = await job.complete({ promptId: RESEARCH_PROMPT_ID, system, prompt, schema: ResearchAnswerSchema, timeoutMs: RESEARCH_TIMEOUT_MS });
    const front = checkAnswer(answer, { company: role.company, title: role.title, generatedAt: iso(), today, ai: setting, categories: categories.map((c) => c.id) });
    const name = briefFileName(today);
    await queue(async () => {
      const detail = await roles.get(slug);
      await writeBrief(join(dirname(detail.file), RESEARCH_DIR, name), front);
      await roles.applyChange(slug, (current, at) => ({ role: current, events: [{ at, kind: 'researched', sources: front.sources.length, file: name }] }));
    });
  }

  /** The run's task: always ends with done or failure for every reader. */
  async function execute(slug: string, running: Running): Promise<void> {
    let failure: TurnFailure | undefined;
    await produce(slug).catch((error: unknown) => {
      failure = toFailure(error);
      failures.set(slug, failure);
    });
    active.delete(slug);
    try {
      const research = await view(slug);
      running.subscribers.forEach((c) => c.push(failure ? { type: 'failure', failure, research } : { type: 'done', research }));
    } catch (error) {
      console.error(error);
    } finally {
      running.subscribers.forEach((c) => c.close());
    }
  }

  async function begin(slug: string): Promise<Running> {
    await roles.get(slug);
    await writableLibrary(content.roots());
    const running: Running = { startedAt: iso(), subscribers: new Set() };
    active.set(slug, running);
    failures.delete(slug);
    void execute(slug, running);
    return running;
  }

  function subscribe(running: Running): AsyncIterable<ResearchEvent> {
    const channel = createChannel<ResearchEvent>();
    channel.push({ type: 'started', startedAt: running.startedAt });
    running.subscribers.add(channel);
    return channel;
  }

  /** Start research, or join the run in progress (FR-005). */
  async function run(slug: string): Promise<AsyncIterable<ResearchEvent>> {
    const joined = active.get(slug);
    if (joined) return subscribe(joined);
    let pending = starting.get(slug);
    if (!pending) {
      pending = begin(slug).finally(() => starting.delete(slug));
      starting.set(slug, pending);
    }
    return subscribe(await pending);
  }

  /** Write the persona file to the library under a free name (D-291); returns its library path. */
  async function writePersona(ready: Ready): Promise<string> {
    const persona = ready.front.suggestions.persona!;
    const libraryDir = await writableLibrary(content.roots());
    const base = personaBaseId(ready.detail.role.slug, persona.name);
    const taken = new Set([...content.snapshot().personas.map((p) => p.id), ...(await readdir(join(libraryDir, 'personas')).catch(() => [])).map((f) => f.replace(/\.md$/, ''))]);
    let id = base;
    for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
    const url = new Map(ready.front.sources.map((s) => [s.n, s.url]));
    const facts = { role: ready.detail.role.slug, company: ready.front.company, day: ready.front.generated_at.slice(0, 10), urls: persona.sources.map((n) => url.get(n)!) };
    await mkdir(join(libraryDir, 'personas'), { recursive: true });
    await writeFileAtomic(join(libraryDir, 'personas', `${id}.md`), personaFileText(persona, facts));
    await content.reload();
    return `personas/${id}.md`;
  }

  /**
   * Apply the role change with its timeline line, then save the brief's new suggestions. The role
   * goes first: if the brief write fails, the role's values still show on the tab and can be removed.
   */
  async function record(slug: string, at: Ready, step: Step, change: (role: Role) => Role = (r) => r): Promise<void> {
    await roles.applyChange(slug, (role, when) => ({ role: change(role), events: [{ at: when, kind: 'research', ...step.event }] }));
    if (step.suggestions !== at.front.suggestions) await writeBrief(at.file, { ...at.front, suggestions: step.suggestions });
  }

  /** Values from an earlier brief are still in grading although this brief's are not accepted. */
  function removeEarlierValues(at: Ready): Step | undefined {
    if (at.detail.role.values.length === 0 || at.front.suggestions.values?.state === 'accepted') return undefined;
    return { suggestions: at.front.suggestions, event: { action: 'removed', finding: 'values', text: at.detail.role.values.map((v) => v.name).join(', ') } };
  }

  /** Accept, dismiss, restore or remove one suggestion (data-model.md Suggestion transitions). */
  function act(slug: string, kind: FindingKind, action: FindingAction): Promise<ResearchView> {
    return queue(async () => {
      const at = await ready(slug);
      const earlier = kind === 'values' && action === 'remove' ? removeEarlierValues(at) : undefined;
      if (earlier) {
        await record(slug, at, earlier, (role) => ({ ...role, values: [] }));
        return view(slug);
      }
      let step = transition(at.front.suggestions, kind, action);
      if (kind === 'persona' && action === 'accept') step = { ...step, suggestions: { ...step.suggestions, persona: { ...step.suggestions.persona!, file: await writePersona(at) } } };
      await record(slug, at, step, (role) => roleAfter(role, kind, action, at.front));
      return view(slug);
    });
  }

  async function pendingQuestions(slug: string) {
    const at = await ready(slug);
    const questions = at.front.suggestions.questions;
    if (questions?.state !== 'pending') throw new BankError('not_pending', 'These reported questions are not waiting for a review.', 409);
    return { at, questions };
  }

  /** The reported questions as import review rows (FR-021). */
  async function questionsPreview(slug: string): Promise<{ source: string; preview: PreviewResponse }> {
    const { at, questions } = await pendingQuestions(slug);
    const source = `${at.front.company} research`;
    return { source, preview: importer.previewRecords(source, reportedEntries(questions)) };
  }

  /** "Reported: <Company>", extended when it exists, else created (D-292). */
  async function addToReported(company: string, ids: string[]): Promise<CollectionSummary> {
    const name = reportedCollectionName(company);
    const existing = content.snapshot().collections.find((c) => c.kind === 'hand' && c.questions !== undefined && c.name === name);
    return existing ? collections.update(existing.id, { add: ids }) : collections.create(name, { description: reportedDescription(company), questions: ids });
  }

  /** Write the confirmed questions unverified, collect them, mark the suggestion (FR-022). */
  function confirmQuestions(slug: string, items: ConfirmItem[]): Promise<ResearchQuestionsResult> {
    return queue(async () => {
      const { at, questions } = await pendingQuestions(slug);
      const url = new Map(at.front.sources.map((s) => [s.n, s.url]));
      const written = await writer.createMany(reportedBatch(items, questions, (n) => url.get(n)!), 'research');
      const ids = written.map((q) => q.id);
      const collection = await addToReported(at.front.company, ids).catch(async (error: unknown) => {
        await writer.removeMany(ids).catch(() => undefined);
        throw error;
      });
      await record(slug, at, acceptQuestions(at.front.suggestions, collection.id, collection.name, ids.length));
      return { collection, questions: written.map((q) => ({ id: q.id, title: q.title, path: q.path })), research: await view(slug) };
    });
  }

  return { view, run, act, questionsPreview, confirmQuestions };
}

export type ResearchService = ReturnType<typeof createResearchService>;
