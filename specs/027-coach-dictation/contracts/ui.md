# UI contract: Coach composer (027)

Inside the Coach screen's main column, below the conversation:

- Card `form`/`section` with a `fieldset` legend **"Message by"**: radios "Push to talk", "Hands-free", "Typing". Voice radios disabled with "Checking…" or "Unavailable"; when unavailable a hint gives the reason and a link "Settings" to `/settings#speech-title`.
- Voice modes: hint "Your voice is transcribed on this computer; only the text you send goes to the coach." Then region **"Talk to the coach"** with the mic button (aria-label "Talk to the coach" / "Stop recording"), `#voice-status` (`role=status`), recording time and level while recording; region "Review before sending" with textbox "Transcript", buttons **Send**, Re-record, Discard; hands-free countdown "Sending in N…" with "Cancel auto-send".
- Typing: textbox "Message the coach" (placeholder "Type to the coach"), Send, Ctrl/Cmd+Enter.
- While the coach replies (any mode): button "Stop" (aria-label "Stop the reply").
- Blocked reasons on the mic status: "Choose a library folder in Settings first.", "Pick a session to debrief first.", "Open a question to prep first.", "Loading the conversation…", "This conversation's subject was deleted.", "The coach is replying…".

Server endpoints used (unchanged): `GET /api/settings/stt`, `POST /api/stt/transcribe` (audio body, returns `Transcript`), the coach conversation endpoints of 015.
