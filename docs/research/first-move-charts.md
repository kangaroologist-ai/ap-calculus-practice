# First-move charts (limits, derivatives, integrals)

Topic: the decision charts that say what a student does first on seeing a limit, a derivative or an
integral, and how the teacher's practice sets test them. Entries are marked [F] fact, [I] inference,
[U] unknown, [P] pre-existing issue.

## Current conclusions (2026-12-23)

- Students see the v2 charts with a formula in every box and 14 worked examples that go round the loop
  (site version 1.5.0). The owner found the charts with words only hard to understand (2026-12-23); the
  questions and their order did not change.

- The charts are v2 (`roadmap/v2/`): loops of yes/no questions that end at the table formula; the
  owner approved the form on 2026-12-18 (G17) and set the order of the integrals loop (G18). Every
  item of the teacher's sets and of the site was walked through them: limits 152 of 154 pass,
  derivatives 284 of 285, integrals 111 of 113 (`reviews/rulings-v2.md`). v1.2 (the tree) stays as
  the content inventory only.
- Version 1.2 of the three charts (v1.1 plus the owner's answers G2 to G9 of 2026-12-18) exists as data in
  `docs/reviews/2026-12-18-practice-strands/roadmap/` (`limits.yaml`, `derivatives.yaml`,
  `integrals.yaml`, each with `-routes.json`). The owner answered the eight open questions; `roadmap/roadmap.html` shows
  each chart as a Mermaid flowchart with the full text of the nodes under it.
- Each chart keeps the teacher's seed idea as its main decision. Abstract functions (a graph, a table,
  values) are a layer on each chart, not a fourth chart.
- Every item of the teacher's sets has a route through its chart, written by the chart's author:
  limits 154 of 173 rows reach a leaf, derivatives 174 of 195 unique rows, integrals 113 of 129; the
  others are not computations of that kind (reasons in the routes files). The lead walked 62 of these
  routes by hand (limits 32, derivatives 16, integrals 14) and corrected 2.
- The site's own 112 derivative templates route through the derivatives chart
  (`inventory/site-derivatives.json`); they exposed three gaps, now fixed.
- ∞ − ∞ and 0·∞ limits are outside the AP exam (CED LIM-4.A.1 exclusion statement); the owner had the
  leaf removed (G6), so the 4 such items of the Infinity set are unrouted.
- Integrals: the three-question card is the root; definite, improper, derivative-of-an-integral and
  abstract integrals are side entries beside it (G5).

## 2026-12-18 practice-strands

### Inventory of the teacher's sets

- [F] Limits and continuity: 173 rows in 8 sets (`inventory/limits.json`): Infinity Limits 68
  (self-written), Limit HW 2 17, and six AP Classroom sets. By what is given: formula 103, graph 27,
  piecewise 20, table 14, abstract 7, verbal 2. Counted by a Sonnet subagent; the lead checked the
  row counts and read 29 rows against their routes.
- [F] Derivatives: 292 rows (`inventory/derivatives.json`), 195 unique: `differentiation_100_v4` is
  the same 97 items as Differentiation Practice 97. Unique rows by outer structure: composite 49,
  product 30, quotient 30, inverse 15, sum 13, power of a function 11, basic 11, implicit 8.
  The abstract-function practice of 2026-10-20 has 54 rows (table 33, symbols only 30 across sets).
- [F] Integrals: no full set exists. The teacher's integration-technique list
  (`AP Calculus/资料/knowledge/ap-calculus-ab-bc/exam-points/unit-6/techniques/unit-6-technique-list.md`,
  129 sympy-verified items in `data.py`) and its three-question card (E1) are the source.
- [F] Graph items were classified from alt text and answer text, not from the pictures (inventory
  worker's report).

### The charts

- [F] Limits (23 nodes, 18 leaves). Root: substitute, then sort by the result: no formula / the
  formula changes at a (piecewise break, |x − a|: work each side) / a number / k over 0 / 0 over 0 /
  ∞ or no value. x → ±∞ is an extended substitution, not a second entry. 0/0 picks the tool by look:
  difference quotient, sin u or 1 − cos u with u → 0, square root, only polynomials and fractions,
  anything else (L'Hôpital, which is also the fallback).
- [F] Derivatives (20 nodes, 15 leaves). Core question (D2), asked again at every layer: "what is the
  last operation when you evaluate this piece at a number?" with "rewrite first" as its first branch;
  the bottom of every layer is a table formula, a value lookup (abstract) or an inverse-function
  value. Entry forms beside the core: implicit, a limit that is a derivative, a table of f only,
  parametric / vector / polar, higher order.
- [F] Integrals (22 nodes, 17 leaves). The teacher's three-question card is the hub: ① every term in
  the table after a quick expand or division; ② put a factor into d(□): is the rest a table function
  of □ (substitution), ③ if not, swap (parts); no factor goes into d: rewrite the fraction (divide,
  partial fractions, complete the square). In front of the card: what kind of integral (derivative of
  an integral, abstract f, improper, definite, indefinite).
- [I] Where the evidence amended a seed idea (questions for the owner): limits - 48 graph, table and
  limit-law rows cannot be substituted into, and a piecewise break needs "each side with its own
  piece" before the result is read; derivatives - 15 items are better rewritten before any rule,
  though their sheet section teaches a rule; integrals - the card cannot be the very first question,
  because definite, improper and abstract integrals wrap it.
- [F] Gaps: AP techniques with no item in the teacher's sets - L'Hôpital with formulas or a table, a
  difference-quotient limit with a formula, Riemann-sum limits, (1 − cos u)/u, parametric / vector /
  polar derivatives, the derivative of an integral, ∫f′ = f(b) − f(a), area from a graph, integral
  properties, log laws as a rewrite, abstract functions given by a graph.

### Review

- [F] Astra (Codex `gpt-6.3-astra`, high) reviewed v1: 21 findings. The lead accepted 11, accepted 7 in
  part and rejected 3 (`reviews/rulings.md`). No finding was wrong mathematics in a leaf. The largest
  real defects were branch conditions: "trig at a non-zero angle → factor" (mixed polynomial and trig
  0/0), "Bottom has no root" (ambiguous), "after expanding" (unbounded), a variable lower limit in the
  derivative of an integral, and ∞ − ∞ being outside the AP exam.

### The site's own derivative items

- [F] `docs/skill-examples.md` holds one generated example for each of the 112 templates of the 28
  skills (generator 3.0.0). A Sonnet subagent routed them through `derivatives.yaml`
  (`inventory/site-derivatives.json`, with a `by_skill` map from site skill to chart leaves). 102
  routed on the first pass. The other 10 showed gaps in the chart: a bare constant (e^5), vector
  derivatives r′(t), and symbolic f with no table. The lead fixed the three conditions.
- [F] No site item reaches D15 with a table, D16 (a limit that is a derivative), D17 (derivative of an
  integral) or D18 (estimate from a table): these are the site's gaps on the derivative side.
- [I] Because every template routes, "first move" items for derivatives can be generated from the
  existing generator plus the route (site proposal, phase 1).

### 2026-12-18, later: the form of the charts (owner, plan G15)

- [F] The owner rejected v1.2 as a form: it is a classification tree (up to six branches at one
  decision, one leaf per technique). Wanted: decisions and loops, taken bit by bit, every path ending
  at the same place - the table formula. v1.2 stays as the content inventory (which techniques, which
  examples, which items); its leaves map one to one into v2 places (`roadmap/render_v2.py`).
- [F] v2 (`roadmap/v2/`): one skeleton three times - look; is it already the basic thing? yes: the
  table formula (limits: the value); no: a short chain of yes/no questions, each with one step that
  makes it simpler; back to the top. Limits: number? nonzero over zero? see a way to simplify, else
  L'Hôpital. Derivatives: table? rewrite? sum? product? quotient? else chain. Integrals: table? sum?
  substitution fits? fraction? product (parts)? else none of these works.
- [I] The integrals loop asks "does substitution fit" (a factor into d(□) and the rest a table
  function of □) as one question, then "a fraction", then parts. The teacher's card asks the two
  halves in turn; asked in turn, (2x+3)/(x²+1) and 1/((x−1)(x+2)) fall to parts (Astra's walk).
- [F] Rare and wrapper forms are a side list beside each loop (implicit, higher order, inverse value,
  definite and improper integrals, graph and table items, piecewise limits, oscillation).
- [F] Discussion with Astra: `reviews/astra-discussion-v2.md`, rulings in `reviews/rulings-v2.md`.
