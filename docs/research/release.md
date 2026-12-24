# Releasing the site

Scope: how a tested commit reaches https://ap-calculus-practice.pages.dev/ and how to prove that it did. Not here:
the preview database (standing Spec C9), the design review before a release (`docs/design/review-workflow.md`).

Labels: **[F]** fact (source), **[I]** inference, **[U]** unknown (with how to find out), **[P]** problem that was there before the task.

## Current conclusions

- A push starts the tests on GitHub (`check.yml`); a deployment is a separate command on this Mac. `npm run release` connects
  the two (standing Spec F45). (2026-12-24-maintenance, 2026-12-24)
- The commit that is deployed is usually not the commit that was tested: documents-only commits with `[skip ci]` follow it.
- The build is repeatable: the same sources and packages give the same bytes, so "live equals the build" can be checked
  byte for byte. (2026-12-24-maintenance, 2026-12-24)

## 2026-12-24 2026-12-24-maintenance

### Problem

- [P] `wrangler pages deploy` uploads whatever is in `dist`. It asks neither for a clean tree nor for a green run. For 1.6.0
  a person did every check by hand.
- [F] "HEAD has a green run" is too strict. The run of 1.6.0 was on `9c86689`; `f554b66`, `ba82682` and `097d91e` came after it
  with `[skip ci]`, and `097d91e` was deployed (`gh run list --workflow check.yml`; `git diff --name-status 9c86689..097d91e`
  gives one file, the task document).
- [F] "The newest run is green" is too weak: the newest run can be on another branch, and source can have changed since.

### Findings

- [F] The build reads `index.html`, `help.html`, `roadmap.html`, `teacher.html`, `src/`, `public/`, `vite.config.ts`, `tsconfig.json`,
  `package.json` and the installed packages. `wrangler pages deploy` adds `functions/` (with the files of `src/` that they import)
  and `wrangler.toml`. None of them reads `docs/` or a Markdown file (`rg "docs/|\.md['\"]"` over these files finds one string in
  `src/roadmap/charts.json`, a note on where the data came from).
- [F] An untracked file in `public/` is copied into the build, so a clean tree must also mean no untracked file.
- [F] The installed packages are one shared folder (`node_modules` of the main folder; worktrees and `class-live` link to it).
  Today its 124 packages have the versions of `package-lock.json` (`node_modules/.package-lock.json` against it). GitHub installs
  from the lock file, so a difference here would put untested packages into the build.
- [F] `gh api "repos/<repo>/actions/workflows/check.yml/runs?event=push"` gives commit, status and conclusion of each run, the
  newest first. `status` is `completed` only at the end; `conclusion` can also be `cancelled` (two runs of 2026-12-23). A commit that is
  pushed to two branches has two runs (`62c3e99`). The repository is public, so runs of the event `pull_request` can come from
  other people; `push` runs cannot.
- [F] `git rev-list --topo-order HEAD` lists a commit before all its ancestors, also with merges.
- [F] `wrangler d1 export` asks before it starts unless `--skip-confirmation` is given; the database does not answer while
  the export runs. The export of 2026-12-24 has 1,038 bytes and permission 600.
- [F] A build of `e4966de` in a worktree gives `/`, `/help`, `/roadmap` and `/teacher` with the bytes that are live (`cmp`, 2026-12-24;
  bundle `main-cTPzj1Ii.js`). The build takes 4 to 8 seconds.
- [F] No worktree has `main` checked out today; the main folder is on the merged branch `docs/practice-strands`.

### Options examined

1. The commit that is deployed must have a green run itself - one more run of 20 minutes for each release that ends with a
   document.
2. The newest ancestor with a run must be green, and only documents changed since - fits how the releases are made, and the tested
   sources are the deployed sources.
3. Deploy from GitHub on a tag - needs a Cloudflare token in a public repository's settings, and the export of the class database
   would have to run there too. The draft of 2026-10-04 (`origin/systemic-review`, G4) names it as the second choice.

### Chosen method

- Option 2. The list of permitted files is short and positive (`docs/` and Markdown files in the root): a new kind of file refuses.
- The script compares trees (`git diff <tested> HEAD`), so a wrong pick of the tested commit can only refuse too much, never
  accept too much.
- The build and the deployment use a temporary folder with the files of the checked commit (`git archive`), because other sessions
  work in the same checkouts. `docs/` and the Markdown files of the root are left out, so a build that needs one fails. A build there has the bytes
  of the live site too (2026-12-24, `e4966de`). `npx wrangler` starts there through the linked `node_modules`.
- The installed packages stay shared, so the script compares them with the lock file again right before the deployment.
- The steps after the checks are those of 1.6.0, in the same order. They get their commands from outside, so the tests run them
  with false commands. The private folder and the owner-only permission are those of `scripts/accounts.ts`.

### Risks

- A test on GitHub that sometimes fails blocks a release - "Re-run failed jobs" gives the same run a new result.
- The first real deployment is the first real test of the last steps - the comparison with the live site is read-only and was
  tried on its own.
- [F] `wrangler pages deploy` and `wrangler d1 export` work from the temporary folder: the release of 1.6.1 (`npm run release -- --deploy`, 2026-12-24, `2026-12-24-two-tabs` T10) made the export (1,038 bytes, permission 600), deployed `078a204` and found the live pages equal to the build at once. This was an unknown until then.
