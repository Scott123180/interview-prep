# Files: AI settings and prompts

## config/ai.yaml (repository, read only)

```yaml
# Provider, model and effort per AI job (constitution V, D-004).
# Your own choices from Settings are saved to ai.yaml next to the app config
# (~/.config/interview-prep/ai.yaml) and override these job by job (D-063).
# provider: claude | antigravity (Gemini through agy; not for research in v1)
# effort:   claude low|medium|high|xhigh|max; antigravity: the efforts `agy models` lists
jobs:
  interviewer: { provider: claude, model: claude-opus-5-5, effort: low }
  coach:       { provider: claude, model: claude-opus-5-5, effort: medium }
  grader:      { provider: claude, model: claude-opus-5-5, effort: high }
  planner:     { provider: claude, model: claude-opus-5-5, effort: high }
  extraction:  { provider: claude, model: claude-opus-5-5, effort: low }
  research:    { provider: claude, model: claude-opus-5-5, effort: medium }
```

## <config dir>/ai.yaml (personal, written by Settings)

Same shape; every job and field optional. Example after two changes:

```yaml
# Interview Prep AI settings. Edited by Settings; safe to edit by hand.
jobs:
  grader: { provider: claude, model: claude-sonnet-5-5, effort: high }
  interviewer: { provider: antigravity, model: gemini-4-hydrogen, effort: low }
```

## prompts/<folder>/<name>.md

```markdown
---
job: system            # interviewer | coach | grader | planner | extraction | research | system
description: Connection check used by the Settings Test button.
variables: []          # names used as {{name}} in the body
---
You are the connection check of an interview practice app. …
```
