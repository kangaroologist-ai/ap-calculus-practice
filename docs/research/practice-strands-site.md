# Practice strands on the site (limits, derivatives, integrals, graphs and tables)

Topic: how the site grows from one derivative path into several strands organised by the first-move
charts (`first-move-charts.md`). Entries are marked [F] fact, [I] inference, [U] unknown, [P]
pre-existing issue.

## Current conclusions (2026-12-24)

- Released in 1.11.0 (2026-12-27): practice in Limits, 16 skills in 6 levels, with the answers ∞, −∞ and DNE
  (standing Spec F1.3, F6.13 to F6.15; task `docs/reviews/2026-12-24-limits-strand/`).
- Released in 1.6.0: practice in Integrals, 20 skills in 7 levels, with its own level and progress panel
  (standing Spec F1.3, F12.16; task `docs/reviews/2026-12-23-integrals-strand/`).
- Released in 1.5.0: four strands on the first screen, the roadmap page and
  the roadmap dialog. The charts are loops of yes-or-no questions; a worked example goes round the loop
  (standing Spec F12, F44).
- Decided by the owner: items in every strand are typed-answer items, no choice items (G11); the hint ladder
  stays as it is (G12).
- Exact numbers and "diverges" are answers since 1.6.0. Still a proposal: graphs and tables (P7 below).
- [F] Since 2026-12-24 a preview deployment uses its own D1 database with test accounts only (standing Spec
  C9). Before, it used the production database.
- [F] The browser tests run on the dev server; two defects of 1.5.0 showed rarely there and every time, or on
  slow connections, in the production build. Run the tests of a new page on the build too.

## 2026-12-18 practice-strands

### Facts about the site today

- [F] One linear curriculum: 28 skills in 6 levels, `CURRICULUM_VERSION = "ap-derivatives-3"`
  (`src/catalog.ts`; standing Spec F1); README "六级课程" promises the order. (Corrected 2026-12-18 after the
  bootstrap: the first version of this entry said 26, from an outdated document.)
- [F] Every answer is one expression. `Verdict` is `correct` (symbolic or numeric evidence),
  `incorrect`, `invalid` or `inconclusive` (`src/types.ts`). There is no numeric-only answer, no
  DNE / ∞ answer, no "+ C" answer and no choice item (`rg -n "DNE|infty" src/grading.ts src/math.ts
  src/math-keyboard.ts` finds nothing).
- [F] Hints are a ladder of three: the rule, the structure, the full solution (`src/questions.ts`,
  `hints`, `hintMath`, `steps`).
- [F] Abstract-function items exist at level 5: f, g, one layer of composition, symbolic answers,
  no table items (README "六级课程" item 5; `Domain.functions`).
- [F] Progress: per-skill FSRS card plus Basic and Mixed lines; levels unlock when all enabled skills
  of the level pass (`src/progress.ts`).
- [F] The compact progress code (DSP2) encodes with profile 4: a frozen index of the 28 skill ids and
  the curriculum version come from the profile, not from the payload; profiles 1 to 3 stay readable
  (`src/compact-progress.ts`; standing Spec F31.7). `docs/progress-payload-review.md` still calls
  profile 3 current (drift). [U] The size of a full profile-4 snapshot: run `scripts/qr-size-audit.ts`.
- [F] The online copy is one JSON text column per student (`migrations/0001_accounts.sql`,
  `students.progress`), so the server does not constrain the skill list.
- [F] Teacher settings: `public/practice-config.json` with `initialUnlockedLevel` and
  `disabledFamilies` (README "教师设置").

### Proposal

**P1. Four strands, one site.** The home screen shows four strands: Limits, Derivatives, Integrals,
Graphs and tables. Each strand has its own levels and its own unlock state. The present 6-level
derivative path becomes the Derivatives strand unchanged. The fourth strand is the "abstract" block:
its items are the `given: abstract` leaves of the three charts (table and graph lookups), collected
in one place because they need different rendering (a table, a graph) and a numeric answer. [I] The
owner asked for "abstract derivative and integral practice"; the limit items with a graph or a table
(48 of 161 limit and continuity rows in the teacher's sets) fit the same strand.

**P2. Three item types.**
1. *First move* (new): the item shows an expression and asks only for the next step, as a choice among
   the branches of one chart question. No computation. It is the teacher's own exercise "只写第一步"
   (unit-6 technique list, E2). Generation is cheap: every compute item already has a route; the
   correct choice is the branch on its route, the distractors are the sibling branches.
2. *Compute* (exists): the answer is an expression, or (new) a number, DNE, ∞ / −∞, or an
   antiderivative.
3. *Lookup* (new): a table or a graph is shown; the answer is a number.

**P3. The chart on the site.** (a) A chart page per strand: the chart as an interactive tree; each
leaf shows its example and a "Practise this" button. (b) In practice, the first hint becomes "where
is this on the chart" (the path, highlighted), then the structure hint, then the full solution. The
ladder keeps three steps. (c) After a wrong first-move answer, the feedback names the branch test
that decides.

**P4. Skills and progress.** A skill is one leaf or a small group of leaves; ids are namespaced
(`lim.*`, `int.*`, `abs.*`; the 26 derivative ids stay as they are). FSRS review can mix strands: a
review session that mixes limits, derivatives and integrals is itself method-choice practice. Teacher
settings gain a per-strand switch (off, open from level n).

**P5. New answer types and grading.** [I] each needs a design item of its own:
- number: exact forms (1/2, π/4, e², ln 2) through the existing numeric comparison;
- DNE and ±∞: two keys on the math keyboard; graded as tokens, never as numbers;
- antiderivative: grade by differentiating the student's answer numerically at sample points and
  comparing with the integrand, so `ln|x|`, `ln x` on x > 0 and any constant all pass; [U] whether a
  missing "+ C" is wrong, a reminder or ignored is the owner's call;
- choice: for first-move items.

**P6. Data and migration (high risk: persistence and a format change).**
- `CURRICULUM_VERSION` changes; stored progress migrates by adding empty strands; derivative progress
  is untouched.
- The compact code needs profile 5 with a skill index that can grow; profiles 1 to 4 still import.
  [I] With roughly 70 to 90 skills one QR frame will not hold a full snapshot; the multi-frame
  fallback (DSA2, DSQ1) exists, and since v1.4.0 student accounts carry progress online, so the QR
  matters less than before. [U] measure before deciding.
- README "六级课程", `help.html` and What's new change with the first released strand.

**P7. Phases (each is a release with its own Spec talk-through).**
- Phase 0: bootstrap the standing Spec (`docs/spec.md`) for the features this work touches.
- Phase 1 "strand shell": home with strands, the three chart pages, first-move items for derivatives
  (routes come from the existing generator). No new answer type. Smallest step that makes the charts
  visible to students.
- Phase 2 integrals: first-move items, compute items with the antiderivative grader and numeric
  answers. Item templates follow the teacher's list sections B to F.
- Phase 3 limits: compute items with number, DNE, ±∞; first-move items.
- Phase 4 graphs and tables: table items first (chain, product, quotient, inverse with a table;
  ∫f′, parts with a table), then generated piecewise-linear graphs (limits from a graph, area from a
  graph, FTC with a graph).

### Open questions for the owner

1. Is the abstract block a strand of lookup items across all three charts (recommended), or only
   derivative and integral items?
2. Which phase first after the shell: integrals (recommended), or limits?
3. Missing "+ C": wrong, reminder, or ignored?
4. Standing Spec bootstrap: all features now, or the touched features only (recommended)?

### Added 2026-12-18 after the owner's answers

- [F] Owner (G10): the charts are shown as flowcharts in the Mermaid style and are embedded in the site.
- [I] For the site, draw the flowcharts at build time from the chart data (`<chart>.yaml` plus a label
  file) into SVG, so that the page loads no diagram library (project-wide C6: static, served with the
  site). [U] check the size of Mermaid's bundle against a build-time render before the Spec.
- [I] The student copy needs short English labels for every node and branch; the teacher's review copy
  (`roadmap/labels-zh.yaml`) is Chinese. The owner has not seen English short labels yet.
- [F] Standing items this work touches (from `docs/spec.md`): F1 (catalogue and levels), F12 (welcome
  card and practice loop), F14 (hint ladder: three steps), F18 and F26 (learning path, level unlock),
  F27 (choosing the next question), F31 (progress-code profiles, frozen skill order), F36 (online
  save), F40 (teacher page grid), C1 to C5. Each conflict becomes a Grill question of the phase that
  changes the item.

### Added 2026-12-18 after the owner's second round (plan G11 to G13)

- [F] Owner (G11): "题的话就是现在网站上那种题啊，给一个东西自己写答案，然后那个键盘可以随着题目调整。"
  [I] The lead's reading: every strand uses typed-answer items like today's, and the math keyboard
  adapts to the item (as it does now for the variable and for f, g). Proposal P2 item type 1 (the
  "first move" choice item) is dropped, and with it the choice answer type in P5. Lookup items
  (a table or a graph is shown) keep a typed numeric answer.
- [F] Owner (G12): in phase 1 the roadmap opens from a button beside the question; the three-step
  hint ladder stays as it is. Proposal P3 (b) "the first hint is the place on the chart" is not built.
- [F] Owner (G13): strands without practice show on the home screen with their roadmap; practice is
  marked "Coming soon".

### Added 2026-12-18: the technical route of phase 1

- [F] The Mermaid library is 2,571,900 bytes as one minified file
  (`curl -s --compressed https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js | wc -c`).
  The site's whole dependency list is 8 packages (`package.json`).
- [F] The charts are trees once an action that several branches reach is drawn once per branch
  (`roadmap/render.py`, `draw`); the widest has 6 branches per decision and 3 decisions on a path.
- [I] Chosen: the site draws the flowchart itself from the chart data (a tree layout in the page, with
  the site's tokens), and loads no diagram library. Reasons: the size above; Mermaid's theme takes
  fixed colours, not the site's tokens, so light and dark would need two drawings; the nodes must be
  real text that takes focus and opens a detail panel. Risk: a layout routine of our own; it is a
  tree layout and gets a unit test.
- [I] Rejected: Mermaid at run time (size, theme); Mermaid at build time through the test browser
  (two SVG sets for the themes, text inside `foreignObject`, no focus order).
- [I] The Roadmap button opens a dialog, not a new tab: a site added to the iPhone home screen opens
  a new tab in Safari, outside the practice; the dialog keeps the student on the question and
  follows the existing dialog rules (standing Spec F23.3).
- [F] Formulas in the detail panel use the renderer the practice page already uses (MathLive); the
  help page loads only the stylesheet today (F21), so the roadmap page is the second static page
  that loads the formula renderer.
- [F] The Mermaid pages of this task (`roadmap/roadmap.html`, `roadmap-en.html`) stay as the
  teacher's review copies; `roadmap/labels-en.yaml` holds the short English labels for the site.

### Added 2026-12-18: the loop form changes the drawing, not the route

- [F] The owner's charts are loops (plan G15, G17): a spine of at most 5 yes/no decisions, one step
  beside each, one line back to the start. The three charts share this skeleton.
- [I] The site's own drawing becomes simpler than a tree layout: a fixed grid (decisions in one
  column, steps in the next, a rail for the way back), which also fits a phone width. Mermaid stays
  out for the same reasons as before (size, theme, focus).
- [U] The notes and the side lists of v2 are Chinese only; the site needs English text for them. The
  lead writes it after the walks (W1 to W3) settle the wording, and the owner sees it at the Spec
  talk-through.
