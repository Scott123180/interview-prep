# Data model: Coach dictation

No stored data changes. Screen and module state only:

- **MessageMode** = `'push-to-talk' | 'hands-free' | 'typing'` (the shared `AnswerBy`). Wanted mode is `undefined` until you pick one; the mode in effect is `defaultMessageMode(available, hasStarter)` until then, and Typing whenever speech to text is not ready.
- **Draft** = `{ key: string; text: string }`, key = `<conversation id or new>:<coach mode>:<subject id>`; a different key starts from the starter text.
- **VoiceTake** = `{ id?: string; transcript: Transcript }`: what a transcriber returns; live sessions get `id` (the saved recording), the coach does not.
- **Voice state machine**: unchanged from 016 (`idle → recording → transcribing → review → idle`, `failed`).
