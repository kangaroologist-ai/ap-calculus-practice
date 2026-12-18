# Common rules for the code steps of site phase 1

Repository: the worktree `/Users/kangaroologist/Developer/ap-calculus-practice-strands`, branch
`feat/strands-roadmaps`. An adaptive AP Calculus practice web app: TypeScript (strict), Vite,
no framework (HTML strings and DOM calls), Vitest unit tests, Playwright end-to-end tests.
Task record (read-only for you): `docs/reviews/2026-12-18-practice-strands/plan.md`, Spec items S1 to S7.
Project rules: `AGENTS.md`, `docs/design/DESIGN.md` (interface rules and tokens).

Rules
- Match the style of the code around your change. Run no formatter over a whole file.
- Leave your changes uncommitted. Install nothing and add no dependency: `package.json` and
  `package-lock.json` stay as they are.
- TypeScript: `strict` is on; no `any` in `src/`. No barrel files: import from the file that defines
  the symbol.
- Never edit: `docs/` (the lead writes the documents), `README.md`, `help.html`, `src/whats-new.ts`,
  `package.json`, anything under `tests/fixtures/`, `src/roadmap/charts.json` (made by a script).
- Student-facing text is English. Use the tokens and classes of `src/style.css`; add no new colour
  literal when a token exists. Light and dark themes both work; nothing moves under
  `prefers-reduced-motion: reduce`.
- You have no shell. The lead's loop runs the checks (type check, unit tests, build) after you
  write, and sends a failure back to you. Write end-to-end tests (`tests/*.spec.ts`) so that they
  run against `http://127.0.0.1:5173` like the existing ones; the lead runs them.
- If a decision is missing or two rules conflict, stop and ask: put your questions at the top of
  your report under "Questions" and change nothing that depends on the answer.
- End with a short report: what you changed (files), what you did not do, what the lead must check
  by hand.
