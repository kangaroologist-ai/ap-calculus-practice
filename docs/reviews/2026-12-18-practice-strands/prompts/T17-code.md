# T17 - code review of the interactive roadmap (read-only)

Review the change before the release of version 1.5.0 of a static TypeScript site (no framework) on which
high-school students practise calculus, mostly on iPhones. The lead wrote it and no other reviewer has
seen it.

- The diff: the file `t17.diff` that the caller names (base 30953cb, without documents). The new files are
  whole in it: `src/roadmap/stage.ts` (the state machine and the motion), `tex.ts` (a small macro language
  on LaTeX), `boxes.ts`, `walks.ts` (14 worked examples), and the tests.
- Requirements: S2, S3 and S4 in `plan.md` of this folder.
- Read around it: `src/main.ts` `openRoadmap()` and `modal()` (the dialog calls `wireChart` and stops it on
  close), `src/formula.ts`, `src/roadmap/layout.ts`.

Look for defects with a concrete trigger:
1. State: `go`, `choose`, `jump`, `answer`, `otherWalk`, `setPlaying`, `wait`, `settle`, `paint` - a step that is
   shown twice or skipped, a wrong round number, an answer judged against the wrong step, Play that runs after
   it was stopped or after the dialog closed, two timers at once.
2. Motion: an animation or timer that survives `settle()` or `stop()`; a callback of an old step that changes the
   new one; the expression left hidden, or parts left invisible, when a new action, a resize, or a hidden tab
   comes at a bad moment.
3. The page: listeners on `window` and `document` that are not removed; focus lost to `body`; scrolling that
   fights the reader; layout loops through the ResizeObserver.
4. Accessibility: names, the live region, `aria-current`, formulas inside buttons.
5. Mathematics and wording in `walks.ts` and `boxes.ts`: a reason that is wrong or would mislead a student, a
   Yes or No that does not follow from the reason, a formula that does not fit its box.
6. Tests that cannot fail or that test something else than their title says.

Settled, do not report: the questions of the charts and their order; one decision of the integrals chart with its
"no" at the side; labels that are icons with a tooltip and an accessible name; English text only; the private
file `artifacts/` (ignored by git); no style remarks.

For each finding: `path:line`, the trigger, what the student or the maintainer sees, P0 to P3 (P0 data loss or
wrong mathematics shown as right; P1 a promise of S2 to S4 broken or a student stuck; P2 visible but minor; P3
polish), and how sure you are. An empty list is a valid result.
