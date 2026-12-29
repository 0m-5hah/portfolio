# omshahinfo.com

Personal portfolio of Om Shah. It's a static site built with [Astro](https://astro.build), with no backend and no
tracking.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Local dev server at http://localhost:4321 |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve `dist/` locally |

## Updating content

Most content lives in **`src/data/site.ts`**: roles, the upcoming position, education, lab projects, skills and writing.
The home page, the short-version panel and the résumé all read from it.

- **Case studies:** `src/pages/work/loopi.astro` and `src/pages/work/eightscope.astro`.
- **Home chapters:** `src/components/home/`.
- **Screenshots:** `src/assets/`. Astro converts them to responsive WebP at build time.
- **When the NSW Electoral Commission role starts:** update `next` in `site.ts`, and move the role into `experience`.

## Résumé PDF, social image and icon

`public/om-shah-resume.pdf` is generated from the `/resume/` page, so it never drifts from the site. Regenerate the
PDF, `og.png` and `apple-touch-icon.png` after content changes:

```bash
npm run build
python scripts/render_assets.py      # needs: pip install playwright && python -m playwright install chromium
npm run build                        # copies the new files into dist/
```

The résumé should stay on one A4 page. Open the PDF after regenerating it to check it still fits.

## How the motion works

`src/scripts/motion.ts` drives everything from one `requestAnimationFrame`, triggered only by scroll and resize.

- `[data-loop="scribble|rect|eight|line|underline|open"]` marks a station for the blue line. The line re-forms around
  each station in document order. Optional attributes: `data-loop-pad`, `data-loop-width` and `data-loop-media`
  (`desktop` or `mobile`).
- `[data-scene]` is a tall section with a sticky stage inside. It receives `--p` (0 to 1) and a `scene` event.
- `[data-steps]` with `[data-step]` children marks the step nearest the viewport centre (used for the Loopi phone).

Reduced motion and no-JS paths are handled in CSS. See `CREATIVE-DIRECTION.md` for the reasoning.

## Privacy rules for this repository

- `content/` holds private source material. It is git-ignored and must never be published.
- Publish only reviewed files from `public/`. Nothing with student IDs, phone numbers, addresses, ID or work-rights
  documents, or internal employer screenshots.
- `REVIEW.md` lists the decisions that still need the owner's confirmation.

## Deploying

The live site is GitHub Pages at `https://omshahinfo.com/`.

- `main` still holds the previous site, so it can be restored by pointing Pages back at `main`.
- `redesign` holds this Astro source.
- `gh-pages` holds the built files that Pages currently serves.

To publish an update from `redesign`:

```bash
npm run build
```

Then copy `dist/` onto `gh-pages` and push that branch. `public/CNAME` and `public/.nojekyll` must stay in the published files.
