# Design review of 1.12.0: tile questions, the shorter keyboard, copying

Full review, 2026-12-27, one read-only reviewer (Sonnet, high) with the skill `design-review`; context: `context.md`. Chromium only.

**Result: no P0. Three P1, all fixed.** The other thirteen are fixed, kept with a reason, or wait for the owner.

| # | Grade | Finding | Decision |
|---|---|---|---|
| 1 | P1 | Half filled, a long line could lose its left end: the size was measured for the full line only. | Fixed: `fit()` measures the key and the filling of every known slip, and each empty blank at least at its empty width. `tests/tiles.spec.ts` checks the line after each tap. |
| 2 | P1 | A screen reader could not tell a numerator from a denominator, nor which blank it was on. | Fixed: groups "numerator" and "denominator", labels such as "blank 3 of 8". |
| 3 | P1 | The edge of an empty blank was too pale (under 3:1). | Fixed: `--control-border`; `tests/contrast.test.ts` checks it. |
| 4–6, 8–10, 13, 15, 16 | P2, P3 | Small blanks and gaps, the focus ring, tiles that no blank can take, "Check answer" below the screen or loud before the line is full, spoken messages, movement with reduced motion. | Fixed. |
| 7 | P2 | Nothing on the screen says that the blue parts of a question can be tapped. | Kept: the owner chose the light blue fill. A line of text would need the owner's yes. Asked with the trial on the iPhone. |
| 11 | P3 | A chosen sign has no fill, a chosen tile has one. | Kept, as in the approved mock. |
| 12 | P3 | A message of two lines moves the buttons down by one line. | Kept; the text of DESIGN.md corrected. |
| 14 | P3 | Sign blanks are narrower than 44 px in the longest questions on a phone. | Recorded as an exception in DESIGN.md. |

Measured after the fixes, 6 draws of each type: at 393 px three long types scroll sideways in some draws (4, 1 and 1 of 6), at 320 px six types; the text is never under 11 px.

Not verified: a real iPhone, WebKit and Firefox by eye, VoiceOver. Not installed here, so run from the checklist of the skill: `design:design-critique`, `design:accessibility-review`, `design:ux-copy`, `design:design-system`, `emil-design-eng`, `apple-design`, `impeccable`.
