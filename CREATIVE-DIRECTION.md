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
