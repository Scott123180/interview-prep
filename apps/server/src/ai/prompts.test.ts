import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { useTempDir } from '../test-helpers.ts';
import { createPromptLoader, PromptError } from './prompts.ts';

const tempDir = useTempDir();

async function loaderWith(name: string, text: string) {
  const dir = await tempDir();
  await mkdir(join(dir, 'grading'), { recursive: true });
  await writeFile(join(dir, `${name}.md`), text);
  return { loader: createPromptLoader(dir), file: join(dir, `${name}.md`) };
}

const valid = '---\njob: grader\ndescription: Grade one answer.\nvariables: [question, answer]\n---\nQuestion: {{question}}\nAnswer: {{ answer }}\n';

async function problem(promise: Promise<unknown>): Promise<{ field: string; message: string; file: string }> {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(PromptError);
  return error as PromptError;
}

describe('prompt loader', () => {
  it('loads the shipped Test button prompt', async () => {
    const prompt = await createPromptLoader().load('system/test');
    expect(prompt).toMatchObject({ id: 'system/test', job: 'system', variables: [] });
    expect(prompt.body).toContain('"reply"');
  });

  it('reads job, description, variables and body', async () => {
    const { loader } = await loaderWith('grading/answer', valid);
    expect(await loader.load('grading/answer')).toMatchObject({ id: 'grading/answer', job: 'grader', description: 'Grade one answer.', variables: ['question', 'answer'] });
  });

  it('fills the variables in', async () => {
    const { loader } = await loaderWith('grading/answer', valid);
    expect(await loader.render('grading/answer', { question: 'Why?', answer: 'Because.' })).toBe('Question: Why?\nAnswer: Because.');
  });

  it('rejects a missing variable and an unexpected one', async () => {
    const { loader } = await loaderWith('grading/answer', valid);
    expect((await problem(loader.render('grading/answer', { question: 'Why?' }))).message).toContain('"answer"');
    expect((await problem(loader.render('grading/answer', { question: 'q', answer: 'a', extra: 'x' }))).message).toContain('"extra"');
  });

  it('names the file and field when the job is missing or unknown', async () => {
    const missing = await loaderWith('grading/a', '---\ndescription: d\n---\nbody\n');
    expect(await problem(missing.loader.load('grading/a'))).toMatchObject({ file: missing.file, field: 'job' });
    const unknown = await loaderWith('grading/b', '---\njob: poet\ndescription: d\n---\nbody\n');
    expect((await problem(unknown.loader.load('grading/b'))).field).toBe('job');
  });

  it('names the field for an empty description and a bad variable name', async () => {
    const empty = await loaderWith('grading/c', '---\njob: grader\ndescription: ""\n---\nbody\n');
    expect((await problem(empty.loader.load('grading/c'))).field).toBe('description');
    const bad = await loaderWith('grading/d', '---\njob: grader\ndescription: d\nvariables: ["two words"]\n---\nbody\n');
    expect((await problem(bad.loader.load('grading/d'))).field).toBe('variables');
  });

  it('rejects a placeholder that is not declared', async () => {
    const { loader } = await loaderWith('grading/e', '---\njob: grader\ndescription: d\n---\nHello {{name}}\n');
    expect(await problem(loader.load('grading/e'))).toMatchObject({ field: 'body', message: expect.stringContaining('"name"') });
  });

  it('rejects a file without front matter', async () => {
    const { loader } = await loaderWith('grading/f', 'just text\n');
    expect((await problem(loader.load('grading/f'))).field).toBe('(file)');
  });

  it('names a missing prompt file', async () => {
    const loader = createPromptLoader(await tempDir());
    expect((await problem(loader.load('system/nope'))).field).toBe('(file)');
  });

  it('refuses ids that could leave the prompts folder', async () => {
    const loader = createPromptLoader(await tempDir());
    expect((await problem(loader.load('../secrets'))).field).toBe('id');
  });
});
