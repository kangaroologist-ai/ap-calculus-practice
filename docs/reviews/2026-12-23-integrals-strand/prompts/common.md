# Common rules for the code steps of the Integrals strand

Repository: the worktree `/Users/kangaroologist/Developer/ap-calculus-practice-integrals`, branch
`feat/integrals` (cut from `main` after the release of 1.5.0), or the worktree of your lane when the lead names one. An adaptive AP Calculus practice web
app: TypeScript (strict), Vite, no framework (HTML strings and DOM calls), Vitest unit tests,
Playwright end-to-end tests. The step's Spec items are in the `-spec.md` file you got; they decide.

Terms: a strand is a topic with its own levels (Derivatives, Integrals). An antiderivative question
asks for an indefinite integral. An exact-value question asks for the number of a definite or an
improper integral.

Rules
- Match the style of the code around your change. Run no formatter over a whole file.
- Leave your changes uncommitted. Install nothing; `package.json` and `package-lock.json` stay as
  they are.
- `strict` is on; no `any` in `src/`. No barrel files: import from the file that defines the symbol.
- Never edit `docs/`, `README.md`, `help.html`, `src/whats-new.ts`, `tests/fixtures/`,
  anything under `src/roadmap/` (another task changes the charts), or a file that your step does not name. If you must, stop and ask.
- Derivative questions behave exactly as before: `tests/generator-golden.test.ts` and
  `tests/legacy-fixtures.test.ts` pass unchanged.
- Student-facing text is English and uses the words of the Spec. Use the tokens and classes of
  `src/style.css`. Light and dark both work; nothing moves under `prefers-reduced-motion: reduce`.
- You have no shell. The lead's loop runs the type check, the unit tests and the build. Write
  end-to-end tests (`tests/*.spec.ts`) like the existing ones; the lead runs them.
- If a decision is missing or two rules conflict, stop and ask: put your questions at the top of your
  report under "Questions" and change nothing that depends on the answer.
- End with a short report: files changed, what you did not do, what the lead must check by hand.
