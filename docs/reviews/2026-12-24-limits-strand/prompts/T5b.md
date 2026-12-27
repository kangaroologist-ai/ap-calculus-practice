# Step T5b: the remarks of the teacher's reading of the Limits questions (S5)

Files: `src/limit-templates.ts`, `src/template-tools.ts`, the `rule` texts of the 16 Limits skills in `src/catalog.ts`,
`tests/limit-templates.test.ts`, `tests/number-policy.test.ts`. Nothing else; no template key and no key of a question changes.

A reader calculated 166 questions by hand: all answers are right. Make these changes of texts and formulas. Where a text is given,
use it; keep the numbers and names of the question in it. The same fact keeps the same words in all templates.

Rules of the skills (hint step 1)
1. `lim.sub`: "When the formula has no break at a, substitute x = a. The value is the limit."
2. `lim.pole`: "A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide
   between ∞ and −∞. Check them on each side." `lim.pole.mix.trig` keeps its first sentence before it.
3. `lim.factor`: "Substituting gives 0/0. Look for a factor that the top and the bottom share. Cancel it, then substitute again."
   Hint step 2 of polynomials: "Both are polynomials, so both have the factor x + 5."
4. `lim.lhop`: "When substituting gives 0/0 or ∞/∞, L'Hôpital's rule applies. Differentiate the top and the bottom separately, then
   substitute again."
5. `lim.diff`: "The fraction is a difference quotient: (f(a + h) − f(a))/h, or (f(x) − f(a))/(x − a). Its limit is f′(a). Find f and a."
   `mix.constant`: "Take the constant factor out first. The rest is a difference quotient, and its limit is f′(a)."
6. `lim.pole-fn.mix.ln_square`: the rule also says "ln u goes to ∞ when u goes to ∞."
7. `lim.inf-root.mix.two_roots`: "Take the highest power of x out of each square root."
8. `lim.piece.basic.one_side`: "For a one-sided limit, use only the formula of that side."
9. `lim.squeeze.basic.bounds` and `mix.bounds_trig`: only the first sentence of the rule.

Reasons and agreement of sentence and formula
10. Trig poles: "sin x is negative just to the right of π", also in the solution.
11. `lim.pole-fn.basic.exp`, `mix.ln_square`: "The bottom goes to 0, so the values have no bound. Positive over positive is
    positive, so they go to ∞."
12. `lim.pole.*`, `lim.factor.mix.still_zero`: a number on top is "The top is 4"; a top with x also stands in the formula.
    `mix.top_sign`: "x + 4 is not 0 here, so its even power is positive."
13. `lim.sin.mix.one_minus_cos`: after the multiplication "Near 0, 1 + cos 8x is not 0."
14. `lim.diff.mix.tan`, and each difference quotient where f(a) is negative: "f(5π/6) is negative, so subtracting it gives a plus sign."
15. `lim.frac.*`: "Add them, then simplify the top." (or "Subtract them, …", or "the bottom").
16. `lim.squeeze.mix.free` with a number in front: the sentence names that number: "6 sin(8/x) goes up and down between −6 and 6." and
    "At each of them the sine is 1, so the value is 6." Both: "When n grows, these points go to 0."
17. `lim.inf.mix.inside`, `lim.lhop.mix.infinity`: the formula of hint step 2 shows both parts, also `x\to \infty`.
18. `lim.inf-exp.basic.one` with a number in front: say what the number does ("3 times 0 is 0.").
19. `lim.inf-root.basic.minus`, `mix.bottom`: a line of its own `\sqrt{4x^{2}+9}=-x\cdot \sqrt{4+\frac{9}{x^{2}}}` before the division.
20. `lim.inf-exp.mix.two_bases` when the sum is in the bottom: "The sum is in the bottom, so look at the reciprocal first."
21. `lim.pole-fn.mix.ln_factor`: "A negative number times −∞ gives ∞."

Hint step 2 says less
22. `lim.inf-exp.mix.minus` stops after "go to 0". `lim.inf-exp.basic.power_exp` and `ln_power`: "Which part grows faster?"
    `lim.sub.basic.quotient`, `basic.function`, `mix.zero_top`: the formula shows only the bottom. The two forms with bounds stay as they
    are: what substituting gives is the hint of S5.

Language and notation
23. "it needs 7x in the top" or "in the bottom", not "over it" or "under it". "reciprocal" for "the same fraction upside down".
24. At ±∞ do not say "Substituting gives ∞ over ∞." Say "The top and the bottom both go to ∞." with the signs of the question.
25. An expression that starts with a minus sign stands in parentheses after lim. A positive number that is put in stands without
    parentheses: `-3^{2}`, `7-0^{2}`.
26. The bounds of f say where they hold: `given` ends with `,\quad x\text{ near }3`.
27. The order of growth: "From slowest to fastest: ln x, then powers of x, then exponentials."
28. `lim.conj.mix.surd`: "The square roots are in the top."
29. `lim.inf-exp.basic.ln_power`: more variety, also √x and powers up to 4, and ln x in the top or in the bottom.

Done means: all tests pass with `LIMIT_SEEDS=50`; the tests that pinned an old sentence follow the new one; a new test for 14, 19, 25
and 26. Report each point that you could not do as written.
