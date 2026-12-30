# Files: Offers and negotiation

## `offers/<role-slug>.yaml`

```yaml
# An offer (024): the terms for one role. Edit by hand or on the Offers screen.
role: northwind-robotics-senior-em-autonomy-platform
level_name: Senior EM
level: senior_em
currency: USD
base: 245000
bonus_percent: 15
equity:
  kind: rsu
  value: 600000
  years: 4
  cliff_months: 12
sign_on: 40000
team:
  name: Autonomy platform
  size: 14
team_match: false
work: hybrid
decide_by: 2027-01-30
status: open
notes: Recruiter said the band tops out near 265k.
source: typed
created: 2026-12-30T10:00:00.000Z
updated: 2026-12-30T10:00:00.000Z
```

Options grant:

```yaml
equity:
  kind: options
  percent: 0.08
  strike: 4.1
  years: 4
  cliff_months: 12
```

- Keys are snake_case; absent optional fields are left out; unknown keys are dropped on save.
- A file that is not valid YAML or breaks the schema is listed as `{ file, field, message }` and left
  out of the view; it is never rewritten by the app until the person saves the offer again.
- `priorities.yaml` in the same folder is never read as an offer.

## `offers/priorities.yaml`

```yaml
# What matters to you (024): the coach weighs offers against these.
priorities: [level, scope, team, equity]
updated: 2026-12-30T10:00:00.000Z
```

## Coach conversation front matter (015) additions

```yaml
mode: offers
offer: ferrous-pay-engineering-manager-payments
sources: { plan: false, roles: null, sessions: false, inbox: false, stories: false, offers: true }
```

## Inbox change log line (010) for offer terms

```json
{"id":"c7","at":"…","item":"2026-12-30-ferrous-offer","suggestion":"s2","type":"offer","role":"ferrous-pay-engineering-manager-payments","summary":"Offer terms: Ferrous Pay · EM II","before":null,"after":{"slug":"ferrous-pay-engineering-manager-payments","updated":"…"}}
```
