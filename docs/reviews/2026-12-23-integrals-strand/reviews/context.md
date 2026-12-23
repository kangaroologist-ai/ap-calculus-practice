# Design review context: version 1.6.0, the Integrals strand

Kind: full review (new components). Read-only: change no file.

- Code: `/Users/kangaroologist/Developer/ap-calculus-practice-integrals-screen` (branch `feat/integrals-screen`). The
  production build is served at `http://127.0.0.1:4175/` (`/`, `/help.html`, `/roadmap.html`, `/teacher.html`); the API
  is not there, so sign-in and the teacher grid do not work.
- Product: adaptive practice for AP Calculus students, phone first, English interface, no account needed. Many
  students are not native speakers of English. Main files: `src/main.ts`, `src/topics-card.ts`, `src/progress-panel.ts`,
  `src/math-keyboard.ts`, `src/style.css`, `src/teacher.ts`, `src/teacher.css`, `help.html`.
- Design rules: `docs/design/DESIGN.md` (changed for this version: 5.3, 5.5, 5.5a, 5.7, 5.8, 6.1, 6.4). Take it as the
  standard; also say where the document itself is not reasonable.
- Task and Spec: `docs/reviews/2026-12-23-integrals-strand/plan.md`, items S8 to S10 and S14 to S18, S24, S25.

## What changed

1. Topic card: Integrals has its own start button. The strand practised last has the primary button.
2. Practice card for Integrals: titles "Integrate" and "Evaluate the integral"; "=" alone before the answer box; a line
   under the box for a missing + C, a rounded decimal and the reminder about absolute value bars. With a reminder there is
   no countdown and "Next question" has the focus.
3. Worked solutions of integrals: a formula breaks before "=" when the line is full.
4. Progress panel: one strand at a time, with a two-part switch when both have practice.
5. Math keyboard: a C key in the place of the decimal point, or one wide "diverges" key in the place of sec and csc.
6. The Roadmap button opens the chart of the question's strand.
7. Teacher page: a "Topic" selector beside the class filter. The printed report has one table for each topic.
8. Help page: "Answers to integrals", the seven levels, changing the topic. What's new 1.6.0.

## Decided by the owner (a finding against one of these is a Spec conflict: mark it, do not grade it)

- A missing + C is wrong; missing bars are correct with a reminder; a decimal is wrong for an exact value.
- Two topics have separate levels; the streak counts both.
- Repeated labels are icons with a tooltip and an accessible name; no information appears twice close together
  (interface rule of 2026-11-03). Topics without practice are shown with an hourglass.
- `(sin(x))²` with its parentheses and the dot between factors are the form of formulas on the whole site.
- The teacher's d( ) form in the solutions, with the limits in x.
- The improper keyboard is the same for convergent and divergent questions.

## Screenshots

`/private/tmp/claude-501/s/064844910297/scratchpad/int/review/<state>-<width>-<theme>.png`, widths 390, 320 (light only) and
1280, WebKit with touch for the phones and Chromium for the desktop, made from the production build. States:
`before-topics-new` (version 1.5.0), `topics-new`, `topics-both`, `panel-integrals`, `panel-derivatives`, `integrate-keys` and
`improper-keys` (keyboard open), `integrate`, `missing-c`, `bars-reminder-keys`, `bars-reminder`, `solution-linear`,
`solution-definite`, `definite-wrong`, `derivative`, `roadmap-dialog`, `whats-new`. The keyboard keys alone:
`../t7-both.png`; the printed report: `../t9-print.png`; the help page: `../help-row.png`.

## Rules

Read-only; the report is your final reply. Do not use the shared browser pane: when you need more pictures or
measurements, write a Playwright script into `/private/tmp/claude-501/s/064844910297/scratchpad/int/design/` and run it with
`npx tsx` from the worktree (`../shots-14.mts` is a working example; it starts its own servers on 5195 and 5196). One browser
at a time. Install nothing. Separate facts (element, selector or file:line, measured value) from opinion. At most about
1,800 words, sorted P0 to P3; say for each finding whether it is a mechanical change or a design decision.
