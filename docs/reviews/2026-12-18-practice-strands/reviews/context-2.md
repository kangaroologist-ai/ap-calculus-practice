# Design review context: the interactive roadmap (version 1.5.0), 2026-12-23

Kind: full review (a new component and two new colour tokens). Rules: `docs/design/DESIGN.md` (5.5b, 7, 8, 9) and
`docs/design/review-workflow.md`. Spec: S2, S3 and S4 in `../plan.md`.

**Why it changed.** The owner found the first roadmap hard to understand: boxes with sentences only, finished
examples in a panel. Now every box has a formula, and a worked example goes round the loop: the student answers
Yes or No at each box, the expression changes, and the piece travels along the lines. Reference that the owner
gave: step-by-step derivations in which parts of the same name fly to their new place, and "guess before you see".

**Where.** A production build is served at `http://127.0.0.1:4173`:
- `/roadmap.html#limits`, `#derivatives`, `#integrals`;
- the dialog: `/`, then "Start practicing", then the route icon at the right of the question title.
Playwright with Chromium, Firefox and WebKit is in `node_modules`. Main device: iPhone Safari, 390 x 844; also
320 x 568, 768 x 1024 and 1280 x 860; light and dark; reduced motion on and off.

**What to try.** The first contact (what does a student see and understand in ten seconds?); one example to its end
with right answers; wrong answers; a tap on a far box; Play; Notes; Next example; the dialog on a phone; long
expressions (`x sin(x²)`, `sin x / x`, the sum integral); the moment the piece goes back to the top.

**Settled by the owner, do not reopen** (report a conflict as such, do not propose the opposite):
- the questions, their order, and the one decision whose "no" is at the side;
- icons with a tooltip and an accessible name instead of repeated words;
- the stage at the bottom of the window on a phone, over the lower part of the chart;
- the side list "Handle these first" under the chart; no side list in the dialog; opening it is not a hint;
- the interface is in English only.

**Report.** At most 15 findings, most severe first, each with the place, what you measured or saw, the effect on a
student, P0 to P3, and one concrete change. Say what you could not check. Change no file.
