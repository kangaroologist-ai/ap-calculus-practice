# Common rules (task 2026-12-24-maintenance)

Repository: the AP Calculus practice site (TypeScript, Vite, Vitest; scripts run with `node --import tsx`). Branch `chore/maintenance` in
this worktree. The plan is `docs/reviews/2026-12-24-maintenance/plan.md`; the research is `docs/research/release.md`. Read both parts that
your step names; do not edit them.

- Match the style of the files around you (`scripts/accounts.ts`, `tests/accounts-script.test.ts`): two spaces, double quotes, semicolons,
  small functions, short comments that say why. Run no formatter.
- TypeScript is strict. No `any`. No new dependency; install nothing. `node_modules` is a link that other projects use.
- Leave the changes uncommitted. Touch only the files that the step names.
- Never change `src/`, `functions/`, `tests/fixtures/`, a document, or a file that the step does not name.
- Code and comments are in English.
- When the plan is not clear, contradicts the code, or needs another file, stop at a safe point and put a section "QUESTIONS FOR REVIEWER"
  at the top of your report, with options and your recommendation. Do not guess.
- End with a short report: what you wrote, what the tests cover, what you could not check.
