---
task: 2026-12-23-integrals-strand
phase: implement     # grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice, phase 2 of the practice strands (Integrals)
branch: `feat/integrals`, cut from `main` at 84869a1 after the release of 1.5.0 (T0); `docs/integrals-strand` is merged into it
version: 1.5.0 → 1.6.0
commits:
  - 9af8879: documents only - Grill G1 to G14, approved Spec S1 to S28, To Do and prompts
  - 64043d9: T1, the Integrals grader - 790 unit tests, build, 298 browser tests in three browsers (65 skipped)
  - 32e3479: T2, topic card and Progress panel in their own modules - 790 unit tests, build, app and strands browser tests in three browsers
  - 1284e7e: T3, strands, format 4, profile 5 - 849 unit tests, 298 browser tests, 42 account and teacher tests; 1.5.0 refuses the new copies on six paths
  - 7493bce: T4, the question frame, levels 1 and 2 - 1,900 generated questions graded in two forms
  - 99e6ece: T7, the C key and the "diverges" key - 51 keyboard tests in three browsers
  - 87d0795, 6b15448: T9, the teacher page and the report by topic - 44 account and teacher tests
  - c6d2dd8: T10, the SymPy check of every Integrals key
  - e17e566: T8, two strands on the practice screen
  - 44c257f: T5, levels 3 and 4 - SymPy: 1,520 questions, 0 failures
---

# Integrals strand (phase 2 of the practice strands)

## Grill (decision log)

Recon: `docs/research/practice-strands-site.md` (P4 to P7, owner answers G11 to G13 of phase 1), the chart `integrals` in `src/roadmap/charts.json`, the code map of 2026-12-23 (its pointers in `progress.ts`, `migrate.ts`, `compact-progress.ts`, `catalog.ts`, `grading.ts`, `domains.ts`, `math.ts`, `questions.ts`, `templates.ts`, `math-keyboard.ts` and `main.ts` were opened and hold), and the teacher's Unit 6 technique list (129 items).

Standing Spec check (`docs/spec.md`, read 2026-12-23, `Last merged` then: "2026-12-18 2026-12-18-practice-strands (bootstrap)"): items touched: C1 to C5, F1, F2, F3, F5, F6, F26, F27, F31, F40. Conflicts:
- F3 "Not doing" lists integrals (2026-10-21). The owner replaced this on 2026-12-18 (practice-strands G7, G8: integrals is the first new strand). No new question.
- F2.4, F26.1, F26.2 and F27.1 know one level path for the whole site: G2.
- F6.3 compares the answer with one key, so a different constant is wrong: replaced for antiderivative questions; the missing constant is G1.
- F6.5 marks an answer that is undefined where the key exists as wrong, so `ln x` for `ln|x|` is wrong: G5.
- F31.7 lets only profile 4 encode: extended by a profile 5; profiles 1 to 4 stay readable. No conflict with its reason.
- F31.3 and F31.4 promise one QR code for the full fixture: to measure with the new skills.

Topic research read: `docs/research/practice-strands-site.md`, `docs/research/first-move-charts.md`
Size class: large - a new strand, a new grader, a progress-format change and new content.

| # | Question | Options (recommendation first) | Owner's answer | Date |
|---|---|---|---|---|
| G1 | A missing "+ C" | reminder, not wrong (rec.) / wrong / ignored | "算错" | 2026-12-23 |
| G2 | How Integrals unlocks and is practised | on its own, own sessions (rec.) / after the derivative path | "单独解锁，单独练习" | 2026-12-23 |
| G3 | Answer types in the first release | antiderivatives only (rec.) / also definite integrals, exact values only / also 3-decimal answers | "加定积分，只收精确值" | 2026-12-23 |
| G4 | Methods in the first release | table and substitution (rec.) / also parts / all methods | "全部方法" | 2026-12-23 |
| G5 | `ln x + C` for ∫1/x dx | wrong with the reason (rec.) / reminder, not wrong | "提醒，不算错" | 2026-12-23 |
| G6 | Improper integrals | next release (rec.) / in the first release / convergent ones only | "第一版就放" | 2026-12-23 |
| G7 | Order of the levels after table, rewrite, substitution, definite | 5 parts, 6 fractions, as in class (rec.) / 5 divide and complete the square, 6 parts and partial fractions / 5 fractions, 6 parts | "5 分部，6 分式" | 2026-12-23 |
| G8 | A correct 3-decimal answer to a definite integral | ask for an exact value, not recorded (rec.) / wrong | "算错" | 2026-12-23 |
| G9 | Levels open at first use | level 1 (rec.) / 1 to 3 / all 7 | "只开第 1 级" | 2026-12-23 |
| G10 | Scope of the progress-format change | once for all four strands (rec.) / for integrals only | "一次改好，四个板块共用" | 2026-12-23 |
| G11 | A separate preview database | create it (rec.) / no, do not sign in on previews | "建单独的预览数据库"; the option says it is created during implementation, after one more question | 2026-12-23 |
| G12 | Move the welcome card and the progress panel out of `src/main.ts` first | yes (rec.) / no | "先搬出来" | 2026-12-23 |
| G13 | Approve the change list S1 to S28, with the default assumptions D1 to D6 | approve all (rec.) / change some first | "批准全部 28 条" | 2026-12-23 |
| G14 | Full progress in both strands needs up to about 7 QR pictures instead of 1 | accept, use the present multi-picture export (rec.) / export each strand on its own | "无所谓，之后cf付费，要加登录、线上存进度". Read as: no objection, so the recommended option stands. The rest is a direction for a later task (see Open) | 2026-12-23 |

Default assumptions (not asked; shown to the owner in the Spec talk-through):
- D1. The streak and "practiced today" count all strands together.
- D2. Each strand keeps its own open question; changing the strand drops nothing.
- D3. A correct answer with a reminder (G5) does not advance by itself, because 1.5 seconds is too short to read it.
- D4. Not in this release: items about an unknown f, a table or a graph (they belong to the strand Graphs and tables), "write it as an integral in u" items (the answer is not one expression), and items of the list that ask only for the first step (phase 1, G11).
- D5. An improper integral that does not converge has the one answer "diverges"; ∞ is not accepted.
- D6. The teacher page shows one topic at a time.

Owner agrees with this understanding: 2026-12-23, "批准全部 28 条" (G13). Start of the code: 2026-12-23, "开始", after the release of 1.5.0.

Standing Spec check, repeated 2026-12-23 after the 1.5.0 merge (`Last merged: 2026-12-23 2026-12-18-practice-strands (site phase 1: S1 to S8)`): F12.1 now holds the topic card, F12.13 the way back to it, F12.14 the Roadmap button (S14 and S16 build on them), F12.7 the focus after Skip. New since the Grill: F44, the interactive charts, which this task does not change. Conflicts: none.

## Research

All research text is in the topic research documents.

- Read: `docs/research/practice-strands-site.md` - P4 to P7, G11 to G13; `docs/research/first-move-charts.md` - the loop and the item source
- Added: `docs/research/integral-answers.md`, entry "2026-12-23 integrals-strand" - the grading method with a prototype (24 of 24 cases as intended), and the size of the progress code
- Changed: none. `practice-strands-site.md` gets its new conclusions after 1.5.0 is merged (P2), because its branch belongs to another session now.

Unknowns that block an item: none. How MathLive stores "diverges" is settled at the start of T7.

## Spec

Standing Spec: `docs/spec.md` - exists. The merge of the 1.5.0 change list (practice-strands S1 to S6) comes before the merge of this one; S14 and S16 below build on its S1 and S3.

Terms: a *strand* is one of the four topics. An *antiderivative question* asks for an indefinite integral. An *exact-value question* asks for the number of a definite or an improper integral.

### Curriculum and questions

- **S1 → F1.1 (change) and F1 (new)** Every skill belongs to one strand; levels are counted inside the strand. F1.1 keeps its text and begins "The strand Derivatives has 28 skills in 6 levels" in place of "The catalogue has". The strand Integrals has 20 skills in 7 levels:

  | Level | Name | Skills (id: label) |
  |---|---|---|
  | 1 | The table | `int.power`: Powers of x; `int.exp`: Exponentials; `int.log`: 1/x; `int.trig`: Trig pairs; `int.arc`: arctan and arcsin forms |
  | 2 | Rewrite first | `int.sum`: Split, expand, divide; `int.linear`: Linear inside |
  | 3 | Substitution | `int.sub`: Polynomial inside; `int.sub-fn`: eˣ, ln x, trig or √x inside; `int.sub-log`: Results with ln; `int.sub-back`: An extra x |
  | 4 | Definite integrals | `int.def`: From the table; `int.def-sub`: With substitution |
  | 5 | By parts | `int.parts`: x times eˣ or trig; `int.parts-ln`: With ln x |
  | 6 | Polynomial fractions | `int.divide`: Divide first; `int.square`: Complete the square; `int.partial`: Partial fractions |
  | 7 | Improper integrals | `int.imp-inf`: To infinity; `int.imp-point`: Unbounded integrand |

  Prerequisites stay inside the strand, in the same or a lower level, with no cycle. *Accept:* `tests/curriculum.test.ts` checks both strands: ids, levels, order, prerequisites, a Basic and a Mixed template for every skill. *From:* G2, G4, G6, G7
- **S2 → F3 (new)** Every Integrals skill has at least 2 Basic and 2 Mixed templates, with stable keys `<skill>.<basic|mix>.<name>`. The forms follow sections B to F of the teacher's Unit 6 list; table formulas (level 1) follow the integrals roadmap. A question records its answer kind (antiderivative or exact value) and the Integrals skills it uses, which the template declares; it never names a Derivatives skill, so an Integrals answer never moves a Derivatives estimate. *Accept:* a template test over every key and 50 seeds: `requiredSkills` holds only `int.*` ids; `tests/generator-golden.test.ts` still finds every derivative question unchanged. *From:* G2, G4
- **S3 → F3 (new)** Numbers in Integrals questions stay natural: coefficients 1 to 9, exponents 2 to 6 (negative −1 to −4, fractions with denominator 2 or 3), and every whole number in the key is below 100. A definite integral has limits that give a key without a power above 100. *Accept:* `tests/number-policy.test.ts` over every key and 50 seeds. *From:* F3.4, F3.5
- **S4 → F3 (change of "Not doing")** The entry "Hidden tables, graphs, word problems, proofs, integrals" loses "integrals". Why: the owner chose Integrals as the first new strand (2026-12-18 practice-strands G8). New entries: questions about an unknown f, a table or a graph inside Integrals, and "write it as an integral in u" questions. *From:* D4
- **S5 → F5 (new)** Integrals hints use the same three steps. Step 1 gives the rule in words. Step 2 names the parts of this question: u and du for a substitution; u, dv, du and v for parts; the rewritten integrand for a rewrite, a division, a completed square or partial fractions; the limit for an improper integral. Step 3 is the worked solution in the teacher's d(□) form, for example ∫2x(x²+1)⁴ dx = ∫(x²+1)⁴ d(x²+1); a definite integral keeps the limits in x. The solution always ends with the key, with + C where it belongs. *Accept:* a test over every key: three hint contents are present, none is a derivative rule, and each formula renders without a MathLive error; the owner reads one example per template (T10). *From:* the teacher's decisions of 2026-11-22 in the Unit 6 list
- **S6 → F10 (new)** Every Integrals template passes an independent SymPy check on several seeds: the derivative of an antiderivative key equals the integrand, and a definite or improper key equals SymPy's value or its divergence. The examples document also lists one example of each Integrals template. *Accept:* `npm run test:math` in CI; `docs/skill-examples.md` has the new section. *From:* F9, F10

### Grading and feedback

- **S7 → F6 (new)** An antiderivative question accepts every antiderivative of the integrand in any equivalent form. The answer may use the capital letter C. The site differentiates the answer numerically and compares it with the integrand at 24 points, with today's tolerance and interval rules (F6.3, F6.4). *Accept:* a new `tests/integral-grading.test.ts` holds the 17 antiderivative cases of the prototype and, for every template, the key and one other correct form. *From:* G4; research/integral-answers.md
- **S8 → F6 (new)** An answer whose derivative is right but that has no added constant C is wrong. A number in the place of C is also wrong. The message says "Your antiderivative is right, but + C is missing." It counts like any other wrong answer. *Accept:* the same test file: x²/2, x²/2 + 1 and ln|x| are incorrect with this message; x²/2 + C, x²/2 − C and ln|Cx| are correct. *From:* G1
- **S9 → F6 (new; exception to F6.5)** An antiderivative that is right except for missing absolute value bars in a logarithm is correct. The message adds "Write ln|x|: x can be negative here." with the student's own argument in the place of x. Where the argument is always positive, as in ln(x² + 1), no reminder shows. An answer that lacks both the bars and C is wrong by S8. *Accept:* the same test file: ln x + C is correct with the reminder, ln(x² + 1) + C is correct without it, ln x is incorrect. *From:* G5
- **S10 → F6 (new)** An exact-value question is correct only when the answer equals the key exactly (difference below 1e-30 at 50 digits): π/4, arctan 1 and 2.5 for 5/2 pass. A rounded decimal is wrong, whatever its length; when it is within 0.001 of the key the message is "Not quite. Give the exact value, not a decimal." An answer with C or x is not graded and says "The answer is a number: leave out x and C." *Accept:* the same test file holds the 7 number cases of the prototype and these messages. *From:* G3, G8
- **S11 → F6 (new)** An improper question accepts a number (S10) or the word "diverges". "diverges" for a convergent integral and a number for a divergent one are wrong. ∞, or "diverges" together with anything else, is not graded and says "Write diverges when the integral has no finite value." *Accept:* the same test file. *From:* G6, D5
- **S12 → F6 (change of F6.6)** The full text of F6.6, plus: a logarithm of |u| or of an even power of u restricts u only to be non-zero; a logarithm of √u asks for the same as a logarithm of u; a sum such as 2 + sin x and a quotient of positive parts are proven positive; in an antiderivative a linear factor whose root lies outside the domain of the integrand adds no restriction. The letter e after a number is Euler's number: 7e−7 is 7e − 7, not scientific notation, in the grader and in the answer box. Formulas with |u| and π display correctly and read back as the same expression. *Accept:* `tests/grading-regression.test.ts`: ⅓ln|x−1| − ⅓ln|x+2| + C and ½ln(x²) + C are correct; π/4 for the key π/4 is correct; `tests/latex-display.test.ts` for |x| and π. *From:* research/integral-answers.md
- **S13 → F8 (new)** Feedback for Integrals questions speaks about the integral: a plain wrong answer says "Not quite. Differentiate your answer to check it." for an antiderivative and "Not quite. Check the antiderivative and the limits." for an exact value; a domain error does not mention the derivative. *Accept:* `tests/feedback.test.ts`. *From:* C1

### Practice screen

- **S14 → F12 (new; builds on 1.5.0 S1)** The Integrals row of the topic card has its own start control ("Start practicing" or "Continue practicing", with the line "Level N · <skill>") and no "Coming soon" mark. A session belongs to one strand and gives questions and reviews of that strand only. Each strand keeps its open question on this device: the student can change the strand and come back to the same question, and nothing is recorded as skipped. The streak and "practiced today" count all strands. "All caught up" names the strand. *Accept:* end-to-end: start Derivatives, change to Integrals, answer one question, go back to the same Derivatives question; the streak continues. *From:* G2, D1, D2
- **S15 → F12 (change of F12.6)** The full text of F12.6, plus: after a correct answer with a reminder (S9) no countdown starts; the student goes on with "Next question →" or Enter. *Accept:* end-to-end test with ln x + C. *From:* G5, D3
- **S16 → F12 (new; builds on 1.5.0 S3)** The Roadmap button of a question opens the chart of that question's strand. *Accept:* end-to-end: an Integrals question opens "Integrals roadmap". *From:* 1.5.0 S3
- **S17 → F15 (new)** The keyboard follows the answer kind; all other keys keep their place. Antiderivative: the "." key becomes C, and its second symbol stays π. Improper: the sec and csc keys become one wide "diverges" key. Definite: the keyboard of today. The improper keyboard is the same for convergent and divergent questions. A physical keyboard can type C and the word diverges. *Accept:* `tests/math-keyboard-layout.test.ts`; an end-to-end test types each by key; the owner's iPhone check (C4). *From:* G1, G6
- **S18 → F18 (new)** The Progress panel shows one strand: that of the current session, or the last one practised. When more than one strand has practice, a two-part switch, Derivatives and Integrals, changes the panel. Titles, levels, statuses and review dates work as in F18.1 to F18.5, with the level names of S1. *Accept:* end-to-end: the switch shows 7 Integrals levels and leaves the session as it is. *From:* G2

### Progress, scheduling and configuration

- **S19 → F26 (change of F26.1, F26.2)** Each strand has its own unlocked level. It starts at the teacher's level for that strand (1 for Integrals) and rises when every enabled skill of the level has passed, up to the strand's last level; an open level never closes. The rules of F26.3, F26.4 and F24 apply unchanged inside the strand. An answer changes only skills of its own strand. *Accept:* `tests/progress.test.ts`: passing all Integrals level 1 skills opens Integrals level 2 and leaves Derivatives as it was, and the other way round. *From:* G2, G9
- **S20 → F27 (change of F27.1)** The six rules of F27.1, applied to the skills of the session's strand only. *Accept:* `tests/progress.test.ts`: a due Derivatives review never appears in an Integrals session; all present tests pass for Derivatives. *From:* G2
- **S21 → F2 (new)** `practice-config.json` can hold, for each new strand, a starting level and a list of disabled skills: `"strands": {"integrals": {"initialUnlockedLevel": 1, "disabledSkills": []}}`. Without it, Integrals starts at level 1 with every skill on. The present fields keep their meaning for Derivatives, and a page that was opened before the update still accepts the file. *Accept:* a configuration test: valid, missing, a wrong level, an unknown skill; the 1.5.0 `validateConfig` accepts the new file. *From:* G9
- **S22 → F30 (new)** Progress format 4 holds an unlocked level for each strand. Format 3 migrates without loss: the old level becomes the Derivatives level, every Derivatives skill, card, estimate, streak and day count stays the same, and Integrals starts empty. Formats 1 and 2 still migrate through 3. A saved open question survives. A page of an older version that is still open in another tab cannot replace the newer progress on the device; practice done there after the update stays as the backup. The skill list can only grow at its end; a copy with more skills than the page knows is refused with the "Reload the page to update" message, so a later strand needs no new format. *Accept:* `tests/migrate.test.ts` and `tests/legacy-fixtures.test.ts`: every frozen fixture migrates, and its Derivatives data is equal field by field. *From:* G10
- **S23 → F31 (change of F31.7) and F31 (new)** Profiles 1 to 4 and DSP1 stay readable; only profile 5 encodes. Profile 5 carries the level of each strand and the length of its skill list; the list only grows at its end. The code of 95 fully started skills stays below 10,000 characters (online limit 16,384). F31.3 and F31.4 stay true for progress that fits one QR code; a student with full progress in both strands gets several QR pictures by F31.5 (about 7 in the worst case). *Accept:* `tests/compact-progress.test.ts`: a round trip of 48 and of 95 skills, the size limit, a longer list refused as newer. *From:* G10; research/integral-answers.md
- **S24 → F32 (change of F32.1; the same for the two copies of F37.1)** The full text of F32.1, with "unlocked level" replaced by "the unlocked level of each strand that has progress". *Accept:* `tests/app.spec.ts` import review. *From:* G2

### Teacher page, documents, preview

- **S25 → F40 (change of F40.4) and F40 (new)** A "Topic" selector (Derivatives, Integrals) beside the class filter chooses the strand of the grid; the choice lasts for the tab. The Level column and the skill columns are those of the chosen strand; the rest of F40.4 stays. *Accept:* `tests/teacher-grid.test.ts`; `tests/accounts/teacher.spec.ts` changes the topic with no new request. *From:* D6
- **S26 → F41 (change of F41.7)** The full text of F41.7, with one grid for each strand that has progress in the class. In print every skill column fits the width of the page, and each later strand starts on a new page. *Accept:* `tests/accounts-script.test.ts`. *From:* D6
- **S27 → F21 (new)** The help page explains Integrals: + C, absolute values, exact values, "diverges", the C and diverges keys, and that each topic has its own levels. `README.md` says the same in Chinese. The version is 1.6.0 with a What's new entry. *Accept:* `tests/version-sync.test.ts`; the live `/help` after the release. *From:* C1, C2
- **S28 → C (new)** Preview deployments use their own D1 database, which holds test accounts only; no preview reads or writes the class database. *Accept:* on a preview, a class login code is refused and a test code works; the class database keeps its row count and revisions. *From:* G11

Touched, not changed: F1.2 (its tests now cover both strands), F3.1 to F3.9 for Derivatives, F6.1 to F6.4, F14 (hint ladder), F16, F17, F19, F24, F25, F28, F29, F33, F35 to F39 (the server still stores the code as text), C3 to C8.

## To Do

Start condition for every code item: T0. Prompts are in `prompts/`; each code step gets `common.md`, its own `T#.md`, a `T#-spec.md` that a command copies from the Spec part, and `checks.txt`. Code steps run through `code-loop` without `--writer`: the writer is the role `implementer` (Opus, medium), the reviewer the role `codex-review` (Sol, medium).

Lanes: **core** - grading, progress and content, one after the other; **screen** - `src/main.ts`, the card, the panel, the keyboard; **teacher** - the teacher page and script; **lead** - set-up, documents, release. Two lanes never share a file at the same time. At most three workers run at once. A lane that runs beside another one uses its own worktree and branch, cut from `feat/integrals`; the lead merges it back after its review item.

Set-up
- [x] **T0** (none) git: check that 1.5.0 is released and that its change list is merged into `docs/spec.md`; in the worktree `../ap-calculus-practice-integrals` (now on `docs/integrals-strand`) make `feat/integrals` from `main` and merge `docs/integrals-strand` into it. *Verify:* `npm test` and `npm run build` pass on the new branch; `git log main..` shows only the documents commits and their merge. *Owner:* lead (session model) - git and a release state. *Prompt:* n/a. *Par:* lane lead; after the release of 1.5.0
  Result: 2026-12-23. 1.5.0 is live (62c3e99) and its change list is in `docs/spec.md` (F12, F21, F23, F44; `Last merged` 2026-12-23). `feat/integrals` cut from `main` at 84869a1, documents merged (b3598ec); 699 unit tests in 45 files and the build pass; `git diff main -- . :!docs` is empty.

Code
- [x] **T1** (S7, S8, S9, S10, S11, S12, S13) `src/grading.ts`, `src/domains.ts`, `src/math.ts`, `src/types.ts`, `src/feedback.ts`, `feedback()` in `src/main.ts`, four test files: the grader for antiderivatives, exact numbers and "diverges". *Verify:* the checks; the 24 prototype cases are tests. *Owner:* implementer (Opus, medium) - bounded files, a working prototype. *Prompt:* prompts/T1.md. *Par:* lane core; after T0
- [x] **V1** (S7 to S13) lead review of T1: read the diff, run ten answers of the lead's own through `grade()`, commit. *Verify:* all ten as the Spec says. *Owner:* lead (session model) - final review. *Prompt:* n/a. *Par:* lane core; after T1 *Result:* 64043d9. Code-loop: 3 rounds, checks pass, status open-findings (6 findings). The lead rejected all six as inputs that no student types (10^90, 900 digits, √(C−101), polynomials built from the probe values) and removed the code that rounds 1 and 2 had added for such inputs; the `reviewer` agreed on all six and found two real defects: `ln√(x²+1) + C` and `ln|x−2| + ln|x+2| + C` were "not verified". Fixed in `src/domains.ts`; S12 names the forms. 47 answers of the lead's own graded as the Spec says (7 of the second 21 failed before the fix). Slowest answer 959 ms before and 300 ms after the check of C was made cheaper (the page gives up after 3 s). Random check of the domain proofs: 29,162 expressions proven positive, none wrong. The messages of S8 to S10 are only in the hidden live region until T8 shows them (added to prompts/T8.md).
- [x] **T2** (no Spec item; G12) `src/main.ts`, new `src/topics-card.ts`, new `src/progress-panel.ts`: move code, no behaviour change. *Verify:* the checks; `npx playwright test tests/app.spec.ts tests/strands.spec.ts --project=chromium` passes with no test changed. *Owner:* implementer (Opus, medium) - mechanical, tests exist. *Prompt:* prompts/T2.md. *Par:* lane screen; after V1, because both touch `src/main.ts`
- [x] **V2** (G12) lead review of T2 and commit. *Verify:* the rendered HTML of the topic card and the panel is equal before and after for one saved state. *Owner:* lead (session model) - final review. *Prompt:* n/a. *Par:* lane screen; after T2 *Result:* 32e3479. Code-loop: one round, no finding, 0.61 USD. The HTML of the card and the panel is equal in 6 saved states, 6 snapshots each (new student, open session, all levels, a closed level, two families off, level 6 off). The signed-in line was checked in the diff only.
- [x] **T3** (S1, S19, S20, S21, S22, S23) `src/types.ts`, `src/catalog.ts`, `src/progress.ts`, `src/mastery.ts`, `src/migrate.ts`, `src/compact-progress.ts`, `src/transfer.ts`, `src/storage.ts`, the callers in `src/main.ts`, `src/progress-panel.ts` and `src/teacher-grid.ts`, their tests: strands, the 20 catalogue rows, a level per strand, format 4, profile 5, the sessions of S14 in the data. Route: `docs/research/integral-answers.md`, "Technical route". *Verify:* `npx tsc --noEmit`, `npm test`; every frozen fixture migrates with equal Derivatives data; a copy written by this build is refused by the 1.5.0 build with the reload message; 95 skills stay below 10,000 characters. *Owner:* lead (session model) - a data migration that must land with all its readers. *Prompt:* n/a. *Par:* lane core; after V1, V2 *Result:* 1284e7e. `tests/fixtures/local-state-v3.json` and `dsp2-profile4.txt` come from a run of the released 1.5.0 (192 questions, 16 skills, one in repair, one not passed); `readings-1.5.0.json` holds what 1.5.0 reads from all ten fixtures, and format 4 changes only the level, the skill count and the two identity fields. The released 1.5.0 code refuses a new copy at start-up, import, sync, QR and DSP1, and its teacher page shows "newer". Browser: practise on 1.5.0, open the new build: same question, same draft, equal progress; back on 1.5.0: refused, saved state untouched. The code of 16 skills has 1,218 characters (1,208 before); 95 full skills stay below 10,000. The `rule` texts of the 20 skills are new; `int.def-sub` keeps the limits in x (the teacher's decision of 2026-11-22).
- [x] **R3** (S1, S19 to S23) second review of T3 before its commit. *Verify:* no P0 to P2 finding is open; the lead checks each finding. *Owner:* `reviewer` (Sonnet, high) - high risk: persistence. *Prompt:* prompts/R3.md. *Par:* lane core; after T3 *Result:* done as a workflow of five reviewers (migration, sync, isolation, codec, tests; Sonnet, high) with a second agent that reproduced each finding. Migration and codec: no finding. Fixed: (1) P2, a 1.5.0 tab that is still open wrote its old state over the newer one, and the next start uploaded it over the online copy; every save now goes to a second record `latest` too, and a start that finds an older format takes `latest` back (S22). Seen in real browsers without the fix (10 steps fall to 2) and with it (10 stay). The fault between two tabs of one version is older than this task and stays open. (2) A question now moves only the skills of its own strand, whatever it declares. (3) Three tests that could not fail. Accepted: the last ten question signatures are shared by the strands.
- [x] **T4** (S2, S3, S4, S5) `src/questions.ts`, `src/templates.ts`, new `src/integral-templates.ts`, tests: the frame, levels 1 and 2. The lead first copies sections 0 to B1 of the teacher's list into `T4-items.md`. *Verify:* the checks; every key of the two levels passes over 50 seeds. *Owner:* implementer (Opus, medium) - the frame decides the form of all later content. *Prompt:* prompts/T4.md. *Par:* lane core; after R3 *Result:* 7493bce, 38 templates, 6.27 USD in three writer turns. Codex had no quota (until 22:04), so two agents reviewed: `reviewer` (Sonnet, high) for the code, no P0 or P1; a reading as a teacher (Opus, medium) of 152 full questions, calculated by hand, no wrong mathematics and 12 remarks, of which the lead accepted nine (a rule text for each question, the step of a negative exponent, two insides shown apart, ax + b without a common factor, no coefficient equal to the base) and refused three after counting 400 seeds of each template (enough variety).
- [x] **V4** (S2 to S5) lead review of T4: read one full question of each template, with hints, against the d(□) form; commit. *Verify:* no wrong step. *Owner:* lead (session model) - mathematics that students read. *Prompt:* n/a. *Par:* lane core; after T4 *Result:* the lead read one full question of each template before and after the changes. `INTEGRAL_SEEDS=50`: the key and one other form of 1,900 questions are correct, the key without C is not. The grader is cheaper now (mean 101 ms to 29 ms, slowest 347 ms to 98 ms), because a slow phone came near the limit of 3 s; the 47 answers of V1 grade as before. The first version of the change graded x^(5/3) wrong at 0; the present test caught it.
- [x] **T5** (S2, S3, S5) `src/integral-templates.ts`, tests: levels 3 and 4. *Verify:* as T4. *Owner:* implementer (Opus, medium) - same frame. *Prompt:* prompts/T5.md. *Par:* lane core; after V4 *Result:* 44c257f, 38 templates, 5.07 USD in two writer turns. The writer found that the parser read `7e-7` as 0.0000007, also in 1.5.0; the lead fixed `parseAnswer()` and switched off the scientific notation of the answer box. Codex had no quota; a second reading follows (V6).
- [ ] **T6** (S2, S3, S5, S11) `src/integral-templates.ts`, tests: levels 5 to 7. *Verify:* as T4; the share of divergent seeds; no skill without templates is left. *Owner:* implementer (Opus, medium) - same frame. *Prompt:* prompts/T6.md. *Par:* lane core; after T5
- [ ] **V6** (S2 to S5, S11) lead review of T5 and T6, as V4; commits. *Verify:* no wrong step. *Owner:* lead (session model) - mathematics that students read. *Prompt:* n/a. *Par:* lane core; after T6
- [x] **T10** (S6) `scripts/math-corpus.ts`, `scripts/check_math.py`, `scripts/skill-examples.ts`, the field `limits` in `src/types.ts` and `src/questions.ts`: the independent check and the examples. The lead then runs `npm run test:math` and writes `docs/skill-examples.md`. *Verify:* 0 failures, and one deliberately wrong key is found; the Derivatives part of the document is unchanged; the run time is written down. *Owner:* implementer (Opus, medium) - it must not trust the generator. *Prompt:* prompts/T10.md. *Par:* lane teacher; after V9 (moved forward on 2026-12-23: it shares no file with T5, T6 and T8, and each later level can then be checked at once) *Result:* c6d2dd8, moved forward. The SymPy script judged its 36 own cases right, found all 48 keys that the lead had changed in a copy of the real corpus, and passes every question of levels 1 to 4. The Derivatives part (11,200 questions) is equal to the corpus of 1.5.0. The examples document follows after T6.
- [x] **T7** (S17) `src/math-keyboard.ts`, keyboard parts of `src/main.ts`, two test files: the C and "diverges" keys. The lead first tests in a browser what MathLive stores for the typed word and writes `T7-mathlive.md`. *Verify:* the checks; `npx playwright test tests/math-keyboard.spec.ts` in Chromium and WebKit. *Owner:* implementer (Opus, medium) - bounded. *Prompt:* prompts/T7.md. *Par:* lane screen; after R3 *Result:* 99e6ece. Codex: one finding (a missing test), fixed; the second review by `reviewer` (Sonnet, high): no finding. In Chromium and WebKit the "diverges" answer can be deleted and a fraction typed after it. A run at the same time as three other test jobs had two timing failures (load 24 on 8 cores); alone, all 51 keyboard tests pass in three browsers.
- [x] **T8** (S14, S15, S16, S18, S24) `src/main.ts`, `src/topics-card.ts`, `src/progress-panel.ts`, `src/style.css`, tests: two strands on the practice screen. *Verify:* the checks; the new end-to-end tests in Chromium. *Owner:* implementer (Opus, medium) - several states, all in the Spec. *Prompt:* prompts/T8.md. *Par:* lane screen; after T7, V4 *Result:* e17e566. Reviewed by a workflow of three reviewers (sessions, screen, tests; Sonnet, high) and an agent that reproduced each finding in the production build: no P0 to P2; eight small faults and six tests that could not fail, all fixed. The lead added the level of each strand to the two-copies dialog (F37.1 shows it as F32.1 does) and "=" alone before the answer box.
- [x] **V8** (S14 to S18, S24) lead review of T7 and T8 with one to three screenshots; commits. *Verify:* change the strand in the middle of a question at 390 px and at 1280 px. *Owner:* lead (session model) - final review. *Prompt:* n/a. *Par:* lane screen; after T8 *Result:* screenshots at 320, 390 and 1280 px, light and dark; change of strand in the middle of a question in Chromium, Firefox and WebKit. Browser tests: 349 passed, 65 skipped.
- [x] **T9** (S25, S26) `src/teacher-grid.ts`, `src/teacher.ts`, `scripts/accounts.ts`, three test files: one topic at a time. *Verify:* the checks; `npm run test:e2e:accounts` run by the lead. *Owner:* implementer (Opus, medium) - bounded. *Prompt:* prompts/T9.md. *Par:* lane teacher; after R3 *Result:* 87d0795. Codex: one finding, fixed; the second review by `reviewer`: no finding. The lead moved the strand names into the catalogue and the selector into `teacher.html`.
- [x] **V9** (S25, S26) lead review of T9 and commit. *Verify:* the grid and a printed report with test data in both strands. *Owner:* lead (session model) - final review. *Prompt:* n/a. *Par:* lane teacher; after T9 *Result:* grid: `tests/accounts/teacher.spec.ts` in Chromium and WebKit; report: rendered with five test students in both strands. Found: printing cut the grid after 13 of 25 columns, also in 1.5.0. Fixed in 6b15448 (narrow columns, headings that read upwards, a new page for each later topic); S26 names it. The owner was told that this is outside the approved list.

Before the release
- [ ] **T11** (S28) `wrangler.toml` (`[env.preview]` with its own `DB`), a new free D1 database `ap-calculus-practice-preview`, its migrations and one test class. Ask the owner right before the creation (G11). *Verify:* the acceptance of S28. *Owner:* lead (session model) - an outside resource. *Prompt:* n/a. *Par:* lane lead; after R3, and before the first preview deployment of `feat/integrals`
- [ ] **T12** (S27, C1, C2, C3) `README.md`, `help.html`, `src/whats-new.ts`, `npm version 1.6.0 --no-git-tag-version`, `docs/design/DESIGN.md`: the documents. *Verify:* `tests/version-sync.test.ts`; each statement read against the running page. *Owner:* lead (session model) - documents. *Prompt:* n/a. *Par:* lane lead; after V8, V9
- [ ] **T13** (all) push `feat/integrals` after the owner's yes; the full browser run is CI. *Verify:* the `check.yml` run is green on the last commit. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T10, T12
- [ ] **T14** (S14 to S18, S25; C3) `reviews/context.md`, `npm run design:capture`, then the full design review (new components). *Verify:* no P0 or P1 finding is open; `reviews/release-review.md`. *Owner:* `design-reviewer` (Sonnet, medium) - required by `AGENTS.md`; the lead grades the findings. *Prompt:* prompts/T14.md. *Par:* lane lead; after V8, V9
- [ ] **T15** (S5, S17; C4) owner: read the Integrals part of `docs/skill-examples.md`; on a real iPhone, on the preview, enter ln|x| + C and "diverges", and change the topic in the middle of a question. *Verify:* the owner's answer in the Grill table. *Owner:* the owner. *Prompt:* n/a. *Par:* lane lead; after T11, T13, T14
- [ ] **T16** (all) release after the owner's yes: export the class database to the private accounts folder (`~/Documents/20_Study/AP Calculus/accounts-private/`, outside the repository), `git fetch`, `git merge --ff-only`, deploy. *Verify:* live `/help` and version 1.6.0; a test student with 1.5.0 progress keeps every Derivatives value; an old open tab shows the reload message. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T15

Project obligations:
- [ ] **P1** Merge the Spec change into the standing Spec at acceptance: applies; after the 1.5.0 merge
- [ ] **P2** "Current conclusions" of `docs/research/integral-answers.md` and `docs/research/practice-strands-site.md`: applies
- [ ] **P3** README, `help.html`, version, What's new (`AGENTS.md`): applies - T12
- [ ] **P4** `docs/design/DESIGN.md` and the full design review: applies - T12, T14
- [ ] **P5** iPhone check for keyboard changes: applies - T15
- [ ] **P6** Deploy and check the live `/help`: applies - T16
- [ ] **P7** The entry of this project in `~/Developer/projects.toml` (the preview database): applies - with T11

## Acceptance

| Spec | To Do | Evidence | Result |
|---|---|---|---|

Standing Spec merged: not yet
GRSTA findings: none
Open / deferred / owner checks:
- G14: the owner plans a paid Cloudflare plan, sign-in and online progress. Sign-in with a login code and online saving exist since 1.4.0 (F35, F36), so what is to be added is not known. It is a task of its own; C6 ("free plan", "no paid API") changes only there.
- Out of scope (note from the planning session, 2026-12-23): how the roadmap charts look and behave. The owner asked that session for a more interactive roadmap (algebra on the boxes, worked examples that play step by step), and it does that work on its own worktree. This task only chooses which chart the Roadmap button opens (S16), and the content of the integrals loop stays as in `src/roadmap/charts.json`. Both tasks can change `openRoadmap()` in `src/main.ts`: before T8 starts, check which of the two is merged first.
- Later releases: Limits; Graphs and tables, with the unknown-f, table and graph items left out here (D4).
