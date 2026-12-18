# Limits chart: notes (R1)

## (a) Design choices

1. **One root for everything.** The root L0 is the teacher's "substitute first". x → ±∞ is an extended substitution ("let x grow"), not a second entry: every x → ±∞ row ends in a form (∞/∞, ∞ − ∞, k/∞, oscillation) under node LX.
2. **Six substitution results** at the root: no formula / a number / two different numbers / k/0 / 0/0 / "∞ or no value".
3. **0/0 tool rule by look, in order**: difference quotient → |x − a| → sin u, tan u, 1 − cos u with u → 0 → square root → polynomials, small fractions, trig at a nonzero angle (factor) → anything else (L'Hôpital).
4. **Re-entry**: factor, conjugate, rewrite, ∞/∞ and L'Hôpital leaves send the student back to L0 ("substitute again"); this catches 0/0 → k/0 (infinity#13) and 0·∞ → 0/0 (limit-inclass2#6). Routes list technique leaves only; the last re-substitution to a number is implied.
5. **Continuity is not a separate chart.** The discontinuity type is the substitution result (cancelled 0/0 = removable, k/0 = infinite, two numbers = jump); "find k" and the continuity definition go to L_cont via "number → question asks for continuity or k".

## (b) Questions for the teacher

- Q1. Graph/table/abstract items (48 rows) cannot be substituted into. Keep "no formula" as the first branch of the root? Recommended: yes.
- Q2. Piecewise functions: "substitute" means "substitute into the piece on each side". Teach this in step 1? Recommended: yes.
- Q3. Rows on continuity over an interval (continuity-inclass1#12–#14, hw1#3, #5–#7) first need "find where f can break". Add that as text in L_cont? Recommended: yes.
- Q4. limit-hw3#1, #9 (justification answer type) are routed to the reading leaves; only the written reason is out of scope. Agree? Recommended: yes.

## (c) Outside AP

None in the sets. Indeterminate powers (1^∞, 0^0, ∞^0) do not appear.

## (d) AP techniques with no inventory row (gaps)

- L'Hôpital (Topic 4.7), both with formulas and with a table of f, g, f′, g′.
- "This limit is f′(a)" with a formula (only continuity-inclass3#16 with a graph).
- (1 − cos u)/u → 0.
- Removing a discontinuity by defining f(a) from a formula (only the sin kx / x form).

Unsure rows: limit-inclass2#6 → [L_rewrite, L_trig]; continuity-hw1#15 → L_cont (0/0, so f(1) is undefined); limit-hw2#16 → [L_graph, L_table].
