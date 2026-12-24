# Drift between the documents and the code

Topic: where the project's documents (README, help page, design rules, earlier task documents)
and the code disagree, where a later task changed what an earlier one promised, and what the
reading of the code could not settle. Entries are marked [F] fact, [I] inference, [U] unknown.

## Current conclusions (2026-12-24)

- [F] The standing Spec (`docs/spec.md`) was written from the code; the lists below are what the
  four reading workers found on the way.
- [F] On 2026-12-24 each entry under "Drift" was checked against the code of 1.6.0 (`e4966de`) and carries its
  result: documents fixed, dated records marked at their head, two entries that were no drift.
- [F] Open, because the code or a page is what must change: the second hint text that no page shows and
  the unused field `pendingDiagnostics`. (The description in `index.html` is fixed in 1.6.1.)
- [U] Entries under "Unknowns" without a result are still open; each needs more than one or two commands,
  a real device or the owner.
- [U] The lead checked 23 sampled requirements against the code (20 matched in full; for 3 the lines
  read showed only part of the claim), not these lists.

## 2026-12-18 practice-strands (bootstrap)

Each part below is copied from a worker's draft (`docs/reviews/2026-12-18-practice-strands/bootstrap/`),
with the temporary feature labels turned into the IDs of the standing Spec.

### Curriculum, question generation and grading

#### Spec history conflicts

Compared: 2 task documents (`2026-09-27-coefficients` has no Spec items; `2026-10-21-practice-quality` has S1 to S8 and Grill G1 to G10, L1 to L12). Candidates:
- `2026-10-21-practice-quality` G6 (keep current levels) against its L8, L9, L10 (move skills, three combination skills): reversed. `named` (R8 names G6).
- `2026-10-21-practice-quality` G7 (abstract on level 4) against its L2 and S6 (level 5): `named` (L2 names G7).
- `2026-10-21-practice-quality` G2 (answer numbers at most 20, 60, 120) against its S1 (below 100, 200 for third derivatives): narrowed by the owner's answer. `named` (S1 cites G2).
- `2026-09-27-coefficients` G1 (open question) against `2026-10-21-practice-quality` G2: answered there. `named` ("This task replaces ...").

Total: 4 candidates (4 `named`, 0 `silent`), all inside one task or its direct successor.

#### Drift

- `docs/acceptance.md` rows 4 and 87 say 26 skills and 1,040 canonical grades; the code has 28 skills (`src/catalog.ts:21-175`). **[2026-12-24: dated record; one line at its head now says so. The code has 48 skills today]**
- `docs/skill-hierarchy-review.md` lists 26 skills in an older order; it marks itself as a pre-Phase 2 record. **[2026-12-24: dated record; one line at its head now says so; the README line that links it says so too]**
- `docs/reviews/2026-10-21-practice-quality/plan.md` G7 says level 4 for `abstract`; the code has level 5 (`src/catalog.ts:147-153`); L2 changed it. **[2026-12-24: dated record; one line at its head now says so. The code still has level 5]**
- The same plan S6 says "3–4 hidden concrete functions"; the code has 3 (`src/grading.ts:176-201`). **[2026-12-24: same document, same line. The code still has 3]**
- `README.md` heading 判分边界 says "40 位以上 Decimal"; the code uses 50 digits and rechecks at 80 (`src/grading.ts:230`, `src/grading.ts:248`). **[2026-12-24: README fixed: 50 digits, and 80 digits before an answer is called wrong]**
- `src/questions.ts:150` stores a second hint string that the page never shows (`src/main.ts:526-531`). **[2026-12-24: still so, and reported: the document (standing Spec F5.2) is right, the text is unused. It matters more since 1.6.0: `src/questions.ts:220` stores a second hint for Integrals too, and in 591 of 600 generated questions no other line on the page says the same, for example "With u, change the limits too." (`src/main.ts:565` shows `hints[0]` and `hintMath` only). The owner, 2026-12-24: show it in 1.7.0 (task 2026-12-24-maintenance, G6)]**

#### Unknowns and questions

- Template count: `docs/skill-examples.md` says 112; I did not count `TEMPLATES` by running code. The generator checks it at `scripts/skill-examples.ts:476`. **[2026-12-24: settled: `TEMPLATES` holds 223 templates for 48 skills, 112 of them for Derivatives; the document says 223]**
- Basic (1 to 5) and Mixed (1 to 9) coefficient limits come from `README.md` and `tests/number-policy.test.ts`; I read a sample of templates, not all.
- The task that created the keyed template registry and the "SPEC-G*" labels is not in the two named task documents. Other folders in `docs/reviews/` may hold it; not read. **[2026-12-24: settled: Phase 1, commits of 2026-09-25 (first `5e714de`), before the task documents; its Spec table is in `docs/acceptance.md`]**
- `tests/learning-path.test.ts` and `tests/app.spec.ts` (config and level 6) were not read in full; the owner of `src/progress.ts` should confirm "disabled counts as passed". **[2026-12-24: settled in part: a disabled skill counts as passed for the skills that build on it (`src/progress.ts:231`)]**

### The practice screen

#### Spec history conflicts

Compared 8 task documents and about 63 Spec items (design-system K1–K7, D1–D6, D8, S1–S4; keyboard-followups K8–K10, D9, D10; keyboard-polish S1–S9; whats-new W0–W12; docs-sync U1–U4; release K1–K3, D1, K2′, D2; iphone-viewport S1–S4; housekeeping S1–S4).

1. Earlier `2026-09-26-design-system` K1 (two pages, Main / More) → later `2026-09-27-keyboard-polish` S1 (one page, More page and tabs deleted). Named.
2. Earlier `2026-09-26-design-system` K1 "no command on both pages" → later `2026-09-27-keyboard-polish` S1 (every function appears once, variables excepted). Named ("L1 复核时补写").
3. Earlier `2026-09-26-design-system` K1 / D1 (Check answer and hint bar; 3 s auto-advance) → later `2026-09-26-keyboard-followups` K8, K9 (Check key and top-bar buttons) and `2026-09-27-keyboard-polish` G25 (1.5 s). The 1.5 s change is silent about D1; the keyboard change is named.
4. Earlier `2026-09-26-keyboard-followups` D9 (in-box result only on a phone with keyboard open; desktop keeps the feedback box) → later `2026-09-27-keyboard-polish` S6 (in-box on all devices, no feedback box). Named.
5. Earlier `2026-09-26-keyboard-followups` D9 ("i Couldn’t check") → later `2026-09-27-keyboard-polish` G22 ("Check your input"). Named.
6. Earlier `2026-09-26-keyboard-followups` K10 (fraction key labelled ÷) → later `2026-09-27-keyboard-polish` S2 (fraction box; ÷ as alt). Named (G9, G13).
7. Earlier `2026-09-26-keyboard-followups` K9 (Hint? and Skip in the tab row, right side) → later `2026-09-27-keyboard-polish` S5 (left of the top bar; hide on the right; no tabs). Named.
8. Earlier `2026-09-26-docs-sync` U2 (help describes a two-page keyboard) → later `2026-09-27-keyboard-polish` S7 (help describes one page). Silent on U2; S7 says old "More page" wording must be searched out.
9. Earlier `2026-09-26-whats-new` R6 / W5 (storage failure → temporary mode) → later `2026-09-27-iphone-viewport-storage` S3 (Reload screen, temporary mode only by choice). Named (G1: "现有的失败路径").
10. Earlier `2026-09-26-design-system` D8 (action bar kept above the keyboard) → later `2026-09-26-keyboard-followups` D9 (bar hidden with keyboard open). Named.

Count: 10 candidates: 8 named, 2 silent (items 3 for the 1.5 s change, and 8).

#### Drift

- `docs/acceptance.md` 2026-09-19 update says a 3 s progress bar auto-continues; the code uses 1.5 s: `src/main.ts:207`. **[2026-12-24: dated record; one line at its head now says so]**
- `src/main.ts:512` writes "Next in 2s" in the initial `#auto-next` markup; the countdown overwrites it at once (`src/main.ts:227`). Hidden text, no user effect. **[2026-12-24: no drift: the countdown is 1.5 s and rounds up, so its first value is "Next in 2s" (`src/main.ts:236`, `:259`)]**
- `docs/design/DESIGN.md` cites code lines such as `src/style.css:57`, `:989`, `:1373` that no longer match the file (media query for reduced motion is at `src/style.css:1840`). **[2026-12-24: fixed: all 18 lines name the selector, function or section comment; the head of the file now asks for names, not line numbers]**
- `index.html` meta description says "Private, local progress and spaced repetition"; signed-in accounts (1.4.0) store progress online too. **[2026-12-24: the text changed since; it now says "Your progress stays on your device", which is still not true for a signed-in student. Reported: page text, so it changes with the next release. Fixed on 2026-12-24 for 1.6.1, `2026-12-24-two-tabs` S5]**
- `README.md` 学生操作 states "键盘上方不再有撤销／重做／剪贴板工具栏", but `src/math-keyboard.ts:195` sets `displayEditToolbar: true` (the toolbar slot carries Hint?, Skip, hide). Wording only. **[2026-12-24: README fixed: the top row has no undo, redo or clipboard buttons]**

#### Unknowns and questions

- Streak and today-count rules (F19) came from `README.md` and `docs/acceptance.md` 2026-09-19; no task document under `docs/reviews/` decides them. Find the deciding task in git history (`git log -S"practiced today"`) or mark "bootstrap". **[2026-12-24: settled: commit `aad2bb3` of 2026-09-19; no task document, the source is `docs/acceptance.md` 2026-09-19]**
- Tests named for F17 and F18 were chosen by title; I did not run or open each body. Confirm that each title covers its requirement.
- Whether `help.html` "Basic ✓ at 80%... early skill passes after one correct first try" matches `src/progress.ts` is not checked; it belongs to the progress / scheduler area. **[2026-12-24: settled, they match: the pass limit is 0.8 (`src/mastery.ts:15`), and `tests/mastery.test.ts` "passes L1 and L2 after one correct answer but L3+ only after two"]**
- The test "${interruption} cancels the countdown without restarting it" and "${status} answers retain..." are loop-generated titles; the lead's script should match them by prefix.

### Progress, mastery, storage and transfer

#### Spec history conflicts

Compared: 2 task documents (PQ: Grill G1-G10, L1-L12, Spec S1-S8; IV: Grill G1, Spec S1-S4), about 14 items of this area. The v1-to-v2 task (Phase 1 and 2) is not in my reading list.

1. PQ G6 (keep the current levels) → PQ L8, L10, S8 (six skills moved, three combination skills, level 6 off). The path changed after the owner rejected the order. `silent` (L8 does not name G6).
2. PQ G7 (abstract skill at level 4) → PQ L2 (level 5). `named` (L2 is a loop-back on G7).
3. PQ S4 ("Until T7, the compact export does not carry the estimates") → PQ S7 (profile 4 holds the mastery fields). `named` ("Until T7").

Result: 3 candidates: 2 named, 1 silent. IV has no conflict with PQ in this area.

#### Drift

- docs/progress-payload-review.md calls profile 3 current (26 skills, `ap-derivatives-1`, `recent` evidence, `lastFailureAt`). src/compact-progress.ts:449 makes profile 4 current (28 skills, mastery, observations, `ap-derivatives-3`). The file's head says its numbers are history. **[2026-12-24: dated record; one line at its head now says so. Profile 5 is current]**
- docs/progress-payload-review.md says the dense `DSA2` form is tried above 2,250 URL characters. src/transfer.ts:186-205 always builds both and keeps the smaller QR version. **[2026-12-24: same document, same line]**
- docs/progress-payload-review.md says `pendingDiagnostics` drives a prerequisite check. No code reads it for scheduling: src/progress.ts:72, :127 keep it, src/migrate.ts:249 clears it, src/compact-progress.ts:417 still stores it. README 掌握度、FSRS 与升级 says the diagnostic rule was cancelled. The field is a dead leftover. **[2026-12-24: same document, same line. The field is still a leftover in the code and in the progress code; reported, not removed (a format change)]**

#### Unknowns and questions

- README numbers (first product question at 29, 28-skill export of 1,862 characters, 31-L QR) are not checked. The lead can run `node --import tsx scripts/qr-size-audit.ts` and tests/simulation.test.ts. **[2026-12-24: settled: the QR sizes match `scripts/qr-size-audit.ts` (1,186 characters and 28-M; 1,869 and 31-L, the last digits change with the time stamps). In the simulation two numbers were old; README fixed to 10 remedial questions and 32 of 40 students]**
- The v1-to-v2 task document is not named in my brief. F30 and F31 point to PQ S7 only. The lead can search `docs/reviews/` for the Phase 1 and 2 tasks. **[2026-12-24: settled: there is none. Commits `29b2266` (2026-09-25) and `f9c6e97` (2026-09-26); the Spec table is "Phase 2" in `docs/acceptance.md`]**
- No test found for: Good review of a component card, a disabled prerequisite, the recent-fingerprint list, "No enabled skills", the older-snapshot warning, the old-site notice, the 150 ms save. tests/flow.spec.ts:341 fires `visibilitychange`; I did not read its title.
- No real-device check of export, import or QR scan found in PQ or IV. The lead can search `docs/acceptance.md`.

### Accounts, online save and the teacher page

#### Spec history conflicts

Compared: 1 task document, 9 Spec items (S1-S9) with its Grill, loop (L1-L2), review (R6) and acceptance "Changes from the Spec" entries. No later task document touches this area.

- Earlier `2026-10-22-accounts` S5 and R5 (save at most once per 20 s); later L2 and T10a (wait 5 s after the last change, one save per question). Changed the timing rule. `named`.
- Earlier S5 (the losing copy goes to the local backup on every replacement); later T3r and acceptance (only a student-chosen replacement keeps the backup). Narrowed. `named`.
- Earlier S4 (sign out removes code and progress); later T3r (a replaced code with unsaved answers needs "Remove progress and sign out"). Narrowed. `named`.
- Earlier T3 step text (status text may hide on phones); later T3 deviation and R6 P2-3 (never truncated). Reversed. `named`.
- Earlier G3 and G4 recommendations (no names on the server; no teacher page); later the owner's answers in the same document. Reversed before the Spec. `named`.
- Earlier `README.md` line 3 and `docs/design/DESIGN.md` §1 ("no accounts", "no student database"); later S8, S9, T7. Reversed. `named`.

Silent: none found.

#### Drift

- `docs/reviews/2026-10-22-accounts/plan.md` T1 (round 2: "a future `updatedAt` refused") versus `functions/api/progress.ts:35-45` and `tests/functions/progress.test.ts` "stores a client timestamp from a wrong device clock": the code stores any safe integer, including a future time. **[2026-12-24: dated record; one line at its head now says so. The code is intended: a test covers a wrong device clock]**
- Plan S7 command list versus `scripts/accounts.ts:47-61`: the code adds `list`, `--local` and `--out`. **[2026-12-24: same document, same line. `list` is in the README; `--local` and `--out` too]**
- Plan S5 (notice for Reset and Import) versus `src/main.ts:1697`: the notice also shows for Restore backup. **[2026-12-24: same document, same line. Standing Spec F36.13 names all three]**
- `README.md` 学生账号与在线保存 ("删除 20 分钟以前的计数") versus `functions/_lib/attempts.ts:78-80`: rows between 10 and 20 minutes old are deleted. **[2026-12-24: no drift: a count is one 10-minute window. The code deletes a window that started 20 minutes ago or more; the window before the current one stays]**
- Plan T9 (teacher code written straight to `accounts-private/teacher-code.txt`) versus `scripts/accounts.ts:828-833`: the script prints the code and has no file option; how the file was made is unsure. **[2026-12-24: same document, same line]**

#### Unknowns and questions

- Whether "fail open" is set in the Cloudflare dashboard, and whether P5 (iPhone check) and P7 (first real class) are done. Ask the owner; `docs/acceptance.md` was not read in full.
- CSS behaviour (`src/style.css`, `src/teacher.css`) was taken from the task document and test titles, not read. A CSS reader can confirm.
- The generated titles of the width-parameterised e2e test (`tests/accounts/account.spec.ts:427`) and the titles in `tests/storage.test.ts` were not read.
- Production state (tables, teacher row) was not checked; no network call was made.
