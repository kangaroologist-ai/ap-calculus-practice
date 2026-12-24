---
task: two-tabs
phase: done          # grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice / saved progress on the device
branch: fix/two-tabs
version: 1.6.0 → 1.6.1
commits:
  - d6ce664: the fix, version 1.6.1; 1,665 unit tests, 373 browser tests (65 skipped), 46 account tests
  - d295687: task document, research, reviews
  - 078a204: released as 1.6.1; the live pages equal the build
---

# Two tabs of one version keep each other's progress (1.6.1)

## Grill (decision log)

Recon: `src/storage.ts`, `src/account.ts`, `src/sync.ts`, `persist()` and its callers in `src/main.ts`, the storage module of 1.5.0 (3851c87) and of 1.6.0 (e4966de), `functions/api/progress.ts`, `tests/storage.test.ts`, `tests/account-client.test.ts`, the random histories of the Integrals task.
Standing Spec check (`docs/spec.md`, read 2026-12-24, `Last merged` then: "2026-12-24 2026-12-23-integrals-strand (S1 to S28)"; the maintenance task merged S1 to S6 after that, F45 and C6, which this task does not touch): items touched: F12.2, F12.13, F12.16, F29.1, F29.2, F30.6, F30.8, F33.1, F33.2, F36.3, F36.8, F36.12, F37, F38.2, F38.5; conflicts: none. F30.6 and F38.2 name the stored records, so their text changes with S2.
Topic research read: `docs/research/saved-progress.md` (the entry of limits-strand).
Size class: small - the requirement and the method were approved before this session started.

| # | Question | Options (recommendation first) | Owner's answer | Date |
|---|---|---|---|---|
| G1 | The requirement S20 of the Limits task (its G9, "Approve S1 to S23") | approve all and start the code (rec.) / approve, no code yet / change some first | "批准全部，开始写代码" | 2026-12-24 |
| G2 | When to ship it. Replaces G7 of the Limits task ("和极限一起，放进 1.7.0") | asked in the session that started this one | "现在修，先发 1.6.1" | 2026-12-24 |
| G3 | The description of the site in `index.html` says that progress stays on the device, which is not true for a signed-in student. Asked in the session that started this one | change it to "Your progress is saved on your device, and online if you sign in.", with 1.6.1 (rec.) | "同意改网站简介，也给 class-live 建私有仓库" (the first half is this change) | 2026-12-24 |
| G4 | Push `fix/two-tabs` and deploy the preview | push and deploy the preview (rec.) / only push / not yet | "推送并部署预览版" | 2026-12-24 |
| G5 | Release 1.6.1 now | release now (rec.) / the owner tries the preview first / not yet | "现在发布" | 2026-12-24 |

The yes of G1 and G2 covers local code and tests. The push, the preview and the release each need a new yes.

Default assumptions (not answered; each one follows from S20):
- A1. A page looks for newer progress when its tab becomes visible, when its window gets the focus, and inside each save. There is no live message between tabs.
- A2. An open dialog closes when the page takes newer progress over, because the dialog speaks of the older state.
- A3. After a sign-out in the other tab, an answer that is still being checked here is not recorded: its student has left. After a sign-in in the other tab it counts for that account, as the practice from before a sign-in does.
- A4. A question that both tabs show counts once.
- A6. A question that the other tab has already finished counts again when it is answered, or skipped, on a page that is behind (S1 names a skip too). It needs a page that got no sign of the change of tab.
- A5. An open page of 1.6.0 is stopped at its next save (S2). The brief asked for a protection at low cost or a reason to accept the risk.

Owner agrees with this understanding: 2026-12-24, G1 and G2.

## Research

All research text is in the topic research documents (`docs/research/`).

- Read: `saved-progress.md`, entry "2026-12-24 limits-strand" - the fault, its cause and the chosen method
- Added: `saved-progress.md`, entry "2026-12-24 two-tabs" - what a signed-in student loses, how a tab knows that it is out of date, the online copy, the open page of 1.6.0
- Changed: `saved-progress.md` - "Current conclusions"

Unknowns that block an item: none

## Spec

Standing Spec: `docs/spec.md` - exists. S1 is S20 of `docs/reviews/2026-12-24-limits-strand/plan.md` (commit fe56b18), copied with a command; "G7" and "evidence/two-tabs.mjs" in it are those of the Limits task.

- **S1 → F29 (new)** Two tabs of this version never replace each other's progress. An answer, a hint or a skip is added to the newest saved progress, also when another tab saved it. A tab that comes back to the front after another tab has saved shows the newest progress and the question that is open there; nothing is recorded as skipped, and only an answer that was typed and not checked is given up. A tab with nothing new writes nothing when it is hidden or closed. After a sign-in, a sign-out, an import, a reset or a restored backup in one tab, the other tab goes on with the new state and the new account. *Accept:* `evidence/two-tabs.mjs` as an end-to-end test in three browsers: the sequence number stays 5, and an answer in tab B makes it 6; random histories with two tabs of the new build and one of 1.6.0 without a fault. *From:* G7; research/saved-progress.md
- **S2 → F30.8 (change)** Added to F30.8: "A page of 1.6.0 uses the same records as this version, so from the first start of this version it saves nothing more on the device: at its next save it goes on as a temporary session, with the notice of a sign-out in another tab and a reload, or the notice of a temporary session (F29.5)." *Accept:* `tests/storage.test.ts` "stops an open page of 1.6.0"; random histories with the real code of 1.6.0. *From:* A5; research/saved-progress.md
- **S3 → F29.1, F30.6, F38.2 (change)** The records: the state from before the update is in `before-update`; `pre-migration` only says that it is there, in a form that a page of 1.6.0 reads as missing. A sign-out also leaves `latest` as an empty mark. Nothing of the student stays in either. *Accept:* `tests/storage.test.ts` "clears current, backup, pre-migration, and account on sign out", "stops an open page of 1.6.0". *From:* S2
- **S4 → F36 (new)** Two tabs of one signed-in student share the mark of the last online save. A tab that is not up to date decides nothing about the online copy: it opens no conflict prompt and downloads nothing. When it takes the newer progress over, it syncs as after a reload. An answer from the server counts only for the sign-in that asked for it, and a new sign-in with the same code is another one: its first sync compares the two copies. *Accept:* `tests/account-client.test.ts` "a tab that is not up to date"; `tests/accounts/account.spec.ts` "two tabs of a signed-in student". *From:* S1 ("the new state and the new account")
- **S5 → C8 (change)** The description of the site for search engines and link previews reads: "Practice derivatives and integrals at your own level. Your progress is saved on your device, and online if you sign in. Reviews come when they are due." *Accept:* `index.html`; the live page. *From:* G3

Touched, not changed: F12.2, F12.13, F12.16, F29.2 to F29.5, F33, F36.1 to F36.13, F37, F38.1, F38.3 to F38.7

## To Do

Lanes: lead - the session model, every file; review - the reviewer. The code is one change through four modules that share one rule, so it is not split.

- [x] **T0** (none) git: worktree `../ap-calculus-practice-tabs` on `fix/two-tabs` from `main` (e4966de), `node_modules` linked. *Verify:* `git status` is clean. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after none
- [x] **T1** (S1, S2, S3) `src/storage.ts`, `src/sync.ts`, `tests/storage.test.ts`: what a tab knows, taking newer progress over, the stop for 1.6.0. *Verify:* unit tests. *Owner:* lead (session model) - persistence, a wrong design is expensive. *Prompt:* n/a. *Par:* lane lead; after T0 *Result:* `tests/storage.test.ts` "two tabs of this version", 14 tests.
- [x] **T2** (S4) `src/account.ts`, `tests/account-client.test.ts`: the shared mark, the tab that is not up to date, each answer for the sign-in that asked. *Verify:* unit tests. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T1 *Result:* `tests/account-client.test.ts` "a tab that is not up to date", 12 tests.
- [x] **T3** (S1, S4) `src/main.ts`, `src/progress.ts` (`bringQuestion()`), `tests/strand-progress.test.ts`: `persist()` with a change, `catchUp()`, the callers. *Verify:* `npm run build`; T4. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T2 *Result:* the build passes; T4.
- [x] **T4** (S1, S4) `tests/two-tabs.spec.ts`, `tests/accounts/account.spec.ts`: the reproduction and the signed-in case. *Verify:* fails on 1.6.0, passes in three browsers. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T3 *Result:* `tests/two-tabs.spec.ts`: 6 of 7 fail on 1.6.0 in Chromium (the seventh, "counts once", is also true there); 21 of 21 pass in the three browsers. The signed-in test passes in Chromium and WebKit and fails on 1.6.0 (sequence 2 where 6 is right). The final runs are in T8.
- [x] **T5** (S1 to S4) `evidence/two-tabs-fuzz.mjs`, `evidence/older-page-fuzz.mjs`: random histories with two tabs of the new build and one page of 1.6.0, and with a page of 1.5.0. *Verify:* faults with the code of 1.6.0, none with the new build. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T3 *Result:* the code of 1.6.0 fails hundreds of times in 150 histories. The histories found three faults of the new code that are fixed: an old 409 answer, an answer for the student before, a late account save after a sign-out. With the code after the second round of T6: 1,200 histories with 1.6.0 and 2,500 with 1.5.0; after the third round 400 more; 0 faults. On the state before the review: 21,000 with 1.5.0 and no fault, and 10,000 before them with one (seed 6, history 1858), which 1.6.0 has too. The page itself is a model in these tests; the real page is in T4.
- [x] **T6** (all) second review before the commit. *Verify:* no P0 to P2 finding is open. *Owner:* Codex (role `codex-review`, medium), three rounds; then `reviewer` (Opus, high) as the judge of what stayed open - persistence is high risk. *Prompt:* prompts/T6.md, T6b.md, T6c.md, T6d.md. *Par:* lane review; after T5 *Result:* reviews/T6.md (8 findings), T6b.md (6), T6c.md (3). Fixed: ten. Not fixed, and ruled "does not block" by the judge: a sign-out on an open page of 1.6.0 (P2, accepted), a late skip that counts (what S1 says), three points that 1.6.0 has too (P2, P3, P3; in `docs/research/saved-progress.md`). Two findings of the reviews of the sibling fix on `feat/limits` applied here too and are fixed.
- [x] **T7** (S1, S2, S5) `README.md`, `help.html`, `index.html`, `src/whats-new.ts`, `npm version 1.6.1 --no-git-tag-version`. *Verify:* `tests/version-sync.test.ts`; each statement read against the code. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T5 *Result:* done; What's new 1.6.1 also tells the student what the message of an old tab means.
- [x] **T8** (all) the unit, browser and account suites, one at a time. *Verify:* all pass. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T6, T7 *Result:* on d6ce664. Unit: 1,665 pass (1,639, and 26 in the two slow grading files, which first ran into their limit of 120 s while other sessions loaded the machine). Browser: 368 pass and 65 are skipped in one run; 5 failed there and pass alone: `progress-link` in three browsers needs port 5173, and two keyboard tests in WebKit failed under the load. Accounts: 46 of 46 on a build of d6ce664.
- [x] **T9** (all) push and preview after the owner's yes; CI. *Verify:* `check.yml` is green. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T8 *Result:* d6ce664 pushed on 2026-12-24 (first alone, so that the tests run), preview https://fix-two-tabs.ap-calculus-practice.pages.dev (deployment 3c8a2fd2, bundle `main-Dhg1UBwe.js`). The run on GitHub is green (https://github.com/kangaroologist-ai/ap-calculus-practice/actions/runs/51558777898): 1,665 unit tests, SymPy 11,200 + 2,220 questions with 0 failures, 373 browser tests (65 skipped). `evidence/two-tabs.mjs` on the real servers: the live 1.6.0 goes from 5 back to 0, the preview stays at 5.
- [x] **T10** (all) release after the owner's yes: `git merge --ff-only` in the main folder, then `npm run release -- --deploy` there (`AGENTS.md`; its export and its deployment have not run against Cloudflare before, `docs/research/release.md`). *Verify:* live `/help` and version 1.6.1; two tabs on the live site. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T9 *Result:* 2026-12-24, 21:27. `main` fast-forwarded from 743f01e to 078a204 and pushed; all five checks of the script passed; export of the class database `class-db-2026-12-24-2127-before-1.6.1.sql` (private folder; 0 classes, 0 students); deployment 1e2b1932, bundle `main-Dhg1UBwe.js`, the live pages equal the build. On the live site: `evidence/two-tabs.mjs` stays at 5; `evidence/live-upgrade.mjs` in Chromium and WebKit (iPhone 14 profile): a tab of 1.6.0 with progress was open during the release, the new tab has the same progress and the same question, shows the notes of 1.6.1 once, a skip in the old tab changes nothing (7 stays 7), and two new tabs add up (9 of 9). Nobody signed in on the live site.

Project obligations:
- [x] **P1** Merge the Spec change into `docs/spec.md` at acceptance: applies
- [x] **P2** "Current conclusions" of `saved-progress.md` and `docs-and-code-drift.md`: applies
- [x] **P3** `README.md`, `help.html`, version, What's new (`AGENTS.md`): applies - T7
- [x] **P4** `docs/design/DESIGN.md`: not applicable - no screen, component or token changes
- [x] **P5** Routine design review before the release (`AGENTS.md`): applies - only the What's new window and the help page change *Result:* no P0 or P1. `npm run design:capture` on 1.6.0 and on this build, 57 screenshots each (390 and 1280 px, light and dark). The new entry in What's new is complete and breaks no line badly at 390 px. All other differences are the random question; two captures of 1.6.0 are from another moment (before the focus, after the countdown), and the same state in the other colour scheme is equal. The new sentence of the help page is in a closed section, so no first view changes. `DESIGN.md` needs no change: no new component, token or rule.
- [x] **P6** iPhone check: not applicable - no change to the keyboard, touch or the safe area
- [x] **P7** Tell the Limits session when `fix/two-tabs` is reviewed and after the release: applies *Result:* told on 2026-12-24 with the record names, and again after the release

## Acceptance

| Spec | To Do | Evidence | Result |
|---|---|---|---|
| S1 | T1, T3, T4, T5, T10 | `tests/two-tabs.spec.ts` in three browsers (on 1.6.0 six of seven fail in Chromium); 1,600 random histories after the second review round, 0 faults; the live site: 5 stays 5, two tabs give 9 of 9 | pass |
| S2 | T1, T5, T10 | `tests/storage.test.ts` "stops an open page of 1.6.0"; the histories with the code of 1.6.0; the live upgrade beside an open tab | pass. The text changed at acceptance: after a Skip the old page shows the notice of the temporary session, not the one with the reload |
| S3 | T1 | `tests/storage.test.ts` "clears current, backup, pre-migration, and account on sign out", "does not bring a student back who signed out while this tab was upgrading" | pass |
| S4 | T2, T4, T5 | `tests/account-client.test.ts` "a tab that is not up to date"; `tests/accounts/account.spec.ts` in Chromium and WebKit (it fails on 1.6.0); the histories with `ACCOUNTS=busy` | pass, checked with test accounts on this computer only |
| S5 | T7, T10 | the live page | pass |

Standing Spec merged: 2026-12-24: F29.6 and F36.14 added; F29.1, F30.6, F30.8, F38.2 and C8 changed; the flows of F29 and F36 brought up to date; none retired
GRSTA findings: none
Open / deferred / owner checks: none. Follow-ups, all three also in 1.6.0: after a sign-out on a page of 1.5.0 an open newer page still uploads to the old account until the reload; a check that ends while a dialog is open opens the keyboard; practice on a 1.5.0 page after a sign-out on both pages is out of reach (`docs/research/saved-progress.md`). `tests/progress-link.spec.ts` holds the fixed address of port 5173, so it fails on another port.
