# Design review: the strand Limits (T11)

- **Scope:** what 1.7.0 changes on the screen. Spec items S11 to S15, S22, S24 and the clarified S5 in `../plan.md`. Not in scope: the
  wording of the mathematics (read by two readers), the roadmap, saved progress, the pages that did not change.
- **Design rules:** `docs/design/DESIGN.md`; workflow `docs/design/review-workflow.md`. The owner's rule: an icon where an icon can
  carry the meaning; never the same information twice close together.
- **Code:** worktree `/Users/kangaroologist/Developer/ap-calculus-practice-limits`, branch `feat/limits`.
- **Server:** the production build at `http://127.0.0.1:5198/` (the dev server of a linked worktree serves no KaTeX fonts).
- **Screenshots:** `/private/tmp/claude-501/s/228546809453/scratchpad/review/`, names `<state>-<width>-<scheme>.png`, made from that build at
  2x. Widths 320 (light), 390 (dark), 1280 (light).

| State | What is new |
|---|---|
| `home` | Limits has a start control and is the highlighted topic for a new student; "Coming soon" is only at Graphs and tables |
| `panel` | the topic switch has three parts and is always there; the summary names the topic |
| `piecewise` | the function (`given`) above the question; the line "Give the exact value, ∞, −∞ or DNE." under the formula |
| `find-k` | the constant question: title "Find k", label "k =" |
| `dne-wrong` | the message for DNE when the limit is infinite |
| `not-graded` | an answer that is not graded (±∞) |
| `bounds-hint2` | hint step 2 now shows its sentence above the formula (also in Integrals) |
| `solution`, `lhopital` | the worked solution |
| `keyboard` | the keys ∞ and DNE in the places of sec and csc |

- **Settled by the owner:** Limits highlighted for a new student (G10); two keys, ∞ and DNE, and one keyboard for all questions (G5);
  DNE for an infinite limit is wrong (G2); the second hint sentence shows (G12).
- **Known:** the footer still says v1.6.0; the version and the help page change in T10, after 1.6.1 is released.
