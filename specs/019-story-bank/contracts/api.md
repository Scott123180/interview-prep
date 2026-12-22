# API: Story bank (019)

All under `/api`. Errors use the app's `{ error: { code, message, fields? } }` shape.

| Method | Path | Body / query | Answer |
|--------|------|--------------|--------|
| GET | `/stories` | — | `StoryBankView { library, stories: Story[], competencies: Competency[], roles: {slug,name,active}[], issues: FileIssue[] }` |
| GET | `/stories/draft` | `?session=<id>&question=<n>` | `StoryDraft { input: StoryInput, source: 'feedback', sourceRef, from: string }`; 404 no session/report/question |
| GET | `/stories/fit` | `?question=<id>` | `{ stories: { slug, title, fit, lastRehearsed }[] }` (strong first, then newest rehearsed, then title) |
| GET | `/stories/:slug` | — | `StoryView { story, rehearsals: RehearsalStats, competencies, roles }`; 404 |
| POST | `/stories` | `StoryInput & { source?, sourceRef? }` | 201 `StoryView`; 422 with fields; 409 `no_library`/`read_only` |
| PUT | `/stories/:slug` | `StoryInput` | `StoryView` (draft cleared) |
| PUT | `/stories/:slug/strength` | `{ strength: 1-5 }` | `StoryView` |
| DELETE | `/stories/:slug` | — | `{ deleted: slug }` |
| POST | `/stories/:slug/rehearse` | `{ answerBy?, interviewerVoice? }` | 201 `{ session: SessionView, fallback: boolean, competency: string \| null }`; 422 no question |

Changed:

- `POST /api/sessions` accepts `setup.story`; 422 `invalid_setup` field `story` when the story is gone.
- `GET /api/sessions/:id/feedback` report may carry `story`.
- Inbox suggestions may have kind `story-candidate`; apply/undo as before; undo may answer 409
  `changed_since` for an edited draft.
- `GET /api/picks`: `PickView.start` and source `story`.
- Coach sources carry `stories`; the context summary has a `stories` part.
- Plan `ItemView.story`.
