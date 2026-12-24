---
task: 2026-12-24-limits-strand
phase: grill          # grill | research | spec | todo | implement | acceptance | done
scope: ap-calculus-practice, phase 3 of the practice strands (Limits)
branch: documents on `feat/strands-roadmaps` (equal to `main` at e4966de when the task started); the code gets `feat/limits`, cut from `main` in a worktree of its own
version: 1.6.0 → 1.7.0
commits: []           # - <hash>: <key result>
---

# Limits strand (phase 3 of the practice strands)

## Grill (decision log)

Start: 2026-12-24, the owner: 「极限和维护可以开始了分别给opus xhigh」 (relayed by the session that wrote 1.6.0). It covers the Grill, the research and the Spec. Code waits for a clear yes after the Spec talk-through.

Recon: the Integrals task document of 2026-12-23 (pattern for the Grill, the Spec and the lanes), the Grill of 2026-12-18 (G2, G3, G6, G11, G12, G16, G17), the released limits chart in `src/roadmap/charts.json`, the 173 rows of `inventory/limits.json` with their routes, the teacher's Infinity Limits set and its key, the course description 2026-27, and the code that knows strands, answer kinds, keys and record names (`src/catalog.ts`, `src/types.ts`, `src/grading.ts`, `src/math-keyboard.ts`, `src/feedback.ts`, `src/progress.ts`, `src/topics-card.ts`, `src/storage.ts`). Facts found: `docs/research/limit-answers.md`.

Standing Spec check (`docs/spec.md`, read 2026-12-24, `Last merged` then: "2026-12-24 2026-12-23-integrals-strand (S1 to S28)"): items touched: C1 to C5, F1.3, F2.7, F3 (new items and "Not doing"), F5, F6.6, F6.10, F6.11, F8, F10.2, F12.1, F12.14, F12.16, F15, F18.7, F21.5, F26.1, F26.2, F27.1, F30.7, F30.8, F31.9, F40.11, F41.7. Conflicts:
- F12.1 says that the Limits row shows "Coming soon" and has no start control. The owner's start of this phase replaces it. No question.
- F6.10 and F6.11 refuse ∞ and DNE. They are about integrals and stay; a limit gets its own rule: G2. Boundary: an improper integral "diverges", a limit is ∞, −∞ or DNE.
- F44.2: the chart ends at "The limit is ±∞ (if the two sides differ in sign: no limit)". The answer DNE for an infinite limit with one sign (option 3 of G2) would conflict with the chart.
- F15.11 gives each answer kind its keys. A keyboard that shows ∞ and DNE only where they are the answer would be a hint: G5.
- F18.7 and F40.11 name a choice of two strands; they become three. No conflict with their reason.
- F30.8 asks for new record names in a version with more skills. The fix for two tabs of one version changes the same code: G7.
- F1.1 keeps the Derivatives levels. Putting the difference quotient into Derivatives (option 3 of G4) would change them.
- F3 "Not doing" (word problems, tables, graphs) and the rejected options of F6, F12, F15 and F44: none is reopened.

Topic research read: `docs/research/practice-strands-site.md` (P5, P7), `docs/research/first-move-charts.md`, `docs/research/integral-answers.md`
Size class: large - a new strand, new answers in the grader and on the keyboard, more skills in saved progress, new content.

Settled before this task, not asked again:
- A piecewise formula is looked for before substituting (practice-strands G2). Tables and graphs belong to the later strand Graphs and tables.
- 0/0: algebra first, L'Hôpital as the fallback (G3). So the hint of a question that factors never names L'Hôpital.
- ∞ − ∞ and 0·∞ are out (G6). Typed answers only (G11, G16). The hint ladder has three steps (G12).
- Exact values only; a decimal is wrong and gets the message of F6.10 (integrals-strand G3, G8).
- A strand unlocks and is practised on its own (integrals-strand G2).

| # | Question | Options (recommendation first) | Owner's answer | Date |
|---|---|---|---|---|
| G1 | Order of the levels: where do infinite limits (nonzero over zero) come? | as in class: 0/0 first, then infinite limits (rec.) / as in the roadmap: infinite limits first, then 0/0 | | |
| G2 | DNE typed for a limit that is infinite with one sign, as 1/x² at 0 or 3/(x−2) at 2⁻ | wrong, with the reason (rec.) / not graded, the message asks for the sign / correct, with a reminder | | |
| G3 | Continuity: "find k so that f is continuous" | in, as one skill (rec.) / not in this release | | |
| G4 | Limits that need derivatives (L'Hôpital, the difference quotient) | the last level of Limits (rec.) / not in this release / L'Hôpital in the last level, the difference quotient in Derivatives | | |

Next questions, asked after G1 to G4:
- G5. The keys: ∞ in the place of sec and DNE in the place of csc, the same keyboard for every Limits question (rec.).
- G6. A squeeze question that gives two bounds as formulas, g(x) ≤ f(x) ≤ h(x), and asks for the limit of f: in (rec.), although f itself is unknown?
- G7. The fix for two tabs of one version: together with the storage step of this task (rec.), before it as a release of its own, or after it?
- G8. The skill table below, brought up to date with G1 to G4.

Draft of the levels (for G1 as recommended, with G3 and G4 as recommended; 16 skills, 64 in all):

| Level | Name | Skills (id: label) |
|---|---|---|
| 1 | Substitute | `lim.sub`: A number comes out; `lim.piece`: Piecewise, each side |
| 2 | 0/0: simplify | `lim.factor`: Factor and cancel; `lim.frac`: A fraction inside a fraction; `lim.conj`: Conjugate; `lim.abs`: With \|x − a\| |
| 3 | Trig, squeeze, continuity | `lim.sin`: sin u / u; `lim.squeeze`: Squeeze and oscillation; `lim.cont`: Find the constant |
| 4 | Infinite limits | `lim.pole`: Nonzero over zero; `lim.pole-fn`: Inside ln or e |
| 5 | x → ±∞ | `lim.inf`: Polynomials; `lim.inf-root`: Square roots; `lim.inf-exp`: Who grows faster |
| 6 | With derivatives | `lim.diff`: The limit is a derivative; `lim.lhop`: L'Hôpital |

Default assumptions (not asked; shown to the owner in the Spec talk-through):
- D1. When the two sides differ, also as −∞ and ∞ for 1/x at 0, the one answer is DNE (chart, node E2; course description, LIM-1.C.4).
- D2. −∞ is the minus key and then ∞. "+∞" counts as ∞. "±∞" is not graded and asks for one answer.
- D3. A physical keyboard can type DNE, "does not exist" and "infinity".
- D4. Every Limits question carries the same sentence about ∞, −∞ and DNE, so that the sentence is no hint.
- D5. Limits opens at level 1. The teacher can raise it in `practice-config.json` (as F2.7).
- D6. Not in this release: graphs, tables, given values of an unknown f, "is f continuous?", written reasons, the Intermediate Value Theorem, limits of sums.
- D7. An answer in Limits moves only Limits skills, also where the solution differentiates.
- D8. Only the answer is graded, so L'Hôpital passes wherever it works. The skill `lim.lhop` uses limits that no quick algebra solves, for example (eˣ − 1 − x)/x².

Owner agrees with this understanding: <open>

## Research

All research text is in the topic research documents.

- Read: `docs/research/practice-strands-site.md` - P5 and P7; `docs/research/first-move-charts.md` - the loop, the routes, the gaps in the sets; `docs/research/integral-answers.md` - exact numbers, record names, the size of the code
- Added: `docs/research/limit-answers.md`, entry "2026-12-24 limits-strand" - how the course description and the teacher write infinite limits, the rows by technique, the two-tab fault in the code
- Changed: none

Unknowns that block an item: what MathLive stores for ∞ and DNE (before the keyboard step); the size of the progress code with the final skill list (before the storage step). Both are in `docs/research/limit-answers.md`.

## Spec

Standing Spec: `docs/spec.md` - exists.

The change list is written when the Grill is finished.

## To Do

The code items are written with the Spec. No code item starts before the owner's yes to the Spec.

Project obligations:
- [ ] **P1** Merge the Spec change into the standing Spec at acceptance: applies
- [ ] **P2** "Current conclusions" of each topic document this task wrote to (`limit-answers.md`, `practice-strands-site.md`): applies
- [ ] **P3** README, `help.html`, version 1.7.0, What's new (`AGENTS.md`): applies - after the maintenance session's changes of `README.md` and `package.json` are on `main`
- [ ] **P4** `docs/design/DESIGN.md` and the design review: applies - new keys, a third strand on the card, in the panel and on the teacher page
- [ ] **P5** iPhone check for keyboard changes: applies
- [ ] **P6** Deploy and check the live `/help`: applies - after the owner's 「可以发布」 for 1.7.0
- [ ] **P7** The entry of this project in `~/Developer/projects.toml`: not decided - only when the configuration changes

## Acceptance

| Spec | To Do | Evidence | Result |
|---|---|---|---|

Standing Spec merged: <open>
GRSTA findings: none so far
Open / deferred / owner checks: none so far
