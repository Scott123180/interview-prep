# Data model: App shell (001)

## Destination (web, static data)

| Field | Type | Rule |
|-------|------|------|
| `id` | string | unique, kebab-case: `today`, `roles`, `plan`, `practice`, `question-bank`, `story-bank`, `history`, `coach`, `inbox`, `settings` |
| `label` | string | nav text, wireframe wording |
| `path` | string | `/<id>` |
| `purpose` | string | one sentence, from the wireframe screen purpose |
| `milestone` | `M1`..`M8` \| null | null only for Settings (built now) |
| `covers` | string[] | sub-screen paths highlighted under this item (e.g. `/roles/`, `/offers`) |
| `bottom` | boolean | true only for Settings |

Order is the wireframe order. Ten entries.

## AppConfig (file: `config.yaml`)

```yaml
# Interview Prep app settings. Edited by Settings; safe to edit by hand.
library: ~/InterviewPrep
```

| Field | Type | Rule |
|-------|------|------|
| `library` | string, optional | path as typed; absolute or `~/…`; default `~/InterviewPrep` |
| other keys | any | preserved on write (later features add keys) |

Location: `INTERVIEW_PREP_CONFIG`, else `$XDG_CONFIG_HOME/interview-prep/config.yaml`, else
`~/.config/interview-prep/config.yaml`.

States: **missing** (default used, nothing written), **valid**, **invalid** (YAML error or a
wrong-typed field: default used, error reported with file and field, saving refused for YAML
errors).

## LibrarySetting (API shape, `packages/shared`)

| Field | Type | Meaning |
|-------|------|---------|
| `path` | string | as stored or default, as typed |
| `resolvedPath` | string | absolute, `~` expanded |
| `exists` | boolean | folder exists on disk |
| `isDefault` | boolean | no saved choice |
| `configFile` | string | config file location (shown to the user) |
| `configError` | `{ file, field, message }` \| undefined | present when the config file is invalid |

## Validation of a new library path (in order)

1. Trimmed; empty → `required` "Enter a folder path."
2. Not absolute and not `~` / `~/…` → `not_absolute` "Use a full path that starts with / or ~/."
3. Exists and is not a directory → `not_a_directory` "That path is a file, not a folder."
4. Create with parents; `EACCES`/`EPERM`/`EROFS` → `not_writable` "The folder can't be created
   here: permission denied." Other errors → `cannot_create` with the system message.
5. Exists but not writable → `not_writable` "The folder isn't writable."
