import { extname } from 'node:path';
import { INBOX_EXTENSIONS, INBOX_LIMITS } from '@interview-prep/shared';
import PostalMime, { type Address } from 'postal-mime';
import { extractText, getDocumentProxy } from 'unpdf';

/** A file read into an item's title and text, or why it cannot be. */
export type FileText = { ok: true; title: string; text: string } | { ok: false; message: string };

const TITLE_MAX = 80;
const refuse = (message: string): FileText => ({ ok: false, message });
const baseName = (name: string) => name.slice(0, name.length - extname(name).length) || name;

/** The first non-empty line, as a title for pasted text. */
export function titleOfText(text: string): string {
  const line = text.split('\n').map((l) => l.trim()).find(Boolean) ?? 'Pasted text';
  return line.slice(0, TITLE_MAX);
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

/** A plain reading of an HTML email body: paragraphs and breaks become newlines, tags go. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#?\w+);/g, (m, e: string) => ENTITIES[e.toLowerCase()] ?? m)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const addressText = (a: Address) => ('address' in a && a.address ? (a.name ? `${a.name} <${a.address}>` : a.address) : a.name);

async function emailText(bytes: Uint8Array): Promise<{ title: string | undefined; text: string }> {
  const mail = await PostalMime.parse(bytes);
  const headers = [
    mail.from ? `From: ${addressText(mail.from)}` : '',
    mail.to?.length ? `To: ${mail.to.map(addressText).join(', ')}` : '',
    mail.date ? `Date: ${mail.date}` : '',
    mail.subject ? `Subject: ${mail.subject}` : '',
  ].filter(Boolean);
  const body = (mail.text?.trim() || htmlToText(mail.html ?? '')).replace(/\r\n/g, '\n');
  return { title: mail.subject?.trim() || undefined, text: `${headers.join('\n')}\n\n${body}` };
}

async function pdfText(bytes: Uint8Array): Promise<string> {
  const { text } = await extractText(await getDocumentProxy(new Uint8Array(bytes)), { mergePages: true });
  return text;
}

async function readText(ext: string, bytes: Uint8Array): Promise<{ title?: string; text: string }> {
  if (ext === '.eml') return emailText(bytes);
  if (ext === '.pdf') return { text: await pdfText(bytes) };
  return { text: new TextDecoder('utf-8').decode(bytes) };
}

/** A dropped or watched file as an item's title and text (FR-004, FR-005; D-134). */
export async function textOfFile(name: string, bytes: Uint8Array): Promise<FileText> {
  const ext = extname(name).toLowerCase();
  if (!(INBOX_EXTENSIONS as readonly string[]).includes(ext)) return refuse(`“${name}” is not a .txt, .md, .eml or .pdf file.`);
  if (bytes.byteLength > INBOX_LIMITS.fileBytes) return refuse(`“${name}” is larger than 1 MB, the most the inbox reads.`);
  let read: { title?: string; text: string };
  try {
    read = await readText(ext, bytes);
  } catch {
    return refuse(`“${name}” could not be read as a ${ext} file.`);
  }
  const text = read.text.replace(/\r\n/g, '\n').trim();
  if (text === '') return refuse(ext === '.pdf' ? `“${name}” has no text to read (it may be a scanned image).` : `“${name}” is empty.`);
  if (text.length > INBOX_LIMITS.textChars) return refuse(`“${name}” holds more than 200,000 characters of text, the most the inbox reads.`);
  return { ok: true, title: (read.title ?? baseName(name)).slice(0, TITLE_MAX), text };
}
