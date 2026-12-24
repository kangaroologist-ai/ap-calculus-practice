---
task: 2026-12-24-limits-strand
phase: implement      # grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice, phase 3 of the practice strands (Limits)
branch: documents on `feat/strands-roadmaps` (equal to `main` at e4966de when the task started); the code gets `feat/limits`, cut from `main` in the worktree `../ap-calculus-practice-limits`
version: 1.6.1 → 1.7.0 (1.6.1 is the fix for two tabs, made by another session; G11)
commits:
  - ae1628a, 90c39fd: T1, the grader; 4438e29: a first T2 (on hold, not for release); 7282de6, c9f8766, 59eb606: levels 1 to 6; 491c959: SymPy; 79e2ca4: keyboard; 3dfbd3d: screen - 2,573 unit tests, SymPy 1,660 questions with 0 failures
  - a42c2c5, f93acbe: documents only - recon, Grill G1 to G8, research, Spec S1 to S23, To Do
---

# Limits strand (phase 3 of the practice strands)

## Grill (decision log)

Start: 2026-12-24, the owner: 「极限和维护可以开始了分别给opus xhigh」 (relayed by the session that wrote 1.6.0). It covers the Grill, the research and the Spec. Code waits for a clear yes after the Spec talk-through.

Recon: the Integrals task document of 2026-12-23 (pattern for the Grill, the Spec and the lanes), the Grill of 2026-12-18 (G2, G3, G6, G11, G12, G16, G17), the released limits chart in `src/roadmap/charts.json`, the 173 rows of `inventory/limits.json` with their routes, the teacher's Infinity Limits set and its key, the course description 2026-27, and the code that knows strands, answer kinds, keys and record names (`src/catalog.ts`, `src/types.ts`, `src/grading.ts`, `src/math-keyboard.ts`, `src/feedback.ts`, `src/progress.ts`, `src/topics-card.ts`, `src/storage.ts`). Facts found: `docs/research/limit-answers.md`.

Standing Spec check (`docs/spec.md`, read 2026-12-24, `Last merged` then: "2026-12-24 2026-12-23-integrals-strand (S1 to S28)"): items touched: C1 to C5, F1.3, F2.7, F3 (new items and "Not doing"), F5, F6.6, F6.10, F6.11, F8, F10.2, F12.1, F12.14, F12.16, F15, F18.7, F21.5, F26.1, F26.2, F27.1, F30.7, F30.8, F31.9, F40.11, F41.7. Conflicts:
- F12.1 says that the Limits row shows "Coming soon" and has no start control. The owner's start of this phase replaces it. No question.
- F6.10 and F6.11 refuse ∞ and DNE. They are about integrals and stay; a limit gets its own rule: G2. Boundary: an improper integral "diverges", a limit is ∞, −∞ or DNE.
- F44.2: the chart ends at "The limit is ±∞ (if the two sides differ in sign: no limit)". The answer DNE for an infinite limit with one sign (option 3 of G2) would conflict with the chart.
- F15.11 gives each answer kind its keys. A keyboard that shows ∞ and DNE only where they are the answer would be a hint: G5 (one keyboard for all).
- F18.7 and F40.11 name a choice of two strands; they become three. No conflict with their reason.
- F30.8 asks for new record names in a version with more skills. The fix for two tabs of one version changes the same code: G7.
- F1.1 keeps the Derivatives levels. Putting the difference quotient into Derivatives (option 3 of G4) would change them.
- F3 "Not doing" (word problems, tables, graphs) and the rejected options of F6, F12, F15 and F44: none is reopened.

Topic research read: `docs/research/practice-strands-site.md` (P5, P7), `docs/research/first-move-charts.md`, `docs/research/integral-answers.md`
Size class: large - a new strand, new answers in the grader and on the keyboard, more skills in saved progress, new content.

Settled before this task, not asked again:
- A piecewise formula is looked for before substituting (practice-strands G2). Tables and graphs belong to the later strand Graphs and tables.
- 0/0: algebra first, L'Hôpital as the fallback (G3). So the hint of a question that factors never names L'Hôpital.
- ∞ − ∞ and 0·∞ are out (G6). Typed answers only (G11, G16). The hint ladder has three steps (G12).
- Exact values only; a decimal is wrong and gets the message of F6.10 (integrals-strand G3, G8).
- A strand unlocks and is practised on its own (integrals-strand G2).

| # | Question | Options (recommendation first) | Owner's answer | Date |
|---|---|---|---|---|
| G1 | Order of the levels: where do infinite limits (nonzero over zero) come? | as in class: 0/0 first, then infinite limits (rec.) / as in the roadmap: infinite limits first, then 0/0 | "按路线图顺序" | 2026-12-24 |
| G2 | DNE typed for a limit that is infinite with one sign, as 1/x² at 0 or 3/(x−2) at 2⁻ | wrong, with the reason (rec.) / not graded, the message asks for the sign / correct, with a reminder | "算错，并说明原因" | 2026-12-24 |
| G3 | Continuity: "find k so that f is continuous" | in, as one skill (rec.) / not in this release | "放，做成一个技能" | 2026-12-24 |
| G4 | Limits that need derivatives (L'Hôpital, the difference quotient) | the last level of Limits (rec.) / not in this release / L'Hôpital in the last level, the difference quotient in Derivatives | "放在极限最后一级" | 2026-12-24 |
| G5 | The keys, on one keyboard for every Limits question | ∞ in the place of sec, DNE in the place of csc; −∞ is minus and then ∞ (rec.) / three keys: ∞, −∞, DNE in the places of sec, csc, cot | "加 ∞ 和 DNE 两个键" | 2026-12-24 |
| G6 | A squeeze question that gives two bounds as formulas, as 4x − 4 ≤ f(x) ≤ x², and asks for the limit of f | in (rec.) / leave it to Graphs and tables, with every unknown f | "放进极限板块" | 2026-12-24 |
| G7 | The fix for two tabs of one version that overwrite each other | with this task, in 1.7.0 (rec.) / first, as 1.6.1 / after this task | "和极限一起，放进 1.7.0" | 2026-12-24 |
| G8 | Write the Spec by the table of 6 levels and 16 skills | yes (rec.) / change some places first | "按这张表写 Spec" | 2026-12-24 |
| G9 | Approve S1 to S23 (after the talk-through; local code and tests only, the push, the preview and the release are asked again) | approve all and start the code (rec.) / approve, no code yet / change some first | "批准全部，开始写代码" | 2026-12-24 |
| G10 | Which start button is highlighted for a student without any practice? | Derivatives, as now (rec.) / Limits | "改成 Limits" | 2026-12-24 |
| G11 (loop-back, replaces G7) | Asked in the planning session, after G7: 「两个标签页互相覆盖进度的修复：你在极限会话里选了「和极限一起，放进 1.7.0」，刚才在这里选了「现在修」（1.6.1）。以哪个为准？」 | - | "现在修，先发 1.6.1" (relayed by the planning session, 2026-12-24 about 12:00) | 2026-12-24 |
| G12 (loop-back) | Asked in the maintenance task (its G6): the second hint text of Integrals questions never shows; only its formula does | show it in 1.7.0 (rec.) / delete it / leave it | "在 1.7.0 显示" (`docs/reviews/2026-12-24-maintenance/plan.md`) | 2026-12-24 |
| G13 | (design review) The formula d/dx [sin(x²)] on the topic card, now that Limits comes first | no formula on a phone, keep it on a computer (rec.) / leave it / a limit instead | "保持现在的样子" | 2026-12-24 |
| G14 | (design review) The line "Practice the rules. Review what needs work." under Derivatives | delete it (rec.) / keep it | "删掉" | 2026-12-24 |
| G15 | (design review) The message for a wrong one-sided limit says "on each side" | one-sided: "Substitute again, and check the sign." (rec.) / keep it | "单侧题改为 check the sign" | 2026-12-24 |

The question G3 said that the teacher's sets hold 7 such items. Counted again on 2026-12-24: 6 (continuity-inclass1 9, 10, 11 and continuity-hw1 8, 9, 16). The seventh, continuity-inclass1 2, asks how many b give a limit of 2.

The levels (G1, G3, G4, G8; 16 skills, 64 in all):

| Level | Name | Skills (id: label) |
|---|---|---|
| 1 | Substitute | `lim.sub`: A number comes out; `lim.piece`: Piecewise, each side |
| 2 | Infinite limits | `lim.pole`: Nonzero over zero; `lim.pole-fn`: Inside ln or e |
| 3 | 0/0: simplify | `lim.factor`: Factor and cancel; `lim.frac`: A fraction inside a fraction; `lim.conj`: Conjugate; `lim.abs`: With \|x − a\| |
| 4 | Trig, squeeze, continuity | `lim.sin`: sin u / u; `lim.squeeze`: Squeeze and oscillation; `lim.cont`: Find the constant |
| 5 | x → ±∞ | `lim.inf`: Polynomials; `lim.inf-root`: Square roots; `lim.inf-exp`: Who grows faster |
| 6 | With derivatives | `lim.diff`: The limit is a derivative; `lim.lhop`: L'Hôpital |

Default assumptions (not asked; shown to the owner in the Spec talk-through):
- D1. When the two sides differ, also as −∞ and ∞ for 1/x at 0, the one answer is DNE (chart, node E2; course description, LIM-1.C.4).
- D2. −∞ is the minus key and then ∞. "+∞" counts as ∞. "±∞" is not graded and asks for one answer.
- D3. A physical keyboard can type DNE, "does not exist" and "infinity".
- D4. Every Limits question carries the same sentence about ∞, −∞ and DNE, so that the sentence is no hint.
- D5. Limits opens at level 1. The teacher can raise it in `practice-config.json` (as F2.7).
- D6. Not in this release: graphs, tables, given values of an unknown f (two bounds as formulas are in, G6), "is f continuous?", written reasons, the Intermediate Value Theorem, limits of sums.
- D7. An answer in Limits moves only Limits skills, also where the solution differentiates.
- D8. Only the answer is graded, so L'Hôpital passes wherever it works. The skill `lim.lhop` uses limits that no quick algebra solves, for example (eˣ − 1 − x)/x².
- D9. The topics stand in the order Limits, Derivatives, Integrals. For a student without any practice the Limits button is the highlighted one (G10), and the Progress panel shows the same strand. The teacher page still opens on Derivatives.

After G11, the real order of events: G7 and the approval G9 put the two-tab fix into this task. The code of T2, with that fix, was written and committed (aaf451a) before the message about G11 was read. From then on the session `two-tabs` (branch `fix/two-tabs`) owns `src/storage.ts`, `src/account.ts`, `src/sync.ts` and the load and save paths of `src/main.ts` until 1.6.1 is released. It has the pointer to aaf451a.

Owner agrees with this understanding: 2026-12-24, "批准全部，开始写代码" (G9). G10 changed S12, S15 and D9 after the talk-through, as the owner chose.

## Research

All research text is in the topic research documents.

- Read: `docs/research/practice-strands-site.md` - P5 and P7; `docs/research/first-move-charts.md` - the loop, the routes, the gaps in the sets; `docs/research/integral-answers.md` - exact numbers, record names, the size of the code
- Added: `docs/research/limit-answers.md`, entry "2026-12-24 limits-strand" - how the course description and the teacher write infinite limits, the rows by technique, the technical route, the size of the code with 64 skills
- Added: `docs/research/saved-progress.md`, entry "2026-12-24 limits-strand" - the two-tab fault, reproduced: after five skips in tab A the saved sequence number is 5, and 0 after tab B goes to the background
- Changed: none
- Question forms: `forms.md`, 83 forms with one example each, every key computed by SymPy (`evidence/forms.py`)

Unknowns that block an item: what MathLive stores for ∞ and for the DNE key, and how each is deleted (`docs/research/limit-answers.md`; before T7).

## Spec

Standing Spec: `docs/spec.md` - exists.

Terms: a *limit question* asks for a limit; a *constant question* asks for the k that makes f continuous. Both belong to the strand Limits. A limit is *infinite* when it is ∞ or −∞.

### Curriculum and questions

- **S1 → F1.3 (change)** The full text of F1.3, and after the table of Integrals: "The strand Limits has 16 skills in 6 levels:

  | Level | Name | Skills (id: label) |
  |---|---|---|
  | 1 | Substitute | `lim.sub`: A number comes out; `lim.piece`: Piecewise, each side |
  | 2 | Infinite limits | `lim.pole`: Nonzero over zero; `lim.pole-fn`: Inside ln or e |
  | 3 | 0/0: simplify | `lim.factor`: Factor and cancel; `lim.frac`: A fraction inside a fraction; `lim.conj`: Conjugate; `lim.abs`: With \|x − a\| |
  | 4 | Trig, squeeze, continuity | `lim.sin`: sin u / u; `lim.squeeze`: Squeeze and oscillation; `lim.cont`: Find the constant |
  | 5 | x → ±∞ | `lim.inf`: Polynomials; `lim.inf-root`: Square roots; `lim.inf-exp`: Who grows faster |
  | 6 | With derivatives | `lim.diff`: The limit is a derivative; `lim.lhop`: L'Hôpital |"

  *Accept:* `tests/curriculum.test.ts` holds the table and checks ids, levels, prerequisites (inside the strand, no cycle) and a Basic and a Mixed template for each skill. *From:* G1, G3, G4, G8
- **S2 → F3 (new)** Every Limits skill has at least 2 Basic and 2 Mixed templates with stable keys `<skill>.<basic|mix>.<name>`; the forms are those of `forms.md` in the folder of this task. A question records its point, its side, and its expression, its two pieces or its two bounds. A two-sided question is never one that has values on one side only. It names only Limits skills, so an answer in Limits never moves a Derivatives or an Integrals estimate. *Accept:* a template test over every key and 50 seeds; `tests/generator-golden.test.ts` finds every Derivatives question unchanged, and the Integrals questions of a frozen sample are unchanged. *From:* G6, G8, D7
- **S3 → F3 (new)** Numbers in Limits questions stay natural: coefficients 1 to 9, exponents 1 to 6, a finite point that is a whole number from −9 to 9, a multiple of π/6 or π/4, or e; no whole number in the question or in the key is above 99. A constant question has exactly one k. *Accept:* `tests/number-policy.test.ts` over every key and 50 seeds. *From:* F3.4, F3.5
- **S4 → F3 (change of "Not doing")** New entry: "Inside Limits: graphs, tables, given values of an unknown f (two bounds as formulas are in), 'is f continuous?', written reasons, the Intermediate Value Theorem, limits of sums, and the forms ∞ − ∞, 0·∞, 1^∞, 0⁰ and ∞⁰." *From:* D6; practice-strands G6
- **S5 → F5 (new)** Limits hints use the same three steps. Step 1 gives the rule in words. Step 2 says what substituting gives in this question (a number, nonzero over 0⁺ or 0⁻, 0/0, ∞/∞, two pieces, a part that oscillates) and names the piece to work on. (Clarified in the code phase, from the reading V5: where what substituting gives is the answer itself, or nearly, the sentence stops before it, for example "Which part grows faster?"; the two forms with bounds give the number in each bound.) Step 3 is the worked solution; it ends with the answer. For DNE it shows the two different sides, or two sequences of points with different values. Where algebra works, the solution uses algebra and no step names L'Hôpital; `lim.lhop` checks 0/0 or ∞/∞ before it differentiates, and `lim.diff` names f and a and then uses f′(a). *Accept:* a test over every key: three hint contents, the last line is the answer, no L'Hôpital outside `lim.lhop`, each formula renders without a MathLive error and fits a phone of 320 px; the owner reads one example of each template. *From:* practice-strands G3, G12; D8
- **S24 → F5.4 (change)** The full text of F5.4, and: "Step 2 shows its sentence and, under it, its formula." The same holds for Limits (S5). Derivatives hints stay as they are: their second sentence is the same for every question. *Accept:* `tests/limits.spec.ts` and `tests/integrals.spec.ts`: the second hint shows the sentence of the question above the formula; the owner reads the examples (T13). *From:* G12
- **S6 → F10 (new)** Every Limits template passes an independent SymPy check on several seeds: both one-sided limits are computed from the question alone and give the key; bounds are checked to be in order near the point; a constant question is solved for k. The examples document lists one example of each Limits template. *Accept:* `npm run test:math` in CI; `docs/skill-examples.md`. *From:* F10.2

### Grading and feedback

- **S7 → F6 (new)** A limit question accepts an exact number by the rules of F6.10 (a rounded decimal is wrong), ∞, −∞ or DNE. "+∞" counts as ∞. When the two sides have different limits, also −∞ and ∞, or when the values oscillate, the one correct answer is DNE. *Accept:* a new `tests/limit-grading.test.ts`: 1/x at 0 takes only DNE; −2/(x+1)² at −1 takes only −∞; 0.333 for 1/3 is wrong with "Give the exact value, not a decimal." *From:* D1, D2; integrals-strand G3, G8; research/limit-answers.md
- **S8 → F6 (new)** DNE for an infinite limit is wrong and counts like any other wrong answer. The message says "Not quite. DNE is not enough here: the function goes to ∞ or to −∞. Say which." *Accept:* the same test file, one-sided and two-sided. *From:* G2
- **S9 → F6 (new)** Not graded, with a message and without a record: ±∞, or ∞ or DNE together with anything else: "Write one answer: a number, ∞, −∞ or DNE."; "undefined", "none" and "no limit": "Write DNE when the limit does not exist."; an answer with a variable: "The answer is a number, ∞, −∞ or DNE: leave out x." A constant question answers ∞, −∞, DNE or a variable with "k is a number." On a physical keyboard "DNE", "does not exist", "infinity" and "oo" work, in small or capital letters. *Accept:* the same test file. *From:* D2, D3
- **S10 → F8 (new)** Feedback after a plain wrong answer in Limits: "Not quite. Substitute again, and check the sign on each side." when x goes to a number from both sides, and without "on each side" for a one-sided limit (G15); "Not quite. Check which term grows fastest." when x goes to ∞ or −∞; "Not quite. Make the two sides equal where the formula changes." for a constant question. *Accept:* `tests/feedback.test.ts`. *From:* C1
- **S11 → F12 (new)** Every limit question shows the same line under the formula: "Give the exact value, ∞, −∞ or DNE." A constant question shows "Give the exact value of k." *Accept:* a template test: no other line exists in Limits. *From:* D4

### Practice screen

- **S12 → F12.1 (change)** The welcome card has the title "Choose a topic" and lists four strands in this order: Limits, Derivatives, Integrals, Graphs and tables. The first three rows each carry a start control: "Start practicing", or "Continue practicing" when any skill has progress or a question is open, with a line "Level N · <skill>" (the skill of the open question, otherwise the next skill). The Graphs and tables row shows "Coming soon" and has no start control. The highlighted start button is that of the strand practised last; before any practice it is Limits. The first three rows each have a "Roadmap" link to that chart (F44); the Graphs and tables row says in one line that its items are the table and graph questions of the three roadmaps. *Accept:* `tests/strands.spec.ts`: three start controls and three roadmap links; the highlighted button for a new student and after practice in Derivatives. *From:* the owner's start of this phase; G10
- **S13 → F12.16 (change)** "The Limits row and the Integrals row of the topic card each have their own start control", and then the full text of F12.16. The Roadmap button of a Limits question opens the limits chart (F12.14 as it stands). *Accept:* end-to-end: start Limits, change to Derivatives, answer one question, go back to the same Limits question. *From:* integrals-strand G2
- **S14 → F15 (new)** In Limits the sec key becomes ∞ and the csc key becomes DNE; every other key keeps its place, and the two new keys have no second symbol. −∞ is the minus key and then ∞. DNE replaces what is in the field, and one delete takes it away. The keyboard is the same for every question of Limits, constant questions included, so it gives no hint. *Accept:* `tests/math-keyboard-layout.test.ts`: one layout for every Limits template; `tests/math-keyboard.spec.ts` types −∞ and DNE by key in three browsers; the owner's iPhone check (C4). *From:* G5
- **S15 → F18.7 (change)** The Progress panel shows one strand: that of the current session, or the last one practised; before any practice it shows Limits. A three-part switch, Limits, Derivatives and Integrals, changes the panel; it fits one line at 320 px. Titles, levels, statuses and review dates work as in F18.1 to F18.5, with the level names of F1.3. *Accept:* end-to-end: the switch shows 6 Limits levels and leaves the session as it is; a screenshot at 320 px. *From:* D9

### Progress, storage and configuration

- **S16 → F2.7 (change)** The full text of F2.7, with "for each strand but Derivatives" in place of "for each new strand", the example `"strands": {"limits": {"initialUnlockedLevel": 1, "disabledSkills": []}, "integrals": {…}}`, and "Without an entry, a strand starts at level 1 with every skill on; a page of version 1.6.0 still accepts the file." *Accept:* `tests/strand-config.test.ts`. *From:* D5
- **S17 → F26.1 (change)** The full text of F26.1, with "F2.7 for the other strands" in place of "F2.7 for Integrals". *Accept:* `tests/strand-progress.test.ts`: passing Limits level 1 opens Limits level 2 and changes no other strand. *From:* D5
- **S18 → F30.7 (change)** The full text of F30.7, and: "A copy of version 1.6.0 (48 skills) keeps every value and its open questions, and Limits starts empty at level 1. The format stays 4 and the code profile stays 5." F30.8 stays as it is and now also covers an open page of 1.6.0 or 1.6.1. *Accept:* `tests/migrate.test.ts` and `tests/legacy-fixtures.test.ts` with a new frozen state and code of the released 1.6.0; random histories with an open tab of 1.6.0 and of 1.6.1 without a fault; both released versions refuse a new copy with the reload message. *From:* research/saved-progress.md
- **S19 → F29.1 (change)** Progress and the current session live in IndexedDB database `derivative-studio`, store `state`. This version keeps its state, backup, account, older-page and sign-out records under names that belong to its format and its number of skills, and shares `current` and `pre-migration` with a page of an older version (F30.8); the names of older versions belong to those versions only. The old database name is kept so that old records survive. *Accept:* `tests/storage.test.ts`: the names change with the number of skills, so the next version cannot forget it. *From:* research/saved-progress.md
- **S20 → moved to 1.6.1 (G11)** The text below went to the session `two-tabs`, and its task merges it into the standing Spec. This task keeps the behaviour and checks it again with 64 skills and an open page of 1.6.1. Two tabs of this version never replace each other's progress. An answer, a hint or a skip is added to the newest saved progress, also when another tab saved it. A tab that comes back to the front after another tab has saved shows the newest progress and the question that is open there; nothing is recorded as skipped, and only an answer that was typed and not checked is given up. A tab with nothing new writes nothing when it is hidden or closed. After a sign-in, a sign-out, an import, a reset or a restored backup in one tab, the other tab goes on with the new state and the new account. *Accept:* `evidence/two-tabs.mjs` as an end-to-end test in three browsers: the sequence number stays 5, and an answer in tab B makes it 6; random histories with two tabs of the new build and one of 1.6.0 without a fault. *From:* G7; research/saved-progress.md
- **S21 → F31.9 (change)** Profile 5 carries the level of each strand and the length of its skill list; the list only grows at its end. The code of 95 fully started skills stays below 10,000 characters (online limit 16,384). F31.3 and F31.4 stay true for progress that fits one QR code; a student with full progress in all three strands gets several QR pictures by F31.5 (about 9 in the worst case). *Accept:* `tests/compact-progress.test.ts`: a round trip of 64 skills and three levels; a code of 1.6.0 is read. *From:* research/limit-answers.md

### Teacher page and documents

- **S22 → F40.11 (change)** The full text of F40.11, with the topics Limits, Derivatives, Integrals. The first choice stays Derivatives. F41.7 stays: the report gets a grid for Limits when the class has progress there. *Accept:* `tests/accounts/teacher.spec.ts`, `tests/accounts-script.test.ts`. *From:* D9
- **S23 → F21 (new)** The help page explains Limits: ∞, −∞ and DNE, when DNE is not enough, exact values, and the two keys. `README.md` says the same in Chinese. The version is 1.7.0 with a What's new entry (the fix for two tabs is in the notes of 1.6.1). *Accept:* `tests/version-sync.test.ts`; the live `/help` after the release. *From:* C1, C2

Touched, not changed: F1.1, F1.2, F3.10, F3.11, F5.4, F6.1 to F6.11, F8.1, F8.2, F12.2 to F12.15, F14, F16, F17, F24, F25, F26.2 to F26.6, F27, F28, F30.8, F31.7, F32, F33, F35 to F39, F41.7, F44 (the limits chart keeps its text), C1 to C9.

## To Do

Start condition for every code item: the owner's yes to the Spec (G9, given on 2026-12-24). Prompts are written before each run into `prompts/`, from the pattern of the Integrals task. Code steps run through `code-loop` without `--writer`: the writer is the role `implementer`, the reviewer the role `codex-review`; when Codex has no quota, the `reviewer` on Opus at high effort (project memory).

Lanes: **core** - grader, progress, content; **screen** - `src/main.ts`, the card, the panel, the keyboard; **teacher** - the teacher page, the SymPy check; **lead** - set-up, documents, release. Two lanes never share a file at the same time. At most three workers run at once. One browser suite at a time; unit tests with `--maxWorkers=4`.

- [x] **T0** (none) git: make the worktree `../ap-calculus-practice-limits` on `feat/limits` from this branch (`main` at e4966de plus the documents); merge `main` again before T10, which touches files of the maintenance session, link `node_modules` (and `.venv` as `README.md` says). *Verify:* `npm test` and `npm run build` pass; `git diff main -- . :!docs` is empty. *Owner:* lead (session model) - git. *Prompt:* n/a. *Par:* lane lead; after G9 *Result:* 2026-12-24. On unchanged code two tests ran into their limit of 120 s, because other sessions loaded the computer (load 340 on 8 cores); alone they pass in 117 s. f226989 splits both into halves (45 s each); a check script runs types, build and all 1,575 tests as jobs, four at a time.
- [x] **T1** (S7 to S10) `src/types.ts`, `src/grading.ts`, `src/feedback.ts`, `feedback()` in `src/main.ts`, `tests/limit-grading.test.ts`, `tests/feedback.test.ts`: the grader for limits. *Verify:* the checks; the examples of S7 to S9 are tests. *Owner:* implementer (Opus, medium) - bounded files. *Prompt:* prompts/T1.md. *Par:* lane core; after T0
- [x] **V1** (S7 to S10) lead review of T1: 40 answers of the lead's own through `grade()`; commit. *Owner:* lead (session model) - final review. *Prompt:* n/a. *Par:* lane core; after T1 *Result:* the writer needed one round (1.19 USD). Codex has no quota until 13:14, so the `reviewer` (Opus, high; prompts/R1.md) read the diff: no P0 to P2, two P3 about messages ("no limit, DNE", "DNE."), both fixed with tests. 60 answers of the lead's own graded as the Spec says.
- [ ] **T2** (S1, S16 to S21) `src/types.ts`, `src/catalog.ts`, `src/progress.ts`, `src/migrate.ts`, `src/compact-progress.ts`, `src/storage.ts`, the callers in `src/main.ts` and `src/account.ts`, tests and two new fixtures: the 16 skills, the third strand, new record names, two tabs. *Verify:* the checks; random histories against the released 1.6.0 and with two new tabs; a copy of this build is refused by 1.6.0. *Owner:* lead (session model) - persistence that must land with all its readers. *Prompt:* n/a. *Par:* lane core; after V1, and since G11 after the release of 1.6.1 *State, 2026-12-24:* on hold (G11). A first version is aaf451a, merged into `feat/limits` (4438e29), so that the content steps have the 16 skills. The random histories found three faults in it, all fixed: a sign-out on a 1.6.0 page that saves again was not seen; the first state of a 1.6.0 page on a new device was taken for a shared one; an old sync mark stayed after a new sign-in in the other tab. A longer run (10,534 histories) still shows 5 faults of two kinds, cause not known. The full unit suite has no complete result. After 1.6.1: merge `main`, keep its fix, put only the record names (S19), the 64 skills and the take-over from 1.6.0 and 1.6.1 on top, then run everything again. From the session `two-tabs` (d6ce664 on `fix/two-tabs`, not released yet): 1.6.1 keeps the names of 1.6.0 and never deletes `latest` (`{}` means no progress); `pre-migration` is only a sign there (`false`, or missing after a sign-out on an older page) and `before-update` holds the state; `latest-account` can have `signedInAt`, which with the code names one sign-in; a page of 1.6.0 refuses every save when `latest` is there and `pre-migration` is falsy, so 1.7.0 can stop an open 1.6.0 page in this way; a page of 1.6.1 ignores a `latest` with more skills. Its random histories are in `docs/reviews/2026-12-24-two-tabs/evidence/`; run them with `ACCOUNTS=busy`
- [ ] **R2** (S1, S16 to S21) second review of T2 before its commit. *Verify:* each finding is reproduced before a fix; no P0 to P2 is open. *Owner:* codex-review (Sol, medium), and `reviewer` (Opus, high) - high risk: persistence. *Prompt:* prompts/R2.md. *Par:* lane core; after T2 *State, 2026-12-24:* the `reviewer` reads aaf451a in two parts; findings about the two-tab fix go to the session `two-tabs`. Done: `reviews/R2-part-A.md` (1 P0, 3 P2) and `reviews/R2-part-B.md` (3 P1, 5 P2, 1 P3); none reproduced, none fixed.
- [x] **T3** (S2 to S5, S11) `src/questions.ts`, `src/templates.ts`, new `src/limit-templates.ts`, tests: the question frame, levels 1 and 2. *Verify:* the checks over 50 seeds. *Owner:* implementer (Opus, medium) - the frame decides all later content. *Prompt:* prompts/T3.md. *Par:* lane core; after T2 (changed from R2 by G11: it needs only the catalogue) *Result:* 7282de6, 22 templates, 10.2 USD in five writer turns. Codex: one P2 (a piecewise formula could break after `=`), fixed, not reviewed again
- [x] **V3** (S2 to S5) lead review of T3: read one full question of each template with its hints; commit. *Owner:* lead (session model) - mathematics that students read. *Prompt:* n/a. *Par:* lane core; after T3 *Result:* the lead read and calculated one question of each of the 22 templates: no wrong mathematics; one remark (a constant on top needs no `-3 → -3`), done. `LIMIT_SEEDS=50`: 282 tests pass. The hash of 333 Integrals questions is that of 1.6.0
- [x] **T4** (S2, S3, S5) `src/limit-templates.ts`, tests: levels 3 and 4. *Verify:* as T3. *Owner:* implementer (Opus, medium) - same frame. *Prompt:* prompts/T4.md. *Par:* lane core; after V3 *Result:* c9f8766, 34 templates written; the lead read and calculated one question of each, no wrong mathematics. Codex, round 1: 2 P1 (the hint of a question with two bounds repeated the question; the solutions for k did not write left limit = right limit = f(a)), both fixed, and the width at 320 px, which goes to T8, where the page shows piecewise functions. With 50 seeds 333 tests pass after the fixes; the full suite passes too (2,267 tests)
- [x] **T5** (S2, S3, S5) `src/limit-templates.ts`, tests: levels 5 and 6. *Verify:* as T3; no skill without templates is left. *Owner:* implementer (Opus, medium) - same frame. *Prompt:* prompts/T5.md. *Par:* lane core; after T4 *Result:* 59eb606, 27 templates, so all 83 of `forms.md` exist. Codex, two rounds: the hints of three exponential forms, the rule of a scaled difference quotient and "any power" (now "any positive power") fixed; its finding on `lim.lhop.mix.cos_twice` (a half-angle identity avoids L'Hôpital) is not taken: the form is in the approved list (G8) and practises the rule twice (D8). The lead read and calculated one question of each template: no wrong mathematics
- [x] **V5** (S2 to S5) lead review of T4 and T5, as V3, and one reading as a teacher of 150 questions, calculated by hand. *Owner:* lead (session model), the reading: `worker` (Opus, medium). *Prompt:* prompts/V5.md. *Par:* lane core; after T5 *Result:* the lead read one question of each of the 83 templates; a `worker` calculated 166 other ones by hand: every key right, no false formula, 6 rules too general and about 40 remarks on reasons, hints and wording. The lead took nearly all of them (T5b, prompts/T5b.md); not taken: less in hint step 2 of the two forms with bounds (S5)
- [x] **T5b** (S5) `src/limit-templates.ts`, `src/template-tools.ts`, the rules in `src/catalog.ts`, tests: the remarks of V5. *Verify:* as T4. *Owner:* implementer (Opus, medium). *Prompt:* prompts/T5b.md. *Par:* lane core; after V5 *Result:* all 29 points done. Codex: one P1 against point 22 (hint step 2 says less), not taken; S5 has a clarifying sentence. The page left out the sentence of a solution step whose formula is that of hint 2 (10 templates of Limits); it shows now
- [x] **T6** (S6) `scripts/math-corpus.ts`, `scripts/check_math.py`, `scripts/skill-examples.ts`: the independent check and the examples. *Verify:* 0 failures; deliberately wrong keys are found; the Derivatives and Integrals parts are unchanged. *Owner:* implementer (Opus, medium) - it must not trust the generator. *Prompt:* prompts/T6.md. *Par:* lane teacher; after V3 *Result:* 491c959. With all six levels: 1,660 questions, 0 failures, none decided by numbers alone; with one key of each of 56 templates changed, all 56 were reported; Integrals 2,220 questions, 0 failures. Codex: three P1, two fixed in the script (a tighter tolerance, the order of the bounds next to the point); the third was the examples document, which the lead writes. To do at the end: run `scripts/skill-examples.ts` again
- [x] **T7** (S14) `src/math-keyboard.ts`, the keyboard parts of `src/main.ts`, two test files. The lead first tests what MathLive stores for ∞ and DNE and writes `prompts/T7-mathlive.md`. *Verify:* the checks; the keyboard tests in Chromium and WebKit. *Owner:* implementer (Opus, medium) - bounded. *Prompt:* prompts/T7.md. *Par:* lane screen; after T3, and after 1.6.1 for the parts of `src/main.ts` that the session `two-tabs` owns *Result:* 79e2ca4, one round, Codex: no open finding. The keyboard tests pass in Chromium and WebKit (21 each); Firefox with T12
- [x] **T8** (S11, S12, S13, S15, S24) `src/topics-card.ts`, `src/progress-panel.ts`, `src/main.ts`, `src/style.css`, new `tests/limits.spec.ts`: three strands on the practice screen. *Verify:* the checks; the new end-to-end tests in Chromium. *Owner:* implementer (Opus, medium) - several states, all in the Spec. *Prompt:* prompts/T8.md. *Par:* lane screen; after T7, V3 *Result:* 3dfbd3d and the commit after the review; 27 browser tests of `tests/limits.spec.ts` and the strands, integrals and ux tests pass in Chromium; Codex: four P1. Fixed: the switch is always there; the line of S11 stands under the formula; the browser test also looks for rendering errors. Not taken: the line "Level N · skill" can name a new skill while a due review comes first, for all strands and in 1.6.0 too (see Open). Widths were measured on the production build, because the dev server of a linked worktree serves no KaTeX fonts: four kinds of lines were up to 69 px too wide at 320 px, all fixed. V8 still has to look at 320 px and dark
- [x] **V8** (S11 to S15) lead review of T7 and T8 with screenshots at 320, 390 and 1280 px; commits. *Owner:* lead (session model) - final review. *Prompt:* n/a. *Par:* lane screen; after T8 *Result:* 29 screenshots of the production build at 320 (light), 390 (dark) and 1280 px (light): no fault seen; the design review (T11) then found two P1 that a picture does not show
- [x] **T9** (S22) `teacher.html`, `src/teacher.ts`, `src/teacher-grid.ts`, `scripts/accounts.ts`, tests: three topics. *Verify:* `npm run test:e2e:accounts`; a printed report with three strands. *Owner:* lead (session model) - a few lines. *Prompt:* n/a. *Par:* lane teacher; after T6 *Result:* the selector and the report list the topics in course order; 5 browser tests of the teacher page (Chromium) and 34 unit tests pass. `teacher.html` needed no change. A printed report with three strands is checked by its unit test only; look at it once with T12
- [ ] **T10** (S23, S4; C1 to C3) `README.md`, `help.html`, `src/whats-new.ts`, `npm version 1.7.0 --no-git-tag-version`, `docs/design/DESIGN.md`, the description in `index.html` (maintenance task). *Verify:* `tests/version-sync.test.ts`; each statement read against the running page. *Owner:* lead (session model) - documents. *Prompt:* n/a. *Par:* lane lead; after V8, T9
- [x] **T11** (S11 to S15, S22; C3) `reviews/context.md`, `npm run design:capture`, the full design review (new keys, a third strand). *Verify:* no P0 or P1 is open. *Owner:* `design-reviewer` (model and effort of the registry) - required by `AGENTS.md`. *Prompt:* prompts/T11.md. *Par:* lane lead; after V8, T9 *Result:* `reviews/release-review.md`: 2 P1, 2 P2, 10 P3; no P0 or P1 open, fixes in 82eb4a5. Three questions go to the owner (G13 to G15). The teacher page was reviewed with made-up data
- [ ] **T12** (all) push `feat/limits` after the owner's yes. *Verify:* `check.yml` is green on the last commit. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T10, T11, V5
- [ ] **T13** (S5, S14; C4) a preview after the owner's yes; the owner reads the Limits part of the examples and types −∞ and DNE on a real iPhone. *Verify:* the owner's answer in the Grill table. *Owner:* the owner. *Prompt:* n/a. *Par:* lane lead; after T12
- [ ] **T14** (all) release after 「可以发布」 for 1.7.0: export the class database, `git fetch`, `git merge --ff-only`, deploy with `npm run release -- --deploy` only (`AGENTS.md`). *Verify:* live `/help` and version 1.7.0; progress made on the live 1.6.0 keeps every value. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T13, T2, R2

Project obligations:
- [ ] **P1** Merge the Spec change into the standing Spec at acceptance: applies
- [ ] **P2** "Current conclusions" of `limit-answers.md`, `saved-progress.md` and `practice-strands-site.md`: applies
- [ ] **P3** README, `help.html`, version 1.7.0, What's new (`AGENTS.md`): applies - T10
- [ ] **P4** `docs/design/DESIGN.md` and the full design review: applies - T10, T11
- [ ] **P5** iPhone check for keyboard changes: applies - T13
- [ ] **P6** Deploy and check the live `/help`: applies - T14
- [ ] **P7** The entry of this project in `~/Developer/projects.toml`: not applicable unless the configuration changes

## Acceptance

| Spec | To Do | Evidence | Result |
|---|---|---|---|

Standing Spec merged: <open>
GRSTA findings: none so far
Open / deferred / owner checks: the line "Level N · <skill>" of the topic card can name a new skill while a due review comes first (all strands, also in 1.6.0; found by Codex in T8); the two-tab fix is a task of its own (1.6.1, session `two-tabs`; G11)
