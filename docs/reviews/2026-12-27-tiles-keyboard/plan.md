---
task: tiles-keyboard
phase: implement
scope: ap-calculus-practice (questions, choosing, answer card, math keyboard)
branch: claude/project-thread-e04fqi
version: the one after the Limits release
commits: []
---

# Tiles for long answers, a shorter keyboard, fewer fractions

**The Spec is the page 词块题和键盘 of the website document: https://claude.ai/artifact/CDaLUTnKrhfwGMzF9Ftx7W#b535b599-dc1a (private).** It holds every rule, the owner's words, the refused options and the acceptance steps. This file holds only how it is built and the state. When a rule is wrong or missing: stop that part, tell the thread that keeps the Spec, wait for the page and for the owner's yes.

## Grill (decision log)

| # | Question | Owner's answer | Date (+08) |
|---|---|---|---|
| G1 | Build by these rules? | 「我的意思是乘号就省略了，不用出现。别的照做，极限也上线」 | 2026-12-27 11:25 |
| G2 | Release | open: asked after the owner has tried the preview on an iPhone | |

## Approach

- **Four parts, one release**, after the release of Limits: tiles, keyboard with copying, fewer fractions, at most 20 taps for a typed answer.
- `src/copy-pieces.ts` finds the parts of a question that can be copied. The generator counts taps with it and the page draws it, so both mean the same parts.
- `src/key-count.ts` turns the reference answer into the keys of the new keyboard. `generateQuestion()` draws the numbers again when a typed answer takes more than 20.
- `src/tiles.ts` makes the tile sheet of a question from its source tree: the blanks in order, the right filling, the decoys, and for each known slip its filling and sentence. The sheet is stored with the question, so an open question keeps its tiles after an update. No DOM.
- `src/tile-ui.ts` draws the sheet and handles taps and keys. `src/main.ts` places it and sends the answer, joined to one LaTeX line, to the grader that every question uses.
- Which kind comes next is decided in `chooseNext()`, after the skill and the role. What it needs (first time, last answer wrong) is kept on the device with `lastTemplate`, not in the portable code.
- A tile answer moves only `lastSeen`, `lastTemplate` and `sequence`, and counts for the day, the streak and the week.

### Not chosen

The refused options of the rules are in the Spec. Only for the build:

| Option | Why not |
|---|---|
| Tiles as a second kind of template | The question would exist twice. The sheet comes from the question that is there |
| A verdict of its own for tiles | Two graders can disagree. The slips only choose the sentence after the grader said no |
| `\htmlData` in the formula for the copied parts | The box of an inline span does not cover a tall fraction, and the target would be under 44 px. Buttons lie over the measured parts |

## To Do

- [ ] **T1** `copy-pieces.ts`, `key-count.ts`, the limit of 20 taps, the new short templates, fewer fractions. *Verify:* 200 draws of each typed template at most 20 taps; two typed forms for each role; share of fractions with simulated students. *Owner:* lead.
- [ ] **T2** `tiles.ts` for the 16 templates. *Verify:* 200 draws each: the right filling is correct, each decoy is wrong and gives its sentence, swapped factors are correct. *Owner:* lead.
- [ ] **T3** Choosing and recording. *Verify:* estimate and review date stay; day, streak and week move; tiles alone never pass a skill. *After* T2 and the branch of Limits.
- [ ] **T4** The tile card. *Verify:* browser tests at 393 and 320 px, physical keyboard, reload. *After* T3.
- [ ] **T5** Keyboard, copying, the sentence about brackets. *Verify:* reference answers typed with the new keys are correct, three for each template; caret at both ends; lost focus. *After* the branch of Limits.
- [ ] **T6** `docs/spec.md`, `docs/design/DESIGN.md`, `README.md`, `help.html`, version, What's new.
- [ ] **T7** Code review (Opus), screen check and full design review (Sonnet), examples of the new questions for the owner.
- [ ] **T8** Preview with every level open, the owner's trial on an iPhone, the question about the release.

## Execution record
