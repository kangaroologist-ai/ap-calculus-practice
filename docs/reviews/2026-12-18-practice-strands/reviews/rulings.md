# Lead's rulings on Astra's review (A1), 2026-12-18

Reviewer: Codex `gpt-6.3-astra`, effort high, one run, 1,774 words, 21 findings (6 marked P0, 14 P1,
1 P2). Review text: `astra-review.md`. Method of the rulings: the lead walked each named item through
the v1 chart by its written conditions, and checked each scope claim against the CED text. No P0
stands as P0: none is wrong mathematics in a leaf; the real defects are branch conditions that catch
the wrong items, and they are fixed. Changes are in `../roadmap/apply_rulings.py` (v1 is kept in
`../roadmap/v1/`); `check.py` passes on all three charts after the changes.

| # | Astra's claim (short) | Ruling | What changed |
|---|---|---|---|
| 1 | L00 sends mixed polynomial and trig 0/0 at a non-zero angle to "factor", which cannot solve it (continuity-inclass1#7, continuity-hw1#15); route of #7 says k/0 | Accepted (P1). Checked: at x = 2 the top is 8+4−12 = 0 and the bottom is 8cos π + 8 = 0 | L00: "Only polynomials and fractions" → factor; "Anything else, or a tool above got stuck" → L'Hôpital. 5 routes moved to `L_lhop` |
| 2 | LX: an oscillating top is not "∞/∞"; "not pushed to 0" asks for the conclusion | Partly (P2). The routes were right (divide by the fastest term, then look again); the wording was loose | LX branch 1 reworded ("each have a term that grows without bound") |
| 3 | d/dx of an integral handles only a variable upper limit | Accepted (P1) | I6 and D17: f(upper)·upper′ − f(lower)·lower′; I1 branch says "a limit" |
| 4 | One-sided difference quotients; \|x − a\| should be tested before "difference quotient" | Accepted (P2) | Limits root: "the formula changes at a (piecewise break, \|x − a\|)" is now the second branch, before the substitution results; D16 and D1 wording covers one-sided limits |
| 5 | I20, I21, I22 English text covers only f′, not f″ or a given integral | Accepted (P2) | The three `en` texts are generic (g = f or f′; "f values or the given integral") |
| 6 | I11 "no by-hand method" is false for √(4 − x²) (area) and cos(ln x) | Partly (P2). The teacher's own card says "不能用这些方法"; the claim of impossibility was the chart author's | I11: "None of these methods works. Definite: try a known area, or the calculator." cos(ln x) by parts twice is not AP: no change |
| 7 | k/0 inside an outer function; one-sided requests on piecewise functions; a side that is k/0 | Accepted (P2) | L_k0 re-enters the root ("carry ±∞ outward"); L_sides: "Asked one side: stop there"; each side re-enters the root |
| 8 | Limit without continuity; find-k items give symbolic pairs; continuity on an interval has no single input | Partly (P2/P3) | Covered by the new piecewise branch; L_cont gloss gains "find where f can break". 8 piecewise continuity routes now start with `L_sides` |
| 9 | L_trig stalls on (1 − cos x)/x², (sin x − x)/x³; L'Hôpital should be the general fallback for 0/0 and ∞/∞ | Accepted (P1) | L_trig: "Stuck: L'Hôpital"; L00 last branch; L_lhop gloss says it is the fallback for every 0/0 |
| 10 | Abstract limits: order of laws and reading; f/g with lim g = 0; L'Hôpital from point values is not rigorous | Partly (P3). The denominator note is added. The rigour point is rejected: AP items of this type state that f and g are differentiable | L_laws gloss |
| 11 | ∞ − ∞ and 0·∞ are outside the AP exam | Accepted (P1). CED LIM-4.A.1 exclusion statement: "many other indeterminate forms, such as ∞ − ∞ … will not be assessed" | `L_rewrite` is `beyond_ap: true` (4 rows of the teacher's own Infinity set). limit-inclass2#6 (an AP item) now routes to `L_trig` after the root's "write cot as cos/sin" |
| 12 | Higher order: implicit and parametric second derivatives; dr/dθ is not a polar slope | Accepted (P2) | D8 text; D1 BC branch says "asks dy/dx or a slope" |
| 13 | Inverse with f′(a) = 0; a named f with a formula; arcsec, arccsc | Partly (P3). Named formula: D14 gloss. f′(a) = 0: rejected (no AP item). arcsec/arccsc: question for the teacher | D14 gloss |
| 14 | D15 mixes symbolic output, given f′ formulas, graph slopes; D18 across a jump | Rejected as a chart change (P3): the gloss of D15 and D18 already says it | none |
| 15 | I4 "Bottom has no root" reads as "no real zero"; constants over √(quadratic) that factors; x/(x+3)²; three factors | Accepted (P1): the wording bug is real | I4 rewritten in 6 ordered branches; I18 "one fraction per linear factor"; I10 "a multiple of bottom′ plus a constant" |
| 16 | I7 and I8 both match improper items | Rejected: branches are checked in order, improper first | none |
| 17 | Riemann sums, trapezoids, vectors, series are missing | Partly. A Riemann-sum limit is a limit the student sees (CED 6.3): accepted as one leaf. The rest is out of scope by the brief (not a first-move decision on an integral) | new leaf `L_sum` under LX |
| 18 | I2 "after expanding" catches (4x − 1)⁶; I12/I13/I14 collide; tan x | Accepted (P1/P2) | I2: "after a quick expand or a one-term division"; I12 and I13 are merged into I14 (the teacher's card has one question here; linear inner and the log result are named cases in its gloss); tan x = sin x / cos x in the I2 gloss |
| 19 | D2: rewrite and rule both match; ln(x²) | Not a defect: branches are ordered and rewrite is first. It is a teaching choice: question for the teacher | none |
| 20 | x·∫₀ˣ sin t dt strands the integral factor; "write the derivative as a limit"; tangent line | Partly (P2). The integral factor: accepted. The other two are different tasks: rejected | D3 gains the branch "an integral with x in a limit" → D17 |
| 21 | Wording: "x (times)"; signs at −∞ | Accepted (P2) | D2 branch 3 reworded; −∞ is in the L_inf gloss already |

Seed ideas (Astra's section): "teach the card first, keep the kind question (I1, D1) as labels" is
accepted for presentation: the charts shown to the teacher draw the seed idea as the spine and the
special forms as a side list. The data keeps the entry question because a route needs it.

Tally: 11 accepted (1, 3, 4, 5, 7, 9, 11, 12, 15, 18, 21), 7 accepted in part (2, 6, 8, 10, 13, 17, 20),
3 rejected (14, 16, 19).

Counts after the rulings: limits 23 nodes, 18 leaves; derivatives 20 nodes, 15 leaves; integrals
22 nodes, 17 leaves.

## After the review: the lead's own walks and the site's items (2026-12-18)

- The lead walked v1.1 routes by the written conditions: limits 19 rows on v1 plus the 9 rows that the
  new piecewise branch moved and the 4 `L_rewrite` rows; derivatives 16 rows; integrals 14 rows.
  Result: integrals 14 of 14 correct. Limits: `infinity#62` ended at `L_inf` but the conjugate leaves
  4/(√(x²+4)+x), a k/∞ form: route fixed to `L_known` (Astra's finding 11 had named it). Derivatives:
  `frq-practice#4c` gives dy/dx and asks for a horizontal tangent: moved to `unrouted`;
  `abstract1020#7b` showed that D2's rewrite branch must say "the piece itself": reworded.
- The L0 student text again says "write trig as sin/cos" (the route of `limit-inclass2#6` needs it).
- The site's own 112 templates (28 skills; `docs/skill-examples.md`) were routed by a Sonnet subagent
  (`../inventory/site-derivatives.json`): 102 routed, 10 did not. The 10 showed three gaps, now
  fixed: a constant such as e^5 matched the chain branch; a vector r′(t) matched no entry (a side
  effect of the rewording for finding 12); a symbolic f with no table had no bottom leaf (D15 now
  covers symbols only).
- Final counts. Limits: 158 of 173 rows routed (173 rows are 167 questions; two sets have rows per
  part). Derivatives: 174 of 195 unique rows routed (the 97-item set exists twice; 292 rows in the
  file). Integrals: 113 of 129.
- Not verified by the lead: the other routes (limits 126, derivatives about 158 unique, integrals 99)
  are the chart authors' walks on v1, changed only by the scripted edits in `apply_rulings.py`.

Not verified: Astra's 30 invented items were not all walked; the lead walked the ones named in
findings 1 to 9, 11, 15, 17, 18 and 20.
