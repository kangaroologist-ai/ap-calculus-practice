# Lead's rulings on the discussion with Astra about v2 (A2), 2026-12-18

Astra (Codex `gpt-6.3-astra`, high) read the owner's words (G15), the lead's v2 draft and the test
items, walked 33 limit items, 36 derivative items and 38 integral items through the draft, and drew
its own three charts. Text: `astra-discussion-v2.md`. The draft it read had the integrals loop in
the nested form (factor into d(□), then "is the rest a table function"); the lead had already
changed the order while Astra ran, and Astra's section 3 asks for the same order.

| Astra's point | Ruling | Change in v2 |
|---|---|---|
| Limits: tan at π/2 and cos 5x / (8x cot 2x) need "write trig as sin and cos" before the questions work | Accepted | Start node note |
| Limits: an outer function (e^(1/x), cos((2x+1)/x)) needs "substitute from the inside out" | Accepted | Start node note; the ±∞ end keeps "carry ±∞ outward, back to the top" |
| Limits: x⁵/eˣ and ln/ln at ∞ do not get simpler by dividing | Accepted: growth order may be used directly; L'Hôpital stays the fallback | Q1 note |
| Limits: oscillating fractions need the division first (infinity#49, #51, #66) | Accepted as wording | Side list |
| Limits: a one-sided request on a piecewise function (limit-hw2#11) | Accepted | Side list: "asked one side: do that side only" |
| Limits: put side selection, squeeze and oscillation into the loop (6 decisions) | Rejected: the loop must stay small (owner, G15); they stay in the side list | none |
| Derivatives: "can expand" has no limit ((x²+1)(sin x + cos x), sin((x²+1)³)) | Accepted | Q2 note: expand only small products of powers of x; never a product with sin or eˣ, never (…)ⁿ |
| Derivatives: implicit - "every term with y gets dy/dx" is wrong for xy² | Accepted: a real error in the lead's side note | Side list reworded: treat y as a function of x; differentiating a function of y multiplies by dy/dx |
| Derivatives: three factors; a variable-limit integral inside a product | Accepted as notes | A4 note; Q1 note |
| Derivatives: Astra's "leave blanks for u′ and v′" chart | Not taken as the chart (each node carries three clauses); the idea is kept for the site's worked steps | none |
| Integrals: (2x+5)/(x+1), 1/((x−1)(x+2)), (2x+3)/(x²+1) go to parts in the nested draft | Accepted; already fixed by the new order: table, sum, substitution fits, fraction, product (parts) | Order of the loop |
| Integrals: x√(x+1) - the "name u, solve for x" way was unreachable | Accepted | Q3 note |
| Integrals: 1/√(3+2x−x²) and 1/(x²+8x+16) | Accepted as notes | A6 note: complete the square under a root; a perfect square is (x+c)⁻² |
| Integrals: ∫₀¹ x⁻² dx is taken as an ordinary definite integral | Accepted | Side list: the improper check comes first |
| Integrals: ∫ln x dx reaches "none of these works" | Kept: the teacher's list stars it (not required by the question bank); the stop node names it | none |
| One chart or three | Agreed: one skeleton shown three times, with the few crossings named (a limit that is a derivative, a Riemann sum, an improper integral) | Page text |

Astra's own charts are not adopted: six decisions each with two or three clauses per node is the
opposite of "bit by bit". Its walks are the main value: they showed which notes the loop needs.

Checks after the changes: every v1.2 leaf has exactly one place in v2 (`render_v2.py`, 0 errors);
the v1.2 routes map to v2 places with no empty route (limits 154, derivatives 174 unique, integrals
113). The lead walked 10 items per chart through v2 by its yes/no questions. Not verified: a full
walk of every item through the yes/no questions.
