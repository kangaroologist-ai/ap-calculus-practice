# Release review: site phase 1 (version 1.5.0), 2026-12-18

Kind: full review (a new page and a new component). Reviewer: the `design-reviewer` agent (Sonnet,
high) with `reviews/context.md`; it reported that it ran in one context, that three lens skills and
the impeccable detector were not available, and that it measured in Chrome at 320, 390 and 1280 px
against the production build. A `visual-checker` agent (Sonnet, high) checked 30 captures against
8 criteria (`prompts/T7-visual.md`). Captures: installed Google Chrome only, 390 px (scale 1.5) and
1280 px, light and dark; the session scratchpad holds the full set, `evidence/` holds key frames.

## Design review: 12 findings, no P0. The lead's grading and action

| # | Reviewer | Finding | Lead | Action |
|---|---|---|---|---|
| 1 | P1 | "The table" is never defined for the student | P1, accepted | The page intro and the help section say that the table means the basic formulas already known |
| 2 | P1 | Some nodes fuse two statements on two lines; "top is not lower" is unclear | P2, accepted | In a node the first line is bold and the others regular; integrals step reworded ("divide if the top's degree is not lower; split if it factors; else complete the square"); the chain node starts with "Otherwise:" |
| 3 | P1 | The limits end "The limit is ±∞ / different signs: no limit" states two outcomes | P1, accepted (wording only) | "The limit is ±∞ (if the two sides differ in sign: no limit)" |
| 4 | P2 | On a phone the "handle first" list is the last thing in a section | Spec conflict (S2.2) | The page intro now says that each chart has a list of forms to handle first; the position is a question for the owner |
| 5 | P2 | With the math keyboard open on a phone the Roadmap button cannot be reached | Spec conflict (S3: hidden with that row) | Recorded as a known limit in DESIGN.md 5.5b; question for the owner |
| 6 | P2 | On a phone a tap on a node shows the detail panel only in part; the whole panel is `aria-live` | P2, accepted | When the panel is under the chart, selecting scrolls the whole panel into view; only the title is `aria-live` |
| 7 | P2 | Integrals: one decision has "no" at the side and "yes" down; the stop box shows `e^(x²)` | Spec conflict for the direction (the owner's order, G18); wording P3 | Direction kept and written into DESIGN.md; the stop text reads "None of these works, for example e^(x²) (definite: a known area, or the calculator)" |
| 8 | P2 | Decision text wraps with orphans at 390 px | P2, accepted | `text-wrap: balance` on node lines |
| 9 | P2 | The hourglass and the route icon have no visible text | Spec conflict (the owner's icon rule of 2026-11-03) | No change; recorded in DESIGN.md 5.5a |
| 10 | P3 | Copy: "cancel the trouble"; "branches of the three roadmaps"; "?." in the spoken text | accepted | "Simplify: factor, cancel, or use the conjugate"; "The table and graph questions from all three roadmaps"; the spoken text drops the double mark |
| 11 | P3 | Nodes give no press feedback | accepted | `.rm-node:active` uses `--fill` |
| 12 | P3 | Header: the content column of the roadmap page is wider than the header | accepted in part | The header takes the page's width on the roadmap page; the position of "Back to practice" is the same as on the help page and stays |

## Visual check: 8 criteria

Pass: 1 (welcome card), 4 (nothing cut off at 390 px), 5 (selection and detail panel), 6 (dark
theme), 8 (dialog). Reported as fail:
- 2: the integrals decision with "no" at the side - by design (see 7 above); the Spec text S2.1 is
  made exact at acceptance.
- 3: the limits chart draws two ends - by the data (a number, or ±∞); the criterion was too strict.
- 7: at 390 px the Roadmap button pushed Skip to a second row - a real defect. Action: at 700 px
  and narrower the button is its icon (the word stays as its accessible name).

## Open for the owner

1. Phone, keyboard open: put Roadmap into the keyboard's top bar (beside Hint? and Skip), or keep
   it reachable only with the keyboard closed.
2. Phone: the "handle first" list above the chart (collapsed) or under it as now.

## Not verified

WebKit and Firefox (their Playwright builds are not on this machine); a real iPhone (T9);
screen-reader output (only the DOM text was read); `npm run design:capture` itself (it needs
WebKit), though its three new states are written.

## Added after the advisor's check (2026-12-18, later)

- The review ran degraded (one context; three lens skills and the detector missing). Its findings
  were graded by the lead; no second reviewer ran.
- Finding 6 (detail panel on a phone) is now measured: at 390 px a tap on a node of the integrals
  chart leaves the panel fully inside the viewport (top 723, bottom 844 of 844), and inside the
  dialog (573 to 827 of 16 to 828).
- The `aria-live` change of the first fix was wrong (a live title that is re-created is not
  announced); the chart now keeps one live element and updates its text (commit 822e91b).
- The negative margin that made the Roadmap icon fit beside Skip at 390 px overlapped the hint
  button's target by about 5 px; it is removed. Skip now wraps on phones with the keyboard closed
  until G20 is decided.
- Wording: the limits simplify step reads "Simplify: factor, cancel, conjugate, or divide by the
  largest term".
