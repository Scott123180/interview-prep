# UI: Settings › AI, per job (wireframe app-settings notes 1, 2)

Placed above the Library section on `/settings`. Region `AI, per job` (h2).

- **Test mode notice** (only in test mode): "Test mode: AI calls use the fake provider."
- **CLI lines**: "Claude Code CLI: signed in · 2.1.353" / "Antigravity CLI (Gemini): not
  installed. Install it …" and a "Refresh status" button.
- **Table** (inside a horizontally scrolling wrapper, caption visually hidden "AI provider, model
  and effort per job"): columns Job, Provider, Model, Effort, Status, Test.
  - Provider select `aria-label="<Job> provider"`: Claude; Gemini (agy). Gemini option disabled
    with its reason in the option text ("Gemini (agy) — Claude only for research" /
    "Gemini (agy) — Antigravity CLI not available") for research or when no Gemini models are
    listed (unless the row already uses Gemini).
  - Model select `aria-label="<Job> model"`: Claude list (+ "<id> (custom)" when needed) or the
    Gemini families (+ the configured one when not listed, "(not offered)").
  - Effort select `aria-label="<Job> effort"`: provider efforts as above. The research row shows
    "web tools" beside the effort.
  - Status cell: "ready", the reason, "Testing…", "works · 2.4 s" or the failure message.
  - Button "Test" with `aria-label="Test <Job>"`; disabled while that row tests or Test all runs.
  - Rows Speech to text and Voices: "Local sidecar (M5)" spanning three columns, status "later".
- **Footer**: "Cloud jobs send transcripts, role and plan data to the provider you choose
  (Anthropic for Claude, Google for Gemini). Audio never leaves this computer. If a provider
  fails, the app tells you and never switches provider on its own." Button "Test all".
- **Status region** (`role="status"`): "Saved: Grader uses Claude · Sonnet 5.5 · effort high.",
  save errors, "Status refreshed.", "Tested 6 jobs: 6 work." Errors from saving revert the row.
- **Settings file line**: "AI settings are stored in <personal file>; defaults in config/ai.yaml."
  plus one warning per config error naming file and field.
