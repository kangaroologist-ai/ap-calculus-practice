# Design review: tiles, the shorter keyboard, copying (T7)

- **Product:** practice site for AP Calculus students. Phone first, English interface, no account needed. Main files: `src/main.ts`, `src/style.css`,
  `src/math-keyboard.ts`, `src/tile-ui.ts`, `src/copy-ui.ts`, `src/answer-keys.ts`, `help.html`.
- **Scope:** what 1.12.0 changes on the screen. Standing Spec `docs/spec.md`: F6.12, F15.11 to F15.14, F16.5, F16.6, F52, F53. Task: `../plan.md`.
  Not in scope: the mathematics, the choice of the next question, accounts, roadmaps.
- **Design rules:** `docs/design/DESIGN.md`, new parts 5.2 (parts to copy) and 5.2a (tile questions), changed parts 3.1, 6.1, 6.3, 6.4, 7. Judge against it, and
  say where the rules themselves are wrong.
- **Server:** `http://127.0.0.1:5173/`. To open one saved question in a throwaway script, copy the way of `tests/tiles.spec.ts` with
  `tests/helpers/saved-question.ts`. Chromium is at `/opt/pw-browsers/chromium`; there is no WebKit on this machine.
- **Screenshots:** `artifacts/design/1.12.0/` (`<width>-<scheme>-<nn>-<state>.png`): 20 to 22 are the tile question (empty, wrong, right) at 320, 390 and
  1280 px, 03 to 07 the keyboard, 15 What's new, 16 help. `artifacts/design/1.12.0/extra/`: a question with parts to copy, the keyboard of an
  antiderivative, the line that asks for brackets, the longest tile questions.

| State | What is new |
|---|---|
| Tile question | the answer line with blanks, the bank, the two signs; a mistake gives its sentence; a right line becomes one formula |
| Question | the blue parts that a tap copies |
| Keyboard | function keys open brackets; ▫² printed on the power key; "+C" and ln\|▫\| in Integrals |
| Line under the answer | "Put brackets after sin, for example sin(x)·2x." |

- **Settled by the owner:** the line of a tile question never breaks into two rows (it gets smaller, then scrolls); no multiplication sign between tiles; one chosen
  blank with a colour; two empty widths; a printed bar and signs that the student picks; decoys; a phone prints only ▫² and ln\|▫\| on keys; brackets come with the function key.
- **Look at with care:** the sign blanks are narrower than 44 px on phones in the longest questions; the size of the text at 320 px (at least 11 px); whether a new student
  understands without a word what to do with the blanks, the bank and the blue parts; dark mode; keyboard and screen-reader use of tiles and parts.
- Tests that pass: `tests/contrast.test.ts`, `tests/visual-tokens.spec.ts`, `tests/math-keyboard-layout.test.ts`, `tests/tiles.spec.ts`, `tests/math-keyboard.spec.ts`.
