# Filming Loopi

These scripts drive the private Loopi web preview in Chrome and save every frame of an interaction at an
exact 30 fps, however slow the machine is: Playwright's fake clock freezes the app's time, and each frame
advances it by 1/30 s before the screenshot. The app's animations are functions of time, so the result is
exactly what a phone shows.

## The key

The preview is behind a key. **Never put it in a file in this repository.** Pass it in the environment for
the session only:

```powershell
$env:LOOPI_PREVIEW_KEY = "…"
```

`lib.py` sends it once to unlock the preview (the same `?key=` URL the preview gives you), and the browser
profile keeps the cookie, like a normal session. Profiles and raw frames live in `~/.loopi-capture/`, outside
the repo and outside OneDrive (set `LOOPI_CAPTURE_DIR` to move them). To use a local preview instead, set
`LOOPI_PREVIEW_URL=http://127.0.0.1:4173` and run the app's `npm run preview:serve`.

## Needs

- Python 3.13 with `playwright` (`py -3.13 -m pip install playwright`)
- Google Chrome (Playwright's own Chromium can't play H.264, so QA uses Chrome too)
- ffmpeg on the PATH

## Scenes

| Command | Film(s) |
| --- | --- |
| `py -3.13 scene_onboarding.py` | `onboarding` (fresh learner, so onboarding plays). Saves profile `onboarding`; copy it to `profiles/base` as the starting learner for the rest |
| `py -3.13 scene_modes.py plan\|order\|predict\|bug\|write` | `mode-*`: one real attempt per mode, wrong answer first |
| `py -3.13 scene_more.py guide-l1\|guide-l2\|guide-l3` | Picture it stories |
| `py -3.13 scene_more.py path\|wardrobe\|home\|hidehint\|rack\|island\|stepthrough` | the rest |
| `py -3.13 scene_more.py worlds` | stills of each visual-guide setting |
| `py -3.13 encode_all.py [film…]` | encodes into `public/showcases/loopi/media/` and updates `films.json` |

Each scene marks chapters with `f.cue(...)` while it films. `encode_all.py` turns them into chapters, trims
the ends, crops detail films and writes one still per chapter.

Some scenes use the preview's developer options (god mode opens every level so Loopi can travel the whole
Path, and Practice before five solves). The case study never presents what god mode unlocks as earned.

## When the app changes

Re-run the affected scene, then `encode_all.py` for it. Captions that quote the app (button labels and
feedback) live in `src/showcases/loopi/content.ts`; check them against the new film.
