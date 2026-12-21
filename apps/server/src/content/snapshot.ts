import type { Collection, LoadIssue, Persona, Question, Rubric, Scale, Taxonomy } from '@interview-prep/shared';
import { readRoot } from './files.ts';
import { compareIssues } from './issues.ts';
import { dropDuplicateIds, type Identified, mergeById, mergeTaxonomy } from './merge.ts';
import { type Parsed, parseCollection, parsePersona, parseQuestion, parseRubric, parseScale, parseTaxonomy, type SourceFile } from './parse.ts';
import { questionOrder } from './query.ts';
import { questionProblems, resolveCollection, rubricProblems } from './references.ts';

export interface ContentRoots {
  builtInDir: string;
  /** The user's library folder; undefined or missing means built-in content only. */
  libraryDir?: string | undefined;
}

/** An immutable, merged, validated view of both roots (data-model.md ContentSnapshot). */
export interface ContentSnapshot {
  taxonomy: Taxonomy;
  scale: Scale;
  /** In standard order: taxonomy category, subcategory, then title. */
  questions: readonly Question[];
  questionsById: ReadonlyMap<string, Question>;
  rubrics: readonly Rubric[];
  personas: readonly Persona[];
  collections: readonly Collection[];
  /** Sorted by file, then field. */
  issues: readonly LoadIssue[];
  loadedAt: Date;
}

const EMPTY_TAXONOMY: Taxonomy = { categories: [] };
const EMPTY_SCALE: Scale = { tracks: { em: { name: 'Engineering manager', levels: [] }, ic: { name: 'Individual contributor', levels: [] } } };

/** Parse one optional single file; its issues go to `issues`. */
function parseOptional<T>(src: SourceFile | undefined, parse: (s: SourceFile) => Parsed<T>, issues: LoadIssue[]): T | undefined {
  if (!src) return undefined;
  const parsed = parse(src);
  issues.push(...parsed.issues);
  return parsed.value;
}

type Check<T> = (item: T) => LoadIssue[];

/** Parse, drop duplicate ids, then drop items with reference errors; all issues go to `issues`. */
function loadRootItems<T extends Identified>(files: SourceFile[], parse: (s: SourceFile) => Parsed<T>, check: Check<T>, issues: LoadIssue[]): T[] {
  const parsed = files.map(parse);
  issues.push(...parsed.flatMap((p) => p.issues));
  const unique = dropDuplicateIds(parsed.flatMap((p) => (p.value ? [p.value] : [])));
  issues.push(...unique.issues);
  return unique.items.filter((item) => {
    const problems = check(item);
    issues.push(...problems);
    return problems.length === 0;
  });
}

/** Both roots of one kind, checked per root, then merged by id (an invalid override keeps the built-in item). */
function loadItems<T extends Identified>(roots: [SourceFile[], SourceFile[]], parse: (s: SourceFile) => Parsed<T>, check: Check<T>, issues: LoadIssue[]): T[] {
  const [builtIn, library] = roots.map((files) => loadRootItems(files, parse, check, issues)) as [T[], T[]];
  return mergeById(builtIn, library);
}

/** Build a snapshot from the files alone (FR-016). Never throws for bad content. */
export async function buildSnapshot(roots: ContentRoots): Promise<ContentSnapshot> {
  const [b, l] = await Promise.all([readRoot(roots.builtInDir, 'built-in'), readRoot(roots.libraryDir, 'library')]);
  const issues = [...b.issues, ...l.issues];
  const builtInTaxonomy = parseOptional(b.taxonomy, parseTaxonomy, issues) ?? EMPTY_TAXONOMY;
  const libraryTaxonomy = parseOptional(l.taxonomy, parseTaxonomy, issues);
  const taxonomy = libraryTaxonomy ? mergeTaxonomy(builtInTaxonomy, libraryTaxonomy) : builtInTaxonomy;
  const scale = parseOptional(l.scale, parseScale, issues) ?? parseOptional(b.scale, parseScale, issues) ?? EMPTY_SCALE;
  const rubrics = loadItems([b.rubrics, l.rubrics], parseRubric, (r) => rubricProblems(r, taxonomy, scale), issues);
  const personas = loadItems([b.personas, l.personas], parsePersona, () => [], issues);
  const ctx = { taxonomy, scale, rubricIds: new Set(rubrics.map((r) => r.id)) };
  const questions = loadItems([b.questions, l.questions], parseQuestion, (q) => questionProblems(q, ctx), issues).sort(questionOrder(taxonomy));
  const questionsById = new Map(questions.map((q) => [q.id, q]));
  const collections = loadItems([b.collections, l.collections], parseCollection, () => [], issues).map((c) => {
    const resolved = resolveCollection(c, new Set(questionsById.keys()), taxonomy, scale);
    issues.push(...resolved.issues);
    return resolved.collection;
  });
  return { taxonomy, scale, questions, questionsById, rubrics, personas, collections, issues: issues.sort(compareIssues), loadedAt: new Date() };
}
