import type { InboxItem, Role } from '@interview-prep/shared';

/** An unextracted pasted item; tests override what they need. */
export function makeItem(overrides: Partial<InboxItem> = {}): InboxItem {
  return {
    id: '2026-12-21-re-phone-screen', title: 'Re: Phone screen', source: 'paste', fileName: null, received: '2026-12-21T10:00:00.000Z',
    status: 'new', role: null, roleQuote: null, extraction: null, suggestions: [], text: 'Hi, let us book a phone screen on January 6.',
    file: '/library/inbox/2026-12-21-re-phone-screen.md', ...overrides,
  };
}

/** A role with every optional field empty; tests override what they need. */
export function makeRole(overrides: Partial<Role> = {}): Role {
  return {
    slug: 'larkspur', company: 'Larkspur Systems', title: 'Engineering Manager', track: 'em', levelName: null, level: null, suggestion: null,
    stage: 'applied', applied: null, next: null, rounds: [], contacts: [], links: [], values: [], jobDescription: null, notes: null,
    lesson: null, archived: false, created: '2026-12-01T09:00:00.000Z', updated: '2026-12-01T09:00:00.000Z', ...overrides,
  };
}

/** A one-page PDF whose text layer holds `lines` (for the PDF reader's tests). */
export function makePdf(lines: string[]): Uint8Array {
  const escape = (l: string) => l.replace(/[()\\]/g, (c) => `\\${c}`);
  const content = ['BT', '/F1 12 Tf', '72 720 Td', '14 TL', ...lines.map((l) => `(${escape(l)}) Tj T*`), 'ET'].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}

/** A plain-text email with quoted-printable body. */
export const EML = [
  'From: Dana Ruiz <dana@larkspur.example>',
  'To: me@example.com',
  'Subject: Phone screen with Larkspur',
  'Date: Mon, 21 Dec 2026 10:00:00 +0000',
  'Content-Type: text/plain; charset=utf-8',
  'Content-Transfer-Encoding: quoted-printable',
  '',
  'Hi, let=E2=80=99s book a phone screen on January 6.',
  '',
].join('\r\n');
