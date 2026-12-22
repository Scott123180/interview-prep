# Files (017)

## `config/tts.yaml` (repo defaults, read only) and `~/.config/interview-prep/tts.yaml`

```yaml
# Voices are made on this computer with Piper; no text or audio leaves it.
interviewer_voice: auto     # auto, or an installed voice id such as en_US-ryan-medium
coach_voice: auto           # auto picks a different English voice than the interviewer's when one is installed
speed: 1.0                  # 0.7 (slower) to 1.3 (faster)
voices_dir: ~/.local/share/piper-voices
start_at_launch: false
```

The personal file overrides key by key; invalid keys are reported and ignored.

## Voices folder

`<voices_dir>/<id>.onnx` and `<id>.onnx.json` (Piper's format). Downloads write `<file>.part` and
rename when complete.

## Cache

`$XDG_CACHE_HOME/interview-prep/tts/<sha256>.wav` (default `~/.cache/...`), at most 100 MB, safe
to delete at any time.

## Session front matter (one optional key)

```yaml
interviewer_voice: true     # Practice's "Interviewer voice"; absent = off (sessions before 017)
```

`Delete all saved audio` removes `audio:` from `delivery` entries and the `audio/` folder.
