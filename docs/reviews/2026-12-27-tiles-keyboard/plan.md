---
task: tiles-keyboard
phase: done
scope: ap-calculus-practice (questions, choosing, answer card, math keyboard)
branch: claude/project-thread-e04fqi
version: 1.12.0
commits: [be33edd, 48c2e80, bded43c, a4f8aed, dfa2ae3, 1abd401, 14af0dc]
---

# Tiles for long answers, a shorter keyboard, fewer fractions

**The Spec is the page 词块题和键盘 of the website document: https://claude.ai/artifact/CDaLUTnKrhfwGMzF9Ftx7W#b535b599-dc1a (private).** It holds every rule, the owner's words, the refused options and the acceptance steps. This file holds only how it is built and the state. When a rule is wrong or missing: stop that part, tell the thread that keeps the Spec, wait for the page and for the owner's yes.

## Grill (decision log)

| # | Question | Owner's answer | Date (+08) |
|---|---|---|---|
| G1 | Build by these rules? | 「我的意思是乘号就省略了，不用出现。别的照做，极限也上线」 | 2026-12-27 11:25 |
| G2 | Release now, or a preview first? The card named the dot in `2·3` | 「直接上线，我来试」 (option) | 2026-12-27 13:16 |
| G3 | The trial on the live site | 「试了没问题」 | 2026-12-27 13:51 |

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

- [x] **T1** `copy-pieces.ts`, `key-count.ts`, the limit of 20 taps, the new short templates, fewer fractions. *Verify:* 200 draws of each typed template at most 20 taps; two typed forms for each role; share of fractions with simulated students. *Owner:* lead.
- [x] **T2** `tiles.ts` for the 16 templates. *Verify:* 200 draws each: the right filling is correct, each decoy is wrong and gives its sentence, swapped factors are correct. *Owner:* lead.
- [x] **T3** Choosing and recording. *Verify:* estimate and review date stay; day, streak and week move; tiles alone never pass a skill. *After* T2 and the branch of Limits.
- [x] **T4** The tile card. *Verify:* browser tests at 393 and 320 px, physical keyboard, reload. *After* T3.
- [x] **T5** Keyboard, copying, the sentence about brackets. *Verify:* reference answers typed with the new keys are correct, three for each template; caret at both ends; lost focus. *After* the branch of Limits.
- [x] **T6** `docs/spec.md`, `docs/design/DESIGN.md`, `README.md`, `help.html`, version, What's new.
- [x] **T7** Code review (Opus), screen check and full design review (Sonnet), examples of the new questions for the owner.
- [x] **T8** The question about the release, the release, the owner's trial on the live site with a progress link that opens every level.

## Execution record

**2026-12-27, T1 to T7 built and checked.** Built on the branch of Limits (1.11.0), merged up to 882ef40.

| Check | Result |
|---|---|
| 200 draws of each of the 16 tile types | the right filling is correct, every decoy is wrong and names its mistake, swapped factors are correct |
| 200 draws of each typed type, taps on the new keyboard | none over 20 |
| 120 simulated students, share of typed questions with a fraction | Derivatives 41.5 % (Spec about 44 %), Integrals 22.5 % (about 20 %) |
| Unit tests | 2,828 passed |
| SymPy corpus | 11,700 + 2,300 + 1,660 questions, 0 failures |
| Browser tests, Chromium | all specs run, pass after four expectations moved to the new rules; WebKit and Firefox run on PR 10 |
| Code review (Opus, high) | no P0, 3 P1, 4 P2, 6 P3; all fixed |
| Design review (Sonnet, high) | no P0, 3 P1, fixed; `reviews/release-review.md` |

Refinements of the Spec, sent to the thread that keeps it:

- A copied part gets its brackets with the next key, when that key multiplies it or raises it to a power. Alone it stays bare.
- Two numbers side by side get a dot (`2·3`), since `23` is another number. No other sign of multiplication appears. The owner said 「乘号就省略了，不用出现」, so name this exception with the trial and the question about the release.
- Limits, `parametric.basic.power_second` (up to 25 taps) and the four polar types (32 to 39) are outside the limit of 20 taps. The rules forgot them. Their skills are closed on the live site, so no student meets them; they change before those skills open.
- `int.sub-back.basic.square` keeps the coefficient 12, larger than the usual 1 to 9, as in the example of the Spec.
- Blanks have an edge and are at least 24 px wide.
- Found on the way: a right polar answer with its terms in another order (`9 + 4 sin θ` for `4 sin θ + 9`) was not graded; fixed in `src/domains.ts`.

**2026-12-27 13:29 (+08), released.** PR 10 merged as 30d0e7e, `check.yml` on `main` green, deployed by the workflow `deploy.yml` of `class-live`: the live pages are the build, `/api/me` answers 401. A device that has 1.12.0 progress can go back to 1.11.0 (tried). The owner tried it and found no problem. Not checked: VoiceOver.
