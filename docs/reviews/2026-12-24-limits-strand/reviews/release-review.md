# Design review for 1.7.0 (T11), graded by the lead - 2026-12-24

Reviewer: `design-reviewer` (Sonnet, high), full review on the production build, widths 320, 390, 1280. Result: 2 P1, 2 P2, 10 P3.
No P0 or P1 is open. The fixes are in 82eb4a5.

| # | Grade | Finding | Lead |
|---|---|---|---|
| 1 | P1 | "x ≠ −2" was spoken as "x minus 2" | fixed, unit test |
| 2 | P1 | after DNE the key ∞ gave DNE∞, not graded | fixed for typing and for the keyboard, also after "diverges"; browser test |
| 3 | P2 | an expression inside a sentence broke at its signs | fixed for Limits and Integrals |
| 4 | P2 | the L'Hôpital solution said the same three times | fixed: "This is 0 over 0, so L'Hôpital's rule applies." |
| 5 | P3 | two lines of advice around the field | fixed: Limits shows only the line under the formula |
| 6 | P3 | the hint of the two forms with bounds gives the number | not taken: S5 |
| 7 | P3 | the open panel names the topic twice | fixed |
| 8 | P3 | on a short phone the highlighted Integrals button is below the first screen | open; goes with question 9 |
| 9 | P3 | the card's formula is a derivative while Limits comes first | asked (G13) |
| 10 | P3 | Derivatives is the only start button without its topic in the spoken name | open: many tests use the bare name; do it with T10 |
| 11 | P3 | "Practice the rules. Review what needs work." reads as true of Derivatives only | asked (G14) |
| 12 | P3 | the question under a given function was smaller too | fixed: only the function is smaller |
| 13 | P3 | the message for a wrong one-sided limit says "on each side"; the sentences of S10 are only spoken | wording asked (G15); that they are only spoken is the rule of the whole site (DESIGN 5.3) |
| 14 | P3 | the topic switch had no pressed state | fixed |

For T10: DESIGN.md 3.2, 5.3, 5.5, 5.5a, 5.8, 6.1 and 6.4 are behind the build, and two rules are missing (the key after a whole-answer
word; every relation sign survives into the spoken text).
