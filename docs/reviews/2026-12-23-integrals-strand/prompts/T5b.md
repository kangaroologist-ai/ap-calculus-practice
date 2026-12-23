# Step T5b: the remarks of the readings, for levels 3 to 7 (S2, S3, S5)

Files: `src/integral-templates.ts`, `tests/integral-templates.test.ts`, `tests/number-policy.test.ts`. Two agents read 152
questions of levels 3 and 4 by calculation: no wrong mathematics. Apply each point to every template of levels 3 to 7
where it fits, also to those of step T6. The page now breaks a formula line before "=" on a phone, so a chain with
several "=" is fine; one part between two "=" must fit about 330 px.

1. Signs stay where they are: `\frac{1}{2}\cdot\left(-\frac{1}{x^{2}+2}\right)=-\frac{1}{2(x^{2}+2)}`, not `-\frac12\cdot\frac{1}{x^{2}+2}`.
2. When the key has `\ln(u)` without bars, the step says why: "The bottom is always positive, so it needs no bars."
3. A question needs its skill: exponents 3 to 6 in `int.sub.basic.power` and `int.sub.mix.power`, 3 to 6 in
   `int.sub-back.basic.power`, and 3 to 5 in `int.sub-back.mix.linear_power` (whole numbers of the key stay below 100).
4. `int.sub-back.mix.under_root`, hint 1: "When an x is left after the substitution, write it with u. Then divide each term
   of the top by √u."
5. "Add C" stands only in the step whose formula gets the `+C` for the first time.
6. `int.sub-log`, last step: "Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x." There is no "inside" in these texts.
7. No "up to a constant": "One factor is a constant times its derivative.", "The top is a constant times the derivative of
   the bottom." and so on. The catalogue texts with these words are changed by the lead.
8. Definite integrals by substitution, hint 2, one more sentence: "With u, change the limits too. With d( ), the limits
   stay in x."
9. The last step of a definite integral starts with the integral, not with F(b)-F(a), and shows the values:
   `\int_a^b … = <F(b) with the numbers> - (<F(a) with the numbers>) = <value of F(b)> - (<value of F(a)>) = key`. Leave a part
   out when it is the same as the next one. The text is "Put in the top limit, then subtract the value at the bottom
   limit." When the key joins two logarithms, the text adds "Use ln a − ln b = ln(a/b)."
10. A number that goes into a power after a minus sign gets parentheses: `-e^{-(1)^{3}}`.
11. New template `int.def-sub.mix.extra_x` (the teacher's B6): `\int_1^5 \frac{x}{\sqrt{2x-1}}\,dx`, also x·√(ax + b). Here u is used, so the
    limits change: `u=2x-1,\quad x=1\to u=1,\quad x=5\to u=9`. It uses int.sub-back.
12. `int.def-sub.basic.power`, `int.def-sub.basic.exponential` and `int.def-sub.mix.root` also declare `int.sub`; check that
    every template of levels 4 to 7 declares each Integrals skill that its solution uses.
13. No exact key has an e to a power beyond ±4 (`\int_0^2 kx^2 e^{-x^3}` gives e^{-8} now). Add the rule to
    `tests/number-policy.test.ts`.
14. A test for each point.

Not to change: `(\sec(x))^2` with its parentheses and the dots between factors are the form of the whole site. No question
with an unknown function f (D4).
