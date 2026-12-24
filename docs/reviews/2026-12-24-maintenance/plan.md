---
task: maintenance
phase: done                 # grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice (release script, Python environment, documents); ~/Developer/projects.toml
branch: chore/maintenance
version: 1.6.0, not raised - no user sees any of these changes
commits:              # - <hash>: <key result>
  - c4fa4b1: Python environment; `npm run test:math` 11,200 + 2,220 questions, 0 failures
  - 5736d96: the drift list settled, documents fixed
  - 7154a53: the release script; 1,627 unit tests; check mode tried on the main folder and on the history of 1.6.0
---

# Maintenance after 1.6.0: release script, Python environment, drift, registry

Source: the owner, 2026-12-24, to the session that released 1.6.0: 「极限和维护可以开始了分别给opus xhigh」; and before, on the aim of
the release script: 「写一个发布脚本：测试未通过时停止部署」. The brief of that session lists four items. Items 2 to 4 could start at
once; item 1 changes code and gets the talk-through below.

## Grill (decision log)

Recon: the standing Spec (head, C1 to C9, index, F10, F41, F43), `README.md` (测试, Cloudflare Pages), the task document of 1.6.0, the draft
`origin/systemic-review:docs/reviews/2026-10-04-systemic-review/plan.md` (G4, R13, S9), `scripts/accounts.ts`, `check.yml`, the runs on GitHub.
Standing Spec check (`docs/spec.md`, read 2026-12-24, `Last merged` then: 2026-12-24 2026-12-23-integrals-strand (S1 to S28)): items
touched: none changes; C2 (no version), C6 (a live check of `/help` after a deployment) and F41 (the private folder) are used as they
are; conflicts: none. No feature covers a release today.
Topic research read: `docs/research/docs-and-code-drift.md`, `docs/research/practice-strands-site.md`.
Size class: medium - one script, but it stands before the live site.

| # | Question | Options (recommendation first) | Owner's answer | Date |
|---|---|---|---|---|
| G1 | The release script (S1 to S6) as described: start? | **Start** / change something first | 开始写 | 2026-12-24 |
| G2 | Which files may differ from the tested commit? | **Only `docs/` and Markdown files in the root** / also `tests/` and `scripts/` | 只有文档 | 2026-12-24 |
| G3 | Does `AGENTS.md` say that production is deployed only with this script? | **Yes, one rule** / only the README describes it | 加规则 | 2026-12-24 |
| G4 | The main folder is on the merged branch `docs/practice-strands` | **Switch it to `main`** / leave it | 切换到 main | 2026-12-24 |
| L1 | (2026-12-24, from the Codex review of T4, no question) The checkout can change while the export runs: other sessions work on this Mac | The build and the deployment use a folder that holds only the files of the checked commit, without the documents | the lead's decision: same order and same result, S4 is stricter; told to the owner in the report | 2026-12-24 |
| G5 | Push `chore/maintenance` and merge it? | **Push, and fast-forward `main` when the tests are green** / push only / not yet | 推送，测试成功后合并 | 2026-12-24 |
| G6 | The second hint text of Integrals questions never shows | **Show it in 1.7.0** / delete it / leave it | 在 1.7.0 显示 | 2026-12-24 |

Default assumptions (not answered): after a deployment that fails its live check the script reports and stops; it does not roll back
by itself. The flag alone deploys, with no second question: the owner's yes comes before the command.
Owner agrees with this understanding: 2026-12-24, by click, after the talk-through of S1 to S6 in chat (G1 to G4).

## Research

- Added: `docs/research/release.md`, entry "2026-12-24 2026-12-24-maintenance" - what enters a build, the runs on GitHub, options, method
- Changed: `docs/research/docs-and-code-drift.md` - each entry under "Drift" has its result; "Current conclusions" names what is open

Unknowns that block an item: none

## Spec

Standing Spec: `docs/spec.md` - exists

- **S1 → new feature "Release script" (new)** `npm run release` only checks. It prints each check with its result and exits 0 only
  when all pass; otherwise it names every reason and exits 1. It changes nothing except that it runs `git fetch`. An unknown option is
  refused. *Accept:* `tests/release.test.ts`; a run in this worktree refuses with the right reasons. *From:* G1.
- **S2 → "Release script" (new)** It refuses when the branch is not `main`, when the tree has a changed or an untracked file, when `main` and
  `origin/main` differ after the fetch (it says how many commits each has alone), and when an installed package does not have the version
  of `package-lock.json`. *Accept:* one test for each. *From:* G1, `research/release.md`.
- **S3 → "Release script" (new)** The tests on GitHub decide. The script takes the newest ancestor of HEAD, HEAD included, that has a `push` run
  of `check.yml`. Every such run of this commit must be finished with success, and every file that differs between this commit and HEAD must be a file
  that cannot enter the build or the server functions: a file in `docs/`, or a Markdown file in the root. Everything else refuses: no run, a run
  that is still going, a failed or cancelled run, any other file. *Accept:* one test for each case; a test that the sources of the
  build name no file in `docs/` and no Markdown file as an import; the real history of 1.6.0 (`097d91e` tested by `9c86689`) passes this check.
  *From:* G2, `research/release.md`.
- **S4 → "Release script" (new)** `npm run release -- --deploy` runs the same checks, then builds in a temporary folder that holds only the
  files of the checked commit, without the documents (L1), checks that HEAD and the tree are still the same, exports the class database into the private accounts folder (only the owner can read the file, and it is not empty), and
  deploys `dist` to the branch `main` with the commit of HEAD. A step that fails stops the steps after it. *Accept:* tests with false commands: the
  order, and no deployment after a refused check, a failed build, a moved HEAD, a failed or empty export. *From:* G1.
- **S5 → "Release script" (new)** After the deployment it waits, at most 5 minutes, until `/`, `/help`, `/roadmap` and `/teacher` have the bytes of the
  build. Then it prints the version, the commit, the name of the main bundle and the backup file. When they do not match in time it names the
  pages, says that the deployment has already happened and how to go back, and exits 1. *Accept:* tests with false pages; the comparison alone, against
  the live site, with a build of `main`. *From:* G1.
- **S6 → C6 (change)** Add: "Production is deployed with `npm run release -- --deploy`, after the owner's yes." `README.md` (Cloudflare Pages)
  describes both forms; `AGENTS.md` has the rule. *Accept:* read against the script. *From:* G3.

Touched, not changed: C1, C2, C9, F41.

## To Do

Lanes: script - the release script; lead - documents, environment, registry. The lanes share no file.

- [x] **T1** (-) `.venv` of the main folder, `.gitignore`, `README.md` (测试): rebuild with Python 3.12, link it. *Verify:* `npm run test:math`. *Owner:* lead (session
  model) - small. *Prompt:* n/a. *Par:* lane lead; after none *Result:* c4fa4b1. The folder held only pip, sympy and mpmath. 11,200 Derivatives and 2,220
  Integrals questions, 0 failures, 43 s.
- [x] **T2** (-) `docs/research/docs-and-code-drift.md` and the documents it names. *Verify:* each entry against the code of `e4966de`. *Owner:* lead (session
  model) - judgment. *Prompt:* n/a. *Par:* lane lead; after none *Result:* 5736d96. 19 entries: 2 were no drift, 3 wait for a change of the code or of a
  page (reported), the documents of the others are fixed or marked as dated records. 7 unknowns settled, one of them in part.
- [x] **T3** (-) `~/Developer/projects.toml`: the entry `class-live`. *Verify:* `~/.claude/bin/projects check`; the copy in `claude-config`. *Owner:* lead (session model) - one
  entry. *Prompt:* n/a. *Par:* lane lead; after none *Result:* "14 projects, ok"; backup commit c8ae70f of `claude-config`, the copy is identical.
- [x] **T4** (S1 to S5) `scripts/release.ts`, `tests/release.test.ts`, `package.json` (script `release`): write. *Verify:* `npx tsc --noEmit`, the new tests. *Owner:* `implementer` (Opus,
  medium) through `code-loop` - a bounded file set. *Prompt:* prompts/T4.md. *Par:* lane script; after G1, G2 *Result:* 7154a53. code-loop: 3 writer rounds, 2 Codex reviews (5 and 4 findings, all fixed), then no quota.
- [x] **V4** (S1 to S5) lead review of T4; the check mode in this worktree; the live comparison; full unit tests; commit. *Verify:* the acceptance of S1 to S5. *Owner:* lead (session
  model). *Prompt:* n/a. *Par:* lane script; after T4 *Result:* 7154a53. R4 by `reviewer` (Opus, high; prompts/R4.md): no P0 or P1; one P2 (the
  shared packages can change after the check) and one P3 (the way back could mislead), both fixed. The lead made the document search in the tests shorter. 1,627 unit
  tests, `tsc`. Check mode: refuses here with 3 reasons, passes for the main folder; the history of 1.6.0 as in S3; live pages equal to a build in the temporary folder.
- [x] **T5** (S6) `README.md` (Cloudflare Pages), `AGENTS.md`. *Verify:* read against the script. *Owner:* lead (session model) - documents. *Prompt:* n/a. *Par:* lane lead; after V4, G3 *Result:* 7154a53.
- [x] **T6** (-) the main folder on `main`, only after the owner's yes. *Verify:* `git status`, `npm run accounts -- --help` there. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after G4 *Result:* 2026-12-24. The folder was clean; `main` equals `origin/main` (e4966de); `npm run accounts -- --help` answers, `new-class.command` parses.
- [x] **T7** (all) push and `main`, only after the owner's yes. *Verify:* the run on GitHub. *Owner:* lead (session model). *Prompt:* n/a. *Par:* lane lead; after T5 *Result:* the owner's yes 2026-12-24 (G5). The run on e9d4707 is green (https://github.com/kangaroologist-ai/ap-calculus-practice/actions/runs/51503157015): 1,635 unit tests, 11,200 + 2,220 questions with 0 failures, 352 browser tests (65 skipped). `main` moved by fast-forward.

Project obligations:
- [x] **P1** Merge the Spec change into the standing Spec at acceptance: applies *Result:* S1 to S6 merged on 2026-12-24.
- [x] **P2** "Current conclusions" of each topic document this task wrote to: applies *Result:* `release.md` and `docs-and-code-drift.md`.
- [x] **P3** README and `help.html` in step (C1): README applies; `help.html` not applicable - it is for students, and nothing they see changes *Result:* 7154a53.
- [x] **P4** Version and What's new (C2): not applicable - no user sees these changes
- [x] **P5** DESIGN.md and a design review (C3): the line references of DESIGN.md are fixed in T2; no review - no interface changed
- [x] **P6** iPhone check (C4), deployment and live `/help` check (C6): not applicable - nothing is deployed in this task

## Acceptance

| Spec | To Do | Evidence | Result |
|---|---|---|---|
| S1 | T4, V4 | `tests/release.test.ts`; `npm run release` here: exit 1 with the reasons branch, unpushed commits, files | pass |
| S2 | T4, V4 | "repository checks" and "package check"; the main folder passes: 124 packages, 0 and 0 commits | pass |
| S3 | T4, V4 | "tests on GitHub"; `097d91e` passes through `9c86689`; `30953cb` (failure) and `e9b0cfc` (cancelled) refuse | pass |
| S4 | T4, V4 | "deployment" with false commands; the real build in the temporary folder. Not run against Cloudflare: this task deploys nothing | pass, first real run at the next release |
| S5 | T4, V4 | tests with false pages; the four live pages have the bytes of a build of `main` (`e4966de`) | pass |
| S6 | T5 | `README.md` "Cloudflare Pages", `AGENTS.md` | pass |

Standing Spec merged: 2026-12-24; new F45.1 to F45.5, changed C6. `Last merged` was the same as at the check.
GRSTA findings: none
Changed from the Spec: S4 is stricter than the talk-through (L1), and it compares the packages again (R4).
Open / deferred / owner checks:
- The export and the deployment of the script run for the first time at the next release.
- For a release that raises the version (from the drift list): the second hint text of Integrals questions (the owner:
  shown in 1.7.0, G6; handed to the session of the Limits strand); the description in `index.html`.
- `pendingDiagnostics` stays as an unused field of the progress format.
