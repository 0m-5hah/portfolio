# Loopi showcases

Portable components that show Loopi working, built from the real app rather than mock-ups. They power the
case study at `/work/loopi/`, and are written so the same files can go on a redesigned learnloopi.com, a
standalone product walkthrough, the portfolio home page or a marketing film without changes.

- **No framework.** Each showcase is a custom element (`<loopi-…>`) in plain TypeScript. They work in
  Astro, plain HTML, React, Vue or anything else that renders HTML.
- **No scroll coupling.** A showcase never reads the page's scroll. Scroll-driven playback goes through
  `trackProgress()` in `core/scroll.ts`, or any code that sets `film.progress`.
- **Content, data, media and behaviour live apart.** Words are in `loopi/content.ts`, generated data in
  `loopi/data/`, films in `public/showcases/loopi/media/`, behaviour in the element files, and styles in
  `loopi/showcases.css`, all set through CSS custom properties.
- **Nothing depends on the private preview.** The preview is only used, by hand, to capture films. Published
  sites serve the encoded files.

## What's here

```
src/showcases/
  core/
    env.ts            small helpers: reduced motion, media URLs, lazy loading, element builder
    scroll.ts         trackProgress(track, cb): 0–1 progress of a tall element; stepAt()
    film.ts           <loopi-film> and the film registry
  loopi/
    index.ts          registers every element; the one import a host needs
    content.ts        every word the showcases show
    showcases.css     styles, themable with --lo-* variables
    onboarding.ts     <loopi-onboarding>
    picture.ts        <loopi-picture>
    trace.ts          <loopi-trace>
    modes.ts          <loopi-modes>
    rating.ts         <loopi-rating>   (maths in rating-model.ts)
    cast.ts           <loopi-cast>
    trail.ts          mountTrail(): the page-level line Loopi hangs from (optional)
    data/
      films.json          every film's size, duration and chapters (generated)
      trace-shopping.json real interpreter traces and line explanations (generated)
      rating.json         placement bank ratings and reference results (generated)
  build.mjs           standalone bundle for sites without a bundler
  demo/index.html     a standalone walkthrough using every element
public/showcases/loopi/media/   films (.mp4) and stills (.webp)
tools/loopi-capture/            filming the app (Python + Playwright + ffmpeg)
tools/loopi-data/               generating the data from the app's own code (Node)
```

## The elements

Every element renders its own markup when it connects. Anything you put inside it is a fallback for
visitors without JavaScript and is replaced.

### `<loopi-film>`

One captured film of the app, or any video.

| Attribute | Values | |
| --- | --- | --- |
| `film` | an id from `films.json` | size, duration and chapters come from the manifest |
| `src` | a video URL | for media outside the manifest, such as a 3D render; set `chapters` as a property |
| `frame` | `phone` (default), `detail`, `none` | the device frame, a rounded crop, or nothing |
| `playback` | `auto` (default), `scroll`, `chapter`, `manual` | see below |
| `segment` | `start-end` in seconds | auto: loop only this range |
| `scroll-track` | CSS selector | scroll: an ancestor whose progress drives the film |
| `label` | text | what the film shows, for screen readers |

- `auto` plays and loops while it's on screen and pauses off screen. A pause button appears on hover and focus.
- `scroll` follows `film.progress = 0…1`, set by `scroll-track` or by your own code.
- `chapter` plays one chapter when you set `film.chapter = i`, then holds its last frame.
- `manual` only moves when you call `play()`, `pause()`, `seek(seconds)`, `playFrom(seconds)` or `playSegment(a, b)`.

Events: `filmchapter` (`detail: { index, chapter }`) whenever the visible chapter changes, and `filmend`
when it reaches the end (cancel it to stop the loop).

Videos load only when the element comes near the viewport. Until a frame is ready, and whenever video can't
play (reduced motion, data saver, a browser without H.264), it shows the chapter's still image.

### `<loopi-onboarding>`

The whole first run (launch mark, the i becoming Loopi, lasso, fall, the "?" hook, placement, the swing on
the progress bar, the portal) with a caption per moment and a map of the onboarding world.

- `drive="scroll"` with `scroll-track="[data-showcase-track]"`: put it in a tall element with a sticky child.
  Each moment gets an equal share of the scroll, with a short hold at both ends for reading.
- `drive="auto"`: plays and loops; captions follow the film.
- `map="off"` hides the world map.
- Reduced motion, or `drive="storyboard"`: every moment as a still with its caption.

```html
<div class="track" data-showcase-track style="height: 700vh">
  <div style="position: sticky; top: 0; height: 100vh">
    <loopi-onboarding drive="scroll" scroll-track="[data-showcase-track]"></loopi-onboarding>
  </div>
</div>
```

Collapse the track for reduced motion yourself (`height: auto`, `position: static`), as the demo does.

### `<loopi-picture>`

A "Picture it" story with each button press translated into the line of code it acts out. Tabs switch
between the stories in `content.ts` (`stories="guide-l1,guide-l3"` limits them). Choosing a beat jumps the
film to it.

### `<loopi-trace>`

Step through the Level 3 shopping loop in C# or Python, change Loopi's starting money, and tap any line for
its Beginner, Syntax and Developer explanation. `language="python"` opens with Python; `autoplay` steps on
its own while visible (never with reduced motion). Arrow keys step when it has focus.

Every value it shows was produced by Loopi's interpreters and explainer at build time
(`tools/loopi-data/build-data.mjs`). The page doesn't execute code. This keeps the app's private source
out of this public repository and keeps every number exact.

### `<loopi-modes>`

The five challenge modes on the app's weight rack, lightest to heaviest. Each weight plays a real attempt,
including a wrong answer and its feedback, beside the rack clip of Loopi lifting that weight.
`advance` moves to the next weight when an attempt ends (until the visitor picks one). `drive="scroll"`
with `scroll-track` maps scroll to the five weights instead.

### `<loopi-rating>`

Placement and one challenge, with the app's rules: answer right or wrong and the next question changes;
then see how one solved challenge moves the rating, the rank and the decoy count. The maths is in
`rating-model.ts`, and `npm run check:showcases` compares it with 80 placement runs and 216 rating changes
computed by the app's own functions.

### `<loopi-cast>`

Loopi in four places in the app (Home, a challenge, Practice, an Assessment Centre), all in the same hat.

### `mountTrail(root, options)`

Not a showcase but the case study's through-line: Loopi's logo trail drawn down the page with scroll,
looping at every `[data-trail-stop]`, with Loopi hanging from its tip and swaying with the page. Optional
for other hosts. `--trail-x` on the root (or `options.x`) sets where the line runs. Returns a function that
removes it.

## Using them in another project

### With a bundler (Astro, Vite, Next, …)

Copy `src/showcases/` and `public/showcases/`, then:

```ts
import './showcases/loopi/index';            // registers every element
import './showcases/loopi/showcases.css';
```

```html
<loopi-film film="onboarding" playback="auto" segment="0-10.1" label="Loopi starting up"></loopi-film>
```

Media is looked up under `/showcases/loopi/media/`. Change it with a `media-base` attribute on any ancestor
(`<body media-base="https://cdn.example.com/loopi/">`) or `globalThis.LOOPI_MEDIA_BASE` before importing.

### Without a bundler (learnloopi.com today)

```bash
npm run build:showcases      # writes dist-showcases/
```

Upload `loopi-showcases.js`, `loopi-showcases.css` and `media/`, then:

```html
<link rel="stylesheet" href="/loopi-showcases.css" />
<script type="module" src="/loopi-showcases.js"></script>
<body media-base="/media/"> … <loopi-trace></loopi-trace> …
```

`dist-showcases/index.html` is a complete standalone walkthrough using every element; serve the folder with
any static server to see it.

### Styling

Set any of these on an ancestor: `--lo-night`, `--lo-surface`, `--lo-raise`, `--lo-line`, `--lo-text`,
`--lo-dim`, `--lo-violet`, `--lo-pink`, `--lo-mint`, `--lo-raspberry`, `--lo-sunny`, `--lo-font`,
`--lo-font-code`, `--lo-radius`. Fonts are inherited; the page supplies them (the portfolio uses Funnel Sans
and self-hosted JetBrains Mono for code; learnloopi.com would use Nunito and JetBrains Mono).

### Dependencies

None at run time. Building the standalone bundle needs `esbuild` (a dev dependency here). Regenerating media
needs Python 3.13 with Playwright, Google Chrome and ffmpeg. Regenerating data needs Node 24 and a local
checkout of the app.

## Films for video work (Remotion, editing)

Each film is a plain H.264 MP4 with a chapter list in `films.json`, so it can go straight into Remotion
(`<OffthreadVideo src={staticFile('showcases/loopi/media/mode-bug.mp4')} />`, cutting on the chapter times)
or any editor. For a marketing master, re-run the capture at a higher scale: `Session(…, dpr=3)` and skip
the 640 px downscale in `encode_all.py`. The frames are exact (a frozen clock, one frame at a time), so they
also export as PNG sequences from `~/.loopi-capture/frames/<film>/`.

## Adding or replacing a film, including 3D renders

1. Capture or render it, then encode it into `public/showcases/loopi/media/` with a still per chapter.
2. Add it to `films.json` (the capture tools do this), or register it at run time:
   ```ts
   import { registerFilms } from './showcases/loopi/index';
   registerFilms({ 'hero-render': { src: 'hero-render.mp4', width: 1920, height: 1080, duration: 12,
     chapters: [{ id: 'all', start: 0, end: 12, still: 'hero-render-0.webp' }] } });
   ```
3. Use it with `frame="none"`, since a render brings its own device:
   `<loopi-film film="hero-render" frame="none" playback="auto">`.

The case study's hero stage (`[data-stage="hero"]`) and every phone slot take any film this way, so a Blender
render of the phone can replace a screen capture without touching layout or scroll code. A render with
transparency needs a WebM (VP9 with alpha) and, for Safari, an HEVC-with-alpha MP4; add a second `<source>`
in `film.ts` when that happens.

## Regenerating everything

```powershell
# 1. Data, from the app's own interpreters and rating code
$env:LOOPI_APP_DIR = "C:\Users\omssh\OneDrive\Desktop\App\C#App\code-trainer"
node --import ./tools/loopi-data/engine-loader.mjs tools/loopi-data/build-data.mjs
npm run check:showcases

# 2. Films, from the private preview (see tools/loopi-capture/README.md)
$env:LOOPI_PREVIEW_KEY = "<the key, never committed>"
py -3.13 tools/loopi-capture/scene_onboarding.py
py -3.13 tools/loopi-capture/encode_all.py
```

## Accessibility

- Reduced motion: nothing moves by itself. Films show stills, onboarding becomes a storyboard, the trail is
  drawn in full, and Play buttons still work because pressing one is the visitor's choice.
- Every film has a text label; captions are real text. Auto-playing films have a pause button.
- Controls are buttons with visible focus, 44 px or larger, and arrow keys work on the rack and the trace.
