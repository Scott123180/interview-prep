# Files (016)

## `config/stt.yaml` (repo defaults, read only) and `~/.config/interview-prep/stt.yaml`

```yaml
# Speech to text runs on this computer; audio never leaves it.
model: small          # tiny | base | small | medium | large-v3 (base is faster on CPU-only computers)
device: auto          # auto (GPU, else CPU) | cuda | cpu
start_at_launch: false
keep_audio: false     # keep the audio of your answers in the session folder (for replay)
```

The personal file overrides key by key; invalid keys are reported (file and field) and ignored.

## `config/fillers.yaml`

```yaml
fillers: [um, uh, er, ah, hmm, like, you know, i mean, sort of, kind of, basically, actually, literally]
```

## Session front matter (006 format, two optional keys)

```yaml
answer_by: push-to-talk          # typing | push-to-talk | hands-free; absent = typing
delivery:
  - answer: 1                    # the 1st "**You:**" message of the transcript
    seconds: 104.2
    words: 251
    wpm: 145
    fillers: { total: 3, counts: { um: 2, you know: 1 } }
    pauses: { count: 1, longest: 4.2 }
    audio: audio/answer-1.webm   # only when keep audio was on
```

The transcript body is unchanged. A file without these keys reads as before.

## `sessions/<id>/audio/answer-<n>.<ext>`

The recording as the browser made it (`webm`; `ogg` or `m4a` when the browser recorded those),
written atomically, only when keep audio is on. `<n>` matches `delivery[].answer`.
