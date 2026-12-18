# Rulings on Astra's code review (A3), 2026-12-18

Review: `reviews/astra-code-review.md` (Codex `gpt-6.3-astra`, high, read-only sandbox) of
`git diff 7b971bf..8afd9d7 -- . ':!docs'` against S1 to S7. Prompt: `prompts/A3.md`. Verdict given: NEEDS CHANGES.
The lead checked each finding in the code or the browser before ruling. Fixes are in commit 0f02bc0 on
`feat/strands-roadmaps`.

| # | Astra | Lead's check | Ruling | Action |
|---|---|---|---|---|
| 1 | P1 S3 phone tests missing (`tests/strands.spec.ts:112`) | true: the S3 acceptance names 390 px with the keyboard open and 320 px; no test covered them | accepted, P1 | two tests added with the G20 move; pass in Chromium |
| 2 | P1 S4 "no English text" not tested (`tests/roadmap-data.test.ts:62`) | true: the test checks non-empty and no Chinese only; every node has English today | accepted, P2 (a test gap, no defect) | the test asserts English words in every node |
| 3 | P1 piecewise example loses its pieces in the spoken text (`src/formula.ts:15`) | confirmed in Chromium: "'F' of 'X' equals continuous implies ..." | accepted, P2 (one example; the visible formula is right) | `speakable()` speaks each piece and its condition; 3 unit tests; checked in Chromium |
| 4 | P1 integrals Q3 sends every constant over a root of a quadratic to "complete the square", e.g. 1/√(x²+1) loops | 1/√(x²+1) is not AP content (no inverse hyperbolic forms in the CED), but the note claimed every such form | accepted in part, P2 | Q3 note narrowed to the arcsin case (negative x² term, 1/√(4x − x²)), in `roadmap/v2/text-en.yaml` and `v2/integrals.yaml`; `charts.json` regenerated; decisions unchanged |
| 5 | P2 yes/no targets not tied to the focused button (`src/roadmap/chart.ts:60`) | true: the targets are a sibling `rm-sr` span; Tab users hear only the node | accepted, P3 | fixed in a3ecf1b (`aria-describedby`; e2e test) |
| 6 | P2 auto-scroll leaves keyboard focus off screen (`chart.ts:127`) | true for a keyboard on a phone-width layout; the live region announces the node | accepted in part, P3 | left for 1.5.1 (the X1 version changes this behaviour) |
| 7 | P2 long formulas in the detail panel never show the scroll hint (`chart.ts:111`) | confirmed: at 390 px the piecewise example is 407 px in a 318 px box; the hint stays `hidden` | accepted, P2 | fixed in a3ecf1b (cue after each selection and resize; e2e test) |
| 8 | P2 README says every decision has its yes beside it (`README.md:54`) | true: integrals Q4 and the second end of limits differ | accepted, P3 | README names both exceptions |
| 9 | P2 What's new promises notes and examples for every box (`src/whats-new.ts:16`) | true: some boxes have neither | accepted, P3 | What's new, `help.html`, `roadmap.html`, README say "where it has them" |
| 10 | P3 first-line weight not applied to all multi-line nodes (`roadmap.css:108`) | confirmed: the first line of integrals A6, derivatives A6 and the stop box was 400 | accepted, P3 | fixed in a3ecf1b (18 two-line boxes now 600 / 400) |

After G26 (1.5.0 keeps the current chart) items 5, 7 and 10 were fixed in a3ecf1b; item 6 waits for 1.5.1.
