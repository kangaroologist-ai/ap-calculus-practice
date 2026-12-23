# Release review 2: the interactive roadmap (version 1.5.0), 2026-12-23

Subject: commit 46b9eaf (T13 to T16). Two independent read-only reviews at the same time: `reviewer` agent
(Sonnet, high) with `prompts/T17-code.md`, and `design-reviewer` agent (Sonnet, high) with `context-2.md` on the
production build. Together 315,581 subagent tokens, 10 minutes. The lead checked every finding in the code or in
the browser before acting.

Result: no P0. Six findings came as P1; D1 and C6 are the same defect. All findings are fixed. After the fixes no
P0 or P1 is open.

| # | As given | Finding | Lead | Action |
|---|---|---|---|---|
| C1 | P1 | After a right Yes the reason disappeared: a step showed only what was done | true, P1 (S2.3a) | the reason stays above the step; test |
| C2 | P1 | Play went on after Notes, scroll keys, the scrollbar, a link, another chart | true, P1 (S2.3b) | any pointer, key that scrolls, wheel or touch outside the buttons of the stage stops it; test with five cases |
| C3, D9 | P2 | A finger that moves a little on Pause stopped Play and the click started it again | true by code and by a synthetic event | the buttons of the stage answer for themselves; test |
| C4, D11 | P2 | Focus fell to the page when Back turned off; after No the focus went to Yes | true | focus stays on the same answer, or goes to Play; test |
| C5 | P2 | The first trip of a new example carried the piece of the old one | true | the piece comes from the new example |
| C6, D1 | P1 | On low windows the first question's box was under the stage; also after Notes and a wrong answer | true, P1 (S2.3e): 73 px of a 58 px box at 390 x 664 | the page, the dialog, Notes and a wrong answer bring the box into view; tests at 390 x 664 and 320 x 568. The browser jumps to the anchor again after loading, so the page opens it once more after that |
| C7 | P2 | The test of the limits did not check the stated answer | true | the last line's answer is compared too |
| C8 | P3 | The mark could sit a few pixels off while the dialog opens | true by code | counted in the stage's own pixels |
| D2 | P1 | Keyboard focus could be on a box under the stage | true, P1 | a focused box comes into view; test through all boxes |
| D3 | P1 | The stop box as the current box: 4.39:1 | true | text in `--label`; the pair is covered by the contrast test |
| D4 | P2 | Low or zoomed windows: the stage takes most of the height | true | below 700 px the stage is lower and Notes at most 20vh; below 600 px no line with the given expression; a phone on its side (480 px and lower) shows chart and stage side by side from 560 px of width; narrower than that (strong zoom) the stage is not fixed. The owner's decision for an upright phone does not change |
| D5 | P2 | At the end of a chart the stage left the bottom of the window, so its button moved by up to 142 px | true | the scroll stops where the stage is still at the bottom |
| D6 | P2 | The expression waited for the travelling piece (up to 910 ms) while the new question was already there | true | the expression and the mark change with the answer |
| D7 | P2 | Choosing a box could change the example without a word | true | the stage says "New example: ..."; test |
| D8 | P2 | No press feedback on decisions, ends and the current box | true (order of the rules) | the rules come after the backgrounds |
| D10 | P2 | The mark of the piece is faint (about 1.2:1) | accepted | a 2 px line in the accent colour under it |
| D12 | P3 | On a phone the travelling piece passed behind the stage | true | it passes above the stage |
| D13 | P3 | The dialog did not say what to do | accepted | one sentence above the examples |
| D14 | P3 | Notes showed e^(1/x) and an unexplained star | true, also in the version before | typeset formulas; the star is gone (`roadmap/v2/text-en.yaml`, `charts.json` made again) |
| D15 | P3 | "Look again." used the colour of destructive actions | true | `--warning`, as for wrong answers in practice |

After the fixes the lead walked all 14 examples (127 steps) at seven window sizes in WebKit and Chromium
(390 x 844, 390 x 664, 320 x 568, 667 x 375, 844 x 390, 768 x 1024, 1280 x 800): no box under the stage, no button
outside the stage, no sideways scroll, no expression wider than the stage, no page error.

Not checked by anyone: a real iPhone (T9), a screen reader. The design review ran in one context, without the
impeccable detector (the lead had run it on the first version of the files: no finding).
