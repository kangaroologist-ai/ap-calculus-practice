# Review context: Limits on top of 1.10.0 (version 1.11.0)

Repository: `/home/user/ap-calculus-practice`, branch `claude/project-thread-4961uu`. The change for a user is `git diff origin/main` (1.10.0).

Product: AP Calculus practice for high-school students. Phone first, works offline, English interface, with or without an account. Design rules: `docs/design/DESIGN.md` (Chinese). Standing Spec: `docs/spec.md`. Task Spec and the owner's decisions: `../plan.md` (S11 to S15, S22 to S24, S28; G1 to G17).

## What to look at

Limits was reviewed on its own on 2026-12-24 (`release-review.md`; its findings are settled). Since then 1.8.0 to 1.10.0 brought a new top row on the practice card (days in a row, five segments, leaderboard, sound), the verdict inside the answer box, the check-in, the leaderboard and "Keep practicing". New here is that Limits questions stand in that frame:

- the start page with three topics; the Progress panel with three topics;
- a Limits question: the formula, the line "Give the exact value, ∞, −∞ or DNE.", a function above the question, "Find k";
- the messages: DNE for an infinite limit, an answer that is not graded, a wrong number; a right answer; the second hint; a solution;
- the math keyboard with ∞ and DNE in the places of sec and csc;
- check-in, four of five, "all caught up" in Limits;
- What's new 1.11.0, `help.html`, the teacher page with Topic = Limits.

## Screenshots

`/tmp/shots/<state>-<width>-<scheme>.png`; widths 320 (light), 390 and 1280 (light and dark); Chromium only. Names are invented. The script is `artifacts/shots/shots.spec.ts` (not in git); a copy of it can make more shots, with `npx playwright test -c <config>`. The built site is `/tmp/dist111b`.

Covered by passing tests: contrast of the tokens, nothing wider than 320 px, the keys, focus, speech of the formulas, version sync. The owner did not allow impeccable's detector. A full-page shot of a phone shows the keyboard in the middle: an artefact of the shot.
