# Derivatives chart: notes

20 nodes (5 questions, 15 leaves); 272 rows routed, 20 unrouted. A route lists each leaf once, in first-met order.

## (a) Design choices

1. **Outermost test.** D2 asks: what is the last operation when you evaluate this piece at a number? Each structure leaf (D10-D13) sends every piece back to D2. D3 is the bottom: table formula (D14), value lookup (D15) or inverse (D7).
2. **Rewrite is D2's first branch.** D2 runs at every layer, so a root found after peeling (`f(sqrt(3x^2+4))`, `ln x / sqrt x`) is still caught. The test is observable: a root, `c/(...)^n` with n >= 2, x-powers in brackets or over one x-term, or ln of a product, quotient or power.
3. **Abstract is a branch of D3.** The structure decision does not change. At the bottom the student reads a value (D15) instead of writing a formula (D14).
4. **D1 picks the form before structure:** implicit, special forms (difference-quotient limit, d/dx of an integral, table-only estimate), BC forms, higher order, then one function of x.
5. **Inverse is a bottom case, not an entry.** So `k(x)=h(2x+1)` with `h=f^-1` gets the chain rule first, then the inverse rule (abstract1020#4d).

## (b) Questions on the seed idea

- Q1: Rewrite before choosing a rule? Recommend yes. This sends diff97 #17, #18, #26 and #48 to expand or split, but the sheet teaches them with the product or quotient rule. #27 stays in the quotient rule because cancelling is not observable.
- Q2: An inverse value starts with a reverse lookup, not a rule (D7). Recommend this.
- Q3: `1/f(x)` goes to the quotient rule; `1/[f(x)]^2` goes to rewrite. Keep the n >= 2 cut? Recommend yes.
- Q4: Named-formula composites (diff97 #68-83, abstract1020#7b) use the chain rule, not substitute-first. Recommend the chain rule.

## (c) Outside AP

- `sec^-1 x`, `csc^-1 e^x` (diff-inclass3 #9, #11): the CED gives no list, and AP items use only arcsin, arccos, arctan. Unsure; recommend dropping them from site practice.

## (d) AP gaps (no row)

- Parametric, vector, polar (D19, D20; CED 9.1-9.2, 9.4, 9.7).
- d/dx of an integral (D17).
- Log laws as a rewrite.
- A difference-quotient limit with a formula (all 3 rows use a graph).
- Abstract functions given by a graph (only tables now).
- Implicit second derivative (1 row); table estimate of f' (2 rows).
