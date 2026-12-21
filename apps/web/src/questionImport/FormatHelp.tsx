const MARKDOWN = `---
category: people-management
subcategory: performance
levels: [em, senior_em]
tags: [performance, feedback]
follow_ups:
  - What if the plan hadn't worked?
signals:
  - Diagnosed the cause before acting
---
Tell me about a time you managed an engineer
who was underperforming.`;

const YAML = `questions:
  - text: Design a URL shortener.
    category: system-design
  - text: Tell me about a project that failed.`;

const CSV = `text,category,subcategory,tags
"Design a chat app, with presence",system-design,real-time,chat;websockets
Tell me about a project that failed,,,`;

/** The accepted file formats, shown inline so questions can be written by hand (wireframe note 3, contracts/files.md). */
export function FormatHelp() {
  return (
    <section className="card format-help" aria-labelledby="format-title">
      <h2 id="format-title">File format</h2>
      <p className="hint">
        Fields: <code>text</code> (or <code>question</code>), <code>title</code>, <code>category</code> (or <code>type</code>), <code>subcategory</code>,{' '}
        <code>tracks</code>, <code>levels</code>, <code>difficulty</code>, <code>tags</code>, <code>signals</code>, <code>follow_ups</code>. Only the text is required;
        a missing category is guessed for you to check.
      </p>
      <h3>Markdown (.md): one question per file, as in your library</h3>
      <pre className="code-block">{MARKDOWN}</pre>
      <h3>YAML (.yaml) or JSON (.json): a list of questions</h3>
      <pre className="code-block">{YAML}</pre>
      <h3>CSV (.csv): a header row, one question per row</h3>
      <pre className="code-block">{CSV}</pre>
      <p className="hint">In CSV cells, separate list items with <code>;</code>.</p>
    </section>
  );
}
