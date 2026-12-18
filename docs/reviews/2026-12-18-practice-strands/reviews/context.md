# Design review context: site phase 1 (version 1.5.0, strands and roadmaps)

Kind: full review (a new page and a new component). Read-only: change no file.

Worktree with the code: `/Users/kangaroologist/Developer/ap-calculus-practice-strands`
(branch `feat/strands-roadmaps`). The production build is served at `http://127.0.0.1:4174/`
(`/`, `/roadmap.html`, `/help.html`).
Design rules: `docs/design/DESIGN.md` in the worktree (new sections 5.5a "板块行" and 5.5b "路线图").
Spec: `/Users/kangaroologist/Developer/ap-calculus-practice/docs/reviews/2026-12-18-practice-strands/plan.md`,
items S1, S2, S3, S5, S6, S7 (S2 and S4 were rewritten for the loop form).

## What changed

1. Welcome card (S1): heading "Choose a topic"; four rows - Limits, Derivatives, Integrals, Graphs
   and tables. Only Derivatives has the start button. The other three carry an hourglass icon
   (tooltip and accessible name "Coming soon"). Limits, Derivatives and Integrals have a route icon
   that links to `/roadmap.html#<topic>` (tooltip and accessible name "<Topic> roadmap").
2. New page `/roadmap.html` (S2): three charts. Each is a loop: a start, yes/no decisions in a
   column, the step for "yes" beside each decision, one path back to the start, one end. A detail
   panel shows the selected node's note and worked examples; a side table lists forms to handle
   before the loop.
3. Practice card (S3): a quiet "Roadmap" button beside "Need a hint?" opens the derivatives chart
   in a dialog (no side table; a link "All roadmaps"). It is not a hint.
4. Help page: a new section "Topics and roadmaps".

## Decisions already made by the owner (a finding against them is a Spec conflict: mark it, do not grade it)

- The charts are loops of yes/no questions that end at the table formula (owner, 2026-12-18:
  not a classification tree; "bit by bit"; the same end for every path).
- The order of the questions in each chart, and the side lists, are the owner's.
- Opening a roadmap is not a hint and the chart marks no path for the current question.
- Repeated labels become icons with a tooltip and an accessible name (owner's interface rule of
  2026-11-03); the single Roadmap button on the practice card keeps its text.
- Topics without practice are shown, marked "Coming soon".
- No diagram library; the site draws the chart from data.

## Screenshots

Folder: `/private/tmp/claude-501/s/804964225139/scratchpad/site/` (30 PNG files; taken in installed
Google Chrome at 390 x 844 with device scale 1.5 and at 1280 x 900; light and dark). Names:
`welcome-<width>-<theme>`, `question-<width>-<theme>` (the practice card with the Roadmap button),
`dialog-<width>-<theme>` (the roadmap dialog), `dialog-selected-<width>-<theme>` (a node chosen in
the dialog), `dialog-focus-1280-light` (keyboard focus inside the dialog),
`roadmap-top-<width>-<theme>` (the top of the page), `roadmap-<chart>-<width>-<theme>` (one chart
section; the integrals captures have the step "Rewrite the fraction" selected),
`help-roadmaps-390-<theme>`.
Not captured: WebKit and Firefox (the browsers of this Playwright version are not on this
machine); the previous release for a before/after pair of the welcome card (the old card had one
heading "Differentiation" and the start button).

## What to look at

Usability and standards (is the loop readable at 390 px? targets of 44 px? focus order and focus
ring; contrast in dark; the hourglass and the route icon without text); motion and feel (the
dialog; no motion in the chart); critique and polish (hierarchy of the welcome card with four
rows; the detail panel; the side table; line breaks inside decision shapes). Report P0 to P3 with
the screenshot name or the page state for each finding.
