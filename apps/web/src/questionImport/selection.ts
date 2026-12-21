import { IMPORT_EXTENSIONS, IMPORT_LIMITS, type ImportFile } from '@interview-prep/shared';

/** The path a file is shown and sent with: relative to the chosen folder, or its name. */
export const pathOf = (f: File) => f.webkitRelativePath || f.name;

const isHidden = (path: string) => path.split('/').some((part) => part.startsWith('.'));
const extension = (path: string) => path.slice(path.lastIndexOf('.')).toLowerCase();
const isSupported = (path: string) => path.includes('.') && (IMPORT_EXTENSIONS as readonly string[]).includes(extension(path));
const isReadable = (f: File) => isSupported(pathOf(f)) && f.size <= IMPORT_LIMITS.maxFileBytes;

/** The chosen files without hidden files or anything inside a hidden folder (FR-004). */
export const visibleFiles = (files: readonly File[]) => files.filter((f) => !isHidden(pathOf(f)));

/** What the batch is named after: the chosen folder, the one file, or "<first> and N more" (FR-022). */
export function sourceLabel(files: readonly File[]): string {
  const folders = new Set(files.map((f) => (pathOf(f).includes('/') ? pathOf(f).split('/')[0] : undefined)));
  const [folder] = folders;
  if (folders.size === 1 && folder) return folder;
  const first = files[0] ? pathOf(files[0]) : 'files';
  return files.length > 1 ? `${first} and ${files.length - 1} more` : first;
}

export type Selection = { ok: true; files: ImportFile[] } | { ok: false; message: string };

/** The files to send for a preview: supported files within the size limit are read as text; the rest are sent so they are listed. */
export async function readSelection(files: readonly File[]): Promise<Selection> {
  if (files.length > IMPORT_LIMITS.maxFiles) return { ok: false, message: `You chose ${files.length} files; one import reads at most ${IMPORT_LIMITS.maxFiles}. Choose fewer files.` };
  const total = files.filter(isReadable).reduce((sum, f) => sum + f.size, 0);
  if (total > IMPORT_LIMITS.maxBatchBytes) return { ok: false, message: 'These files hold more than 5 MB, the most one import reads. Choose fewer files.' };
  const read = await Promise.all(files.map(async (f) => (isReadable(f) ? { path: pathOf(f), size: f.size, text: await f.text() } : { path: pathOf(f), size: f.size })));
  return { ok: true, files: read };
}
