# API: Offers and negotiation

All under `/api`. Errors use the app's `ApiError` (`code`, `message`, `fields`). `:role` is a role
slug.

| Method | Path | Body | Answer |
|--------|------|------|--------|
| GET | `/offers` | — | `OffersView` (no library: `library: false`, empty lists) |
| GET | `/offers/:role` | — | `{ offer: Offer \| null, role: OfferRole, track: ScaleTrack, coach: AiUsed }` (a new offer's form starts from the role: their level name and confirmed level); 404 `not_found` for an unknown role |
| PUT | `/offers/:role` | `OfferInput` | `Offer` (201 when created, 200 when replaced); 422 `validation_failed` with every bad field; 404 unknown role; 409 `config_invalid` without a library |
| PUT | `/offers/:role/status` | `{ status: 'open' \| 'accepted' \| 'declined' }` | `Offer`; 404 when there is no offer |
| DELETE | `/offers/:role` | — | `{ deleted: <role> }`; 404 when there is no offer |
| PUT | `/priorities` | `{ priorities: Priority[] }` | `{ priorities }` (stored in list order, duplicates removed) |

## Coach (015) changes

- `POST /api/coach/conversations` with `mode: 'offers'` accepts `subject: null` or
  `{ kind: 'offer', id: <role> }`; any other subject kind is 422 (`subject`); an unknown offer is
  404.
- `POST /api/coach/context` accepts the same and `sources.offers`.
- `GET /api/coach` (`CoachHome`) gains `offers: { slug, label }[]`.
- `ConversationView.subject.kind` may be `offer`.

## Inbox (010) changes

- Suggestions may have `kind: 'offer'`. `POST …/suggestions/:sid/apply` with an `edit` body uses the
  offer kind's fields; 409 `no_role` when the item has no role.
- `POST /api/inbox/changes/:id/undo` for an offer line: 409 `changed_since` ("The offer changed
  since; edit it on the Offers screen instead.") when the offer was edited after the apply.
