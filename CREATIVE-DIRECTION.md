# Creative direction: one line

## Concept

A single ballpoint-blue line runs through the whole site. It behaves like a reviewer's pen: it circles the thing worth
looking at in each chapter, then travels to the next one as you scroll.

The loop also fits the work itself. Loopi is named for loops. EightScope's 8 is two loops. Monitoring is a loop of scan,
compare and rescan. Automation shortens a loop. So the line takes a different form in each chapter:

| Chapter | What the line becomes | Why |
| --- | --- | --- |
| Hero | A hand-drawn loop around the name | One orchestrated drawing moment on load |
| Loopi | The outline of the phone | The product lives in the device |
| EightScope | The "8" of the 85/100 score | EightScope's mark, then the real sample score |
| Migrate Zone | The case-time bar, shrinking from 8.0 to 5.3 hours | The real metric, driven by scroll |
| DNS lab | The 3.5 entropy threshold across real capture data | The line that separates normal from tunnel |
| Next | An open line leaving the page | The NSW Electoral Commission role hasn't started |
| Contact | A loop around the email address | The last thing to circle |

## The Loopi case study: the trail

On `/work/loopi/` the pen line becomes Loopi's own: the trail from his logo, the loop he has just run before
he leaps. It runs down the left of the page in Loopi Violet, draws itself as you scroll, and loops once at
every chapter. Ahead of the tip it's a faint dotted route, behind it solid, the same way the app's Path
draws locked and finished edges. Loopi hangs from the tip by one hand, as he hangs from the rope in
onboarding, and sways when the page moves.

Each chapter is one stage of a learner's first week, in order: the first minute, a picture story, the code
behind it, practice, progress, the character. The showcases are real films of the app, and the two
interactive pieces (the trace and the rating) use data produced by the app's own code.

| Element | Rule |
| --- | --- |
| Pink | Only things you press, as in the app: the Next button, sliders, the "press" pills |
| Violet | Loopi, the trail and anything currently running |
| Type | Funnel Display and Funnel Sans, as on the rest of the site; JetBrains Mono only for code |
| Motion | Scroll scrubs the onboarding film (it rewinds, as Back does in the app); everything else plays when on screen and pauses off it |

Reduced motion: the trail is drawn in full, the onboarding becomes a storyboard of stills, and no film plays
by itself.

## Tokens

| Name | Hex | Use |
| --- | --- | --- |
| Paper | `#f1f2ee` | Base surface (cool, not cream) |
| Ink | `#171a2e` | Text |
| Graphite | `#555a6b` | Secondary text |
| Pen | `#2b3ae8` | The line, primary actions, the closing section |
| Loopi night | `#14132a` | Loopi chapter, taken from the product |
| Night | `#121528` | Lab chapter |

Type: Funnel Display for display text, set large and tight; Funnel Sans for everything else. One family, two optical
cuts. Code appears only where it is content.

## Motion rules

- Native scroll only. No smooth-scroll libraries and no scroll hijacking.
- Motion either follows the line or reveals real data (scan phases, case time, packet timeline).
- No fade-up-on-every-section. The page has one load moment: the line drawing around the name.
- Reduced motion: scroll scenes collapse into normal sections showing their final state, and the line snaps between
  shapes instead of morphing.
- Without JavaScript, every section is complete and readable. The line is the only thing missing.
