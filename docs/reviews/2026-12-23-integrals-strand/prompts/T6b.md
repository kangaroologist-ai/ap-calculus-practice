# Step T6b: the remarks of the readings of levels 5 to 7 (S3, S5)

Files: `src/integral-templates.ts`, `tests/integral-templates.test.ts`. Two agents read 140 questions of levels 4 to 7 by
calculation: no false equality, no wrong key. This is the last round on the texts; keep what is not named here. Formulas
below are examples; the numbers come from the question. The lead has changed the catalogue texts of `int.imp-point` and
`int.parts-ln` already.

Partial fractions
1. A and B are never equal, and in `mix.leading_coefficient` B is not a·A for the bottom (x − r)(ax + b): such a top is a
   number times the derivative of the bottom, and the question does not need the skill.
2. The steps that find A and B say "Put in the x that makes the first factor 0. Then B goes away." (and the second, A).
   The word "root" stays for √.
3. `mix.leading_coefficient`, second fraction: "The other bottom is 3x − 1, so dx = (1/3) d(3x − 1)."
4. `basic.number_top` with a fraction A: "Take 1/9 out. Then the bottom is x − 4, and dx = d(x − 4)."
5. `mix.definite`: the limit steps only put numbers in and use ln 1 = 0; they join nothing:
   `F(3)=-4\ln(1)-4\ln(8)=-4\ln(8)`. The subtraction joins in small steps: `-4\ln(8)-(-4\ln(18))=4\ln(\frac{18}{8})=4\ln(\frac{9}{4})`.
   When the numbers in front of the logarithms differ, first write each term with its power or leave the key as a sum of
   logarithms, whichever is shorter; the text names the rule that the line uses. A key `-\ln(8/3)` is written `\ln(3/8)`.

Division and squares
6. `int.divide.basic.quadratic`: a step before the first one, "Take out x + 3 one term at a time."
   `x^2+2x-6=x(x+3)-x-6=x(x+3)-(x+3)-3`. A multiple of the bottom stands in parentheses: `3x-1=(3x+2)-3`.
7. `int.square.mix.complete_arctan`: "Complete the square: half of −2 is −1, and 5 − 1 = 4." (the signs and numbers of the
   question). `mix.complete_arcsin`: two steps, "Complete the square: half of −4 is −2." `x^2-4x=(x-2)^2-4` and "Put this in.
   Minus times minus gives plus 4." `5-((x-2)^2-4)=9-(x-2)^2`.
8. A result with arctan or arcsin of a fraction keeps its constant in front: `\frac{5}{3}\arctan\left(\frac{x}{3}\right)`.

Parts
9. `int.parts.mix.comes_back`: when there is a number in front, hint 2 starts "Leave the number 6 in front. Name u and dv
   for the rest." The second use of the formula shows the integral with its two minus signs:
   `\int\cos x\,d(e^x)=e^x\cos x-\int e^x(-\sin x)\,dx=e^x\cos x+I`.
10. `int.parts-ln.mix.alone` with ln(3x): a first step "Find du with the chain rule. The two factors 3 cancel."
    `d(\ln(3x))=\frac{3}{3x}\,dx=\frac{1}{x}\,dx`.

Improper integrals
11. The step with the limit says "Change the limit 4 to b, then let b go to 4 from the left." (from the right for a bottom
    limit; "Change the limit ∞ to b, then let b go to ∞."), also in hint 2.
12. Hint 2 of a split integral shows the limits too: `\int_{-1}^{8}…=\lim_{b\to0^-}\int_{-1}^{b}…+\lim_{b\to0^+}\int_{b}^{8}…`. Every improper question has
    `\lim` in hint 2; add the test.
13. Before the limit, one step "Put in the number limit first." `F(-1)=…=<value>`, when the antiderivative has two terms or the
    number is negative or a power has to be worked out. The step before names F(x).
14. Reasons for a limit: exponential, to ∞: "The exponential goes to 0 faster than b goes to ∞, so the terms with b go to 0.",
    to −∞ the same with −∞; ln at 0: "The power of b goes to 0 faster than ln b goes to −∞, so the terms with b go to 0."; ln at ∞:
    "The power of b goes to ∞ faster than ln b, so the terms with b go to 0."
15. `mix.log` and `mix.log_over_power`, hint 1: "Look at the factor next to ln x. If it is a constant times 1/x, write it as d(ln x).
    If not, use parts with u = ln x." The parts step says "Use ∫u dv = uv − ∫v du with u = ln x and du = (1/x) dx."
16. "This is the antiderivative." over a bracket with limits becomes "Write the antiderivative with its limits."
17. `mix.log_over_power`: 6/e, not 6e^{-1}, in the limit and in the key.

Other
18. `int.def-sub.mix.extra_x`: no common factor in ax + b (gcd of a and b is 1); at least 15 different questions stay.
19. A test for the points that a later change could break: 1, 5, 8, 9, 11, 12, 13, 17, 18.
