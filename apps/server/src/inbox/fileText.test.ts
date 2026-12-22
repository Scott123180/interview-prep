import { describe, expect, it } from 'vitest';
import { textOfFile, titleOfText } from './fileText.ts';
import { EML, makePdf } from './testing.ts';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('textOfFile', () => {
  it('reads .txt and .md as text, titled by the file name', async () => {
    expect(await textOfFile('hm-call.txt', bytes('  HM call notes\n'))).toEqual({ ok: true, title: 'hm-call', text: 'HM call notes' });
    expect(await textOfFile('Notes.MD', bytes('# Notes'))).toEqual({ ok: true, title: 'Notes', text: '# Notes' });
  });

  it('reads an .eml as its headers and decoded plain-text body, titled by the subject', async () => {
    const read = await textOfFile('mail.eml', bytes(EML));
    expect(read).toEqual({
      ok: true,
      title: 'Phone screen with Larkspur',
      text: 'From: Dana Ruiz <dana@larkspur.example>\nTo: me@example.com\nDate: 2026-12-21T10:00:00.000Z\nSubject: Phone screen with Larkspur\n\nHi, let’s book a phone screen on January 6.',
    });
  });

  it('turns an HTML-only email body into text', async () => {
    const html = EML.replace('text/plain', 'text/html').replace('Hi, let=E2=80=99s book', '<p>Hi,</p><p>let&#39;s <b>book</b>');
    const read = await textOfFile('mail.eml', bytes(html));
    expect(read.ok && read.text.endsWith("Hi,\n\nlet's book a phone screen on January 6.")).toBe(true);
  });

  it('reads the text layer of a PDF, and refuses one without text', async () => {
    expect(await textOfFile('kestrel-staff-swe.pdf', makePdf(['Kestrel Health', 'Staff Software Engineer (L6)']))).toEqual({
      ok: true, title: 'kestrel-staff-swe', text: 'Kestrel Health\nStaff Software Engineer (L6)',
    });
    expect(await textOfFile('scan.pdf', makePdf([]))).toEqual({ ok: false, message: expect.stringContaining('has no text') });
    expect(await textOfFile('broken.pdf', bytes('not a pdf'))).toEqual({ ok: false, message: expect.stringContaining('could not be read') });
  });

  it('refuses other types, empty files and files over 1 MB', async () => {
    expect(await textOfFile('offer.docx', bytes('x'))).toEqual({ ok: false, message: '“offer.docx” is not a .txt, .md, .eml or .pdf file.' });
    expect(await textOfFile('empty.txt', bytes('  \n'))).toEqual({ ok: false, message: '“empty.txt” is empty.' });
    expect(await textOfFile('big.txt', new Uint8Array(1_000_001))).toEqual({ ok: false, message: '“big.txt” is larger than 1 MB, the most the inbox reads.' });
  });
});

describe('titleOfText', () => {
  it('uses the first non-empty line, cut to 80 characters', () => {
    expect(titleOfText('\n\n  Hi Sam,  \nMore')).toBe('Hi Sam,');
    expect(titleOfText('x'.repeat(100))).toHaveLength(80);
  });
});
