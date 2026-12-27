# Derivative Studio: Skill Examples

Real generated examples for every basic and mixed template in `src/catalog.ts`.
The student-facing prompts are in English; each skill has a Chinese type note for teacher review.

Generated from `generateQuestion` version `3.0.0`; 64 skills, 315 total basic/mix templates and 315 questions.

> The answers preserve the production generator's expression tree, so an unsimplified form may appear. Equivalent expressions are accepted by the app's grader.

## Limits

One generated example for each Limits template: what is given, the question, its key and its three hint steps. The generation checked the skill ID, level, template key and generator version, and compared the key with values of the function near the point. The answers are not recomputed here: scripts/check_math.py checks the Limits keys with SymPy and mpmath.

### lim.sub — A number comes out

Level 1

#### L1. `lim.sub.basic.poly`

**Find the limit.**

\[
\lim_{x\to 4} \left(4x^{2}+7x-6\right)
\]

**Key.**

\[
\lim_{x\to 4} \left(4x^{2}+7x-6\right)=86
\]

**Hint 1.** When the formula has no break at a, substitute x = a. The value is the limit.

**Hint 2.** A polynomial has a value everywhere. Put 4 in the place of x.

\[
x=4:\quad 4\cdot 4^{2}+7\cdot 4-6
\]

**Hint 3 (worked solution).**

A polynomial has no breaks, so substitute.

\[
\lim_{x\to 4} \left(4x^{2}+7x-6\right)=4\cdot 4^{2}+7\cdot 4-6
\]

Work out each term, then add.

\[
4\cdot 4^{2}+7\cdot 4-6=64+28-6=86
\]

#### L2. `lim.sub.basic.quotient`

**Find the limit.**

\[
\lim_{x\to 4} \frac{x+9}{x^{2}-4}
\]

**Key.**

\[
\lim_{x\to 4} \frac{x+9}{x^{2}-4}=\frac{13}{12}
\]

**Hint 1.** When the formula has no break at a, substitute x = a. The value is the limit.

**Hint 2.** The bottom goes to 12, not to 0. So a number comes out.

\[
x^{2}-4\to 12
\]

**Hint 3 (worked solution).**

Check the bottom first. It does not go to 0.

\[
4^{2}-4=16-4=12
\]

So substitute in the top and in the bottom.

\[
\lim_{x\to 4} \frac{x+9}{x^{2}-4}=\frac{4+9}{4^{2}-4}=\frac{13}{12}
\]

#### L3. `lim.sub.basic.function`

**Find the limit.**

\[
\lim_{x\to 3} \frac{5e^{x}}{x}
\]

**Key.**

\[
\lim_{x\to 3} \frac{5e^{x}}{x}=\frac{5e^{3}}{3}
\]

**Hint 1.** When the formula has no break at a, substitute x = a. The value is the limit.

**Hint 2.** The bottom goes to 3, not to 0. So a number comes out.

\[
x\to 3
\]

**Hint 3 (worked solution).**

The bottom goes to 3, not to 0. So substitute.

\[
\lim_{x\to 3} \frac{5e^{x}}{x}=\frac{5e^{3}}{3}
\]

#### L4. `lim.sub.mix.zero_top`

**Find the limit.**

\[
\lim_{x\to 3} \frac{x-3}{x+6}
\]

**Key.**

\[
\lim_{x\to 3} \frac{x-3}{x+6}=0
\]

**Hint 1.** When the formula has no break at a, substitute x = a. The value is the limit.

**Hint 2.** Only the top goes to 0. The bottom goes to 9.

\[
x+6\to 9
\]

**Hint 3 (worked solution).**

The bottom does not go to 0. So substitute.

\[
\lim_{x\to 3} \frac{x-3}{x+6}=\frac{3-3}{3+6}
\]

When only the top is 0, the fraction is 0.

\[
\lim_{x\to 3} \frac{x-3}{x+6}=\frac{0}{9}=0
\]

#### L5. `lim.sub.mix.exp_trig`

**Find the limit.**

\[
\lim_{x\to 0} \frac{7\sin\left(x\right)+4e^{x}}{9e^{x}}
\]

**Key.**

\[
\lim_{x\to 0} \frac{7\sin\left(x\right)+4e^{x}}{9e^{x}}=\frac{4}{9}
\]

**Hint 1.** When the formula has no break at a, substitute x = a. The value is the limit.

**Hint 2.** The sine and the power of e have values at 0. The bottom does not go to 0.

\[
\sin\left(x\right)\to 0,\quad e^{x}\to 1
\]

**Hint 3 (worked solution).**

At 0, the sine is 0 and eˣ is 1.

\[
\sin\left(0\right)=0,\quad e^{0}=1
\]

The bottom goes to 9, not to 0. So substitute.

\[
\lim_{x\to 0} \frac{7\sin\left(x\right)+4e^{x}}{9e^{x}}=\frac{4}{9}
\]

#### L6. `lim.sub.mix.root_inside`

**Find the limit.**

\[
\lim_{x\to 0} 2e^{x^{2}}\cdot \sqrt{x+4}
\]

**Key.**

\[
\lim_{x\to 0} 2e^{x^{2}}\cdot \sqrt{x+4}=4
\]

**Hint 1.** When the formula has no break at a, substitute x = a. The value is the limit.

**Hint 2.** Look at the exponent and at the inside of the root. Each goes to a number that you can put in.

\[
x^{2}\to 0,\quad x+4\to 4
\]

**Hint 3 (worked solution).**

The inside of the root goes to 4, which is positive. So substitute.

\[
\lim_{x\to 0} 2e^{x^{2}}\cdot \sqrt{x+4}=2e^{0^{2}}\cdot \sqrt{0+4}
\]

e⁰ is 1, and the root of 4 is 2.

\[
\lim_{x\to 0} 2e^{x^{2}}\cdot \sqrt{x+4}=2e^{0}\cdot \sqrt{4}=4
\]

### lim.piece — Piecewise, each side

Level 1

#### L7. `lim.piece.basic.one_side`

**Find the limit.**

**Given.**

\[
f(x)=\begin{cases}x^{2}-6x+9 & x<5\\ 4x+6 & x\ge 5\end{cases}
\]

**Question.**

\[
\lim_{x\to 5^{-}}f(x)
\]

**Key.**

\[
\lim_{x\to 5^{-}}f(x)=4
\]

**Hint 1.** For a one-sided limit, use only the formula of that side.

**Hint 2.** On the left of 5, the first formula holds. Substitute into that one.

\[
x<5:\quad f(x)=x^{2}-6x+9
\]

**Hint 3 (worked solution).**

x comes from the left, where x is less than 5. So use the first formula.

\[
\lim_{x\to 5^{-}}f(x)=\lim_{x\to 5^{-}} \left(x^{2}-6x+9\right)
\]

Substitute x = 5.

\[
\lim_{x\to 5^{-}}f(x)=5^{2}-6\cdot 5+9=25-30+9=4
\]

#### L8. `lim.piece.basic.agree`

**Find the limit.**

**Given.**

\[
f(x)=\begin{cases}2x+8 & x<0\\ 5x+8 & x\ge 0\end{cases}
\]

**Question.**

\[
\lim_{x\to 0}f(x)
\]

**Key.**

\[
\lim_{x\to 0}f(x)=8
\]

**Hint 1.** The formula can change at a. Substitute into the formula of each side. The limit exists only when both sides give the same number.

**Hint 2.** On the left of 0 the first formula holds, and on the right the second one. Substitute into each formula.

\[
x<0:\quad f(x)=2x+8,\quad x>0:\quad f(x)=5x+8
\]

**Hint 3 (worked solution).**

On the left, use the first formula.

\[
2\cdot 0+8=8
\]

On the right, use the second formula.

\[
5\cdot 0+8=8
\]

The two sides are equal.

\[
\lim_{x\to 0^{-}}f(x)=8,\quad \lim_{x\to 0^{+}}f(x)=8
\]

So this number is the limit.

\[
\lim_{x\to 0}f(x)=8
\]

#### L9. `lim.piece.basic.differ`

**Find the limit.**

**Given.**

\[
f(x)=\begin{cases}2x^{2}+7x+5 & x<-2\\ 6x-4 & x\ge -2\end{cases}
\]

**Question.**

\[
\lim_{x\to -2}f(x)
\]

**Key.**

\[
\lim_{x\to -2}f(x)=\text{DNE}
\]

**Hint 1.** The formula can change at a. Substitute into the formula of each side. The limit exists only when both sides give the same number.

**Hint 2.** On the left of −2 the first formula holds, and on the right the second one. Substitute into each formula.

\[
x<-2:\quad f(x)=2x^{2}+7x+5,\quad x>-2:\quad f(x)=6x-4
\]

**Hint 3 (worked solution).**

On the left, use the first formula.

\[
2\cdot \left(-2\right)^{2}+7\cdot \left(-2\right)+5=8-14+5=-1
\]

On the right, use the second formula.

\[
6\cdot \left(-2\right)-4=-12-4=-16
\]

The two sides are different.

\[
\lim_{x\to -2^{-}}f(x)=-1,\quad \lim_{x\to -2^{+}}f(x)=-16
\]

So the limit does not exist (DNE).

\[
\lim_{x\to -2}f(x)\text{ does not exist}
\]

#### L10. `lim.piece.mix.dot`

**Find the limit.**

**Given.**

\[
f(x)=\begin{cases}5-8x & x\ne 0\\ 7 & x=0\end{cases}
\]

**Question.**

\[
\lim_{x\to 0}f(x)
\]

**Key.**

\[
\lim_{x\to 0}f(x)=5
\]

**Hint 1.** The limit looks at x near a, not at x = a. Substitute into the formula that holds near a.

**Hint 2.** The first formula holds on both sides of 0. The value f(0) does not count.

\[
x\ne 0:\quad f(x)=5-8x
\]

**Hint 3 (worked solution).**

Near 0, but not at 0, use the first formula.

\[
\lim_{x\to 0}f(x)=\lim_{x\to 0} \left(5-8x\right)
\]

Substitute x = 0. The value f(0) = 7 does not change the limit.

\[
\lim_{x\to 0}f(x)=5-8\cdot 0=5
\]

#### L11. `lim.piece.mix.functions`

**Find the limit.**

**Given.**

\[
f(x)=\begin{cases}3\ln\left(x\right)-1 & x\le 1\\ 7x^{2} & x>1\end{cases}
\]

**Question.**

\[
\lim_{x\to 1}f(x)
\]

**Key.**

\[
\lim_{x\to 1}f(x)=\text{DNE}
\]

**Hint 1.** The formula can change at a. Substitute into the formula of each side. The limit exists only when both sides give the same number.

**Hint 2.** On the left of 1 the first formula holds, and on the right the second one. Substitute into each formula.

\[
x<1:\quad f(x)=3\ln\left(x\right)-1,\quad x>1:\quad f(x)=7x^{2}
\]

**Hint 3 (worked solution).**

On the left, use the first formula.

\[
3\ln\left(1\right)-1=-1
\]

On the right, use the second formula.

\[
7\cdot 1^{2}=7
\]

The two sides are different.

\[
\lim_{x\to 1^{-}}f(x)=-1,\quad \lim_{x\to 1^{+}}f(x)=7
\]

So the limit does not exist (DNE).

\[
\lim_{x\to 1}f(x)\text{ does not exist}
\]

### lim.pole — Nonzero over zero

Level 2

#### L12. `lim.pole.basic.one_side`

**Find the limit.**

\[
\lim_{x\to 1^{-}} \frac{6}{\left(1-x\right)^{3}}
\]

**Key.**

\[
\lim_{x\to 1^{-}} \frac{6}{\left(1-x\right)^{3}}=\infty
\]

**Hint 1.** A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞. Check them on each side.

**Hint 2.** Substituting gives 6 over 0, and 1 − x is positive on the left of 1.

\[
x\to 1^{-}:\quad \left(1-x\right)^{3}\to 0^{+}
\]

**Hint 3 (worked solution).**

The top is 6, and the bottom goes to 0. So the values have no bound.

\[
x\to 1:\quad \left(1-x\right)^{3}\to 0
\]

An odd power keeps the sign: 1 − x is positive on the left of 1.

\[
x<1:\quad \left(1-x\right)^{3}>0
\]

Positive over positive is positive, so the values go to ∞.

\[
\lim_{x\to 1^{-}} \frac{6}{\left(1-x\right)^{3}}=\infty
\]

#### L13. `lim.pole.basic.even`

**Find the limit.**

\[
\lim_{x\to 0} \frac{4}{x^{4}}
\]

**Key.**

\[
\lim_{x\to 0} \frac{4}{x^{4}}=\infty
\]

**Hint 1.** A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞. Check them on each side.

**Hint 2.** Substituting gives 4 over 0, and x⁴ is positive on both sides of 0.

\[
x\to 0:\quad x^{4}\to 0^{+}
\]

**Hint 3 (worked solution).**

The top is 4, and the bottom goes to 0. So the values have no bound.

\[
x\to 0:\quad x^{4}\to 0
\]

An even power is positive on both sides of 0.

\[
x\ne 0:\quad x^{4}>0
\]

Positive over positive is positive, so the values go to ∞.

\[
\lim_{x\to 0} \frac{4}{x^{4}}=\infty
\]

#### L14. `lim.pole.basic.odd`

**Find the limit.**

\[
\lim_{x\to -8} \frac{-3}{\left(x+8\right)^{3}}
\]

**Key.**

\[
\lim_{x\to -8} \frac{-3}{\left(x+8\right)^{3}}=\text{DNE}
\]

**Hint 1.** A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞. Check them on each side.

**Hint 2.** Substituting gives −3 over 0, and (x + 8)³ changes its sign at −8. Look at each side.

\[
x\to -8^{-}:\quad \left(x+8\right)^{3}\to 0^{-},\quad x\to -8^{+}:\quad \left(x+8\right)^{3}\to 0^{+}
\]

**Hint 3 (worked solution).**

The top is −3, and the bottom goes to 0. So the values have no bound.

\[
x\to -8:\quad \left(x+8\right)^{3}\to 0
\]

The bottom is negative on the left of −8 and positive on the right.

\[
x<-8:\quad \left(x+8\right)^{3}<0,\quad x>-8:\quad \left(x+8\right)^{3}>0
\]

The two sides are different.

\[
\lim_{x\to -8^{-}} \frac{-3}{\left(x+8\right)^{3}}=\infty,\quad \lim_{x\to -8^{+}} \frac{-3}{\left(x+8\right)^{3}}=-\infty
\]

So the limit does not exist (DNE).

\[
\lim_{x\to -8} \frac{-3}{\left(x+8\right)^{3}}\text{ does not exist}
\]

#### L15. `lim.pole.mix.top_sign`

**Find the limit.**

\[
\lim_{x\to 6^{-}} \frac{x+1}{x-6}
\]

**Key.**

\[
\lim_{x\to 6^{-}} \frac{x+1}{x-6}=-\infty
\]

**Hint 1.** A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞. Check them on each side.

**Hint 2.** Substituting gives 7 over 0, and x − 6 is negative on the left of 6.

\[
x\to 6^{-}:\quad x+1\to 7,\quad x-6\to 0^{-}
\]

**Hint 3 (worked solution).**

The top goes to 7, and the bottom goes to 0. So the values have no bound.

\[
x\to 6:\quad x+1\to 7,\quad x-6\to 0
\]

Find the sign of the bottom: x − 6 is negative on the left of 6.

\[
x<6:\quad x-6<0
\]

Positive over negative is negative, so the values go to −∞.

\[
\lim_{x\to 6^{-}} \frac{x+1}{x-6}=-\infty
\]

#### L16. `lim.pole.mix.trig`

**Find the limit.**

\[
\lim_{x\to 2\pi^{+}} 4\csc\left(x\right)
\]

**Key.**

\[
\lim_{x\to 2\pi^{+}} 4\csc\left(x\right)=\infty
\]

**Hint 1.** Write the function as a fraction with sine and cosine. A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞. Check them on each side.

**Hint 2.** csc x is 1 over sin x. Substituting gives 4 over 0, and sin x is positive just to the right of 2π.

\[
x\to 2\pi^{+}:\quad \sin\left(x\right)\to 0^{+}
\]

**Hint 3 (worked solution).**

Write csc x as a fraction.

\[
4\csc\left(x\right)=\frac{4}{\sin\left(x\right)}
\]

The top is 4, and the bottom goes to 0. So the values have no bound.

\[
x\to 2\pi:\quad \sin\left(x\right)\to 0
\]

Positive over positive is positive, so the values go to ∞.

\[
\lim_{x\to 2\pi^{+}} 4\csc\left(x\right)=\infty
\]

#### L17. `lim.pole.mix.exp_bottom`

**Find the limit.**

\[
\lim_{x\to -5^{-}} \frac{6}{1-e^{x+5}}
\]

**Key.**

\[
\lim_{x\to -5^{-}} \frac{6}{1-e^{x+5}}=\infty
\]

**Hint 1.** A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞. Check them on each side.

**Hint 2.** Substituting gives 6 over 0, because e⁰ is 1. On the left of −5, the power of e is less than 1.

\[
x\to -5^{-}:\quad 1-e^{x+5}\to 0^{+}
\]

**Hint 3 (worked solution).**

The top is 6, and the bottom goes to 0. So the values have no bound.

\[
x\to -5:\quad 1-e^{x+5}\to 0
\]

On the left of −5, the exponent is negative. So the power of e is less than 1.

\[
x<-5:\quad x+5<0,\quad e^{x+5}<1
\]

So the bottom is positive.

\[
x<-5:\quad 1-e^{x+5}>0
\]

Positive over positive is positive, so the values go to ∞.

\[
\lim_{x\to -5^{-}} \frac{6}{1-e^{x+5}}=\infty
\]

### lim.pole-fn — Inside ln or e

Level 2

#### L18. `lim.pole-fn.basic.ln`

**Find the limit.**

\[
\lim_{x\to 3^{-}} \left(-9\ln\left(6-2x\right)\right)
\]

**Key.**

\[
\lim_{x\to 3^{-}} \left(-9\ln\left(6-2x\right)\right)=\infty
\]

**Hint 1.** First see where the inside goes. ln u goes to −∞ when u goes to 0 from the right. eᵘ goes to ∞ when u goes to ∞, and to 0 when u goes to −∞.

**Hint 2.** Substituting gives ln 0, which has no value. The inside is positive on the left of 3 and goes to 0.

\[
x\to 3^{-}:\quad 6-2x\to 0^{+}
\]

**Hint 3 (worked solution).**

The inside goes to 0, and 6 − 2x is positive on the left of 3.

\[
u=6-2x,\quad u\to 0^{+}
\]

ln u goes to −∞ when u goes to 0 from the right.

\[
\lim_{x\to 3^{-}} \ln\left(6-2x\right)=-\infty
\]

Multiply by −9. A negative number times −∞ gives ∞.

\[
\lim_{x\to 3^{-}} \left(-9\ln\left(6-2x\right)\right)=\infty
\]

#### L19. `lim.pole-fn.basic.exp`

**Find the limit.**

\[
\lim_{x\to -1^{+}} e^{\frac{2}{x+1}}
\]

**Key.**

\[
\lim_{x\to -1^{+}} e^{\frac{2}{x+1}}=\infty
\]

**Hint 1.** First see where the inside goes. ln u goes to −∞ when u goes to 0 from the right. eᵘ goes to ∞ when u goes to ∞, and to 0 when u goes to −∞.

**Hint 2.** The exponent is 2 over 0, and x + 1 is positive on the right of −1. First see where the exponent goes.

\[
x\to -1^{+}:\quad \frac{2}{x+1}\to \infty
\]

**Hint 3 (worked solution).**

Look at the exponent first. The bottom goes to 0, so the values have no bound. Positive over positive is positive, so they go to ∞.

\[
\lim_{x\to -1^{+}} \frac{2}{x+1}=\infty
\]

eᵘ goes to ∞ when u goes to ∞.

\[
\lim_{x\to -1^{+}} e^{\frac{2}{x+1}}=\infty
\]

#### L20. `lim.pole-fn.mix.ln_square`

**Find the limit.**

\[
\lim_{x\to -1} \ln\left(9\left(x+1\right)^{2}\right)
\]

**Key.**

\[
\lim_{x\to -1} \ln\left(9\left(x+1\right)^{2}\right)=-\infty
\]

**Hint 1.** First see where the inside goes. ln u goes to −∞ when u goes to 0 from the right. eᵘ goes to ∞ when u goes to ∞, and to 0 when u goes to −∞. ln u goes to ∞ when u goes to ∞.

**Hint 2.** The inside goes to 0, and (x + 1)² is positive on both sides of −1.

\[
x\to -1:\quad 9\left(x+1\right)^{2}\to 0^{+}
\]

**Hint 3 (worked solution).**

An even power is positive on both sides of −1.

\[
x\ne -1:\quad \left(x+1\right)^{2}>0
\]

So the inside goes to 0 from the right.

\[
u=9\left(x+1\right)^{2},\quad u\to 0^{+}
\]

ln u goes to −∞ when u goes to 0 from the right.

\[
\lim_{x\to -1} \ln\left(9\left(x+1\right)^{2}\right)=-\infty
\]

#### L21. `lim.pole-fn.mix.exp_both`

**Find the limit.**

\[
\lim_{x\to -4} \frac{7}{7+e^{\frac{2}{x+4}}}
\]

**Key.**

\[
\lim_{x\to -4} \frac{7}{7+e^{\frac{2}{x+4}}}=\text{DNE}
\]

**Hint 1.** First see where the inside goes. ln u goes to −∞ when u goes to 0 from the right. eᵘ goes to ∞ when u goes to ∞, and to 0 when u goes to −∞.

**Hint 2.** The exponent is 2 over 0, and x + 4 changes its sign at −4. Look at each side.

\[
x\to -4^{-}:\quad \frac{2}{x+4}\to -\infty,\quad x\to -4^{+}:\quad \frac{2}{x+4}\to \infty
\]

**Hint 3 (worked solution).**

On the left, the exponent goes to −∞. So the power of e goes to 0.

\[
x\to -4^{-}:\quad e^{\frac{2}{x+4}}\to 0,\quad 7+e^{\frac{2}{x+4}}\to 7
\]

On the right, the exponent goes to ∞. So the power of e goes to ∞, and the fraction goes to 0.

\[
x\to -4^{+}:\quad e^{\frac{2}{x+4}}\to \infty,\quad 7+e^{\frac{2}{x+4}}\to \infty
\]

The two sides are different.

\[
\lim_{x\to -4^{-}} \frac{7}{7+e^{\frac{2}{x+4}}}=1,\quad \lim_{x\to -4^{+}} \frac{7}{7+e^{\frac{2}{x+4}}}=0
\]

So the limit does not exist (DNE).

\[
\lim_{x\to -4} \frac{7}{7+e^{\frac{2}{x+4}}}\text{ does not exist}
\]

#### L22. `lim.pole-fn.mix.ln_factor`

**Find the limit.**

\[
\lim_{x\to 3^{-}} \left(x-8\right)\cdot \ln\left(3-x\right)
\]

**Key.**

\[
\lim_{x\to 3^{-}} \left(x-8\right)\cdot \ln\left(3-x\right)=\infty
\]

**Hint 1.** First see where the inside goes. ln u goes to −∞ when u goes to 0 from the right. eᵘ goes to ∞ when u goes to ∞, and to 0 when u goes to −∞.

**Hint 2.** Substituting gives −5 times ln 0. The inside of ln is positive on the left of 3 and goes to 0.

\[
x\to 3^{-}:\quad x-8\to -5,\quad 3-x\to 0^{+}
\]

**Hint 3 (worked solution).**

ln u goes to −∞ when u goes to 0 from the right.

\[
\lim_{x\to 3^{-}} \ln\left(3-x\right)=-\infty
\]

The other factor goes to −5, which is negative.

\[
\lim_{x\to 3^{-}} \left(x-8\right)=-5
\]

A negative number times −∞ gives ∞.

\[
\lim_{x\to 3^{-}} \left(x-8\right)\cdot \ln\left(3-x\right)=\infty
\]

### lim.factor — Factor and cancel

Level 3

#### L23. `lim.factor.basic.difference`

**Find the limit.**

\[
\lim_{x\to 3} \frac{x^{2}-9}{x-3}
\]

**Key.**

\[
\lim_{x\to 3} \frac{x^{2}-9}{x-3}=6
\]

**Hint 1.** Substituting gives 0/0. Look for a factor that the top and the bottom share. Cancel it, then substitute again.

**Hint 2.** Substituting gives 0 over 0. Both are polynomials, so both have the factor x − 3.

\[
x\to 3:\quad x^{2}-9\to 0,\quad x-3\to 0
\]

**Hint 3 (worked solution).**

Factor the top.

\[
\frac{x^{2}-9}{x-3}=\frac{\left(x-3\right)\cdot \left(x+3\right)}{x-3}
\]

Near 3, but not at 3, x − 3 is not 0. So cancel it.

\[
\lim_{x\to 3} \frac{x^{2}-9}{x-3}=\lim_{x\to 3} \left(x+3\right)
\]

Substitute again.

\[
\lim_{x\to 3} \frac{x^{2}-9}{x-3}=3+3=6
\]

#### L24. `lim.factor.basic.trinomial`

**Find the limit.**

\[
\lim_{x\to -6} \frac{x^{2}+2x-24}{x^{2}-36}
\]

**Key.**

\[
\lim_{x\to -6} \frac{x^{2}+2x-24}{x^{2}-36}=\frac{5}{6}
\]

**Hint 1.** Substituting gives 0/0. Look for a factor that the top and the bottom share. Cancel it, then substitute again.

**Hint 2.** Substituting gives 0 over 0. Both are polynomials, so both have the factor x + 6.

\[
x\to -6:\quad x^{2}+2x-24\to 0,\quad x^{2}-36\to 0
\]

**Hint 3 (worked solution).**

Factor the top and the bottom.

\[
\frac{x^{2}+2x-24}{x^{2}-36}=\frac{\left(x+6\right)\cdot \left(x-4\right)}{\left(x+6\right)\cdot \left(x-6\right)}
\]

Near −6, but not at −6, x + 6 is not 0. So cancel it.

\[
\lim_{x\to -6} \frac{x^{2}+2x-24}{x^{2}-36}=\lim_{x\to -6} \frac{x-4}{x-6}
\]

Substitute again.

\[
\lim_{x\to -6} \frac{x^{2}+2x-24}{x^{2}-36}=\frac{-6-4}{-6-6}=\frac{-10}{-12}=\frac{5}{6}
\]

#### L25. `lim.factor.mix.cubic`

**Find the limit.**

\[
\lim_{x\to 7} \frac{x^{3}-5x^{2}-14x}{x-7}
\]

**Key.**

\[
\lim_{x\to 7} \frac{x^{3}-5x^{2}-14x}{x-7}=63
\]

**Hint 1.** Substituting gives 0/0. Look for a factor that the top and the bottom share. Cancel it, then substitute again.

**Hint 2.** Substituting gives 0 over 0. Both are polynomials, so both have the factor x − 7.

\[
x\to 7:\quad x^{3}-5x^{2}-14x\to 0,\quad x-7\to 0
\]

**Hint 3 (worked solution).**

Take x out of the top first.

\[
x^{3}-5x^{2}-14x=x\cdot \left(x^{2}-5x-14\right)
\]

Factor the top.

\[
\frac{x^{3}-5x^{2}-14x}{x-7}=\frac{x\cdot \left(x-7\right)\cdot \left(x+2\right)}{x-7}
\]

Near 7, but not at 7, x − 7 is not 0. So cancel it.

\[
\lim_{x\to 7} \frac{x^{3}-5x^{2}-14x}{x-7}=\lim_{x\to 7} x\cdot \left(x+2\right)
\]

Substitute again.

\[
\lim_{x\to 7} \frac{x^{3}-5x^{2}-14x}{x-7}=7\cdot \left(7+2\right)=63
\]

#### L26. `lim.factor.mix.still_zero`

**Find the limit.**

\[
\lim_{x\to -5^{-}} \frac{x^{2}+x-20}{\left(x+5\right)^{2}}
\]

**Key.**

\[
\lim_{x\to -5^{-}} \frac{x^{2}+x-20}{\left(x+5\right)^{2}}=\infty
\]

**Hint 1.** Substituting gives 0/0. Look for a factor that the top and the bottom share. Cancel it, then substitute again.

**Hint 2.** Substituting gives 0 over 0. The top has the factor x + 5 once, and the bottom has it twice.

\[
x\to -5^{-}:\quad x^{2}+x-20\to 0,\quad \left(x+5\right)^{2}\to 0
\]

**Hint 3 (worked solution).**

Factor the top.

\[
x^{2}+x-20=\left(x+5\right)\cdot \left(x-4\right)
\]

Near −5, but not at −5, x + 5 is not 0. So cancel it once.

\[
\lim_{x\to -5^{-}} \frac{x^{2}+x-20}{\left(x+5\right)^{2}}=\lim_{x\to -5^{-}} \frac{x-4}{x+5}
\]

The top goes to −9, and the bottom goes to 0. So the values have no bound.

\[
x\to -5:\quad x-4\to -9,\quad x+5\to 0
\]

Find the sign of the bottom: x + 5 is negative on the left of −5.

\[
x<-5:\quad x+5<0
\]

Negative over negative is positive, so the values go to ∞.

\[
\lim_{x\to -5^{-}} \frac{x^{2}+x-20}{\left(x+5\right)^{2}}=\infty
\]

#### L27. `lim.factor.mix.trig`

**Find the limit.**

\[
\lim_{x\to \frac{5\pi}{6}} \frac{4\left(\cos\left(x\right)\right)^{2}-3}{1-2\sin\left(x\right)}
\]

**Key.**

\[
\lim_{x\to \frac{5\pi}{6}} \frac{4\left(\cos\left(x\right)\right)^{2}-3}{1-2\sin\left(x\right)}=2
\]

**Hint 1.** Substituting gives 0/0. Look for a factor that the top and the bottom share. Cancel it, then substitute again.

**Hint 2.** Substituting gives 0 over 0. The bottom has only the sine, so write the top with the sine too.

\[
x\to \frac{5\pi}{6}:\quad 4\left(\cos\left(x\right)\right)^{2}-3\to 0,\quad 1-2\sin\left(x\right)\to 0
\]

**Hint 3 (worked solution).**

Use sin²x + cos²x = 1 in the top.

\[
4\left(\cos\left(x\right)\right)^{2}-3=4\left(1-\left(\sin\left(x\right)\right)^{2}\right)-3=1-4\left(\sin\left(x\right)\right)^{2}
\]

This is a difference of squares.

\[
1-4\left(\sin\left(x\right)\right)^{2}=\left(1-2\sin\left(x\right)\right)\cdot \left(1+2\sin\left(x\right)\right)
\]

Near 5π/6, but not at 5π/6, 1 − 2 sin x is not 0. So cancel it.

\[
\lim_{x\to \frac{5\pi}{6}} \frac{4\left(\cos\left(x\right)\right)^{2}-3}{1-2\sin\left(x\right)}=\lim_{x\to \frac{5\pi}{6}} \left(1+2\sin\left(x\right)\right)
\]

Substitute again. At 5π/6, 2 sin x is 1.

\[
\lim_{x\to \frac{5\pi}{6}} \frac{4\left(\cos\left(x\right)\right)^{2}-3}{1-2\sin\left(x\right)}=1+1=2
\]

### lim.frac — A fraction inside a fraction

Level 3

#### L28. `lim.frac.basic.at_a`

**Find the limit.**

\[
\lim_{x\to 4} \frac{\frac{1}{x}-\frac{1}{4}}{x-4}
\]

**Key.**

\[
\lim_{x\to 4} \frac{\frac{1}{x}-\frac{1}{4}}{x-4}=-\frac{1}{16}
\]

**Hint 1.** Write the small fractions over one common denominator. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. Work on the small fractions in the top first.

\[
x\to 4:\quad \frac{1}{x}-\frac{1}{4}\to 0,\quad x-4\to 0
\]

**Hint 3 (worked solution).**

Write the small fractions in the top over one common denominator.

\[
\frac{1}{x}-\frac{1}{4}=\frac{4}{4x}-\frac{x}{4x}
\]

Subtract them, then simplify the top.

\[
\frac{4-x}{4x}=\frac{-\left(x-4\right)}{4x}
\]

Divide by x − 4: it goes into the bottom.

\[
\lim_{x\to 4} \frac{\frac{1}{x}-\frac{1}{4}}{x-4}=\lim_{x\to 4} \frac{-\left(x-4\right)}{4x\cdot \left(x-4\right)}
\]

Near 4, but not at 4, x − 4 is not 0. So cancel it.

\[
\lim_{x\to 4} \frac{\frac{1}{x}-\frac{1}{4}}{x-4}=\lim_{x\to 4} \frac{-1}{4x}
\]

Substitute again.

\[
\lim_{x\to 4} \frac{\frac{1}{x}-\frac{1}{4}}{x-4}=\frac{-1}{4\cdot 4}=\frac{-1}{16}=-\frac{1}{16}
\]

#### L29. `lim.frac.basic.at_zero`

**Find the limit.**

\[
\lim_{x\to 0} \frac{\frac{2}{x-9}+\frac{2}{9}}{x}
\]

**Key.**

\[
\lim_{x\to 0} \frac{\frac{2}{x-9}+\frac{2}{9}}{x}=-\frac{2}{81}
\]

**Hint 1.** Write the small fractions over one common denominator. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. Work on the small fractions in the top first.

\[
x\to 0:\quad \frac{2}{x-9}+\frac{2}{9}\to 0,\quad x\to 0
\]

**Hint 3 (worked solution).**

Write the small fractions in the top over one common denominator.

\[
\frac{2}{x-9}+\frac{2}{9}=\frac{18}{9\left(x-9\right)}+\frac{2\left(x-9\right)}{9\left(x-9\right)}
\]

Add them, then simplify the top.

\[
\frac{18+2\left(x-9\right)}{9\left(x-9\right)}=\frac{2x}{9\left(x-9\right)}
\]

Divide by x: it goes into the bottom.

\[
\lim_{x\to 0} \frac{\frac{2}{x-9}+\frac{2}{9}}{x}=\lim_{x\to 0} \frac{2x}{9\left(x-9\right)\cdot x}
\]

Near 0, but not at 0, x is not 0. So cancel it.

\[
\lim_{x\to 0} \frac{\frac{2}{x-9}+\frac{2}{9}}{x}=\lim_{x\to 0} \frac{2}{9\left(x-9\right)}
\]

Substitute again.

\[
\lim_{x\to 0} \frac{\frac{2}{x-9}+\frac{2}{9}}{x}=\frac{2}{9\left(0-9\right)}=\frac{2}{-81}=-\frac{2}{81}
\]

#### L30. `lim.frac.mix.square`

**Find the limit.**

\[
\lim_{x\to -1} \frac{\frac{4}{x^{2}}-4}{x+1}
\]

**Key.**

\[
\lim_{x\to -1} \frac{\frac{4}{x^{2}}-4}{x+1}=8
\]

**Hint 1.** Write the small fractions over one common denominator. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. Work on the small fractions in the top first.

\[
x\to -1:\quad \frac{4}{x^{2}}-4\to 0,\quad x+1\to 0
\]

**Hint 3 (worked solution).**

Write the small fractions in the top over one common denominator.

\[
\frac{4}{x^{2}}-4=\frac{4}{x^{2}}-\frac{4x^{2}}{x^{2}}
\]

Subtract them, then simplify the top.

\[
\frac{4-4x^{2}}{x^{2}}=\frac{-4\left(x+1\right)\cdot \left(x-1\right)}{x^{2}}
\]

Divide by x + 1: it goes into the bottom.

\[
\lim_{x\to -1} \frac{\frac{4}{x^{2}}-4}{x+1}=\lim_{x\to -1} \frac{-4\left(x+1\right)\cdot \left(x-1\right)}{x^{2}\cdot \left(x+1\right)}
\]

Near −1, but not at −1, x + 1 is not 0. So cancel it.

\[
\lim_{x\to -1} \frac{\frac{4}{x^{2}}-4}{x+1}=\lim_{x\to -1} \frac{-4\left(x-1\right)}{x^{2}}
\]

Substitute again.

\[
\lim_{x\to -1} \frac{\frac{4}{x^{2}}-4}{x+1}=\frac{-4\left(-1-1\right)}{\left(-1\right)^{2}}=8
\]

#### L31. `lim.frac.mix.upside_down`

**Find the limit.**

\[
\lim_{x\to 0} \frac{x}{\frac{3}{x+1}-3}
\]

**Key.**

\[
\lim_{x\to 0} \frac{x}{\frac{3}{x+1}-3}=-\frac{1}{3}
\]

**Hint 1.** Write the small fractions over one common denominator. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. Work on the small fractions in the bottom first.

\[
x\to 0:\quad x\to 0,\quad \frac{3}{x+1}-3\to 0
\]

**Hint 3 (worked solution).**

Write the small fractions in the bottom over one common denominator.

\[
\frac{3}{x+1}-3=\frac{3}{x+1}-\frac{3\left(x+1\right)}{x+1}
\]

Subtract them, then simplify the bottom.

\[
\frac{3-3\left(x+1\right)}{x+1}=\frac{-3x}{x+1}
\]

To divide by a fraction, multiply by its reciprocal.

\[
\lim_{x\to 0} \frac{x}{\frac{3}{x+1}-3}=\lim_{x\to 0} \frac{\left(x+1\right)\cdot x}{-3x}
\]

Near 0, but not at 0, x is not 0. So cancel it.

\[
\lim_{x\to 0} \frac{x}{\frac{3}{x+1}-3}=\lim_{x\to 0} \frac{-\left(x+1\right)}{3}
\]

Substitute again.

\[
\lim_{x\to 0} \frac{x}{\frac{3}{x+1}-3}=\frac{-\left(0+1\right)}{3}=\frac{-1}{3}=-\frac{1}{3}
\]

### lim.conj — Conjugate

Level 3

#### L32. `lim.conj.basic.bottom`

**Find the limit.**

\[
\lim_{x\to 6} \frac{x-6}{\sqrt{x+3}-3}
\]

**Key.**

\[
\lim_{x\to 6} \frac{x-6}{\sqrt{x+3}-3}=6
\]

**Hint 1.** Multiply the top and the bottom by the conjugate, so that the square root goes away. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. The square root is in the bottom, and the conjugate of √(x + 3) − 3 is √(x + 3) + 3.

\[
x\to 6:\quad x-6\to 0,\quad \sqrt{x+3}-3\to 0
\]

**Hint 3 (worked solution).**

Multiply the top and the bottom by the conjugate, √(x + 3) + 3.

\[
\frac{x-6}{\sqrt{x+3}-3}=\frac{\left(x-6\right)\cdot \left(\sqrt{x+3}+3\right)}{\left(\sqrt{x+3}-3\right)\cdot \left(\sqrt{x+3}+3\right)}
\]

The product of the conjugates has no square root: (a − b)(a + b) = a² − b².

\[
\left(\sqrt{x+3}-3\right)\cdot \left(\sqrt{x+3}+3\right)=\left(\sqrt{x+3}\right)^{2}-3^{2}=x+3-9=x-6
\]

Near 6, but not at 6, x − 6 is not 0. So cancel it.

\[
\lim_{x\to 6} \frac{x-6}{\sqrt{x+3}-3}=\lim_{x\to 6} \left(\sqrt{x+3}+3\right)
\]

Substitute again.

\[
\lim_{x\to 6} \frac{x-6}{\sqrt{x+3}-3}=\sqrt{6+3}+3=6
\]

#### L33. `lim.conj.basic.top`

**Find the limit.**

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{9\left(x-2\right)}
\]

**Key.**

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{9\left(x-2\right)}=\frac{1}{18}
\]

**Hint 1.** Multiply the top and the bottom by the conjugate, so that the square root goes away. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. The square root is in the top, and the conjugate of √(x − 1) − 1 is √(x − 1) + 1.

\[
x\to 2:\quad \sqrt{x-1}-1\to 0,\quad 9\left(x-2\right)\to 0
\]

**Hint 3 (worked solution).**

Multiply the top and the bottom by the conjugate, √(x − 1) + 1.

\[
\frac{\sqrt{x-1}-1}{9\left(x-2\right)}=\frac{\left(\sqrt{x-1}-1\right)\cdot \left(\sqrt{x-1}+1\right)}{9\left(x-2\right)\cdot \left(\sqrt{x-1}+1\right)}
\]

The product of the conjugates has no square root: (a − b)(a + b) = a² − b².

\[
\left(\sqrt{x-1}-1\right)\cdot \left(\sqrt{x-1}+1\right)=\left(\sqrt{x-1}\right)^{2}-1^{2}=x-1-1=x-2
\]

Near 2, but not at 2, x − 2 is not 0. So cancel it.

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{9\left(x-2\right)}=\lim_{x\to 2} \frac{1}{9\left(\sqrt{x-1}+1\right)}
\]

Substitute again.

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{9\left(x-2\right)}=\frac{1}{9\left(\sqrt{2-1}+1\right)}=\frac{1}{9\cdot 2}=\frac{1}{18}
\]

#### L34. `lim.conj.mix.factor`

**Find the limit.**

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{x^{2}+6x-16}
\]

**Key.**

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{x^{2}+6x-16}=\frac{1}{20}
\]

**Hint 1.** Multiply the top and the bottom by the conjugate, so that the square root goes away. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. The square root is in the top, and the conjugate of √(x − 1) − 1 is √(x − 1) + 1.

\[
x\to 2:\quad \sqrt{x-1}-1\to 0,\quad x^{2}+6x-16\to 0
\]

**Hint 3 (worked solution).**

Multiply the top and the bottom by the conjugate, √(x − 1) + 1.

\[
\frac{\sqrt{x-1}-1}{x^{2}+6x-16}=\frac{\left(\sqrt{x-1}-1\right)\cdot \left(\sqrt{x-1}+1\right)}{\left(x^{2}+6x-16\right)\cdot \left(\sqrt{x-1}+1\right)}
\]

The product of the conjugates has no square root: (a − b)(a + b) = a² − b².

\[
\left(\sqrt{x-1}-1\right)\cdot \left(\sqrt{x-1}+1\right)=\left(\sqrt{x-1}\right)^{2}-1^{2}=x-1-1=x-2
\]

Factor the bottom.

\[
x^{2}+6x-16=\left(x-2\right)\cdot \left(x+8\right)
\]

Near 2, but not at 2, x − 2 is not 0. So cancel it.

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{x^{2}+6x-16}=\lim_{x\to 2} \frac{1}{\left(x+8\right)\cdot \left(\sqrt{x-1}+1\right)}
\]

Substitute again.

\[
\lim_{x\to 2} \frac{\sqrt{x-1}-1}{x^{2}+6x-16}=\frac{1}{\left(2+8\right)\cdot \left(\sqrt{2-1}+1\right)}=\frac{1}{10\cdot 2}=\frac{1}{20}
\]

#### L35. `lim.conj.mix.surd`

**Find the limit.**

\[
\lim_{x\to 3} \frac{x-3}{\sqrt{x}-\sqrt{3}}
\]

**Key.**

\[
\lim_{x\to 3} \frac{x-3}{\sqrt{x}-\sqrt{3}}=2\sqrt{3}
\]

**Hint 1.** Multiply the top and the bottom by the conjugate, so that the square root goes away. Then cancel and substitute again.

**Hint 2.** Substituting gives 0 over 0. The square roots are in the bottom, and the conjugate of √x − √3 is √x + √3.

\[
x\to 3:\quad x-3\to 0,\quad \sqrt{x}-\sqrt{3}\to 0
\]

**Hint 3 (worked solution).**

Multiply the top and the bottom by the conjugate, √x + √3.

\[
\frac{x-3}{\sqrt{x}-\sqrt{3}}=\frac{\left(x-3\right)\cdot \left(\sqrt{x}+\sqrt{3}\right)}{\left(\sqrt{x}-\sqrt{3}\right)\cdot \left(\sqrt{x}+\sqrt{3}\right)}
\]

The product of the conjugates has no square root: (a − b)(a + b) = a² − b².

\[
\left(\sqrt{x}-\sqrt{3}\right)\cdot \left(\sqrt{x}+\sqrt{3}\right)=\left(\sqrt{x}\right)^{2}-\left(\sqrt{3}\right)^{2}=x-3
\]

Near 3, but not at 3, x − 3 is not 0. So cancel it.

\[
\lim_{x\to 3} \frac{x-3}{\sqrt{x}-\sqrt{3}}=\lim_{x\to 3} \left(\sqrt{x}+\sqrt{3}\right)
\]

Substitute again.

\[
\lim_{x\to 3} \frac{x-3}{\sqrt{x}-\sqrt{3}}=\sqrt{3}+\sqrt{3}=2\sqrt{3}
\]

### lim.abs — With |x − a|

Level 3

#### L36. `lim.abs.basic.one_side`

**Find the limit.**

\[
\lim_{x\to -7^{-}} \frac{9\left(x+7\right)}{\left|x+7\right|}
\]

**Key.**

\[
\lim_{x\to -7^{-}} \frac{9\left(x+7\right)}{\left|x+7\right|}=-9
\]

**Hint 1.** On the right of a, |x − a| is x − a. On the left it is −(x − a). Write each side without bars, then cancel.

**Hint 2.** Substituting gives 0 over 0. On the left of −7, x + 7 is negative. So |x + 7| is −(x + 7).

\[
x<-7:\quad \left|x+7\right|=-\left(x+7\right)
\]

**Hint 3 (worked solution).**

On the left of −7, x + 7 is negative. So |x + 7| is −(x + 7).

\[
\lim_{x\to -7^{-}} \frac{9\left(x+7\right)}{\left|x+7\right|}=\lim_{x\to -7^{-}} \frac{9\left(x+7\right)}{-\left(x+7\right)}
\]

Near −7, but not at −7, x + 7 is not 0. So cancel it.

\[
\lim_{x\to -7^{-}} \frac{9\left(x+7\right)}{\left|x+7\right|}=\frac{9}{-1}=-9
\]

#### L37. `lim.abs.basic.both`

**Find the limit.**

\[
\lim_{x\to 9} \frac{5\left(x-9\right)}{9\left|x-9\right|}
\]

**Key.**

\[
\lim_{x\to 9} \frac{5\left(x-9\right)}{9\left|x-9\right|}=\text{DNE}
\]

**Hint 1.** On the right of a, |x − a| is x − a. On the left it is −(x − a). Write each side without bars, then cancel.

**Hint 2.** Substituting gives 0 over 0. Write |x − 9| without bars on each side of 9.

\[
x<9:\quad \left|x-9\right|=-\left(x-9\right),\quad x>9:\quad \left|x-9\right|=x-9
\]

**Hint 3 (worked solution).**

On the left of 9, x − 9 is negative. So |x − 9| is −(x − 9). Then cancel x − 9.

\[
x<9:\quad \frac{5\left(x-9\right)}{9\left|x-9\right|}=\frac{5\left(x-9\right)}{-9\left(x-9\right)}=\frac{5}{-9}=-\frac{5}{9}
\]

On the right of 9, x − 9 is positive. So |x − 9| is x − 9. Then cancel x − 9.

\[
x>9:\quad \frac{5\left(x-9\right)}{9\left|x-9\right|}=\frac{5\left(x-9\right)}{9\left(x-9\right)}=\frac{5}{9}
\]

The two sides are different.

\[
\lim_{x\to 9^{-}} \frac{5\left(x-9\right)}{9\left|x-9\right|}=-\frac{5}{9},\quad \lim_{x\to 9^{+}} \frac{5\left(x-9\right)}{9\left|x-9\right|}=\frac{5}{9}
\]

So the limit does not exist (DNE).

\[
\lim_{x\to 9} \frac{5\left(x-9\right)}{9\left|x-9\right|}\text{ does not exist}
\]

#### L38. `lim.abs.mix.factor`

**Find the limit.**

\[
\lim_{x\to 2^{-}} \frac{x^{2}-9x+14}{\left|x-2\right|}
\]

**Key.**

\[
\lim_{x\to 2^{-}} \frac{x^{2}-9x+14}{\left|x-2\right|}=5
\]

**Hint 1.** On the right of a, |x − a| is x − a. On the left it is −(x − a). Write each side without bars, then cancel.

**Hint 2.** Substituting gives 0 over 0. On the left of 2, x − 2 is negative. So |x − 2| is −(x − 2).

\[
x<2:\quad \left|x-2\right|=-\left(x-2\right)
\]

**Hint 3 (worked solution).**

On the left of 2, x − 2 is negative. So |x − 2| is −(x − 2).

\[
\lim_{x\to 2^{-}} \frac{x^{2}-9x+14}{\left|x-2\right|}=\lim_{x\to 2^{-}} \frac{x^{2}-9x+14}{-\left(x-2\right)}
\]

Factor the top.

\[
x^{2}-9x+14=\left(x-2\right)\cdot \left(x-7\right)
\]

Near 2, but not at 2, x − 2 is not 0. So cancel it.

\[
\lim_{x\to 2^{-}} \frac{x^{2}-9x+14}{\left|x-2\right|}=\lim_{x\to 2^{-}} \left(-\left(x-7\right)\right)
\]

Substitute again.

\[
\lim_{x\to 2^{-}} \frac{x^{2}-9x+14}{\left|x-2\right|}=-\left(2-7\right)=5
\]

#### L39. `lim.abs.mix.vanishes`

**Find the limit.**

\[
\lim_{x\to 7} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}
\]

**Key.**

\[
\lim_{x\to 7} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}=0
\]

**Hint 1.** On the right of a, |x − a| is x − a. On the left it is −(x − a). Write each side without bars, then cancel.

**Hint 2.** Substituting gives 0 over 0. Write |x − 7| without bars on each side of 7.

\[
x<7:\quad \left|x-7\right|=-\left(x-7\right),\quad x>7:\quad \left|x-7\right|=x-7
\]

**Hint 3 (worked solution).**

On the left of 7, x − 7 is negative. So |x − 7| is −(x − 7). Cancel x − 7 once, then substitute again.

\[
\lim_{x\to 7^{-}} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}=\lim_{x\to 7^{-}} \left(-\left(x-7\right)\cdot \left(x+2\right)\right)=0
\]

On the right of 7, x − 7 is positive. So |x − 7| is x − 7. Cancel x − 7 once, then substitute again.

\[
\lim_{x\to 7^{+}} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}=\lim_{x\to 7^{+}} \left(x-7\right)\cdot \left(x+2\right)=0
\]

The two sides are equal.

\[
\lim_{x\to 7^{-}} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}=0,\quad \lim_{x\to 7^{+}} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}=0
\]

So this number is the limit.

\[
\lim_{x\to 7} \frac{\left(x-7\right)^{2}\cdot \left(x+2\right)}{\left|x-7\right|}=0
\]

#### L40. `lim.abs.mix.with_ln`

**Find the limit.**

\[
\lim_{x\to 5} \frac{\left|x-5\right|}{x-5}\cdot \ln\left(x+2\right)
\]

**Key.**

\[
\lim_{x\to 5} \frac{\left|x-5\right|}{x-5}\cdot \ln\left(x+2\right)=\text{DNE}
\]

**Hint 1.** On the right of a, |x − a| is x − a. On the left it is −(x − a). Write each side without bars, then cancel.

**Hint 2.** Substituting gives 0 over 0 in the fraction. Write |x − 5| without bars on each side of 5.

\[
x<5:\quad \left|x-5\right|=-\left(x-5\right),\quad x>5:\quad \left|x-5\right|=x-5
\]

**Hint 3 (worked solution).**

On the left of 5, x − 5 is negative. So |x − 5| is −(x − 5). So the fraction is −1.

\[
x<5:\quad \frac{\left|x-5\right|}{x-5}=\frac{-\left(x-5\right)}{x-5}=-1
\]

On the right of 5, x − 5 is positive. So |x − 5| is x − 5. So the fraction is 1.

\[
x>5:\quad \frac{\left|x-5\right|}{x-5}=\frac{x-5}{x-5}=1
\]

The inside of ln goes to 7, and ln 7 is not 0.

\[
\lim_{x\to 5} \ln\left(x+2\right)=\ln\left(7\right)
\]

The two sides are different.

\[
\lim_{x\to 5^{-}} \frac{\left|x-5\right|}{x-5}\cdot \ln\left(x+2\right)=-\ln\left(7\right),\quad \lim_{x\to 5^{+}} \frac{\left|x-5\right|}{x-5}\cdot \ln\left(x+2\right)=\ln\left(7\right)
\]

So the limit does not exist (DNE).

\[
\lim_{x\to 5} \frac{\left|x-5\right|}{x-5}\cdot \ln\left(x+2\right)\text{ does not exist}
\]

### lim.sin — sin u / u

Level 4

#### L41. `lim.sin.basic.sin`

**Find the limit.**

\[
\lim_{x\to 0} \frac{\sin\left(x\right)}{7x}
\]

**Key.**

\[
\lim_{x\to 0} \frac{\sin\left(x\right)}{7x}=\frac{1}{7}
\]

**Hint 1.** When u goes to 0, sin u / u goes to 1. Give each sine its own u, then substitute.

**Hint 2.** Substituting gives 0 over 0. The sine holds u = x, so it needs x in the bottom.

\[
x\to 0:\quad \sin\left(x\right)\to 0,\quad 7x\to 0
\]

**Hint 3 (worked solution).**

Give the sine its own u. Here u is x.

\[
\frac{\sin\left(x\right)}{7x}=\frac{1}{7}\cdot \frac{\sin\left(x\right)}{x}
\]

x goes to 0, so sin x over x goes to 1.

\[
\lim_{x\to 0} \frac{\sin\left(x\right)}{x}=1
\]

Put 1 in the place of that part.

\[
\lim_{x\to 0} \frac{\sin\left(x\right)}{7x}=\frac{1}{7}\cdot 1=\frac{1}{7}
\]

#### L42. `lim.sin.basic.bottom`

**Find the limit.**

\[
\lim_{x\to 0} \frac{x}{\sin\left(8x\right)}
\]

**Key.**

\[
\lim_{x\to 0} \frac{x}{\sin\left(8x\right)}=\frac{1}{8}
\]

**Hint 1.** When u goes to 0, sin u / u goes to 1. Give each sine its own u, then substitute.

**Hint 2.** Substituting gives 0 over 0. The sine holds u = 8x, so it needs 8x in the top.

\[
x\to 0:\quad x\to 0,\quad \sin\left(8x\right)\to 0
\]

**Hint 3 (worked solution).**

Give the sine its own u. Here u is 8x.

\[
\frac{x}{\sin\left(8x\right)}=\frac{1}{8}\cdot \frac{8x}{\sin\left(8x\right)}
\]

8x goes to 0, so sin 8x over 8x goes to 1. The reciprocal goes to 1 too.

\[
\lim_{x\to 0} \frac{\sin\left(8x\right)}{8x}=1
\]

Put 1 in the place of that part.

\[
\lim_{x\to 0} \frac{x}{\sin\left(8x\right)}=\frac{1}{8}\cdot 1=\frac{1}{8}
\]

#### L43. `lim.sin.mix.two`

**Find the limit.**

\[
\lim_{x\to 0} \frac{\sin\left(7x\right)}{\sin\left(2x\right)}
\]

**Key.**

\[
\lim_{x\to 0} \frac{\sin\left(7x\right)}{\sin\left(2x\right)}=\frac{7}{2}
\]

**Hint 1.** When u goes to 0, sin u / u goes to 1. Give each sine its own u, then substitute.

**Hint 2.** Substituting gives 0 over 0. sin 7x needs 7x in the bottom, and sin 2x needs 2x in the top.

\[
x\to 0:\quad \sin\left(7x\right)\to 0,\quad \sin\left(2x\right)\to 0
\]

**Hint 3 (worked solution).**

Give each sine its own u: 7x and 2x.

\[
\frac{\sin\left(7x\right)}{\sin\left(2x\right)}=\frac{7}{2}\cdot \frac{\sin\left(7x\right)}{7x}\cdot \frac{2x}{\sin\left(2x\right)}
\]

7x goes to 0, so sin 7x over 7x goes to 1.

\[
\lim_{x\to 0} \frac{\sin\left(7x\right)}{7x}=1
\]

2x goes to 0, so sin 2x over 2x goes to 1. The reciprocal goes to 1 too.

\[
\lim_{x\to 0} \frac{\sin\left(2x\right)}{2x}=1
\]

Put 1 in the place of each of these parts.

\[
\lim_{x\to 0} \frac{\sin\left(7x\right)}{\sin\left(2x\right)}=\frac{7}{2}\cdot 1\cdot 1=\frac{7}{2}
\]

#### L44. `lim.sin.mix.tan`

**Find the limit.**

\[
\lim_{x\to 0} \frac{\tan\left(9x\right)}{3x\cdot \sec\left(3x\right)}
\]

**Key.**

\[
\lim_{x\to 0} \frac{\tan\left(9x\right)}{3x\cdot \sec\left(3x\right)}=3
\]

**Hint 1.** When u goes to 0, sin u / u goes to 1. Give each sine its own u, then substitute.

**Hint 2.** Substituting gives 0 over 0. Write the tangent as sine over cosine. The sine needs 9x in the bottom.

\[
x\to 0:\quad \tan\left(9x\right)\to 0,\quad 3x\cdot \sec\left(3x\right)\to 0
\]

**Hint 3 (worked solution).**

The tangent is sine over cosine. One over the secant is the cosine.

\[
\frac{\tan\left(9x\right)}{3x\cdot \sec\left(3x\right)}=\frac{\sin\left(9x\right)\cdot \cos\left(3x\right)}{3x\cdot \cos\left(9x\right)}
\]

Give the sine its own u. Here u is 9x.

\[
\frac{\tan\left(9x\right)}{3x\cdot \sec\left(3x\right)}=\frac{9}{3}\cdot \frac{\sin\left(9x\right)}{9x}\cdot \frac{\cos\left(3x\right)}{\cos\left(9x\right)}
\]

9x goes to 0, so sin 9x over 9x goes to 1.

\[
\lim_{x\to 0} \frac{\sin\left(9x\right)}{9x}=1
\]

Each cosine goes to cos 0, which is 1.

\[
\lim_{x\to 0} \frac{\cos\left(3x\right)}{\cos\left(9x\right)}=\frac{1}{1}=1
\]

Put 1 in the place of each of these parts.

\[
\lim_{x\to 0} \frac{\tan\left(9x\right)}{3x\cdot \sec\left(3x\right)}=\frac{9}{3}\cdot 1\cdot 1=3
\]

#### L45. `lim.sin.mix.shifted`

**Find the limit.**

\[
\lim_{x\to -9} \frac{\sin\left(x+9\right)}{x^{2}+2x-63}
\]

**Key.**

\[
\lim_{x\to -9} \frac{\sin\left(x+9\right)}{x^{2}+2x-63}=-\frac{1}{16}
\]

**Hint 1.** When u goes to 0, sin u / u goes to 1. Give each sine its own u, then substitute.

**Hint 2.** Substituting gives 0 over 0. The sine holds u = x + 9, and the bottom has the factor x + 9.

\[
x\to -9:\quad \sin\left(x+9\right)\to 0,\quad x^{2}+2x-63\to 0
\]

**Hint 3 (worked solution).**

Factor the bottom.

\[
x^{2}+2x-63=\left(x+9\right)\cdot \left(x-7\right)
\]

Give the sine its own u. Here u is x + 9.

\[
\frac{\sin\left(x+9\right)}{x^{2}+2x-63}=\frac{\sin\left(x+9\right)}{x+9}\cdot \frac{1}{x-7}
\]

x + 9 goes to 0, so sin(x + 9) over x + 9 goes to 1.

\[
\lim_{x\to -9} \frac{\sin\left(x+9\right)}{x+9}=1
\]

Put 1 in the place of that part, and substitute in the other part.

\[
\lim_{x\to -9} \frac{\sin\left(x+9\right)}{x^{2}+2x-63}=1\cdot \frac{1}{-9-7}=\frac{1}{-16}=-\frac{1}{16}
\]

#### L46. `lim.sin.mix.one_minus_cos`

**Find the limit.**

\[
\lim_{x\to 0} \frac{1-\cos\left(4x\right)}{2x}
\]

**Key.**

\[
\lim_{x\to 0} \frac{1-\cos\left(4x\right)}{2x}=0
\]

**Hint 1.** When u goes to 0, sin u / u goes to 1. Give each sine its own u, then substitute.

**Hint 2.** Substituting gives 0 over 0. Multiply the top and the bottom by 1 + cos 4x, so that a sine comes out.

\[
x\to 0:\quad 1-\cos\left(4x\right)\to 0,\quad 2x\to 0
\]

**Hint 3 (worked solution).**

Multiply the top and the bottom by 1 + cos 4x. Near 0, 1 + cos 4x is not 0.

\[
\frac{1-\cos\left(4x\right)}{2x}=\frac{\left(1-\cos\left(4x\right)\right)\cdot \left(1+\cos\left(4x\right)\right)}{2x\cdot \left(1+\cos\left(4x\right)\right)}
\]

The new top is 1 − cos²(4x), which is sin²(4x).

\[
\left(1-\cos\left(4x\right)\right)\cdot \left(1+\cos\left(4x\right)\right)=1-\left(\cos\left(4x\right)\right)^{2}=\left(\sin\left(4x\right)\right)^{2}
\]

Give one sine its own u. Here u is 4x.

\[
\frac{1-\cos\left(4x\right)}{2x}=\frac{4}{2}\cdot \frac{\sin\left(4x\right)}{4x}\cdot \frac{\sin\left(4x\right)}{1+\cos\left(4x\right)}
\]

4x goes to 0, so sin 4x over 4x goes to 1.

\[
\lim_{x\to 0} \frac{\sin\left(4x\right)}{4x}=1
\]

The top of the last fraction goes to 0, and its bottom goes to 2. So the product goes to 0.

\[
\lim_{x\to 0} \frac{1-\cos\left(4x\right)}{2x}=\frac{4}{2}\cdot 1\cdot \frac{0}{1+1}=0
\]

### lim.squeeze — Squeeze and oscillation

Level 4

#### L47. `lim.squeeze.basic.product`

**Find the limit.**

\[
\lim_{x\to -7} 3\left(x+7\right)^{4}\cdot \cos\left(\frac{4}{x+7}\right)
\]

**Key.**

\[
\lim_{x\to -7} 3\left(x+7\right)^{4}\cdot \cos\left(\frac{4}{x+7}\right)=0
\]

**Hint 1.** A function between two functions with the same limit has that limit too. A factor that goes to 0 holds a bounded factor down.

**Hint 2.** Substituting gives no value for the cosine: near −7 it oscillates between −1 and 1. But 3(x + 7)⁴ goes to 0.

\[
-1\le \cos\left(\frac{4}{x+7}\right)\le 1,\quad 3\left(x+7\right)^{4}\to 0
\]

**Hint 3 (worked solution).**

The cosine is always between −1 and 1.

\[
-1\le \cos\left(\frac{4}{x+7}\right)\le 1
\]

Multiply by 3(x + 7)⁴, which is never negative.

\[
-3\left(x+7\right)^{4}\le 3\left(x+7\right)^{4}\cdot \cos\left(\frac{4}{x+7}\right)\le 3\left(x+7\right)^{4}
\]

Both bounds go to 0.

\[
\lim_{x\to -7} \left(-3\left(x+7\right)^{4}\right)=0,\quad \lim_{x\to -7} 3\left(x+7\right)^{4}=0
\]

The function is between them, so it goes to 0 too.

\[
\lim_{x\to -7} 3\left(x+7\right)^{4}\cdot \cos\left(\frac{4}{x+7}\right)=0
\]

#### L48. `lim.squeeze.basic.bounds`

**Find the limit.**

**Given.**

\[
3x-3\le f(x)\le x^{2}+7x+1,\quad x\text{ near }-2
\]

**Question.**

\[
\lim_{x\to -2}f(x)
\]

**Key.**

\[
\lim_{x\to -2}f(x)=-9
\]

**Hint 1.** A function between two functions with the same limit has that limit too.

**Hint 2.** f is between two bounds for x near −2. Substituting x = −2 gives −9 in each bound.

\[
x\to -2:\quad 3x-3\to -9,\quad x^{2}+7x+1\to -9
\]

**Hint 3 (worked solution).**

Substitute x = −2 in the lower bound.

\[
3\cdot \left(-2\right)-3=-6-3=-9
\]

Substitute x = −2 in the upper bound.

\[
\left(-2\right)^{2}+7\cdot \left(-2\right)+1=4-14+1=-9
\]

Both bounds go to −9. f is between them, so f(x) goes to −9 too.

\[
\lim_{x\to -2}f(x)=-9
\]

#### L49. `lim.squeeze.mix.sum`

**Find the limit.**

\[
\lim_{x\to 0} \left(x^{4}\cdot \cos\left(\frac{2}{x}\right)-4\right)
\]

**Key.**

\[
\lim_{x\to 0} \left(x^{4}\cdot \cos\left(\frac{2}{x}\right)-4\right)=-4
\]

**Hint 1.** A function between two functions with the same limit has that limit too. A factor that goes to 0 holds a bounded factor down.

**Hint 2.** Substituting gives no value for the cosine: near 0 it oscillates between −1 and 1. But x⁴ goes to 0.

\[
-1\le \cos\left(\frac{2}{x}\right)\le 1,\quad x^{4}\to 0
\]

**Hint 3 (worked solution).**

The cosine is always between −1 and 1.

\[
-1\le \cos\left(\frac{2}{x}\right)\le 1
\]

Multiply by x⁴, which is never negative.

\[
-x^{4}\le x^{4}\cdot \cos\left(\frac{2}{x}\right)\le x^{4}
\]

Both bounds go to 0.

\[
\lim_{x\to 0} \left(-x^{4}\right)=0,\quad \lim_{x\to 0} x^{4}=0
\]

So the product goes to 0 too, and only −4 is left.

\[
\lim_{x\to 0} \left(x^{4}\cdot \cos\left(\frac{2}{x}\right)-4\right)=0-4=-4
\]

#### L50. `lim.squeeze.mix.bounds_trig`

**Find the limit.**

**Given.**

\[
3\cos\left(x\right)-8\le f(x)\le 3x^{2}-5,\quad x\text{ near }0
\]

**Question.**

\[
\lim_{x\to 0}f(x)
\]

**Key.**

\[
\lim_{x\to 0}f(x)=-5
\]

**Hint 1.** A function between two functions with the same limit has that limit too.

**Hint 2.** f is between two bounds for x near 0. Substituting x = 0 gives −5 in each bound.

\[
x\to 0:\quad 3\cos\left(x\right)-8\to -5,\quad 3x^{2}-5\to -5
\]

**Hint 3 (worked solution).**

Substitute x = 0 in the lower bound.

\[
3\cos\left(0\right)-8=3-8=-5
\]

Substitute x = 0 in the upper bound.

\[
3\cdot 0^{2}-5=-5
\]

Both bounds go to −5. f is between them, so f(x) goes to −5 too.

\[
\lim_{x\to 0}f(x)=-5
\]

#### L51. `lim.squeeze.mix.free`

**Find the limit.**

\[
\lim_{x\to -1} 9\sin\left(\frac{5}{x+1}\right)
\]

**Key.**

\[
\lim_{x\to -1} 9\sin\left(\frac{5}{x+1}\right)=\text{DNE}
\]

**Hint 1.** A sine or a cosine oscillates when its inside has no bound. A factor that goes to 0 can hold it down. Look for such a factor.

**Hint 2.** Substituting gives no value: 5 over x + 1 has no bound near −1. So the sine oscillates, and no factor goes to 0.

\[
-9\le 9\sin\left(\frac{5}{x+1}\right)\le 9
\]

**Hint 3 (worked solution).**

Take n = 1, 2, 3 and so on. When n grows, these points go to −1. At each of them the sine is 1, so the value is 9.

\[
x=-1+\frac{5}{\pi/2+2\pi n}:\quad 9\sin\left(\frac{5}{x+1}\right)=9
\]

When n grows, these points go to −1. At each of them the sine is −1, so the value is −9.

\[
x=-1+\frac{5}{3\pi/2+2\pi n}:\quad 9\sin\left(\frac{5}{x+1}\right)=-9
\]

Near −1 the values come back to 9 and to −9, so no single number is left. The limit does not exist (DNE).

\[
\lim_{x\to -1} 9\sin\left(\frac{5}{x+1}\right)\text{ does not exist}
\]

### lim.cont — Find the constant

Level 4

#### L52. `lim.cont.basic.pieces`

**Find k.**

**Given.**

\[
f(x)=\begin{cases}kx-4 & x\le -3\\ 2x+9 & x>-3\end{cases}
\]

**Question.**

\[
f\text{ is continuous at }x=-3
\]

**Key.**

\[
k=-\frac{7}{3}
\]

**Hint 1.** f is continuous at a when the limit from the left, the limit from the right and f(a) are equal. Write that equation and solve it for k.

**Hint 2.** On the left of −3 the first formula holds, and on the right the second one. Substitute x = −3 into each formula and keep k.

\[
x<-3:\quad f(x)=kx-4,\quad x>-3:\quad f(x)=2x+9
\]

**Hint 3 (worked solution).**

On the left, use the first formula.

\[
\lim_{x\to -3^{-}}f(x)=k\cdot \left(-3\right)-4=-3k-4
\]

On the right, use the second formula.

\[
\lim_{x\to -3^{+}}f(x)=2\cdot \left(-3\right)+9=-6+9=3
\]

f is continuous when both one-sided limits are equal to f(−3).

\[
\lim_{x\to -3^{-}}f(x)=\lim_{x\to -3^{+}}f(x)=f(-3)
\]

The first formula also gives f(−3). So the two sides must be equal.

\[
-3k-4=3
\]

Solve for k.

\[
-3k=7,\quad k=-\frac{7}{3}
\]

#### L53. `lim.cont.basic.hole`

**Find k.**

**Given.**

\[
f(x)=\begin{cases}\frac{x^{2}-16}{x-4} & x\ne 4\\ k & x=4\end{cases}
\]

**Question.**

\[
f\text{ is continuous at }x=4
\]

**Key.**

\[
k=8
\]

**Hint 1.** f is continuous at a when the limit from the left, the limit from the right and f(a) are equal. Write that equation and solve it for k.

**Hint 2.** Substituting x = 4 in the first formula gives 0 over 0. Its top and its bottom are polynomials, so both have the factor x − 4.

\[
x\to 4:\quad x^{2}-16\to 0,\quad x-4\to 0
\]

**Hint 3 (worked solution).**

Factor the top.

\[
\frac{x^{2}-16}{x-4}=\frac{\left(x-4\right)\cdot \left(x+4\right)}{x-4}
\]

Near 4, but not at 4, x − 4 is not 0. So cancel it.

\[
\lim_{x\to 4}f(x)=\lim_{x\to 4} \left(x+4\right)
\]

Substitute again.

\[
\lim_{x\to 4}f(x)=4+4=8
\]

The left limit and the right limit are both this number. f is continuous when they are equal to f(4).

\[
\lim_{x\to 4^{-}}f(x)=\lim_{x\to 4^{+}}f(x)=f(4)
\]

f(4) is k. So k is this number too.

\[
k=8
\]

#### L54. `lim.cont.mix.sin`

**Find k.**

**Given.**

\[
f(x)=\begin{cases}\frac{\sin\left(8x\right)}{5x} & x\ne 0\\ k & x=0\end{cases}
\]

**Question.**

\[
f\text{ is continuous at }x=0
\]

**Key.**

\[
k=\frac{8}{5}
\]

**Hint 1.** f is continuous at a when the limit from the left, the limit from the right and f(a) are equal. Write that equation and solve it for k.

**Hint 2.** Substituting x = 0 in the first formula gives 0 over 0. The sine holds u = 8x, so it needs 8x in the bottom.

\[
x\to 0:\quad \sin\left(8x\right)\to 0,\quad 5x\to 0
\]

**Hint 3 (worked solution).**

Give the sine its own u. Here u is 8x.

\[
\frac{\sin\left(8x\right)}{5x}=\frac{8}{5}\cdot \frac{\sin\left(8x\right)}{8x}
\]

8x goes to 0, so sin 8x over 8x goes to 1.

\[
\lim_{x\to 0} \frac{\sin\left(8x\right)}{8x}=1
\]

Put 1 in the place of that part.

\[
\lim_{x\to 0}f(x)=\frac{8}{5}\cdot 1=\frac{8}{5}
\]

The left limit and the right limit are both this number. f is continuous when they are equal to f(0).

\[
\lim_{x\to 0^{-}}f(x)=\lim_{x\to 0^{+}}f(x)=f(0)
\]

f(0) is k. So k is this number too.

\[
k=\frac{8}{5}
\]

#### L55. `lim.cont.mix.both`

**Find k.**

**Given.**

\[
f(x)=\begin{cases}kx-3k & x<-1\\ k^{2}+1-3x & x\ge -1\end{cases}
\]

**Question.**

\[
f\text{ is continuous at }x=-1
\]

**Key.**

\[
k=-2
\]

**Hint 1.** f is continuous at a when the limit from the left, the limit from the right and f(a) are equal. Write that equation and solve it for k.

**Hint 2.** On the left of −1 the first formula holds, and on the right the second one. Substitute x = −1 into each formula and keep k.

\[
x<-1:\quad f(x)=kx-3k,\quad x>-1:\quad f(x)=k^{2}+1-3x
\]

**Hint 3 (worked solution).**

On the left, use the first formula.

\[
\lim_{x\to -1^{-}}f(x)=k\cdot \left(-1\right)-3k=-4k
\]

On the right, use the second formula.

\[
\lim_{x\to -1^{+}}f(x)=k^{2}+1-3\cdot \left(-1\right)=k^{2}+4
\]

f is continuous when both one-sided limits are equal to f(−1).

\[
\lim_{x\to -1^{-}}f(x)=\lim_{x\to -1^{+}}f(x)=f(-1)
\]

The second formula also gives f(−1). So the two sides must be equal.

\[
-4k=k^{2}+4
\]

Bring everything to one side. It is a perfect square.

\[
k^{2}+4k+4=\left(k+2\right)^{2}=0
\]

A square is 0 only when its inside is 0. So there is one k.

\[
k=-2
\]

#### L56. `lim.cont.mix.root`

**Find k.**

**Given.**

\[
f(x)=\begin{cases}k\sqrt{x+2} & x\le 2\\ -3x-8 & x>2\end{cases}
\]

**Question.**

\[
f\text{ is continuous at }x=2
\]

**Key.**

\[
k=-7
\]

**Hint 1.** f is continuous at a when the limit from the left, the limit from the right and f(a) are equal. Write that equation and solve it for k.

**Hint 2.** On the left of 2 the first formula holds, and on the right the second one. Substitute x = 2 into each formula and keep k.

\[
x<2:\quad f(x)=k\sqrt{x+2},\quad x>2:\quad f(x)=-3x-8
\]

**Hint 3 (worked solution).**

On the left, use the first formula.

\[
\lim_{x\to 2^{-}}f(x)=k\sqrt{2+2}=2k
\]

On the right, use the second formula.

\[
\lim_{x\to 2^{+}}f(x)=-3\cdot 2-8=-6-8=-14
\]

f is continuous when both one-sided limits are equal to f(2).

\[
\lim_{x\to 2^{-}}f(x)=\lim_{x\to 2^{+}}f(x)=f(2)
\]

The first formula also gives f(2). So the two sides must be equal.

\[
2k=-14
\]

Solve for k.

\[
k=\frac{-14}{2}=-7
\]

### lim.inf — Polynomials

Level 5

#### L57. `lim.inf.basic.equal`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{4x^{2}+6}{9x^{2}-3x-1}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{4x^{2}+6}{9x^{2}-3x-1}=\frac{4}{9}
\]

**Hint 1.** Divide the top and the bottom by the highest power of x in the bottom. A number over a power of x goes to 0.

**Hint 2.** The top and the bottom both go to ∞. The highest power of x in the bottom is x².

\[
x\to \infty:\quad 4x^{2}+6\to \infty,\quad 9x^{2}-3x-1\to \infty
\]

**Hint 3 (worked solution).**

Divide the top and the bottom by x², the highest power of x in the bottom.

\[
\lim_{x\to \infty} \frac{4x^{2}+6}{9x^{2}-3x-1}=\lim_{x\to \infty} \frac{4+\frac{6}{x^{2}}}{9-\frac{3}{x}-\frac{1}{x^{2}}}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to \infty} \frac{4x^{2}+6}{9x^{2}-3x-1}=\frac{4+0}{9-0-0}=\frac{4}{9}
\]

#### L58. `lim.inf.basic.bottom`

**Find the limit.**

\[
\lim_{x\to -\infty} \frac{7-3x}{8x^{3}-7x^{2}}
\]

**Key.**

\[
\lim_{x\to -\infty} \frac{7-3x}{8x^{3}-7x^{2}}=0
\]

**Hint 1.** Divide the top and the bottom by the highest power of x in the bottom. A number over a power of x goes to 0.

**Hint 2.** The top goes to ∞, and the bottom goes to −∞. An odd power of x goes to −∞ here. The highest power of x in the bottom is x³.

\[
x\to -\infty:\quad 7-3x\to \infty,\quad 8x^{3}-7x^{2}\to -\infty
\]

**Hint 3 (worked solution).**

Divide the top and the bottom by x³, the highest power of x in the bottom.

\[
\lim_{x\to -\infty} \frac{7-3x}{8x^{3}-7x^{2}}=\lim_{x\to -\infty} \frac{-\frac{3}{x^{2}}+\frac{7}{x^{3}}}{8-\frac{7}{x}}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to -\infty} \frac{7-3x}{8x^{3}-7x^{2}}=\frac{0+0}{8-0}=0
\]

#### L59. `lim.inf.basic.top`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{-6x^{4}+8x^{2}}{9x^{3}+7}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{-6x^{4}+8x^{2}}{9x^{3}+7}=-\infty
\]

**Hint 1.** Divide the top and the bottom by the highest power of x in the bottom. A number over a power of x goes to 0.

**Hint 2.** The top goes to −∞, and the bottom goes to ∞. The highest power of x in the bottom is x³.

\[
x\to \infty:\quad -6x^{4}+8x^{2}\to -\infty,\quad 9x^{3}+7\to \infty
\]

**Hint 3 (worked solution).**

Divide the top and the bottom by x³, the highest power of x in the bottom.

\[
\lim_{x\to \infty} \frac{-6x^{4}+8x^{2}}{9x^{3}+7}=\lim_{x\to \infty} \frac{-6x+\frac{8}{x}}{9+\frac{7}{x^{3}}}
\]

Each number over a power of x goes to 0. Only the power of x in the top is left.

\[
\lim_{x\to \infty} \frac{-6x^{4}+8x^{2}}{9x^{3}+7}=\lim_{x\to \infty} \frac{-6x}{9}
\]

x goes to ∞. Its coefficient is negative, so the sign changes.

\[
\lim_{x\to \infty} \frac{-6x^{4}+8x^{2}}{9x^{3}+7}=-\infty
\]

#### L60. `lim.inf.mix.product`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{5x^{2}+7x}{\left(4x+7\right)\cdot \left(6x-5\right)}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{5x^{2}+7x}{\left(4x+7\right)\cdot \left(6x-5\right)}=\frac{5}{24}
\]

**Hint 1.** Divide the top and the bottom by the highest power of x in the bottom. A number over a power of x goes to 0.

**Hint 2.** The top and the bottom both go to ∞. Each factor of the product has x once, so the highest power of x in the product is x².

\[
x\to \infty:\quad 5x^{2}+7x\to \infty,\quad \left(4x+7\right)\cdot \left(6x-5\right)\to \infty
\]

**Hint 3 (worked solution).**

Divide the top and the bottom by x². In the product, x² is x times x: divide each factor by x.

\[
\lim_{x\to \infty} \frac{5x^{2}+7x}{\left(4x+7\right)\cdot \left(6x-5\right)}=\lim_{x\to \infty} \frac{5+\frac{7}{x}}{\left(4+\frac{7}{x}\right)\cdot \left(6-\frac{5}{x}\right)}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to \infty} \frac{5x^{2}+7x}{\left(4x+7\right)\cdot \left(6x-5\right)}=\frac{5+0}{\left(4+0\right)\cdot \left(6-0\right)}=\frac{5}{24}
\]

#### L61. `lim.inf.mix.inside`

**Find the limit.**

\[
\lim_{x\to -\infty} \sin\left(\frac{7x+2}{3x+1}\right)
\]

**Key.**

\[
\lim_{x\to -\infty} \sin\left(\frac{7x+2}{3x+1}\right)=\sin\left(\frac{7}{3}\right)
\]

**Hint 1.** First see where the inside goes. When it goes to a number and the outer function is continuous there, put that number in.

**Hint 2.** Look at the inside first. Its top and its bottom both go to −∞. The highest power of x in its bottom is x.

\[
x\to -\infty:\quad 7x+2\to -\infty,\quad 3x+1\to -\infty
\]

**Hint 3 (worked solution).**

Look at the inside first. Divide its top and its bottom by x.

\[
\frac{7x+2}{3x+1}=\frac{7+\frac{2}{x}}{3+\frac{1}{x}}
\]

Each number over a power of x goes to 0. So the inside goes to 7/3.

\[
\lim_{x\to -\infty} \frac{7x+2}{3x+1}=\frac{7+0}{3+0}=\frac{7}{3}
\]

sin u is continuous at u = 7/3. So put 7/3 in the place of the inside.

\[
\lim_{x\to -\infty} \sin\left(\frac{7x+2}{3x+1}\right)=\sin\left(\frac{7}{3}\right)
\]

#### L62. `lim.inf.mix.bounded`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{3x^{2}-8x}{7x^{2}-\cos\left(x\right)}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{3x^{2}-8x}{7x^{2}-\cos\left(x\right)}=\frac{3}{7}
\]

**Hint 1.** Divide the top and the bottom by the highest power of x in the bottom. A number over a power of x goes to 0.

**Hint 2.** The top and the bottom both go to ∞. The cosine stays between −1 and 1, and the highest power of x is x².

\[
x\to \infty:\quad 3x^{2}-8x\to \infty,\quad 7x^{2}-\cos\left(x\right)\to \infty
\]

**Hint 3 (worked solution).**

Divide the top and the bottom by x², the highest power of x in the bottom.

\[
\lim_{x\to \infty} \frac{3x^{2}-8x}{7x^{2}-\cos\left(x\right)}=\lim_{x\to \infty} \frac{3-\frac{8}{x}}{7-\frac{\cos\left(x\right)}{x^{2}}}
\]

The cosine stays between −1 and 1. So divided by a power of x it goes to 0.

\[
-1\le \cos\left(x\right)\le 1,\quad \lim_{x\to \infty} \frac{\cos\left(x\right)}{x^{2}}=0
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to \infty} \frac{3x^{2}-8x}{7x^{2}-\cos\left(x\right)}=\frac{3-0}{7-0}=\frac{3}{7}
\]

### lim.inf-root — Square roots

Level 5

#### L63. `lim.inf-root.basic.plus`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{\sqrt{4x^{2}-3}}{9x}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{\sqrt{4x^{2}-3}}{9x}=\frac{2}{9}
\]

**Hint 1.** Take x² out of the square root. √(x²) is x when x goes to ∞, and −x when x goes to −∞.

**Hint 2.** The top and the bottom both go to ∞. Under the root the highest power is x², and x is positive here.

\[
x\to \infty:\quad \sqrt{4x^{2}-3}\to \infty,\quad 9x\to \infty
\]

**Hint 3 (worked solution).**

Take x² out of the square root.

\[
\sqrt{4x^{2}-3}=\sqrt{x^{2}}\cdot \sqrt{4-\frac{3}{x^{2}}}
\]

√(x²) is |x|. x goes to ∞, so x is positive and |x| is x.

\[
x>0:\quad \sqrt{x^{2}}=\left|x\right|=x
\]

Now divide the top and the bottom by x.

\[
\lim_{x\to \infty} \frac{\sqrt{4x^{2}-3}}{9x}=\lim_{x\to \infty} \frac{\sqrt{4-\frac{3}{x^{2}}}}{9}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to \infty} \frac{\sqrt{4x^{2}-3}}{9x}=\frac{\sqrt{4-0}}{9}=\frac{2}{9}
\]

#### L64. `lim.inf-root.basic.minus`

**Find the limit.**

\[
\lim_{x\to -\infty} \frac{\sqrt{9x^{2}+1}}{6x-6}
\]

**Key.**

\[
\lim_{x\to -\infty} \frac{\sqrt{9x^{2}+1}}{6x-6}=-\frac{1}{2}
\]

**Hint 1.** Take x² out of the square root. √(x²) is x when x goes to ∞, and −x when x goes to −∞.

**Hint 2.** The top goes to ∞, and the bottom goes to −∞. Under the root the highest power is x², and x is negative here.

\[
x\to -\infty:\quad \sqrt{9x^{2}+1}\to \infty,\quad 6x-6\to -\infty
\]

**Hint 3 (worked solution).**

Take x² out of the square root.

\[
\sqrt{9x^{2}+1}=\sqrt{x^{2}}\cdot \sqrt{9+\frac{1}{x^{2}}}
\]

√(x²) is |x|. x goes to −∞, so x is negative and |x| is −x.

\[
x<0:\quad \sqrt{x^{2}}=\left|x\right|=-x
\]

So put −x in the place of √(x²).

\[
\sqrt{9x^{2}+1}=-x\cdot \sqrt{9+\frac{1}{x^{2}}}
\]

Now divide the top and the bottom by x.

\[
\lim_{x\to -\infty} \frac{\sqrt{9x^{2}+1}}{6x-6}=\lim_{x\to -\infty} \frac{-\sqrt{9+\frac{1}{x^{2}}}}{6-\frac{6}{x}}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to -\infty} \frac{\sqrt{9x^{2}+1}}{6x-6}=\frac{-\sqrt{9+0}}{6-0}=\frac{-3}{6}=-\frac{1}{2}
\]

#### L65. `lim.inf-root.mix.two_roots`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{\sqrt{9x^{4}-7x^{2}-2}}{\sqrt{4x^{4}+5x^{3}-9}}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{\sqrt{9x^{4}-7x^{2}-2}}{\sqrt{4x^{4}+5x^{3}-9}}=\frac{3}{2}
\]

**Hint 1.** Take the highest power of x out of each square root.

**Hint 2.** The top and the bottom both go to ∞. Under each root the highest power is x⁴.

\[
x\to \infty:\quad \sqrt{9x^{4}-7x^{2}-2}\to \infty,\quad \sqrt{4x^{4}+5x^{3}-9}\to \infty
\]

**Hint 3 (worked solution).**

Take x⁴ out of the square root in the top.

\[
\sqrt{9x^{4}-7x^{2}-2}=\sqrt{x^{4}}\cdot \sqrt{9-\frac{7}{x^{2}}-\frac{2}{x^{4}}}
\]

Do the same in the bottom.

\[
\sqrt{4x^{4}+5x^{3}-9}=\sqrt{x^{4}}\cdot \sqrt{4+\frac{5}{x}-\frac{9}{x^{4}}}
\]

√(x⁴) is |x²|, and this is x², because x² is never negative.

\[
\sqrt{x^{4}}=\left|x^{2}\right|=x^{2}
\]

The top and the bottom have the same factor, and it is not 0. So cancel it.

\[
\lim_{x\to \infty} \frac{\sqrt{9x^{4}-7x^{2}-2}}{\sqrt{4x^{4}+5x^{3}-9}}=\lim_{x\to \infty} \frac{\sqrt{9-\frac{7}{x^{2}}-\frac{2}{x^{4}}}}{\sqrt{4+\frac{5}{x}-\frac{9}{x^{4}}}}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to \infty} \frac{\sqrt{9x^{4}-7x^{2}-2}}{\sqrt{4x^{4}+5x^{3}-9}}=\frac{\sqrt{9-0-0}}{\sqrt{4+0-0}}=\frac{3}{2}
\]

#### L66. `lim.inf-root.mix.bottom`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{5-7x}{\sqrt{4x^{2}+3x}}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{5-7x}{\sqrt{4x^{2}+3x}}=-\frac{7}{2}
\]

**Hint 1.** Take x² out of the square root. √(x²) is x when x goes to ∞, and −x when x goes to −∞.

**Hint 2.** The top goes to −∞, and the bottom goes to ∞. Under the root the highest power is x², and x is positive here.

\[
x\to \infty:\quad 5-7x\to -\infty,\quad \sqrt{4x^{2}+3x}\to \infty
\]

**Hint 3 (worked solution).**

Take x² out of the square root.

\[
\sqrt{4x^{2}+3x}=\sqrt{x^{2}}\cdot \sqrt{4+\frac{3}{x}}
\]

√(x²) is |x|. x goes to ∞, so x is positive and |x| is x.

\[
x>0:\quad \sqrt{x^{2}}=\left|x\right|=x
\]

So put x in the place of √(x²).

\[
\sqrt{4x^{2}+3x}=x\cdot \sqrt{4+\frac{3}{x}}
\]

Now divide the top and the bottom by x.

\[
\lim_{x\to \infty} \frac{5-7x}{\sqrt{4x^{2}+3x}}=\lim_{x\to \infty} \frac{-7+\frac{5}{x}}{\sqrt{4+\frac{3}{x}}}
\]

Each number over a power of x goes to 0.

\[
\lim_{x\to \infty} \frac{5-7x}{\sqrt{4x^{2}+3x}}=\frac{-7+0}{\sqrt{4+0}}=\frac{-7}{2}=-\frac{7}{2}
\]

### lim.inf-exp — Who grows faster

Level 5

#### L67. `lim.inf-exp.basic.one`

**Find the limit.**

\[
\lim_{x\to -\infty} 3e^{-8x}
\]

**Key.**

\[
\lim_{x\to -\infty} 3e^{-8x}=\infty
\]

**Hint 1.** When x goes to ∞, ln x grows slower than any positive power of x, and any power of x grows slower than eˣ. When x goes to −∞, eˣ goes to 0.

**Hint 2.** Look at the exponent first. When x goes to −∞, −8x goes to ∞.

\[
x\to -\infty:\quad -8x\to \infty
\]

**Hint 3 (worked solution).**

Look at the exponent first. x goes to −∞, and −8 is negative. So −8x goes to ∞.

\[
\lim_{x\to -\infty} \left(-8x\right)=\infty
\]

eᵘ goes to ∞ when u goes to ∞. A positive number times ∞ gives ∞.

\[
\lim_{x\to -\infty} 3e^{-8x}=\infty
\]

#### L68. `lim.inf-exp.basic.power_exp`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{e^{2x}}{7x^{5}}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{e^{2x}}{7x^{5}}=\infty
\]

**Hint 1.** When x goes to ∞, ln x grows slower than any positive power of x, and any power of x grows slower than eˣ. When x goes to −∞, eˣ goes to 0.

**Hint 2.** The top and the bottom both go to ∞. Which part grows faster?

\[
x\to \infty:\quad e^{2x}\to \infty,\quad 7x^{5}\to \infty
\]

**Hint 3 (worked solution).**

An exponential grows faster than any power of x. The top grows faster, so the quotient goes to ∞.

\[
\lim_{x\to \infty} \frac{e^{2x}}{7x^{5}}=\infty
\]

#### L69. `lim.inf-exp.basic.ln_power`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{3x^{3}}{\ln\left(x\right)}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{3x^{3}}{\ln\left(x\right)}=\infty
\]

**Hint 1.** When x goes to ∞, ln x grows slower than any positive power of x, and any power of x grows slower than eˣ. When x goes to −∞, eˣ goes to 0.

**Hint 2.** The top and the bottom both go to ∞. Which part grows faster?

\[
x\to \infty:\quad 3x^{3}\to \infty,\quad \ln\left(x\right)\to \infty
\]

**Hint 3 (worked solution).**

Any positive power of x grows faster than ln x. The top grows faster, so the quotient goes to ∞.

\[
\lim_{x\to \infty} \frac{3x^{3}}{\ln\left(x\right)}=\infty
\]

#### L70. `lim.inf-exp.mix.exp_quotient`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{3+4\cdot 3^{x}}{3^{x}-1}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{3+4\cdot 3^{x}}{3^{x}-1}=4
\]

**Hint 1.** When x goes to ∞, ln x grows slower than any positive power of x, and any power of x grows slower than eˣ. When x goes to −∞, eˣ goes to 0.

**Hint 2.** The top and the bottom both go to ∞. In the top and in the bottom, 3ˣ grows fastest.

\[
x\to \infty:\quad 3+4\cdot 3^{x}\to \infty,\quad 3^{x}-1\to \infty
\]

**Hint 3 (worked solution).**

Divide the top and the bottom by 3ˣ, the part that grows fastest.

\[
\lim_{x\to \infty} \frac{3+4\cdot 3^{x}}{3^{x}-1}=\lim_{x\to \infty} \frac{\frac{3}{3^{x}}+4}{1-\frac{1}{3^{x}}}
\]

3ˣ goes to ∞. So each number over 3ˣ goes to 0.

\[
\lim_{x\to \infty} \frac{3+4\cdot 3^{x}}{3^{x}-1}=\frac{0+4}{1-0}=4
\]

#### L71. `lim.inf-exp.mix.minus`

**Find the limit.**

\[
\lim_{x\to -\infty} \frac{3\cdot 5^{x}-1}{1-7e^{x}}
\]

**Key.**

\[
\lim_{x\to -\infty} \frac{3\cdot 5^{x}-1}{1-7e^{x}}=-1
\]

**Hint 1.** When x goes to ∞, ln x grows slower than any positive power of x, and any power of x grows slower than eˣ. When x goes to −∞, eˣ goes to 0.

**Hint 2.** When x goes to −∞, 5ˣ and eˣ go to 0.

\[
x\to -\infty:\quad 5^{x}\to 0,\quad e^{x}\to 0
\]

**Hint 3 (worked solution).**

The bottom goes to 1, not to 0. So put 0 in the place of each exponential.

\[
\lim_{x\to -\infty} \frac{3\cdot 5^{x}-1}{1-7e^{x}}=\frac{0-1}{1-0}=-1
\]

#### L72. `lim.inf-exp.mix.two_bases`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{e^{x}+x}{5^{x}}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{e^{x}+x}{5^{x}}=0
\]

**Hint 1.** When x goes to ∞, ln x grows slower than any positive power of x, and any power of x grows slower than eˣ. When x goes to −∞, eˣ goes to 0.

**Hint 2.** The top and the bottom both go to ∞. The exponential with the greatest base grows fastest. Here it is 5ˣ.

\[
x\to \infty:\quad e^{x}+x\to \infty,\quad 5^{x}\to \infty
\]

**Hint 3 (worked solution).**

Put each part of the sum over 5ˣ.

\[
\frac{e^{x}+x}{5^{x}}=\frac{e^{x}}{5^{x}}+\frac{x}{5^{x}}
\]

5 is greater than e, so e/5 is less than 1. Its powers go to 0.

\[
\lim_{x\to \infty} \frac{e^{x}}{5^{x}}=\lim_{x\to \infty} \left(\frac{e}{5}\right)^{x}=0
\]

An exponential grows faster than any power of x. So the second part goes to 0 too.

\[
\lim_{x\to \infty} \frac{x}{5^{x}}=0
\]

So the sum goes to 0.

\[
\lim_{x\to \infty} \frac{e^{x}+x}{5^{x}}=0+0=0
\]

### lim.diff — The limit is a derivative

Level 6

#### L73. `lim.diff.basic.power`

**Find the limit.**

\[
\lim_{h\to 0} \frac{\left(9+h\right)^{2}-81}{h}
\]

**Key.**

\[
\lim_{h\to 0} \frac{\left(9+h\right)^{2}-81}{h}=18
\]

**Hint 1.** The fraction is a difference quotient: (f(a + h) − f(a))/h, or (f(x) − f(a))/(x − a). Its limit is f′(a). Find f and a.

**Hint 2.** Substituting gives 0 over 0. This is f′(9) for f(x) = x².

\[
a=9,\quad f(x)=x^{2}
\]

**Hint 3 (worked solution).**

This is f′(9) for f(x) = x².

\[
f'(9)=\lim_{h\to 0} \frac{f(9+h)-f(9)}{h}
\]

Check the top: f(9) is the number that is subtracted.

\[
f(9+h)=\left(9+h\right)^{2},\quad f(9)=9^{2}=81
\]

Differentiate f.

\[
f'(x)=2x
\]

Put 9 in the place of x.

\[
\lim_{h\to 0} \frac{\left(9+h\right)^{2}-81}{h}=f'(9)=2\cdot 9=18
\]

#### L74. `lim.diff.basic.exp`

**Find the limit.**

\[
\lim_{h\to 0} \frac{e^{4+h}-e^{4}}{h}
\]

**Key.**

\[
\lim_{h\to 0} \frac{e^{4+h}-e^{4}}{h}=e^{4}
\]

**Hint 1.** The fraction is a difference quotient: (f(a + h) − f(a))/h, or (f(x) − f(a))/(x − a). Its limit is f′(a). Find f and a.

**Hint 2.** Substituting gives 0 over 0. This is f′(4) for f(x) = eˣ.

\[
a=4,\quad f(x)=e^{x}
\]

**Hint 3 (worked solution).**

This is f′(4) for f(x) = eˣ.

\[
f'(4)=\lim_{h\to 0} \frac{f(4+h)-f(4)}{h}
\]

Check the top: f(4) is the number that is subtracted.

\[
f(4+h)=e^{4+h},\quad f(4)=e^{4}
\]

Differentiate f.

\[
f'(x)=e^{x}
\]

Put 4 in the place of x.

\[
\lim_{h\to 0} \frac{e^{4+h}-e^{4}}{h}=f'(4)=e^{4}
\]

#### L75. `lim.diff.basic.at_a`

**Find the limit.**

\[
\lim_{x\to \frac{5\pi}{6}} \frac{\sin\left(x\right)-\frac{1}{2}}{x-\frac{5\pi}{6}}
\]

**Key.**

\[
\lim_{x\to \frac{5\pi}{6}} \frac{\sin\left(x\right)-\frac{1}{2}}{x-\frac{5\pi}{6}}=-\frac{\sqrt{3}}{2}
\]

**Hint 1.** The fraction is a difference quotient: (f(a + h) − f(a))/h, or (f(x) − f(a))/(x − a). Its limit is f′(a). Find f and a.

**Hint 2.** Substituting gives 0 over 0. This is f′(5π/6) for f(x) = sin x.

\[
a=\frac{5\pi}{6},\quad f(x)=\sin\left(x\right)
\]

**Hint 3 (worked solution).**

This is f′(5π/6) for f(x) = sin x.

\[
f'\left(\frac{5\pi}{6}\right)=\lim_{x\to \frac{5\pi}{6}} \frac{f(x)-f\left(\frac{5\pi}{6}\right)}{x-\frac{5\pi}{6}}
\]

Check the top: f(5π/6) is the number that is subtracted.

\[
f\left(\frac{5\pi}{6}\right)=\sin\left(\frac{5\pi}{6}\right)=\frac{1}{2}
\]

Differentiate f.

\[
f'(x)=\cos\left(x\right)
\]

Put 5π/6 in the place of x.

\[
\lim_{x\to \frac{5\pi}{6}} \frac{\sin\left(x\right)-\frac{1}{2}}{x-\frac{5\pi}{6}}=f'\left(\frac{5\pi}{6}\right)=\cos\left(\frac{5\pi}{6}\right)=-\frac{\sqrt{3}}{2}
\]

#### L76. `lim.diff.mix.ln`

**Find the limit.**

\[
\lim_{h\to 0} \frac{4\ln\left(e+h\right)-4}{h}
\]

**Key.**

\[
\lim_{h\to 0} \frac{4\ln\left(e+h\right)-4}{h}=\frac{4}{e}
\]

**Hint 1.** The fraction is a difference quotient: (f(a + h) − f(a))/h, or (f(x) − f(a))/(x − a). Its limit is f′(a). Find f and a.

**Hint 2.** Substituting gives 0 over 0. This is f′(e) for f(x) = 4 ln x.

\[
a=e,\quad f(x)=4\ln\left(x\right)
\]

**Hint 3 (worked solution).**

This is f′(e) for f(x) = 4 ln x.

\[
f'(e)=\lim_{h\to 0} \frac{f(e+h)-f(e)}{h}
\]

Check the top: f(e) is the number that is subtracted.

\[
f(e+h)=4\ln\left(e+h\right),\quad f(e)=4\ln\left(e\right)=4
\]

Differentiate f.

\[
f'(x)=\frac{4}{x}
\]

Put e in the place of x.

\[
\lim_{h\to 0} \frac{4\ln\left(e+h\right)-4}{h}=f'(e)=\frac{4}{e}
\]

#### L77. `lim.diff.mix.tan`

**Find the limit.**

\[
\lim_{h\to 0} \frac{\tan\left(\frac{3\pi}{4}+h\right)+1}{h}
\]

**Key.**

\[
\lim_{h\to 0} \frac{\tan\left(\frac{3\pi}{4}+h\right)+1}{h}=2
\]

**Hint 1.** The fraction is a difference quotient: (f(a + h) − f(a))/h, or (f(x) − f(a))/(x − a). Its limit is f′(a). Find f and a.

**Hint 2.** Substituting gives 0 over 0. This is f′(3π/4) for f(x) = tan x.

\[
a=\frac{3\pi}{4},\quad f(x)=\tan\left(x\right)
\]

**Hint 3 (worked solution).**

This is f′(3π/4) for f(x) = tan x.

\[
f'\left(\frac{3\pi}{4}\right)=\lim_{h\to 0} \frac{f\left(\frac{3\pi}{4}+h\right)-f\left(\frac{3\pi}{4}\right)}{h}
\]

Check the top: f(3π/4) is the number that is subtracted. f(3π/4) is negative, so subtracting it gives a plus sign.

\[
f\left(\frac{3\pi}{4}+h\right)=\tan\left(\frac{3\pi}{4}+h\right),\quad f\left(\frac{3\pi}{4}\right)=\tan\left(\frac{3\pi}{4}\right)=-1
\]

Differentiate f.

\[
f'(x)=\left(\sec\left(x\right)\right)^{2}
\]

The secant is one over the cosine. Use the exact value of the cosine.

\[
\cos\left(\frac{3\pi}{4}\right)=-\frac{\sqrt{2}}{2},\quad \left(\sec\left(\frac{3\pi}{4}\right)\right)^{2}=2
\]

Put 3π/4 in the place of x.

\[
\lim_{h\to 0} \frac{\tan\left(\frac{3\pi}{4}+h\right)+1}{h}=f'\left(\frac{3\pi}{4}\right)=\left(\sec\left(\frac{3\pi}{4}\right)\right)^{2}=2
\]

#### L78. `lim.diff.mix.constant`

**Find the limit.**

\[
\lim_{h\to 0} \frac{4\left(2+h\right)^{2}-16}{h}
\]

**Key.**

\[
\lim_{h\to 0} \frac{4\left(2+h\right)^{2}-16}{h}=16
\]

**Hint 1.** Take the constant factor out first. The rest is a difference quotient, and its limit is f′(a).

**Hint 2.** Substituting gives 0 over 0. Take the constant factor 4 out first. The rest is f′(2) for f(x) = x².

\[
a=2,\quad f(x)=x^{2}
\]

**Hint 3 (worked solution).**

Take the constant factor 4 out first.

\[
\lim_{h\to 0} \frac{4\left(2+h\right)^{2}-16}{h}=4\cdot \lim_{h\to 0} \frac{\left(2+h\right)^{2}-4}{h}
\]

The rest is f′(2) for f(x) = x².

\[
f'(2)=\lim_{h\to 0} \frac{f(2+h)-f(2)}{h}
\]

Check the top: f(2) is the number that is subtracted.

\[
f(2+h)=\left(2+h\right)^{2},\quad f(2)=2^{2}=4
\]

Differentiate f.

\[
f'(x)=2x
\]

Put 2 in the place of x.

\[
\lim_{h\to 0} \frac{4\left(2+h\right)^{2}-16}{h}=4\cdot f'(2)=4\cdot 2\cdot 2=16
\]

### lim.lhop — L'Hôpital

Level 6

#### L79. `lim.lhop.basic.exp_sin`

**Find the limit.**

\[
\lim_{x\to 0} \frac{e^{8x}-1}{\sin\left(8x\right)}
\]

**Key.**

\[
\lim_{x\to 0} \frac{e^{8x}-1}{\sin\left(8x\right)}=1
\]

**Hint 1.** When substituting gives 0/0 or ∞/∞, L'Hôpital's rule applies. Differentiate the top and the bottom separately, then substitute again.

**Hint 2.** Substituting gives 0 over 0. No factor cancels.

\[
x\to 0:\quad e^{8x}-1\to 0,\quad \sin\left(8x\right)\to 0
\]

**Hint 3 (worked solution).**

Differentiate the top and the bottom separately.

\[
\lim_{x\to 0} \frac{e^{8x}-1}{\sin\left(8x\right)}=\lim_{x\to 0} \frac{8e^{8x}}{8\cos\left(8x\right)}
\]

Substitute again.

\[
\lim_{x\to 0} \frac{e^{8x}-1}{\sin\left(8x\right)}=\frac{8e^{8\cdot 0}}{8\cos\left(8\cdot 0\right)}=\frac{8}{8}=1
\]

#### L80. `lim.lhop.basic.ln`

**Find the limit.**

\[
\lim_{x\to 1} \frac{\ln\left(x\right)}{x^{2}-3x+2}
\]

**Key.**

\[
\lim_{x\to 1} \frac{\ln\left(x\right)}{x^{2}-3x+2}=-1
\]

**Hint 1.** When substituting gives 0/0 or ∞/∞, L'Hôpital's rule applies. Differentiate the top and the bottom separately, then substitute again.

**Hint 2.** Substituting gives 0 over 0. No factor cancels.

\[
x\to 1:\quad \ln\left(x\right)\to 0,\quad x^{2}-3x+2\to 0
\]

**Hint 3 (worked solution).**

Differentiate the top and the bottom separately.

\[
\lim_{x\to 1} \frac{\ln\left(x\right)}{x^{2}-3x+2}=\lim_{x\to 1} \frac{\frac{1}{x}}{2x-3}
\]

Substitute again.

\[
\lim_{x\to 1} \frac{\ln\left(x\right)}{x^{2}-3x+2}=\frac{\frac{1}{1}}{2\cdot 1-3}=\frac{1}{-1}=-1
\]

#### L81. `lim.lhop.mix.twice`

**Find the limit.**

\[
\lim_{x\to 0} \frac{e^{2x}-1-2x}{x^{2}}
\]

**Key.**

\[
\lim_{x\to 0} \frac{e^{2x}-1-2x}{x^{2}}=2
\]

**Hint 1.** When substituting gives 0/0 or ∞/∞, L'Hôpital's rule applies. Differentiate the top and the bottom separately, then substitute again.

**Hint 2.** Substituting gives 0 over 0. No factor cancels. Then check again what substituting gives.

\[
x\to 0:\quad e^{2x}-1-2x\to 0,\quad x^{2}\to 0
\]

**Hint 3 (worked solution).**

Differentiate the top and the bottom separately.

\[
\lim_{x\to 0} \frac{e^{2x}-1-2x}{x^{2}}=\lim_{x\to 0} \frac{2e^{2x}-2}{2x}
\]

Substituting gives 0 over 0 again. So use the rule a second time.

\[
x\to 0:\quad 2e^{2x}-2\to 0,\quad 2x\to 0
\]

Differentiate the top and the bottom again.

\[
\lim_{x\to 0} \frac{e^{2x}-1-2x}{x^{2}}=\lim_{x\to 0} \frac{4e^{2x}}{2}
\]

Substitute again.

\[
\lim_{x\to 0} \frac{e^{2x}-1-2x}{x^{2}}=\frac{4e^{2\cdot 0}}{2}=\frac{4}{2}=2
\]

#### L82. `lim.lhop.mix.cos_twice`

**Find the limit.**

\[
\lim_{x\to 0} \frac{2x^{2}}{1-\cos\left(4x\right)}
\]

**Key.**

\[
\lim_{x\to 0} \frac{2x^{2}}{1-\cos\left(4x\right)}=\frac{1}{4}
\]

**Hint 1.** When substituting gives 0/0 or ∞/∞, L'Hôpital's rule applies. Differentiate the top and the bottom separately, then substitute again.

**Hint 2.** Substituting gives 0 over 0. No factor cancels. Then check again what substituting gives.

\[
x\to 0:\quad 2x^{2}\to 0,\quad 1-\cos\left(4x\right)\to 0
\]

**Hint 3 (worked solution).**

Differentiate the top and the bottom separately.

\[
\lim_{x\to 0} \frac{2x^{2}}{1-\cos\left(4x\right)}=\lim_{x\to 0} \frac{4x}{4\sin\left(4x\right)}
\]

Substituting gives 0 over 0 again. So use the rule a second time.

\[
x\to 0:\quad 4x\to 0,\quad 4\sin\left(4x\right)\to 0
\]

Differentiate the top and the bottom again.

\[
\lim_{x\to 0} \frac{2x^{2}}{1-\cos\left(4x\right)}=\lim_{x\to 0} \frac{4}{16\cos\left(4x\right)}
\]

Substitute again.

\[
\lim_{x\to 0} \frac{2x^{2}}{1-\cos\left(4x\right)}=\frac{4}{16\cos\left(4\cdot 0\right)}=\frac{4}{16}=\frac{1}{4}
\]

#### L83. `lim.lhop.mix.infinity`

**Find the limit.**

\[
\lim_{x\to \infty} \frac{5\left(\ln\left(x\right)\right)^{2}}{x}
\]

**Key.**

\[
\lim_{x\to \infty} \frac{5\left(\ln\left(x\right)\right)^{2}}{x}=0
\]

**Hint 1.** When substituting gives 0/0 or ∞/∞, L'Hôpital's rule applies. Differentiate the top and the bottom separately, then substitute again.

**Hint 2.** The top and the bottom both go to ∞. Differentiate the top and the bottom separately. Then check again where they go.

\[
x\to \infty:\quad 5\left(\ln\left(x\right)\right)^{2}\to \infty,\quad x\to \infty
\]

**Hint 3 (worked solution).**

Differentiate the top and the bottom separately.

\[
\lim_{x\to \infty} \frac{5\left(\ln\left(x\right)\right)^{2}}{x}=\lim_{x\to \infty} 10\ln\left(x\right)\cdot \frac{1}{x}
\]

Simplify the fraction.

\[
\lim_{x\to \infty} \frac{5\left(\ln\left(x\right)\right)^{2}}{x}=\lim_{x\to \infty} \frac{10\ln\left(x\right)}{x}
\]

The top and the bottom both go to ∞ again. So use the rule a second time.

\[
x\to \infty:\quad 10\ln\left(x\right)\to \infty,\quad x\to \infty
\]

Differentiate the top and the bottom again.

\[
\lim_{x\to \infty} \frac{5\left(\ln\left(x\right)\right)^{2}}{x}=\lim_{x\to \infty} \frac{10}{x}
\]

Now the top is a number and the bottom goes to ∞, so the quotient goes to 0.

\[
\lim_{x\to \infty} \frac{5\left(\ln\left(x\right)\right)^{2}}{x}=0
\]

## Coverage and verification

Every question below was generated with a fixed seed and an explicit stable template key. The verification pass checked the catalog skill ID, role, level, template key, generator version, source/answer presence, and the answer tree recomputed from the production derivative rules. Inverse-function answers were additionally checked numerically as the reciprocal of the original derivative at the matching input.

| Skill ID | Level | Basic | Mixed | Verification |
| --- | ---: | ---: | ---: | --- |
| `constant` | 1 | 2 | 1 | verified |
| `power` | 1 | 2 | 2 | verified |
| `sum` | 1 | 1 | 2 | verified |
| `root` | 1 | 2 | 1 | verified |
| `exp` | 2 | 2 | 2 | verified |
| `log` | 2 | 2 | 2 | verified |
| `sin` | 2 | 2 | 2 | verified |
| `cos` | 2 | 2 | 2 | verified |
| `product` | 3 | 2 | 2 | verified |
| `quotient` | 3 | 2 | 3 | verified |
| `tan` | 3 | 2 | 2 | verified |
| `cot` | 3 | 2 | 2 | verified |
| `sec` | 3 | 2 | 2 | verified |
| `csc` | 3 | 2 | 2 | verified |
| `combine` | 3 | 4 | 3 | verified |
| `chain` | 4 | 2 | 2 | verified |
| `mixed` | 4 | 2 | 2 | verified |
| `implicit` | 5 | 2 | 2 | verified |
| `inverse` | 5 | 2 | 2 | verified |
| `asin` | 5 | 2 | 2 | verified |
| `acos` | 5 | 2 | 2 | verified |
| `atan` | 5 | 2 | 2 | verified |
| `higher` | 5 | 2 | 3 | verified |
| `nested` | 5 | 2 | 4 | verified |
| `abstract` | 5 | 2 | 3 | verified |
| `parametric` | 6 | 2 | 2 | verified |
| `vector` | 6 | 2 | 2 | verified |
| `polar` | 6 | 2 | 2 | verified |

## Examples

### constant — Constants

**题型说明（中文）:** 常数函数：常数没有变化，导数为零。

**English focus:** Differentiate a constant.

**Rule / definition:** The derivative of a constant is zero.

#### Basic

##### 1. `constant.basic.forms`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=e^{5}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=0
\]

**Production metadata.**

- Generator ID: `constant:0:skill-examples-2026-09-19:constant:constant.basic.forms`
- Seed: `skill-examples-2026-09-19:constant:constant.basic.forms`
- Template: 0 (basic)
- Template key: `constant.basic.forms`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 2. `constant.basic.rational`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5+\frac{2}{4}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=0
\]

**Production metadata.**

- Generator ID: `constant:1:skill-examples-2026-09-19:constant:constant.basic.rational`
- Seed: `skill-examples-2026-09-19:constant:constant.basic.rational`
- Template: 1 (basic)
- Template key: `constant.basic.rational`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 3. `constant.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5+5x^{4}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\cdot 4x^{3}
\]

**Production metadata.**

- Generator ID: `constant:2:skill-examples-2026-09-19:constant:constant.mix.power_sum`
- Seed: `skill-examples-2026-09-19:constant:constant.mix.power_sum`
- Template: 2 (mix)
- Template key: `constant.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### power — Power rule

**题型说明（中文）:** 幂函数：把指数乘到前面，再把指数减一。

**English focus:** Apply the power rule.

**Rule / definition:** Multiply by the exponent, then subtract one from the exponent.

#### Basic

##### 4. `power.basic.positive`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2x^{6}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\cdot 6x^{5}
\]

**Production metadata.**

- Generator ID: `power:0:skill-examples-2026-09-19:power:power.basic.positive`
- Seed: `skill-examples-2026-09-19:power:power.basic.positive`
- Template: 0 (basic)
- Template key: `power.basic.positive`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 5. `power.basic.negative`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3x^{-2}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\cdot -2x^{-3}
\]

**Production metadata.**

- Generator ID: `power:1:skill-examples-2026-09-19:power:power.basic.negative`
- Seed: `skill-examples-2026-09-19:power:power.basic.negative`
- Template: 1 (basic)
- Template key: `power.basic.negative`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 6. `power.mix.polynomial_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3x^{5}+4x^{2}+2
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\cdot 5x^{4}+4\cdot 2x
\]

**Production metadata.**

- Generator ID: `power:2:skill-examples-2026-09-19:power:power.mix.polynomial_sum`
- Seed: `skill-examples-2026-09-19:power:power.mix.polynomial_sum`
- Template: 2 (mix)
- Template key: `power.mix.polynomial_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 7. `power.mix.negative_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4x^{-3}+x
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\cdot -3x^{-4}+1
\]

**Production metadata.**

- Generator ID: `power:3:skill-examples-2026-09-19:power:power.mix.negative_sum`
- Seed: `skill-examples-2026-09-19:power:power.mix.negative_sum`
- Template: 3 (mix)
- Template key: `power.mix.negative_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### sum — Sums & constant multiples

**题型说明（中文）:** 和与常数倍：逐项求导，保留每一项的常数系数。

**English focus:** Differentiate a sum and constant multiples term by term.

**Rule / definition:** Differentiate each term separately and keep constant coefficients.

#### Basic

##### 8. `sum.basic.polynomial_linear`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4x^{2}+5x+3
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\cdot 2x+5
\]

**Production metadata.**

- Generator ID: `sum:0:skill-examples-2026-09-19:sum:sum.basic.polynomial_linear`
- Seed: `skill-examples-2026-09-19:sum:sum.basic.polynomial_linear`
- Template: 0 (basic)
- Template key: `sum.basic.polynomial_linear`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 9. `sum.mix.constant_term`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2x^{5}+3x+\sqrt{4}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\cdot 5x^{4}+3
\]

**Production metadata.**

- Generator ID: `sum:1:skill-examples-2026-09-19:sum:sum.mix.constant_term`
- Seed: `skill-examples-2026-09-19:sum:sum.mix.constant_term`
- Template: 1 (mix)
- Template key: `sum.mix.constant_term`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 10. `sum.mix.negative_power`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2x^{6}-2x^{-2}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\cdot 6x^{5}-2\cdot -2x^{-3}
\]

**Production metadata.**

- Generator ID: `sum:2:skill-examples-2026-09-19:sum:sum.mix.negative_power`
- Seed: `skill-examples-2026-09-19:sum:sum.mix.negative_power`
- Template: 2 (mix)
- Template key: `sum.mix.negative_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### root — Roots & fractional powers

**题型说明（中文）:** 根式与分数幂：先改写为分数指数，再使用幂法则。

**English focus:** Rewrite a root as a fractional power and differentiate.

**Rule / definition:** Rewrite a root as a fractional power, then apply the power rule.

#### Basic

##### 11. `root.basic.square_root`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\sqrt{x}
\]

**Definition / validity conditions.** For the square-root template, use x > 0 for the derivative (the function itself is real for x ≥ 0).

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\cdot \frac{1}{2}\cdot x^{\frac{-1}{2}}
\]

**Production metadata.**

- Generator ID: `root:0:skill-examples-2026-09-19:root:root.basic.square_root`
- Seed: `skill-examples-2026-09-19:root:root.basic.square_root`
- Template: 0 (basic)
- Template key: `root.basic.square_root`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 12. `root.basic.fractional_power`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3x^{\frac{2}{3}}
\]

**Definition / validity conditions.** For the odd-root template (an odd-denominator rational exponent, e.g. cube or fifth root), the real function is defined for every x, but its derivative is undefined at x = 0. Thus x ≠ 0.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\cdot \frac{2}{3}\cdot x^{\frac{-1}{3}}
\]

**Production metadata.**

- Generator ID: `root:1:skill-examples-2026-09-19:root:root.basic.fractional_power`
- Seed: `skill-examples-2026-09-19:root:root.basic.fractional_power`
- Template: 1 (basic)
- Template key: `root.basic.fractional_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-5, -0.1], [0.1, 5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 13. `root.mix.square_root_power`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3\sqrt{x}+4x^{4}
\]

**Definition / validity conditions.** For the square-root template, use x > 0 for the derivative (the function itself is real for x ≥ 0).

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\cdot \frac{1}{2\sqrt{x}}+4\cdot 4x^{3}
\]

**Production metadata.**

- Generator ID: `root:2:skill-examples-2026-09-19:root:root.mix.square_root_power`
- Seed: `skill-examples-2026-09-19:root:root.mix.square_root_power`
- Template: 2 (mix)
- Template key: `root.mix.square_root_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### exp — Exponential functions

**题型说明（中文）:** 指数函数：外层指数函数乘以内层导数；其他底数还要乘以 ln(底数)。

**English focus:** Differentiate an exponential function, including its inner derivative.

**Rule / definition:** For e to a function, multiply by the inner derivative; for another base, also multiply by its natural logarithm.

#### Basic

##### 14. `exp.basic.natural`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=-5e^{x}
\]

**Definition / validity conditions.** The displayed exponential is real and differentiable for every real x. Angles, when present, are measured in radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-5e^{x}
\]

**Production metadata.**

- Generator ID: `exp:0:skill-examples-2026-09-19:exp:exp.basic.natural`
- Seed: `skill-examples-2026-09-19:exp:exp.basic.natural`
- Template: 0 (basic)
- Template key: `exp.basic.natural`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 15. `exp.basic.base`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4\cdot 3^{x}
\]

**Definition / validity conditions.** The displayed exponential is real and differentiable for every real x. Angles, when present, are measured in radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\cdot 3^{x}\cdot \ln\left(3\right)
\]

**Production metadata.**

- Generator ID: `exp:1:skill-examples-2026-09-19:exp:exp.basic.base`
- Seed: `skill-examples-2026-09-19:exp:exp.basic.base`
- Template: 1 (basic)
- Template key: `exp.basic.base`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 16. `exp.mix.polynomial`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=6e^{x}+3x^{2}
\]

**Definition / validity conditions.** The displayed exponential is real and differentiable for every real x. Angles, when present, are measured in radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=6e^{x}+3\cdot 2x
\]

**Production metadata.**

- Generator ID: `exp:2:skill-examples-2026-09-19:exp:exp.mix.polynomial`
- Seed: `skill-examples-2026-09-19:exp:exp.mix.polynomial`
- Template: 2 (mix)
- Template key: `exp.mix.polynomial`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 17. `exp.mix.two_bases`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=8e^{x}+2\cdot 5^{x}
\]

**Definition / validity conditions.** The displayed exponential is real and differentiable for every real x. Angles, when present, are measured in radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=8e^{x}+2\cdot 5^{x}\cdot \ln\left(5\right)
\]

**Production metadata.**

- Generator ID: `exp:3:skill-examples-2026-09-19:exp:exp.mix.two_bases`
- Seed: `skill-examples-2026-09-19:exp:exp.mix.two_bases`
- Template: 3 (mix)
- Template key: `exp.mix.two_bases`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### log — Logarithmic functions

**题型说明（中文）:** 对数函数：ln(u) 的导数为 u′/u；换底后分母出现 ln(底数)。

**English focus:** Differentiate a logarithmic function on its real domain.

**Rule / definition:** The derivative of ln(u) is u′/u; a different base adds a logarithm in the denominator.

#### Basic

##### 18. `log.basic.natural`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=-2\ln\left(x\right)
\]

**Definition / validity conditions.** The logarithm requires a positive argument; here the displayed argument must be > 0. The base is valid because it is positive and not 1.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-2\cdot \frac{1}{x}
\]

**Production metadata.**

- Generator ID: `log:0:skill-examples-2026-09-19:log:log.basic.natural`
- Seed: `skill-examples-2026-09-19:log:log.basic.natural`
- Template: 0 (basic)
- Template key: `log.basic.natural`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 19. `log.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{-3\ln\left(x\right)}{\ln\left(3\right)}
\]

**Definition / validity conditions.** The logarithm requires a positive argument; here the displayed argument must be > 0. The base is valid because it is positive and not 1.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{-3\cdot \frac{1}{x}\cdot \ln\left(3\right)}{\left(\ln\left(3\right)\right)^{2}}
\]

**Production metadata.**

- Generator ID: `log:1:skill-examples-2026-09-19:log:log.basic.scaled`
- Seed: `skill-examples-2026-09-19:log:log.basic.scaled`
- Template: 1 (basic)
- Template key: `log.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 20. `log.mix.polynomial`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=7\ln\left(x\right)+2x^{5}
\]

**Definition / validity conditions.** The logarithm requires a positive argument; here the displayed argument must be > 0. The base is valid because it is positive and not 1.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=7\cdot \frac{1}{x}+2\cdot 5x^{4}
\]

**Production metadata.**

- Generator ID: `log:2:skill-examples-2026-09-19:log:log.mix.polynomial`
- Seed: `skill-examples-2026-09-19:log:log.mix.polynomial`
- Template: 2 (mix)
- Template key: `log.mix.polynomial`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 21. `log.mix.exponential`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=9\ln\left(x\right)-3e^{x}
\]

**Definition / validity conditions.** The logarithm requires a positive argument; here the displayed argument must be > 0. The base is valid because it is positive and not 1.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=9\cdot \frac{1}{x}-3e^{x}
\]

**Production metadata.**

- Generator ID: `log:3:skill-examples-2026-09-19:log:log.mix.exponential`
- Seed: `skill-examples-2026-09-19:log:log.mix.exponential`
- Template: 3 (mix)
- Template key: `log.mix.exponential`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### sin — Sine

**题型说明（中文）:** 正弦函数：使用 sin(u) 的基本导数，并乘以内层导数。

**English focus:** Differentiate a sine function, including its inner derivative.

**Rule / definition:** Use the basic trigonometric derivative and include any inner derivative.

#### Basic

##### 22. `sin.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4\sin\left(x\right)
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\cos\left(x\right)
\]

**Production metadata.**

- Generator ID: `sin:0:skill-examples-2026-09-19:sin:sin.basic.scaled`
- Seed: `skill-examples-2026-09-19:sin:sin.basic.scaled`
- Template: 0 (basic)
- Template key: `sin.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 23. `sin.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4+5\sin\left(x\right)
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\cos\left(x\right)
\]

**Production metadata.**

- Generator ID: `sin:1:skill-examples-2026-09-19:sin:sin.basic.with_constant`
- Seed: `skill-examples-2026-09-19:sin:sin.basic.with_constant`
- Template: 1 (basic)
- Template key: `sin.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 24. `sin.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\sin\left(x\right)+6x^{2}
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\cos\left(x\right)+6\cdot 2x
\]

**Production metadata.**

- Generator ID: `sin:2:skill-examples-2026-09-19:sin:sin.mix.power_sum`
- Seed: `skill-examples-2026-09-19:sin:sin.mix.power_sum`
- Template: 2 (mix)
- Template key: `sin.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 25. `sin.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\sin\left(x\right)+3e^{x}
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\cos\left(x\right)+3e^{x}
\]

**Production metadata.**

- Generator ID: `sin:3:skill-examples-2026-09-19:sin:sin.mix.function_sum`
- Seed: `skill-examples-2026-09-19:sin:sin.mix.function_sum`
- Template: 3 (mix)
- Template key: `sin.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### cos — Cosine

**题型说明（中文）:** 余弦函数：使用 −sin(u) 的基本导数，并乘以内层导数。

**English focus:** Differentiate a cosine function, including its inner derivative.

**Rule / definition:** Use the basic trigonometric derivative and include any inner derivative.

#### Basic

##### 26. `cos.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2\cos\left(x\right)
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\left(-\sin\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `cos:0:skill-examples-2026-09-19:cos:cos.basic.scaled`
- Seed: `skill-examples-2026-09-19:cos:cos.basic.scaled`
- Template: 0 (basic)
- Template key: `cos.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 27. `cos.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5-3\cos\left(x\right)
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-3\left(-\sin\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `cos:1:skill-examples-2026-09-19:cos:cos.basic.with_constant`
- Seed: `skill-examples-2026-09-19:cos:cos.basic.with_constant`
- Template: 1 (basic)
- Template key: `cos.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 28. `cos.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=8\cos\left(x\right)+5x^{5}
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=8\left(-\sin\left(x\right)\right)+5\cdot 5x^{4}
\]

**Production metadata.**

- Generator ID: `cos:2:skill-examples-2026-09-19:cos:cos.mix.power_sum`
- Seed: `skill-examples-2026-09-19:cos:cos.mix.power_sum`
- Template: 2 (mix)
- Template key: `cos.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 29. `cos.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4\cos\left(x\right)+5e^{x}
\]

**Definition / validity conditions.** Sine and cosine are real and differentiable for every real input; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\left(-\sin\left(x\right)\right)+5e^{x}
\]

**Production metadata.**

- Generator ID: `cos:3:skill-examples-2026-09-19:cos:cos.mix.function_sum`
- Seed: `skill-examples-2026-09-19:cos:cos.mix.function_sum`
- Template: 3 (mix)
- Template key: `cos.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### product — Product rule

**题型说明（中文）:** 乘积法则：第一因子的导数乘第二因子，加第一因子乘第二因子的导数。

**English focus:** Apply the product rule.

**Rule / definition:** Differentiate the first factor times the second, plus the first times the derivative of the second.

#### Basic

##### 30. `product.basic.power_function`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=x^{6}\cdot \cos\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=6x^{5}\cdot \cos\left(x\right)+x^{6}\cdot \left(-\sin\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `product:0:skill-examples-2026-09-19:product:product.basic.power_function`
- Seed: `skill-examples-2026-09-19:product:product.basic.power_function`
- Template: 0 (basic)
- Template key: `product.basic.power_function`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 31. `product.basic.function_pair`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3\cos\left(x\right)\cdot \sin\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\left(-\sin\left(x\right)\right)\cdot \sin\left(x\right)+3\cos\left(x\right)\cdot \cos\left(x\right)
\]

**Production metadata.**

- Generator ID: `product:1:skill-examples-2026-09-19:product:product.basic.function_pair`
- Seed: `skill-examples-2026-09-19:product:product.basic.function_pair`
- Template: 1 (basic)
- Template key: `product.basic.function_pair`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 32. `product.mix.quadratic_function`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\left(x^{2}+2\right)\cdot \sin\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2x\cdot \sin\left(x\right)+\left(x^{2}+2\right)\cdot \cos\left(x\right)
\]

**Production metadata.**

- Generator ID: `product:2:skill-examples-2026-09-19:product:product.mix.quadratic_function`
- Seed: `skill-examples-2026-09-19:product:product.mix.quadratic_function`
- Template: 2 (mix)
- Template key: `product.mix.quadratic_function`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 33. `product.mix.tangent_secant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2x^{2}\cdot \sec\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\cdot 2x\cdot \sec\left(x\right)+2x^{2}\cdot \sec\left(x\right)\cdot \tan\left(x\right)
\]

**Production metadata.**

- Generator ID: `product:3:skill-examples-2026-09-19:product:product.mix.tangent_secant`
- Seed: `skill-examples-2026-09-19:product:product.mix.tangent_secant`
- Template: 3 (mix)
- Template key: `product.mix.tangent_secant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### quotient — Quotient rule

**题型说明（中文）:** 商法则：分子为 u′v−uv′，分母为 v²，保持顺序。

**English focus:** Apply the quotient rule.

**Rule / definition:** Use (u′v − uv′)/v². Keep the order in the numerator.

#### Basic

##### 34. `quotient.basic.polynomial_linear`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{x^{2}+4}{x+4}
\]

**Definition / validity conditions.** The denominator of the displayed quotient must be nonzero; the derivative is valid wherever both numerator and denominator are differentiable.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{2x\cdot \left(x+4\right)-\left(x^{2}+4\right)}{\left(x+4\right)^{2}}
\]

**Production metadata.**

- Generator ID: `quotient:0:skill-examples-2026-09-19:quotient:quotient.basic.polynomial_linear`
- Seed: `skill-examples-2026-09-19:quotient:quotient.basic.polynomial_linear`
- Template: 0 (basic)
- Template key: `quotient.basic.polynomial_linear`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 35. `quotient.basic.reciprocal_power`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{1}{x^{5}+5}
\]

**Definition / validity conditions.** The denominator of the displayed quotient must be nonzero; the derivative is valid wherever both numerator and denominator are differentiable.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{-5x^{4}}{\left(x^{5}+5\right)^{2}}
\]

**Production metadata.**

- Generator ID: `quotient:1:skill-examples-2026-09-19:quotient:quotient.basic.reciprocal_power`
- Seed: `skill-examples-2026-09-19:quotient:quotient.basic.reciprocal_power`
- Template: 1 (basic)
- Template key: `quotient.basic.reciprocal_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 36. `quotient.mix.function_quadratic`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{\cos\left(x\right)}{x^{2}+7}
\]

**Definition / validity conditions.** The denominator of the displayed quotient must be nonzero; the derivative is valid wherever both numerator and denominator are differentiable.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{\left(-\sin\left(x\right)\right)\cdot \left(x^{2}+7\right)-\cos\left(x\right)\cdot 2x}{\left(x^{2}+7\right)^{2}}
\]

**Production metadata.**

- Generator ID: `quotient:2:skill-examples-2026-09-19:quotient:quotient.mix.function_quadratic`
- Seed: `skill-examples-2026-09-19:quotient:quotient.mix.function_quadratic`
- Template: 2 (mix)
- Template key: `quotient.mix.function_quadratic`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 37. `quotient.mix.product_linear`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{x^{3}\cdot \cos\left(x\right)}{x+5}
\]

**Definition / validity conditions.** The denominator of the displayed quotient must be nonzero; the derivative is valid wherever both numerator and denominator are differentiable.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{\left(3x^{2}\cdot \cos\left(x\right)+x^{3}\cdot \left(-\sin\left(x\right)\right)\right)\cdot \left(x+5\right)-x^{3}\cdot \cos\left(x\right)}{\left(x+5\right)^{2}}
\]

**Production metadata.**

- Generator ID: `quotient:3:skill-examples-2026-09-19:quotient:quotient.mix.product_linear`
- Seed: `skill-examples-2026-09-19:quotient:quotient.mix.product_linear`
- Template: 3 (mix)
- Template key: `quotient.mix.product_linear`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 38. `quotient.mix.function_power`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{e^{x}}{x^{3}}
\]

**Definition / validity conditions.** The denominator of the displayed quotient must be nonzero; the derivative is valid wherever both numerator and denominator are differentiable.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{x\cdot e^{x}-3e^{x}}{x^{4}}
\]

**Production metadata.**

- Generator ID: `quotient:4:skill-examples-2026-09-19:quotient:quotient.mix.function_power`
- Seed: `skill-examples-2026-09-19:quotient:quotient.mix.function_power`
- Template: 4 (mix)
- Template key: `quotient.mix.function_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### tan — Tangent

**题型说明（中文）:** 正切函数：使用 sec²(u) 的基本导数，并乘以内层导数。

**English focus:** Differentiate a tangent function, including its inner derivative.

**Rule / definition:** Use the basic trigonometric derivative and include any inner derivative.

#### Basic

##### 39. `tan.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=-4\tan\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-4\left(\sec\left(x\right)\right)^{2}
\]

**Production metadata.**

- Generator ID: `tan:0:skill-examples-2026-09-19:tan:tan.basic.scaled`
- Seed: `skill-examples-2026-09-19:tan:tan.basic.scaled`
- Template: 0 (basic)
- Template key: `tan.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 40. `tan.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=1-3\tan\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-3\left(\sec\left(x\right)\right)^{2}
\]

**Production metadata.**

- Generator ID: `tan:1:skill-examples-2026-09-19:tan:tan.basic.with_constant`
- Seed: `skill-examples-2026-09-19:tan:tan.basic.with_constant`
- Template: 1 (basic)
- Template key: `tan.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 41. `tan.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\tan\left(x\right)+9x^{3}
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\left(\sec\left(x\right)\right)^{2}+9\cdot 3x^{2}
\]

**Production metadata.**

- Generator ID: `tan:2:skill-examples-2026-09-19:tan:tan.mix.power_sum`
- Seed: `skill-examples-2026-09-19:tan:tan.mix.power_sum`
- Template: 2 (mix)
- Template key: `tan.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 42. `tan.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=7\tan\left(x\right)+e^{x}
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=7\left(\sec\left(x\right)\right)^{2}+e^{x}
\]

**Production metadata.**

- Generator ID: `tan:3:skill-examples-2026-09-19:tan:tan.mix.function_sum`
- Seed: `skill-examples-2026-09-19:tan:tan.mix.function_sum`
- Template: 3 (mix)
- Template key: `tan.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### cot — Cotangent

**题型说明（中文）:** 余切函数：使用 −csc²(u) 的基本导数，并乘以内层导数。

**English focus:** Differentiate a cotangent function, including its inner derivative.

**Rule / definition:** Use the basic trigonometric derivative and include any inner derivative.

#### Basic

##### 43. `cot.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2\cot\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\left(-\left(\csc\left(x\right)\right)^{2}\right)
\]

**Production metadata.**

- Generator ID: `cot:0:skill-examples-2026-09-19:cot:cot.basic.scaled`
- Seed: `skill-examples-2026-09-19:cot:cot.basic.scaled`
- Template: 0 (basic)
- Template key: `cot.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 44. `cot.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3-2\cot\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-2\left(-\left(\csc\left(x\right)\right)^{2}\right)
\]

**Production metadata.**

- Generator ID: `cot:1:skill-examples-2026-09-19:cot:cot.basic.with_constant`
- Seed: `skill-examples-2026-09-19:cot:cot.basic.with_constant`
- Template: 1 (basic)
- Template key: `cot.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 45. `cot.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\cot\left(x\right)+5x^{3}
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\left(-\left(\csc\left(x\right)\right)^{2}\right)+5\cdot 3x^{2}
\]

**Production metadata.**

- Generator ID: `cot:2:skill-examples-2026-09-19:cot:cot.mix.power_sum`
- Seed: `skill-examples-2026-09-19:cot:cot.mix.power_sum`
- Template: 2 (mix)
- Template key: `cot.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 46. `cot.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3\cot\left(x\right)+3e^{x}
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\left(-\left(\csc\left(x\right)\right)^{2}\right)+3e^{x}
\]

**Production metadata.**

- Generator ID: `cot:3:skill-examples-2026-09-19:cot:cot.mix.function_sum`
- Seed: `skill-examples-2026-09-19:cot:cot.mix.function_sum`
- Template: 3 (mix)
- Template key: `cot.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### sec — Secant

**题型说明（中文）:** 正割函数：使用 sec(u)tan(u) 的基本导数，并乘以内层导数。

**English focus:** Differentiate a secant function, including its inner derivative.

**Rule / definition:** Use the basic trigonometric derivative and include any inner derivative.

#### Basic

##### 47. `sec.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\sec\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\sec\left(x\right)\cdot \tan\left(x\right)
\]

**Production metadata.**

- Generator ID: `sec:0:skill-examples-2026-09-19:sec:sec.basic.scaled`
- Seed: `skill-examples-2026-09-19:sec:sec.basic.scaled`
- Template: 0 (basic)
- Template key: `sec.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 48. `sec.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=1+2\sec\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\sec\left(x\right)\cdot \tan\left(x\right)
\]

**Production metadata.**

- Generator ID: `sec:1:skill-examples-2026-09-19:sec:sec.basic.with_constant`
- Seed: `skill-examples-2026-09-19:sec:sec.basic.with_constant`
- Template: 1 (basic)
- Template key: `sec.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 49. `sec.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3\sec\left(x\right)+8x^{6}
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\sec\left(x\right)\cdot \tan\left(x\right)+8\cdot 6x^{5}
\]

**Production metadata.**

- Generator ID: `sec:2:skill-examples-2026-09-19:sec:sec.mix.power_sum`
- Seed: `skill-examples-2026-09-19:sec:sec.mix.power_sum`
- Template: 2 (mix)
- Template key: `sec.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 50. `sec.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=8\sec\left(x\right)+8e^{x}
\]

**Definition / validity conditions.** The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=8\sec\left(x\right)\cdot \tan\left(x\right)+8e^{x}
\]

**Production metadata.**

- Generator ID: `sec:3:skill-examples-2026-09-19:sec:sec.mix.function_sum`
- Seed: `skill-examples-2026-09-19:sec:sec.mix.function_sum`
- Template: 3 (mix)
- Template key: `sec.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### csc — Cosecant

**题型说明（中文）:** 余割函数：使用 −csc(u)cot(u) 的基本导数，并乘以内层导数。

**English focus:** Differentiate a cosecant function, including its inner derivative.

**Rule / definition:** Use the basic trigonometric derivative and include any inner derivative.

#### Basic

##### 51. `csc.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3\csc\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\left(-\csc\left(x\right)\cdot \cot\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `csc:0:skill-examples-2026-09-19:csc:csc.basic.scaled`
- Seed: `skill-examples-2026-09-19:csc:csc.basic.scaled`
- Template: 0 (basic)
- Template key: `csc.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 52. `csc.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2-4\csc\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-4\left(-\csc\left(x\right)\cdot \cot\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `csc:1:skill-examples-2026-09-19:csc:csc.basic.with_constant`
- Seed: `skill-examples-2026-09-19:csc:csc.basic.with_constant`
- Template: 1 (basic)
- Template key: `csc.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 53. `csc.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2\csc\left(x\right)+5x^{5}
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\left(-\csc\left(x\right)\cdot \cot\left(x\right)\right)+5\cdot 5x^{4}
\]

**Production metadata.**

- Generator ID: `csc:2:skill-examples-2026-09-19:csc:csc.mix.power_sum`
- Seed: `skill-examples-2026-09-19:csc:csc.mix.power_sum`
- Template: 2 (mix)
- Template key: `csc.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 54. `csc.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\csc\left(x\right)+9\cos\left(x\right)
\]

**Definition / validity conditions.** The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\csc\left(x\right)\cdot \cot\left(x\right)+9\left(-\sin\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `csc:3:skill-examples-2026-09-19:csc:csc.mix.function_sum`
- Seed: `skill-examples-2026-09-19:csc:csc.mix.function_sum`
- Template: 3 (mix)
- Template key: `csc.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### combine — Combinations I

**题型说明（中文）:** 组合 I：两条法则组合，不含链式法则；先找最外层运算，再对各部分用和、积、商法则。

**English focus:** Combine the sum, product and quotient rules without the chain rule.

**Rule / definition:** Find the outermost operation first, then use the sum, product and quotient rules on its parts.

#### Basic

##### 55. `combine.basic.product_quotient`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{x^{2}\cdot e^{x}}{x^{2}+2}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{\left(2x\cdot e^{x}+x^{2}\cdot e^{x}\right)\cdot \left(x^{2}+2\right)-x^{2}\cdot e^{x}\cdot 2x}{\left(x^{2}+2\right)^{2}}
\]

**Production metadata.**

- Generator ID: `combine:0:skill-examples-2026-09-19:combine:combine.basic.product_quotient`
- Seed: `skill-examples-2026-09-19:combine:combine.basic.product_quotient`
- Template: 0 (basic)
- Template key: `combine.basic.product_quotient`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 56. `combine.basic.sum_of_rules`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4x^{2}\cdot \cos\left(x\right)+\frac{\ln\left(x\right)}{x^{5}}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\cdot 2x\cdot \cos\left(x\right)+4x^{2}\cdot \left(-\sin\left(x\right)\right)+\frac{\frac{1}{x}\cdot x^{5}-\ln\left(x\right)\cdot 5x^{4}}{\left(x^{5}\right)^{2}}
\]

**Production metadata.**

- Generator ID: `combine:1:skill-examples-2026-09-19:combine:combine.basic.sum_of_rules`
- Seed: `skill-examples-2026-09-19:combine:combine.basic.sum_of_rules`
- Template: 1 (basic)
- Template key: `combine.basic.sum_of_rules`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 57. `combine.basic.product_plus_fraction`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4x\cdot \ln\left(x\right)+\frac{x}{x+1}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4\ln\left(x\right)+4+\frac{1}{\left(x+1\right)^{2}}
\]

**Production metadata.**

- Generator ID: `combine:2:skill-examples-2026-09-19:combine:combine.basic.product_plus_fraction`
- Seed: `skill-examples-2026-09-19:combine:combine.basic.product_plus_fraction`
- Template: 2 (basic)
- Template key: `combine.basic.product_plus_fraction`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 58. `combine.basic.product_plus_quotient`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=x\cdot \sin\left(x\right)+\frac{\ln\left(x\right)}{x}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\sin\left(x\right)+x\cdot \cos\left(x\right)+\frac{1-\ln\left(x\right)}{x^{2}}
\]

**Production metadata.**

- Generator ID: `combine:3:skill-examples-2026-09-19:combine:combine.basic.product_plus_quotient`
- Seed: `skill-examples-2026-09-19:combine:combine.basic.product_plus_quotient`
- Template: 3 (basic)
- Template key: `combine.basic.product_plus_quotient`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 59. `combine.mix.trig_product`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=x^{4}\cdot \sec\left(x\right)+\frac{3}{x^{2}+3}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=4x^{3}\cdot \sec\left(x\right)+x^{4}\cdot \sec\left(x\right)\cdot \tan\left(x\right)+\frac{-3\cdot 2x}{\left(x^{2}+3\right)^{2}}
\]

**Production metadata.**

- Generator ID: `combine:4:skill-examples-2026-09-19:combine:combine.mix.trig_product`
- Seed: `skill-examples-2026-09-19:combine:combine.mix.trig_product`
- Template: 4 (mix)
- Template key: `combine.mix.trig_product`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 60. `combine.mix.trig_quotient`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{\csc\left(x\right)}{x^{2}+3}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{\left(-\csc\left(x\right)\cdot \cot\left(x\right)\right)\cdot \left(x^{2}+3\right)-\csc\left(x\right)\cdot 2x}{\left(x^{2}+3\right)^{2}}
\]

**Production metadata.**

- Generator ID: `combine:5:skill-examples-2026-09-19:combine:combine.mix.trig_quotient:1`
- Seed: `skill-examples-2026-09-19:combine:combine.mix.trig_quotient:1`
- Template: 5 (mix)
- Template key: `combine.mix.trig_quotient`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 61. `combine.mix.trig_plus_fraction`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2x\cdot \csc\left(x\right)+\frac{x}{x+1}
\]

**Definition / validity conditions.** Use radians. Give an expression valid wherever the derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\csc\left(x\right)-2x\cdot \csc\left(x\right)\cdot \cot\left(x\right)+\frac{1}{\left(x+1\right)^{2}}
\]

**Production metadata.**

- Generator ID: `combine:6:skill-examples-2026-09-19:combine:combine.mix.trig_plus_fraction`
- Seed: `skill-examples-2026-09-19:combine:combine.mix.trig_plus_fraction`
- Template: 6 (mix)
- Template key: `combine.mix.trig_plus_fraction`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### chain — Chain rule

**题型说明（中文）:** 链式法则：先求外层函数在内层处的导数，再乘以内层导数。

**English focus:** Apply a single chain rule.

**Rule / definition:** Differentiate the outer function at the inner function, then multiply by the inner derivative.

#### Basic

##### 62. `chain.basic.power_linear`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\left(5x+2\right)^{2}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\left(5x+2\right)\cdot 5
\]

**Production metadata.**

- Generator ID: `chain:0:skill-examples-2026-09-19:chain:chain.basic.power_linear`
- Seed: `skill-examples-2026-09-19:chain:chain.basic.power_linear`
- Template: 0 (basic)
- Template key: `chain.basic.power_linear`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 63. `chain.basic.function_linear`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\sin\left(2x+1\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\cos\left(2x+1\right)\cdot 2
\]

**Production metadata.**

- Generator ID: `chain:1:skill-examples-2026-09-19:chain:chain.basic.function_linear`
- Seed: `skill-examples-2026-09-19:chain:chain.basic.function_linear`
- Template: 1 (basic)
- Template key: `chain.basic.function_linear`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 64. `chain.mix.function_power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\cos\left(x^{3}+5\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\sin\left(x^{3}+5\right)\cdot 3x^{2}
\]

**Production metadata.**

- Generator ID: `chain:2:skill-examples-2026-09-19:chain:chain.mix.function_power_sum`
- Seed: `skill-examples-2026-09-19:chain:chain.mix.function_power_sum`
- Template: 2 (mix)
- Template key: `chain.mix.function_power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 65. `chain.mix.square_root_quadratic`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\sqrt{5x^{2}+4}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{5\cdot 2x}{2\sqrt{5x^{2}+4}}
\]

**Production metadata.**

- Generator ID: `chain:3:skill-examples-2026-09-19:chain:chain.mix.square_root_quadratic`
- Seed: `skill-examples-2026-09-19:chain:chain.mix.square_root_quadratic`
- Template: 3 (mix)
- Template key: `chain.mix.square_root_quadratic`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### mixed — Combinations II

**题型说明（中文）:** 组合 II：链式法则加一条其他法则，内层简单；外层用积或和法则，复合部分乘以内层导数。

**English focus:** Combine the chain rule with one other rule.

**Rule / definition:** Use the product or sum rule outside and the chain rule inside: multiply each composite part by the derivative of its inside.

#### Basic

##### 66. `mixed.basic.product_chain`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\left(x^{2}+3\right)\cdot \cos\left(5x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2x\cdot \cos\left(5x\right)+\left(x^{2}+3\right)\cdot \left(-\sin\left(5x\right)\cdot 5\right)
\]

**Production metadata.**

- Generator ID: `mixed:0:skill-examples-2026-09-19:mixed:mixed.basic.product_chain`
- Seed: `skill-examples-2026-09-19:mixed:mixed.basic.product_chain`
- Template: 0 (basic)
- Template key: `mixed.basic.product_chain`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 67. `mixed.basic.power_times_composite`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=x^{5}\cdot \cos\left(2x+3\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5x^{4}\cdot \cos\left(2x+3\right)+x^{5}\cdot \left(-\sin\left(2x+3\right)\cdot 2\right)
\]

**Production metadata.**

- Generator ID: `mixed:1:skill-examples-2026-09-19:mixed:mixed.basic.power_times_composite`
- Seed: `skill-examples-2026-09-19:mixed:mixed.basic.power_times_composite`
- Template: 1 (basic)
- Template key: `mixed.basic.power_times_composite`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 68. `mixed.mix.log_product`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\ln\left(x^{2}+8\right)\cdot \sin\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{2x}{x^{2}+8}\cdot \sin\left(x\right)+\ln\left(x^{2}+8\right)\cdot \cos\left(x\right)
\]

**Production metadata.**

- Generator ID: `mixed:2:skill-examples-2026-09-19:mixed:mixed.mix.log_product`
- Seed: `skill-examples-2026-09-19:mixed:mixed.mix.log_product`
- Template: 2 (mix)
- Template key: `mixed.mix.log_product`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 69. `mixed.mix.sum_with_composite`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=7x^{4}+\sin\left(2x+2\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=7\cdot 4x^{3}+\cos\left(2x+2\right)\cdot 2
\]

**Production metadata.**

- Generator ID: `mixed:3:skill-examples-2026-09-19:mixed:mixed.mix.sum_with_composite`
- Seed: `skill-examples-2026-09-19:mixed:mixed.mix.sum_with_composite`
- Template: 3 (mix)
- Template key: `mixed.mix.sum_with_composite`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### implicit — Implicit differentiation

**题型说明（中文）:** 隐函数求导：对 F(x,y)=0 关于 x 求导；每个 y 的导数都带 dy/dx。

**English focus:** Differentiate an equation that relates x and y.

**Rule / definition:** Differentiate F(x,y)=0 with respect to x; every derivative of y introduces dy/dx.

#### Basic

##### 70. `implicit.basic.ellipse`

**Student question (English).** For the curve shown below, find dy/dx by implicit differentiation.

\[
3x^{2}+y^{2}-30=0
\]

**Definition / validity conditions.** Compare on the given curve, where y ≠ 0.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=-\frac{3\cdot 2x}{2y}
\]

**Production metadata.**

- Generator ID: `implicit:0:skill-examples-2026-09-19:implicit:implicit.basic.ellipse`
- Seed: `skill-examples-2026-09-19:implicit:implicit.basic.ellipse`
- Template: 0 (basic)
- Template key: `implicit.basic.ellipse`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Compare on the given curve, where y ≠ 0.
- Validation intervals sampled by the app: [-2.6879360111431225, -0.316227766016838], [0.316227766016838, 2.6879360111431225]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 71. `implicit.basic.hyperbola`

**Student question (English).** For the curve shown below, find dy/dx by implicit differentiation.

\[
4y^{2}-x^{2}-31=0
\]

**Definition / validity conditions.** Compare on the given curve, where y ≠ 0.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=-\frac{-2x}{4\cdot 2y}
\]

**Production metadata.**

- Generator ID: `implicit:1:skill-examples-2026-09-19:implicit:implicit.basic.hyperbola`
- Seed: `skill-examples-2026-09-19:implicit:implicit.basic.hyperbola`
- Template: 1 (basic)
- Template key: `implicit.basic.hyperbola`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Compare on the given curve, where y ≠ 0.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 72. `implicit.mix.sine_curve`

**Student question (English).** For the curve shown below, find dy/dx by implicit differentiation.

\[
x^{2}+7\sin\left(y\right)-8=0
\]

**Definition / validity conditions.** Compare on the given curve, where cos(y) ≠ 0.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=-\frac{2x}{7\cos\left(y\right)}
\]

**Production metadata.**

- Generator ID: `implicit:2:skill-examples-2026-09-19:implicit:implicit.mix.sine_curve`
- Seed: `skill-examples-2026-09-19:implicit:implicit.mix.sine_curve`
- Template: 2 (mix)
- Template key: `implicit.mix.sine_curve`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Compare on the given curve, where cos(y) ≠ 0.
- Validation intervals sampled by the app: [-0.8, -0.3], [0.3, 0.8]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 73. `implicit.mix.exponential_curve`

**Student question (English).** For the curve shown below, find dy/dx by implicit differentiation.

\[
e^{y}+x^{2}-21=0
\]

**Definition / validity conditions.** Compare on the given curve; the branch has x ≠ 0.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=-\frac{2x}{e^{y}}
\]

**Production metadata.**

- Generator ID: `implicit:3:skill-examples-2026-09-19:implicit:implicit.mix.exponential_curve`
- Seed: `skill-examples-2026-09-19:implicit:implicit.mix.exponential_curve`
- Template: 3 (mix)
- Template key: `implicit.mix.exponential_curve`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Compare on the given curve; the branch has x ≠ 0.
- Validation intervals sampled by the app: [-1, -0.2], [0.2, 1]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### inverse — Inverse-function derivatives

**题型说明（中文）:** 反函数导数：在对应点使用 (f⁻¹)′(a)=1/f′(b)。

**English focus:** Use the reciprocal derivative theorem for an inverse function.

**Rule / definition:** Use (f⁻¹)′(a)=1/f′(b), where f(b)=a and f′(b) is nonzero.

#### Basic

##### 74. `inverse.basic.linear`

**Student question (English).** Use the inverse-function derivative theorem to find the requested value.

\[
f(x)=x+4,\quad f(1)=5.\quad (f^{-1})'(5)=?
\]

**Definition / validity conditions.** Use the corresponding input b shown in f(b)=a. The inverse-function theorem requires f′(b) ≠ 0 and a local inverse at that point.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
(f⁻¹)'(5)=1
\]

**Production metadata.**

- Generator ID: `inverse:0:skill-examples-2026-09-19:inverse:inverse.basic.linear`
- Seed: `skill-examples-2026-09-19:inverse:inverse.basic.linear`
- Template: 0 (basic)
- Template key: `inverse.basic.linear`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 75. `inverse.basic.cubic`

**Student question (English).** Use the inverse-function derivative theorem to find the requested value.

\[
f(x)=x^{3}+3x+2,\quad f(1)=6.\quad (f^{-1})'(6)=?
\]

**Definition / validity conditions.** Use the corresponding input b shown in f(b)=a. The inverse-function theorem requires f′(b) ≠ 0 and a local inverse at that point.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
(f⁻¹)'(6)=\frac{1}{6}
\]

**Production metadata.**

- Generator ID: `inverse:1:skill-examples-2026-09-19:inverse:inverse.basic.cubic`
- Seed: `skill-examples-2026-09-19:inverse:inverse.basic.cubic`
- Template: 1 (basic)
- Template key: `inverse.basic.cubic`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 76. `inverse.mix.linear_exponential`

**Student question (English).** Use the inverse-function derivative theorem to find the requested value.

\[
f(x)=8x+9e^{x},\quad f(0)=9.\quad (f^{-1})'(9)=?
\]

**Definition / validity conditions.** Use the corresponding input b shown in f(b)=a. The inverse-function theorem requires f′(b) ≠ 0 and a local inverse at that point.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
(f⁻¹)'(9)=\frac{1}{17}
\]

**Production metadata.**

- Generator ID: `inverse:2:skill-examples-2026-09-19:inverse:inverse.mix.linear_exponential`
- Seed: `skill-examples-2026-09-19:inverse:inverse.mix.linear_exponential`
- Template: 2 (mix)
- Template key: `inverse.mix.linear_exponential`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 77. `inverse.mix.cubic_sine`

**Student question (English).** Use the inverse-function derivative theorem to find the requested value.

\[
f(x)=x^{3}+6x+3\sin\left(x\right),\quad f(0)=0.\quad (f^{-1})'(0)=?
\]

**Definition / validity conditions.** Use the corresponding input b shown in f(b)=a. The inverse-function theorem requires f′(b) ≠ 0 and a local inverse at that point.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
(f⁻¹)'(0)=\frac{1}{9}
\]

**Production metadata.**

- Generator ID: `inverse:3:skill-examples-2026-09-19:inverse:inverse.mix.cubic_sine`
- Seed: `skill-examples-2026-09-19:inverse:inverse.mix.cubic_sine`
- Template: 3 (mix)
- Template key: `inverse.mix.cubic_sine`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### asin — Arcsine

**题型说明（中文）:** 反正弦函数：使用 1/√(1−u²)，并满足实数定义域。

**English focus:** Differentiate an inverse-sine function on the interior of its real domain.

**Rule / definition:** Use the inverse-trigonometric derivative, with its real-domain restriction.

#### Basic

##### 78. `asin.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2\arcsin\left(x\right)
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\cdot \frac{1}{\sqrt{1-x^{2}}}
\]

**Production metadata.**

- Generator ID: `asin:0:skill-examples-2026-09-19:asin:asin.basic.scaled`
- Seed: `skill-examples-2026-09-19:asin:asin.basic.scaled`
- Template: 0 (basic)
- Template key: `asin.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 79. `asin.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=4-3\arcsin\left(x\right)
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-3\cdot \frac{1}{\sqrt{1-x^{2}}}
\]

**Production metadata.**

- Generator ID: `asin:1:skill-examples-2026-09-19:asin:asin.basic.with_constant`
- Seed: `skill-examples-2026-09-19:asin:asin.basic.with_constant`
- Template: 1 (basic)
- Template key: `asin.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 80. `asin.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=7\arcsin\left(x\right)+3x^{5}
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=7\cdot \frac{1}{\sqrt{1-x^{2}}}+3\cdot 5x^{4}
\]

**Production metadata.**

- Generator ID: `asin:2:skill-examples-2026-09-19:asin:asin.mix.power_sum`
- Seed: `skill-examples-2026-09-19:asin:asin.mix.power_sum`
- Template: 2 (mix)
- Template key: `asin.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 81. `asin.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=7\arcsin\left(x\right)+2e^{x}
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=7\cdot \frac{1}{\sqrt{1-x^{2}}}+2e^{x}
\]

**Production metadata.**

- Generator ID: `asin:3:skill-examples-2026-09-19:asin:asin.mix.function_sum`
- Seed: `skill-examples-2026-09-19:asin:asin.mix.function_sum`
- Template: 3 (mix)
- Template key: `asin.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### acos — Arccosine

**题型说明（中文）:** 反余弦函数：使用 −1/√(1−u²)，并满足实数定义域。

**English focus:** Differentiate an inverse-cosine function on the interior of its real domain.

**Rule / definition:** Use the inverse-trigonometric derivative, with its real-domain restriction.

#### Basic

##### 82. `acos.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=-\arccos\left(x\right)
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\left(-\frac{1}{\sqrt{1-x^{2}}}\right)
\]

**Production metadata.**

- Generator ID: `acos:0:skill-examples-2026-09-19:acos:acos.basic.scaled`
- Seed: `skill-examples-2026-09-19:acos:acos.basic.scaled`
- Template: 0 (basic)
- Template key: `acos.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 83. `acos.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5-2\arccos\left(x\right)
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-2\left(-\frac{1}{\sqrt{1-x^{2}}}\right)
\]

**Production metadata.**

- Generator ID: `acos:1:skill-examples-2026-09-19:acos:acos.basic.with_constant`
- Seed: `skill-examples-2026-09-19:acos:acos.basic.with_constant`
- Template: 1 (basic)
- Template key: `acos.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 84. `acos.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=2\arccos\left(x\right)+3x^{5}
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=2\left(-\frac{1}{\sqrt{1-x^{2}}}\right)+3\cdot 5x^{4}
\]

**Production metadata.**

- Generator ID: `acos:2:skill-examples-2026-09-19:acos:acos.mix.power_sum`
- Seed: `skill-examples-2026-09-19:acos:acos.mix.power_sum`
- Template: 2 (mix)
- Template key: `acos.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 85. `acos.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\arccos\left(x\right)-8e^{x}
\]

**Definition / validity conditions.** For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\left(-\frac{1}{\sqrt{1-x^{2}}}\right)-8e^{x}
\]

**Production metadata.**

- Generator ID: `acos:3:skill-examples-2026-09-19:acos:acos.mix.function_sum`
- Seed: `skill-examples-2026-09-19:acos:acos.mix.function_sum`
- Template: 3 (mix)
- Template key: `acos.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### atan — Arctangent

**题型说明（中文）:** 反正切函数：使用 1/(1+u²)，定义域为全体实数。

**English focus:** Differentiate an inverse-tangent function.

**Rule / definition:** Use the inverse-trigonometric derivative, with its real-domain restriction.

#### Basic

##### 86. `atan.basic.scaled`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=-\arctan\left(x\right)
\]

**Definition / validity conditions.** The inverse tangent is real and differentiable for every real input.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\frac{1}{1+x^{2}}
\]

**Production metadata.**

- Generator ID: `atan:0:skill-examples-2026-09-19:atan:atan.basic.scaled`
- Seed: `skill-examples-2026-09-19:atan:atan.basic.scaled`
- Template: 0 (basic)
- Template key: `atan.basic.scaled`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 87. `atan.basic.with_constant`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=3+3\arctan\left(x\right)
\]

**Definition / validity conditions.** The inverse tangent is real and differentiable for every real input.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=3\cdot \frac{1}{1+x^{2}}
\]

**Production metadata.**

- Generator ID: `atan:1:skill-examples-2026-09-19:atan:atan.basic.with_constant`
- Seed: `skill-examples-2026-09-19:atan:atan.basic.with_constant`
- Template: 1 (basic)
- Template key: `atan.basic.with_constant`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 88. `atan.mix.power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=8\arctan\left(x\right)+4x^{6}
\]

**Definition / validity conditions.** The inverse tangent is real and differentiable for every real input.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=8\cdot \frac{1}{1+x^{2}}+4\cdot 6x^{5}
\]

**Production metadata.**

- Generator ID: `atan:2:skill-examples-2026-09-19:atan:atan.mix.power_sum`
- Seed: `skill-examples-2026-09-19:atan:atan.mix.power_sum`
- Template: 2 (mix)
- Template key: `atan.mix.power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 89. `atan.mix.function_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=5\arctan\left(x\right)-7e^{x}
\]

**Definition / validity conditions.** The inverse tangent is real and differentiable for every real input.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=5\cdot \frac{1}{1+x^{2}}-7e^{x}
\]

**Production metadata.**

- Generator ID: `atan:3:skill-examples-2026-09-19:atan:atan.mix.function_sum`
- Seed: `skill-examples-2026-09-19:atan:atan.mix.function_sum`
- Template: 3 (mix)
- Template key: `atan.mix.function_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### higher — Higher derivatives

**题型说明（中文）:** 高阶导数：连续求导，并准确区分所要求的阶数。

**English focus:** Find a second or third derivative.

**Rule / definition:** Differentiate successively; keep track of which derivative is requested.

#### Basic

##### 90. `higher.basic.second_polynomial`

**Student question (English).** For the function shown below, find the second derivative.

\[
f(x)=x^{3}+4x^{2}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f''(x)=3\cdot 2x+4\cdot 2
\]

**Production metadata.**

- Generator ID: `higher:0:skill-examples-2026-09-19:higher:higher.basic.second_polynomial`
- Seed: `skill-examples-2026-09-19:higher:higher.basic.second_polynomial`
- Template: 0 (basic)
- Template key: `higher.basic.second_polynomial`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 91. `higher.basic.third_power`

**Student question (English).** For the function shown below, find the third derivative.

\[
f(x)=4x^{4}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'''(x)=4\cdot 4\cdot 3\cdot 2x
\]

**Production metadata.**

- Generator ID: `higher:1:skill-examples-2026-09-19:higher:higher.basic.third_power`
- Seed: `skill-examples-2026-09-19:higher:higher.basic.third_power`
- Template: 1 (basic)
- Template key: `higher.basic.third_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 92. `higher.mix.third_chain`

**Student question (English).** For the function shown below, find the third derivative.

\[
f(x)=9\cos\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'''(x)=9\left(-\left(-\sin\left(x\right)\right)\right)
\]

**Production metadata.**

- Generator ID: `higher:2:skill-examples-2026-09-19:higher:higher.mix.third_chain`
- Seed: `skill-examples-2026-09-19:higher:higher.mix.third_chain`
- Template: 2 (mix)
- Template key: `higher.mix.third_chain`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 93. `higher.mix.second_product`

**Student question (English).** For the function shown below, find the second derivative.

\[
f(x)=x^{5}\cdot \cos\left(x\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f''(x)=5\cdot 4x^{3}\cdot \cos\left(x\right)+5x^{4}\cdot \left(-\sin\left(x\right)\right)+5x^{4}\cdot \left(-\sin\left(x\right)\right)+x^{5}\cdot \left(-\cos\left(x\right)\right)
\]

**Production metadata.**

- Generator ID: `higher:3:skill-examples-2026-09-19:higher:higher.mix.second_product`
- Seed: `skill-examples-2026-09-19:higher:higher.mix.second_product`
- Template: 3 (mix)
- Template key: `higher.mix.second_product`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 94. `higher.mix.second_sum`

**Student question (English).** For the function shown below, find the second derivative.

\[
f(x)=2x^{2}+e^{5x}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f''(x)=2\cdot 2+e^{5x}\cdot 5\cdot 5
\]

**Production metadata.**

- Generator ID: `higher:4:skill-examples-2026-09-19:higher:higher.mix.second_sum`
- Seed: `skill-examples-2026-09-19:higher:higher.mix.second_sum`
- Template: 4 (mix)
- Template key: `higher.mix.second_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### nested — Combinations III

**题型说明（中文）:** 组合 III：商法则加链式、链式加链式或三条法则；由外向内逐层求导，并乘上每一层的导数。

**English focus:** Combine the quotient, product and chain rules through several layers.

**Rule / definition:** Work from the outside in: apply the quotient, product and chain rules in turn, and multiply by the derivative of every inner layer.

#### Basic

##### 95. `nested.basic.function_quadratic`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\cos\left(\left(2x+5\right)^{2}\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\sin\left(\left(2x+5\right)^{2}\right)\cdot 2\left(2x+5\right)\cdot 2
\]

**Production metadata.**

- Generator ID: `nested:0:skill-examples-2026-09-19:nested:nested.basic.function_quadratic`
- Seed: `skill-examples-2026-09-19:nested:nested.basic.function_quadratic`
- Template: 0 (basic)
- Template key: `nested.basic.function_quadratic`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.8, -2.6], [-2.4, -2.2]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 96. `nested.basic.quotient_chain`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{\cos\left(2x+1\right)}{x^{2}+3}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{\left(-\sin\left(2x+1\right)\cdot 2\right)\cdot \left(x^{2}+3\right)-\cos\left(2x+1\right)\cdot 2x}{\left(x^{2}+3\right)^{2}}
\]

**Production metadata.**

- Generator ID: `nested:2:skill-examples-2026-09-19:nested:nested.basic.quotient_chain`
- Seed: `skill-examples-2026-09-19:nested:nested.basic.quotient_chain`
- Template: 2 (basic)
- Template key: `nested.basic.quotient_chain`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 97. `nested.basic.function_pair`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\cos\left(\sin\left(2x+4\right)\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\sin\left(\sin\left(2x+4\right)\right)\cdot \cos\left(2x+4\right)\cdot 2
\]

**Production metadata.**

- Generator ID: `nested:1:skill-examples-2026-09-19:nested:nested.basic.function_pair`
- Seed: `skill-examples-2026-09-19:nested:nested.basic.function_pair`
- Template: 1 (mix)
- Template key: `nested.basic.function_pair`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2.3, -2.1], [-1.9, -1.7]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 98. `nested.mix.function_power_sum`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\sin\left(e^{x^{2}+7}\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\cos\left(e^{x^{2}+7}\right)\cdot e^{x^{2}+7}\cdot 2x
\]

**Production metadata.**

- Generator ID: `nested:3:skill-examples-2026-09-19:nested:nested.mix.function_power_sum`
- Seed: `skill-examples-2026-09-19:nested:nested.mix.function_power_sum`
- Template: 3 (mix)
- Template key: `nested.mix.function_power_sum`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 99. `nested.mix.quotient_power`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\frac{x^{6}\cdot \cos\left(x+3\right)}{x+6}
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=\frac{\left(6x^{5}\cdot \cos\left(x+3\right)+x^{6}\cdot \left(-\sin\left(x+3\right)\right)\right)\cdot \left(x+6\right)-x^{6}\cdot \cos\left(x+3\right)}{\left(x+6\right)^{2}}
\]

**Production metadata.**

- Generator ID: `nested:4:skill-examples-2026-09-19:nested:nested.mix.quotient_power`
- Seed: `skill-examples-2026-09-19:nested:nested.mix.quotient_power`
- Template: 4 (mix)
- Template key: `nested.mix.quotient_power`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [0.2, 1], [1.2, 3]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 100. `nested.mix.inverse_trig_chain`

**Student question (English).** Differentiate the function shown below.

\[
f(x)=\arccos\left(2x^{4}\right)
\]

**Definition / validity conditions.** Work over the real domain of the displayed function and at points where the requested derivative exists.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
f'(x)=-\frac{2\cdot 4x^{3}}{\sqrt{1-\left(2x^{4}\right)^{2}}}
\]

**Production metadata.**

- Generator ID: `nested:5:skill-examples-2026-09-19:nested:nested.mix.inverse_trig_chain`
- Seed: `skill-examples-2026-09-19:nested:nested.mix.inverse_trig_chain`
- Template: 5 (mix)
- Template key: `nested.mix.inverse_trig_chain`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-0.7952707287670506, -0.15905414575341015], [0.15905414575341015, 0.7952707287670506]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### abstract — Abstract functions

**题型说明（中文）:** 抽象函数：f、g 未知，只有一层复合；把 f 当作普通函数，在内层处求 f′ 再乘以内层导数。

**English focus:** Differentiate expressions with unknown functions f and g.

**Rule / definition:** Treat f and g like any other function: differentiate the outer function at the inside, then multiply by the derivative of the inside. Write f′ for the derivative of f.

#### Basic

##### 101. `abstract.basic.inner`

**Student question (English).** Differentiate the function shown below.

\[
h(x)=f(x^{4})
\]

**Definition / validity conditions.** f and g are differentiable functions. Write f′ for the derivative of f.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
h'(x)=f'(x^{4})\cdot 4x^{3}
\]

**Production metadata.**

- Generator ID: `abstract:0:skill-examples-2026-09-19:abstract:abstract.basic.inner`
- Seed: `skill-examples-2026-09-19:abstract:abstract.basic.inner`
- Template: 0 (basic)
- Template key: `abstract.basic.inner`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: f and g are differentiable functions. Write f′ for the derivative of f.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 102. `abstract.basic.outer`

**Student question (English).** Differentiate the function shown below.

\[
h(x)=e^{f(x)}
\]

**Definition / validity conditions.** f and g are differentiable functions. Write f′ for the derivative of f.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
h'(x)=e^{f(x)}\cdot f'(x)
\]

**Production metadata.**

- Generator ID: `abstract:1:skill-examples-2026-09-19:abstract:abstract.basic.outer`
- Seed: `skill-examples-2026-09-19:abstract:abstract.basic.outer`
- Template: 1 (basic)
- Template key: `abstract.basic.outer`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: f and g are differentiable functions. Write f′ for the derivative of f.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 103. `abstract.mix.product`

**Student question (English).** Differentiate the function shown below.

\[
h(x)=e^{x}\cdot f(x)
\]

**Definition / validity conditions.** f and g are differentiable functions. Write f′ for the derivative of f.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
h'(x)=e^{x}\cdot f(x)+e^{x}\cdot f'(x)
\]

**Production metadata.**

- Generator ID: `abstract:2:skill-examples-2026-09-19:abstract:abstract.mix.product`
- Seed: `skill-examples-2026-09-19:abstract:abstract.mix.product`
- Template: 2 (mix)
- Template key: `abstract.mix.product`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: f and g are differentiable functions. Write f′ for the derivative of f.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 104. `abstract.mix.quotient`

**Student question (English).** Differentiate the function shown below.

\[
h(x)=\frac{f(x)}{x^{4}}
\]

**Definition / validity conditions.** f and g are differentiable functions. Write f′ for the derivative of f.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
h'(x)=\frac{f'(x)\cdot x^{4}-f(x)\cdot 4x^{3}}{\left(x^{4}\right)^{2}}
\]

**Production metadata.**

- Generator ID: `abstract:3:skill-examples-2026-09-19:abstract:abstract.mix.quotient`
- Seed: `skill-examples-2026-09-19:abstract:abstract.mix.quotient`
- Template: 3 (mix)
- Template key: `abstract.mix.quotient`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: f and g are differentiable functions. Write f′ for the derivative of f.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 105. `abstract.mix.composition`

**Student question (English).** Differentiate the function shown below.

\[
h(x)=f(5g(x))
\]

**Definition / validity conditions.** f and g are differentiable functions. Write f′ for the derivative of f.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
h'(x)=f'(5g(x))\cdot 5g'(x)
\]

**Production metadata.**

- Generator ID: `abstract:4:skill-examples-2026-09-19:abstract:abstract.mix.composition`
- Seed: `skill-examples-2026-09-19:abstract:abstract.mix.composition`
- Template: 4 (mix)
- Template key: `abstract.mix.composition`
- Generator version: `3.0.0`
- Differentiation variable: `x`
- Generator domain text: f and g are differentiable functions. Write f′ for the derivative of f.
- Validation intervals sampled by the app: [-2.5, -0.2], [0.2, 2.5]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### parametric — Parametric derivatives

**题型说明（中文）:** 参数方程导数：用 (dy/dt)/(dx/dt)；二阶导数还要再次除以 dx/dt。

**English focus:** Find a first or second derivative from parametric equations.

**Rule / definition:** Use dy/dx=(dy/dt)/(dx/dt). For the second derivative, differentiate the slope in t and divide by dx/dt again.

#### Basic

##### 106. `parametric.basic.linear_slope`

**Student question (English).** For the parametric equations below, find dy/dx in terms of t.

\[
x(t)=5t+4,\quad y(t)=t^{2}
\]

**Definition / validity conditions.** Give the result in t and require dx/dt ≠ 0. The second-derivative template also requires the displayed derivatives to exist.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{2t}{5}
\]

**Production metadata.**

- Generator ID: `parametric:0:skill-examples-2026-09-19:parametric:parametric.basic.linear_slope`
- Seed: `skill-examples-2026-09-19:parametric:parametric.basic.linear_slope`
- Template: 0 (basic)
- Template key: `parametric.basic.linear_slope`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Give your answer in t, where dx/dt ≠ 0.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}t}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 107. `parametric.basic.power_second`

**Student question (English).** For the parametric equations below, find d²y/dx² in terms of t.

\[
x(t)=3t^{2},\quad y(t)=t^{4}
\]

**Definition / validity conditions.** Give the result in t and require dx/dt ≠ 0. The second-derivative template also requires the displayed derivatives to exist.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}^{2}y}{\mathrm{d}x^{2}}=\frac{\frac{4\cdot 3t^{2}\cdot 3\cdot 2t-4t^{3}\cdot 3\cdot 2}{\left(3\cdot 2t\right)^{2}}}{3\cdot 2t}
\]

**Production metadata.**

- Generator ID: `parametric:1:skill-examples-2026-09-19:parametric:parametric.basic.power_second`
- Seed: `skill-examples-2026-09-19:parametric:parametric.basic.power_second`
- Template: 1 (basic)
- Template key: `parametric.basic.power_second`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Give your answer in t, where dx/dt ≠ 0.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}t}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 108. `parametric.mix.exponential_product`

**Student question (English).** For the parametric equations below, find dy/dx in terms of t.

\[
x(t)=e^{t},\quad y(t)=4t\cdot e^{t}
\]

**Definition / validity conditions.** Give the result in t and require dx/dt ≠ 0. The second-derivative template also requires the displayed derivatives to exist.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{4e^{t}+4t\cdot e^{t}}{e^{t}}
\]

**Production metadata.**

- Generator ID: `parametric:2:skill-examples-2026-09-19:parametric:parametric.mix.exponential_product`
- Seed: `skill-examples-2026-09-19:parametric:parametric.mix.exponential_product`
- Template: 2 (mix)
- Template key: `parametric.mix.exponential_product`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Give your answer in t, where dx/dt ≠ 0.
- Validation intervals sampled by the app: [0.2, 0.6], [0.7, 0.9]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}t}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 109. `parametric.mix.linear_chain`

**Student question (English).** For the parametric equations below, find dy/dx in terms of t.

\[
x(t)=9t+1,\quad y(t)=\sin\left(5t\right)
\]

**Definition / validity conditions.** Give the result in t and require dx/dt ≠ 0. The second-derivative template also requires the displayed derivatives to exist.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{\cos\left(5t\right)\cdot 5}{9}
\]

**Production metadata.**

- Generator ID: `parametric:3:skill-examples-2026-09-19:parametric:parametric.mix.linear_chain`
- Seed: `skill-examples-2026-09-19:parametric:parametric.mix.linear_chain`
- Template: 3 (mix)
- Template key: `parametric.mix.linear_chain`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Give your answer in t, where dx/dt ≠ 0.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}t}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### vector — Vector derivatives

**题型说明（中文）:** 向量函数导数：分别对每个分量关于参数求导。

**English focus:** Differentiate every component of a vector-valued function.

**Rule / definition:** Differentiate each component with respect to the parameter.

#### Basic

##### 110. `vector.basic.power_function`

**Student question (English).** Differentiate the vector function component by component to find r′(t).

\[
\mathbf{r}(t)=\langle t^{6},5\sin\left(t\right)\rangle
\]

**Definition / validity conditions.** Differentiate each component wherever that component derivative exists; use radians for the trigonometric component.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\langle 6t^{5},\; 5\cos\left(t\right) \rangle
\]

**Production metadata.**

- Generator ID: `vector:0:skill-examples-2026-09-19:vector:vector.basic.power_function`
- Seed: `skill-examples-2026-09-19:vector:vector.basic.power_function`
- Template: 0 (basic)
- Template key: `vector.basic.power_function`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 111. `vector.basic.polynomial_exponential`

**Student question (English).** Differentiate the vector function component by component to find r′(t).

\[
\mathbf{r}(t)=\langle 5t^{4}+2,e^{t}\rangle
\]

**Definition / validity conditions.** Differentiate each component wherever that component derivative exists; use radians for the trigonometric component.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\langle 5\cdot 4t^{3},\; e^{t} \rangle
\]

**Production metadata.**

- Generator ID: `vector:1:skill-examples-2026-09-19:vector:vector.basic.polynomial_exponential`
- Seed: `skill-examples-2026-09-19:vector:vector.basic.polynomial_exponential`
- Template: 1 (basic)
- Template key: `vector.basic.polynomial_exponential`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 112. `vector.mix.product_chain`

**Student question (English).** Differentiate the vector function component by component to find r′(t).

\[
\mathbf{r}(t)=\langle \left(t^{2}+2\right)\cdot e^{t},\cos\left(t^{2}\right)\rangle
\]

**Definition / validity conditions.** Differentiate each component wherever that component derivative exists; use radians for the trigonometric component.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\langle 2t\cdot e^{t}+\left(t^{2}+2\right)\cdot e^{t},\; -\sin\left(t^{2}\right)\cdot 2t \rangle
\]

**Production metadata.**

- Generator ID: `vector:2:skill-examples-2026-09-19:vector:vector.mix.product_chain`
- Seed: `skill-examples-2026-09-19:vector:vector.mix.product_chain`
- Template: 2 (mix)
- Template key: `vector.mix.product_chain`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 113. `vector.mix.log_product`

**Student question (English).** Differentiate the vector function component by component to find r′(t).

\[
\mathbf{r}(t)=\langle \ln\left(t^{2}+5\right),t\cdot e^{t}\rangle
\]

**Definition / validity conditions.** Differentiate each component wherever that component derivative exists; use radians for the trigonometric component.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\langle \frac{2t}{t^{2}+5},\; e^{t}+t\cdot e^{t} \rangle
\]

**Production metadata.**

- Generator ID: `vector:3:skill-examples-2026-09-19:vector:vector.mix.log_product`
- Seed: `skill-examples-2026-09-19:vector:vector.mix.log_product`
- Template: 3 (mix)
- Template key: `vector.mix.log_product`
- Generator version: `3.0.0`
- Differentiation variable: `t`
- Generator domain text: Use radians. Give an expression valid wherever the derivative exists.
- Validation intervals sampled by the app: [-2, -0.2], [0.2, 2]
- Guard used by the app: none

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

### polar — Polar slopes

**题型说明（中文）:** 极坐标斜率：写成 x=r cosθ、y=r sinθ，再用 (dy/dθ)/(dx/dθ)。

**English focus:** Find the slope of a polar curve.

**Rule / definition:** Write x=r cos(θ), y=r sin(θ), then use (dy/dθ)/(dx/dθ).

#### Basic

##### 114. `polar.basic.sine_radius`

**Student question (English).** For the polar curve below, find the slope dy/dx in terms of θ.

\[
r(\theta)=4+5\sin\left(\theta\right)
\]

**Definition / validity conditions.** Write x = r cos(θ) and y = r sin(θ). The slope formula is valid where dx/dθ ≠ 0; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{5\cos\left(\theta\right)\cdot \sin\left(\theta\right)+\left(4+5\sin\left(\theta\right)\right)\cdot \cos\left(\theta\right)}{5\cos\left(\theta\right)\cdot \cos\left(\theta\right)+\left(4+5\sin\left(\theta\right)\right)\cdot \left(-\sin\left(\theta\right)\right)}
\]

**Production metadata.**

- Generator ID: `polar:0:skill-examples-2026-09-19:polar:polar.basic.sine_radius`
- Seed: `skill-examples-2026-09-19:polar:polar.basic.sine_radius`
- Template: 0 (basic)
- Template key: `polar.basic.sine_radius`
- Generator version: `3.0.0`
- Differentiation variable: `theta`
- Generator domain text: Give your answer in θ, where dx/dθ ≠ 0.
- Validation intervals sampled by the app: [-0.1, -0.05], [0.05, 0.1]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}\theta}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 115. `polar.basic.cosine_radius`

**Student question (English).** For the polar curve below, find the slope dy/dx in terms of θ.

\[
r(\theta)=1+3\cos\left(\theta\right)
\]

**Definition / validity conditions.** Write x = r cos(θ) and y = r sin(θ). The slope formula is valid where dx/dθ ≠ 0; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{3\left(-\sin\left(\theta\right)\right)\cdot \sin\left(\theta\right)+\left(1+3\cos\left(\theta\right)\right)\cdot \cos\left(\theta\right)}{3\left(-\sin\left(\theta\right)\right)\cdot \cos\left(\theta\right)+\left(1+3\cos\left(\theta\right)\right)\cdot \left(-\sin\left(\theta\right)\right)}
\]

**Production metadata.**

- Generator ID: `polar:1:skill-examples-2026-09-19:polar:polar.basic.cosine_radius`
- Seed: `skill-examples-2026-09-19:polar:polar.basic.cosine_radius`
- Template: 1 (basic)
- Template key: `polar.basic.cosine_radius`
- Generator version: `3.0.0`
- Differentiation variable: `theta`
- Generator domain text: Give your answer in θ, where dx/dθ ≠ 0.
- Validation intervals sampled by the app: [-0.1, -0.05], [0.05, 0.1]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}\theta}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

#### Mixed

##### 116. `polar.mix.sine_frequency`

**Student question (English).** For the polar curve below, find the slope dy/dx in terms of θ.

\[
r(\theta)=2+\sin\left(2\theta\right)
\]

**Definition / validity conditions.** Write x = r cos(θ) and y = r sin(θ). The slope formula is valid where dx/dθ ≠ 0; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{\cos\left(2\theta\right)\cdot 2\cdot \sin\left(\theta\right)+\left(2+\sin\left(2\theta\right)\right)\cdot \cos\left(\theta\right)}{\cos\left(2\theta\right)\cdot 2\cdot \cos\left(\theta\right)+\left(2+\sin\left(2\theta\right)\right)\cdot \left(-\sin\left(\theta\right)\right)}
\]

**Production metadata.**

- Generator ID: `polar:2:skill-examples-2026-09-19:polar:polar.mix.sine_frequency`
- Seed: `skill-examples-2026-09-19:polar:polar.mix.sine_frequency`
- Template: 2 (mix)
- Template key: `polar.mix.sine_frequency`
- Generator version: `3.0.0`
- Differentiation variable: `theta`
- Generator domain text: Give your answer in θ, where dx/dθ ≠ 0.
- Validation intervals sampled by the app: [-0.1, -0.05], [0.05, 0.1]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}\theta}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

##### 117. `polar.mix.cosine_frequency`

**Student question (English).** For the polar curve below, find the slope dy/dx in terms of θ.

\[
r(\theta)=9+8\cos\left(2\theta\right)
\]

**Definition / validity conditions.** Write x = r cos(θ) and y = r sin(θ). The slope formula is valid where dx/dθ ≠ 0; use radians.

<details>
<summary>Answer and generator verification</summary>

**Answer.**

\[
\frac{\mathrm{d}y}{\mathrm{d}x}=\frac{8\left(-\sin\left(2\theta\right)\cdot 2\right)\cdot \sin\left(\theta\right)+\left(9+8\cos\left(2\theta\right)\right)\cdot \cos\left(\theta\right)}{8\left(-\sin\left(2\theta\right)\cdot 2\right)\cdot \cos\left(\theta\right)+\left(9+8\cos\left(2\theta\right)\right)\cdot \left(-\sin\left(\theta\right)\right)}
\]

**Production metadata.**

- Generator ID: `polar:3:skill-examples-2026-09-19:polar:polar.mix.cosine_frequency`
- Seed: `skill-examples-2026-09-19:polar:polar.mix.cosine_frequency`
- Template: 3 (mix)
- Template key: `polar.mix.cosine_frequency`
- Generator version: `3.0.0`
- Differentiation variable: `theta`
- Generator domain text: Give your answer in θ, where dx/dθ ≠ 0.
- Validation intervals sampled by the app: [-0.1, -0.05], [0.05, 0.1]
- Guard used by the app: \frac{\mathrm{d}x}{\mathrm{d}\theta}\ne 0

**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.

</details>

## Integrals

One generated example for each Integrals template, with its key and its three hint steps. The generation checked the skill ID, level, template key and generator version. The answers are not recomputed here: scripts/check_math.py checks the Integrals keys with SymPy and mpmath.

### int.power — Powers of x

Level 1

#### 118. `int.power.basic.positive`

**Integrate.**

\[
\int 8x^{3}\,\mathrm{d}x
\]

**Key.**

\[
\int 8x^{3}\,\mathrm{d}x=2x^{4}+C
\]

**Hint 1.** Add one to the exponent, then divide by the new exponent. This works for every exponent except −1.

**Hint 2.**

\[
n=3,\quad n+1=4
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int 8x^{3}\,\mathrm{d}x=8\int \mathrm{d}\left(\frac{x^{4}}{4}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int 8x^{3}\,\mathrm{d}x=2x^{4}+C
\]

#### 119. `int.power.basic.negative`

**Integrate.**

\[
\int \frac{4}{x^{3}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{4}{x^{3}}\,\mathrm{d}x=-\frac{2}{x^{2}}+C
\]

**Hint 1.** Add one to the exponent, then divide by the new exponent. This works for every exponent except −1.

**Hint 2.**

\[
\frac{1}{x^{3}}=x^{-3},\quad n=-3,\quad n+1=-2
\]

**Hint 3 (worked solution).**

Write the integrand as a power of x.

\[
\frac{4}{x^{3}}=4x^{-3}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{-2}}{-2}=-\frac{1}{2x^{2}}
\]

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{4}{x^{3}}\,\mathrm{d}x=4\int \mathrm{d}\left(-\frac{1}{2x^{2}}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{4}{x^{3}}\,\mathrm{d}x=-\frac{2}{x^{2}}+C
\]

#### 120. `int.power.basic.fractional`

**Integrate.**

\[
\int 5x^{\frac{3}{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int 5x^{\frac{3}{2}}\,\mathrm{d}x=2x^{\frac{5}{2}}+C
\]

**Hint 1.** Add one to the exponent, then divide by the new exponent. This works for every exponent except −1.

**Hint 2.**

\[
n=\frac{3}{2},\quad n+1=\frac{5}{2}
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int 5x^{\frac{3}{2}}\,\mathrm{d}x=5\int \mathrm{d}\left(\frac{2x^{\frac{5}{2}}}{5}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int 5x^{\frac{3}{2}}\,\mathrm{d}x=2x^{\frac{5}{2}}+C
\]

#### 121. `int.power.mix.with_function`

**Integrate.**

\[
\int \left(9x^{2}-9\cdot 2^{x}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(9x^{2}-9\cdot 2^{x}\right)\,\mathrm{d}x=3x^{3}-\frac{9\cdot 2^{x}}{\ln\left(2\right)}+C
\]

**Hint 1.** Integrate each term separately. For xⁿ, add one to the exponent, then divide by the new exponent. The integral of aˣ is aˣ/ln a.

**Hint 2.**

\[
x^{2}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad 2^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(9x^{2}-9\cdot 2^{x}\right)\,\mathrm{d}x=9\int \mathrm{d}\left(\frac{x^{3}}{3}\right)-9\int \mathrm{d}\left(\frac{2^{x}}{\ln\left(2\right)}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(9x^{2}-9\cdot 2^{x}\right)\,\mathrm{d}x=3x^{3}-\frac{9\cdot 2^{x}}{\ln\left(2\right)}+C
\]

#### 122. `int.power.mix.negative_and_log`

**Integrate.**

\[
\int \left(\frac{2}{x^{2}}+\frac{7}{x}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\frac{2}{x^{2}}+\frac{7}{x}\right)\,\mathrm{d}x=-\frac{2}{x}+7\ln\left|x\right|+C
\]

**Hint 1.** Integrate each term separately. For xⁿ, add one to the exponent, then divide by the new exponent. The integral of 1/x is ln|x|.

**Hint 2.**

\[
x^{-2}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad \frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Write 1/xⁿ as x⁻ⁿ.

\[
\frac{2}{x^{2}}+\frac{7}{x}=2x^{-2}+\frac{7}{x}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{-1}}{-1}=-\frac{1}{x}
\]

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(\frac{2}{x^{2}}+\frac{7}{x}\right)\,\mathrm{d}x=2\int \mathrm{d}\left(-\frac{1}{x}\right)+7\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\frac{2}{x^{2}}+\frac{7}{x}\right)\,\mathrm{d}x=-\frac{2}{x}+7\ln\left|x\right|+C
\]

### int.exp — Exponentials

Level 1

#### 123. `int.exp.basic.natural`

**Integrate.**

\[
\int 2e^{x}\,\mathrm{d}x
\]

**Key.**

\[
\int 2e^{x}\,\mathrm{d}x=2e^{x}+C
\]

**Hint 1.** The integral of eˣ is eˣ. The integral of aˣ is aˣ/ln a.

**Hint 2.**

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int 2e^{x}\,\mathrm{d}x=2\int \mathrm{d}\left(e^{x}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int 2e^{x}\,\mathrm{d}x=2e^{x}+C
\]

#### 124. `int.exp.basic.base`

**Integrate.**

\[
\int 9\cdot 5^{x}\,\mathrm{d}x
\]

**Key.**

\[
\int 9\cdot 5^{x}\,\mathrm{d}x=\frac{9\cdot 5^{x}}{\ln\left(5\right)}+C
\]

**Hint 1.** The integral of eˣ is eˣ. The integral of aˣ is aˣ/ln a.

**Hint 2.**

\[
5^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int 9\cdot 5^{x}\,\mathrm{d}x=9\int \mathrm{d}\left(\frac{5^{x}}{\ln\left(5\right)}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int 9\cdot 5^{x}\,\mathrm{d}x=\frac{9\cdot 5^{x}}{\ln\left(5\right)}+C
\]

#### 125. `int.exp.mix.with_power`

**Integrate.**

\[
\int \left(8e^{x}-6x^{2}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(8e^{x}-6x^{2}\right)\,\mathrm{d}x=8e^{x}-2x^{3}+C
\]

**Hint 1.** Integrate each term separately. The integral of eˣ is eˣ. For xⁿ, add one to the exponent, then divide by the new exponent.

**Hint 2.**

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad x^{2}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(8e^{x}-6x^{2}\right)\,\mathrm{d}x=8\int \mathrm{d}\left(e^{x}\right)-6\int \mathrm{d}\left(\frac{x^{3}}{3}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(8e^{x}-6x^{2}\right)\,\mathrm{d}x=8e^{x}-2x^{3}+C
\]

#### 126. `int.exp.mix.base_and_log`

**Integrate.**

\[
\int \left(4\cdot 2^{x}-\frac{7}{x}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(4\cdot 2^{x}-\frac{7}{x}\right)\,\mathrm{d}x=\frac{4\cdot 2^{x}}{\ln\left(2\right)}-7\ln\left|x\right|+C
\]

**Hint 1.** Integrate each term separately. The integral of aˣ is aˣ/ln a. The integral of 1/x is ln|x|.

**Hint 2.**

\[
2^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad \frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(4\cdot 2^{x}-\frac{7}{x}\right)\,\mathrm{d}x=4\int \mathrm{d}\left(\frac{2^{x}}{\ln\left(2\right)}\right)-7\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(4\cdot 2^{x}-\frac{7}{x}\right)\,\mathrm{d}x=\frac{4\cdot 2^{x}}{\ln\left(2\right)}-7\ln\left|x\right|+C
\]

### int.log — 1/x

Level 1

#### 127. `int.log.basic.scaled`

**Integrate.**

\[
\int \frac{6}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{6}{x}\,\mathrm{d}x=6\ln\left|x\right|+C
\]

**Hint 1.** The integral of 1/x is ln|x|. The bars are needed because x can be negative.

**Hint 2.**

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{6}{x}\,\mathrm{d}x=6\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{6}{x}\,\mathrm{d}x=6\ln\left|x\right|+C
\]

#### 128. `int.log.basic.divided`

**Integrate.**

\[
\int \frac{5}{8x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{5}{8x}\,\mathrm{d}x=\frac{5\ln\left|x\right|}{8}+C
\]

**Hint 1.** The integral of 1/x is ln|x|. The bars are needed because x can be negative.

**Hint 2.**

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{5}{8x}\,\mathrm{d}x=\frac{5}{8}\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{5}{8x}\,\mathrm{d}x=\frac{5\ln\left|x\right|}{8}+C
\]

#### 129. `int.log.mix.with_function`

**Integrate.**

\[
\int \left(\frac{2}{x}-4\sin\left(x\right)\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\frac{2}{x}-4\sin\left(x\right)\right)\,\mathrm{d}x=2\ln\left|x\right|+4\cos\left(x\right)+C
\]

**Hint 1.** Integrate each term separately. The integral of 1/x is ln|x|. For a trig term, read the derivative table backwards.

**Hint 2.**

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad \sin\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(\frac{2}{x}-4\sin\left(x\right)\right)\,\mathrm{d}x=2\int \mathrm{d}\left(\ln\left|x\right|\right)-4\int \mathrm{d}\left(-\cos\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\frac{2}{x}-4\sin\left(x\right)\right)\,\mathrm{d}x=2\ln\left|x\right|+4\cos\left(x\right)+C
\]

#### 130. `int.log.mix.with_arctan`

**Integrate.**

\[
\int \left(\frac{7}{x}+\frac{4}{1+x^{2}}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\frac{7}{x}+\frac{4}{1+x^{2}}\right)\,\mathrm{d}x=7\ln\left|x\right|+4\arctan\left(x\right)+C
\]

**Hint 1.** Integrate each term separately. The integral of 1/x is ln|x|. 1/(1+x²) is the derivative of arctan x.

**Hint 2.**

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad \frac{1}{1+x^{2}}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(\frac{7}{x}+\frac{4}{1+x^{2}}\right)\,\mathrm{d}x=7\int \mathrm{d}\left(\ln\left|x\right|\right)+4\int \mathrm{d}\left(\arctan\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\frac{7}{x}+\frac{4}{1+x^{2}}\right)\,\mathrm{d}x=7\ln\left|x\right|+4\arctan\left(x\right)+C
\]

### int.trig — Trig pairs

Level 1

#### 131. `int.trig.basic.sine_cosine`

**Integrate.**

\[
\int 2\sin\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 2\sin\left(x\right)\,\mathrm{d}x=-2\cos\left(x\right)+C
\]

**Hint 1.** Read the derivative table backwards: which trig function has this derivative?

**Hint 2.**

\[
\sin\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int 2\sin\left(x\right)\,\mathrm{d}x=2\int \mathrm{d}\left(-\cos\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int 2\sin\left(x\right)\,\mathrm{d}x=-2\cos\left(x\right)+C
\]

#### 132. `int.trig.basic.squares`

**Integrate.**

\[
\int \left(\sec\left(x\right)\right)^{2}\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\sec\left(x\right)\right)^{2}\,\mathrm{d}x=\tan\left(x\right)+C
\]

**Hint 1.** Read the derivative table backwards: which trig function has this derivative?

**Hint 2.**

\[
\left(\sec\left(x\right)\right)^{2}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ).

\[
\int \left(\sec\left(x\right)\right)^{2}\,\mathrm{d}x=\int \mathrm{d}\left(\tan\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\sec\left(x\right)\right)^{2}\,\mathrm{d}x=\tan\left(x\right)+C
\]

#### 133. `int.trig.basic.products`

**Integrate.**

\[
\int 4\csc\left(x\right)\cdot \cot\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 4\csc\left(x\right)\cdot \cot\left(x\right)\,\mathrm{d}x=-4\csc\left(x\right)+C
\]

**Hint 1.** Read the derivative table backwards: which trig function has this derivative?

**Hint 2.**

\[
\csc\left(x\right)\cdot \cot\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int 4\csc\left(x\right)\cdot \cot\left(x\right)\,\mathrm{d}x=4\int \mathrm{d}\left(-\csc\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int 4\csc\left(x\right)\cdot \cot\left(x\right)\,\mathrm{d}x=-4\csc\left(x\right)+C
\]

#### 134. `int.trig.mix.with_power`

**Integrate.**

\[
\int \left(3\cos\left(x\right)-8x^{3}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(3\cos\left(x\right)-8x^{3}\right)\,\mathrm{d}x=3\sin\left(x\right)-2x^{4}+C
\]

**Hint 1.** Integrate each term separately. For a trig term, read the derivative table backwards. For xⁿ, add one to the exponent, then divide by the new exponent.

**Hint 2.**

\[
\cos\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad x^{3}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(3\cos\left(x\right)-8x^{3}\right)\,\mathrm{d}x=3\int \mathrm{d}\left(\sin\left(x\right)\right)-8\int \mathrm{d}\left(\frac{x^{4}}{4}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(3\cos\left(x\right)-8x^{3}\right)\,\mathrm{d}x=3\sin\left(x\right)-2x^{4}+C
\]

#### 135. `int.trig.mix.with_exponential`

**Integrate.**

\[
\int \left(2e^{x}-3\sec\left(x\right)\cdot \tan\left(x\right)\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(2e^{x}-3\sec\left(x\right)\cdot \tan\left(x\right)\right)\,\mathrm{d}x=2e^{x}-3\sec\left(x\right)+C
\]

**Hint 1.** Integrate each term separately. The integral of eˣ is eˣ. For a trig term, read the derivative table backwards.

**Hint 2.**

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad \sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(2e^{x}-3\sec\left(x\right)\cdot \tan\left(x\right)\right)\,\mathrm{d}x=2\int \mathrm{d}\left(e^{x}\right)-3\int \mathrm{d}\left(\sec\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(2e^{x}-3\sec\left(x\right)\cdot \tan\left(x\right)\right)\,\mathrm{d}x=2e^{x}-3\sec\left(x\right)+C
\]

### int.arc — arctan and arcsin forms

Level 1

#### 136. `int.arc.basic.arctan`

**Integrate.**

\[
\int \frac{1}{2\left(1+x^{2}\right)}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{1}{2\left(1+x^{2}\right)}\,\mathrm{d}x=\frac{\arctan\left(x\right)}{2}+C
\]

**Hint 1.** 1/(1+x²) is the derivative of arctan x, and 1/√(1−x²) is the derivative of arcsin x.

**Hint 2.**

\[
\frac{1}{1+x^{2}}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{1}{2\left(1+x^{2}\right)}\,\mathrm{d}x=\frac{1}{2}\int \mathrm{d}\left(\arctan\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{1}{2\left(1+x^{2}\right)}\,\mathrm{d}x=\frac{\arctan\left(x\right)}{2}+C
\]

#### 137. `int.arc.basic.arcsin`

**Integrate.**

\[
\int \frac{8}{\sqrt{1-x^{2}}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{8}{\sqrt{1-x^{2}}}\,\mathrm{d}x=8\arcsin\left(x\right)+C
\]

**Hint 1.** 1/(1+x²) is the derivative of arctan x, and 1/√(1−x²) is the derivative of arcsin x.

**Hint 2.**

\[
\frac{1}{\sqrt{1-x^{2}}}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{8}{\sqrt{1-x^{2}}}\,\mathrm{d}x=8\int \mathrm{d}\left(\arcsin\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{8}{\sqrt{1-x^{2}}}\,\mathrm{d}x=8\arcsin\left(x\right)+C
\]

#### 138. `int.arc.mix.with_power`

**Integrate.**

\[
\int \left(\frac{3}{1+x^{2}}-9x^{2}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\frac{3}{1+x^{2}}-9x^{2}\right)\,\mathrm{d}x=3\arctan\left(x\right)-3x^{3}+C
\]

**Hint 1.** Integrate each term separately. 1/(1+x²) is the derivative of arctan x. For xⁿ, add one to the exponent, then divide by the new exponent.

**Hint 2.**

\[
\frac{1}{1+x^{2}}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad x^{2}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(\frac{3}{1+x^{2}}-9x^{2}\right)\,\mathrm{d}x=3\int \mathrm{d}\left(\arctan\left(x\right)\right)-9\int \mathrm{d}\left(\frac{x^{3}}{3}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\frac{3}{1+x^{2}}-9x^{2}\right)\,\mathrm{d}x=3\arctan\left(x\right)-3x^{3}+C
\]

#### 139. `int.arc.mix.with_function`

**Integrate.**

\[
\int \left(\frac{1}{1+x^{2}}+4e^{x}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\frac{1}{1+x^{2}}+4e^{x}\right)\,\mathrm{d}x=\arctan\left(x\right)+4e^{x}+C
\]

**Hint 1.** Integrate each term separately. 1/(1+x²) is the derivative of arctan x. The integral of eˣ is eˣ.

**Hint 2.**

\[
\frac{1}{1+x^{2}}\,\mathrm{d}x=\mathrm{d}\left(\square\right),\quad e^{x}\,\mathrm{d}x=\mathrm{d}\left(\square\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(\frac{1}{1+x^{2}}+4e^{x}\right)\,\mathrm{d}x=\int \mathrm{d}\left(\arctan\left(x\right)\right)+4\int \mathrm{d}\left(e^{x}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\frac{1}{1+x^{2}}+4e^{x}\right)\,\mathrm{d}x=\arctan\left(x\right)+4e^{x}+C
\]

### int.sum — Split, expand, divide

Level 2

#### 140. `int.sum.basic.polynomial`

**Integrate.**

\[
\int \left(8x^{3}-4x-3\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(8x^{3}-4x-3\right)\,\mathrm{d}x=2x^{4}-2x^{2}-3x+C
\]

**Hint 1.** Integrate each term separately.

**Hint 2.**

\[
\int \left(8x^{3}-4x-3\right)\,\mathrm{d}x=8\int x^{3}\,\mathrm{d}x-4\int x\,\mathrm{d}x-3\int \mathrm{d}x
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(8x^{3}-4x-3\right)\,\mathrm{d}x=8\int \mathrm{d}\left(\frac{x^{4}}{4}\right)-4\int \mathrm{d}\left(\frac{x^{2}}{2}\right)-3\int \mathrm{d}\left(x\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(8x^{3}-4x-3\right)\,\mathrm{d}x=2x^{4}-2x^{2}-3x+C
\]

#### 141. `int.sum.basic.expand_root`

**Integrate.**

\[
\int \sqrt{x}\cdot \left(5x-3\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \sqrt{x}\cdot \left(5x-3\right)\,\mathrm{d}x=2x^{\frac{5}{2}}-2x^{\frac{3}{2}}+C
\]

**Hint 1.** There is no product rule for integrals. Expand the product first.

**Hint 2.**

\[
\sqrt{x}\cdot \left(5x-3\right)=5x^{\frac{3}{2}}-3x^{\frac{1}{2}}
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \sqrt{x}\cdot \left(5x-3\right)\,\mathrm{d}x=5\int \mathrm{d}\left(\frac{2x^{\frac{5}{2}}}{5}\right)-3\int \mathrm{d}\left(\frac{2x^{\frac{3}{2}}}{3}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \sqrt{x}\cdot \left(5x-3\right)\,\mathrm{d}x=2x^{\frac{5}{2}}-2x^{\frac{3}{2}}+C
\]

#### 142. `int.sum.basic.expand_product`

**Integrate.**

\[
\int \left(x-9\right)\cdot \left(x+7\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(x-9\right)\cdot \left(x+7\right)\,\mathrm{d}x=\frac{x^{3}}{3}-x^{2}-63x+C
\]

**Hint 1.** There is no product rule for integrals. Expand the product first.

**Hint 2.**

\[
\left(x-9\right)\cdot \left(x+7\right)=x^{2}-2x-63
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(x-9\right)\cdot \left(x+7\right)\,\mathrm{d}x=\int \mathrm{d}\left(\frac{x^{3}}{3}\right)-2\int \mathrm{d}\left(\frac{x^{2}}{2}\right)-63\int \mathrm{d}\left(x\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(x-9\right)\cdot \left(x+7\right)\,\mathrm{d}x=\frac{x^{3}}{3}-x^{2}-63x+C
\]

#### 143. `int.sum.basic.divide_power`

**Integrate.**

\[
\int \frac{2x^{2}+7x-6}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2x^{2}+7x-6}{x}\,\mathrm{d}x=x^{2}+7x-6\ln\left|x\right|+C
\]

**Hint 1.** The bottom is one term. Divide each term of the top by it first.

**Hint 2.**

\[
\frac{2x^{2}+7x-6}{x}=2x+7-\frac{6}{x}
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \frac{2x^{2}+7x-6}{x}\,\mathrm{d}x=2\int \mathrm{d}\left(\frac{x^{2}}{2}\right)+7\int \mathrm{d}\left(x\right)-6\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{2x^{2}+7x-6}{x}\,\mathrm{d}x=x^{2}+7x-6\ln\left|x\right|+C
\]

#### 144. `int.sum.basic.divide_root`

**Integrate.**

\[
\int \frac{6x-5}{\sqrt{x}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{6x-5}{\sqrt{x}}\,\mathrm{d}x=4x^{\frac{3}{2}}-10\sqrt{x}+C
\]

**Hint 1.** The bottom is one term. Divide each term of the top by it first.

**Hint 2.**

\[
\frac{6x-5}{\sqrt{x}}=6x^{\frac{1}{2}}-5x^{-\frac{1}{2}}
\]

**Hint 3 (worked solution).**

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{\frac{1}{2}}}{\frac{1}{2}}=2\sqrt{x}
\]

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \frac{6x-5}{\sqrt{x}}\,\mathrm{d}x=6\int \mathrm{d}\left(\frac{2x^{\frac{3}{2}}}{3}\right)-5\int \mathrm{d}\left(2\sqrt{x}\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{6x-5}{\sqrt{x}}\,\mathrm{d}x=4x^{\frac{3}{2}}-10\sqrt{x}+C
\]

#### 145. `int.sum.mix.table_terms`

**Integrate.**

\[
\int \left(\frac{6}{x^{2}}+8e^{x}-\frac{6}{x}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(\frac{6}{x^{2}}+8e^{x}-\frac{6}{x}\right)\,\mathrm{d}x=-\frac{6}{x}+8e^{x}-6\ln\left|x\right|+C
\]

**Hint 1.** Integrate each term separately.

**Hint 2.**

\[
\int \left(\frac{6}{x^{2}}+8e^{x}-\frac{6}{x}\right)\,\mathrm{d}x=6\int x^{-2}\,\mathrm{d}x+8\int e^{x}\,\mathrm{d}x-6\int \frac{1}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write 1/xⁿ as x⁻ⁿ.

\[
\frac{6}{x^{2}}+8e^{x}-\frac{6}{x}=6x^{-2}+8e^{x}-\frac{6}{x}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{-1}}{-1}=-\frac{1}{x}
\]

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \left(\frac{6}{x^{2}}+8e^{x}-\frac{6}{x}\right)\,\mathrm{d}x=6\int \mathrm{d}\left(-\frac{1}{x}\right)+8\int \mathrm{d}\left(e^{x}\right)-6\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \left(\frac{6}{x^{2}}+8e^{x}-\frac{6}{x}\right)\,\mathrm{d}x=-\frac{6}{x}+8e^{x}-6\ln\left|x\right|+C
\]

#### 146. `int.sum.mix.divide_exponential`

**Integrate.**

\[
\int \frac{9x\cdot e^{x}+2}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{9x\cdot e^{x}+2}{x}\,\mathrm{d}x=9e^{x}+2\ln\left|x\right|+C
\]

**Hint 1.** The bottom is one term. Divide each term of the top by it first.

**Hint 2.**

\[
\frac{9x\cdot e^{x}+2}{x}=9e^{x}+\frac{2}{x}
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \frac{9x\cdot e^{x}+2}{x}\,\mathrm{d}x=9\int \mathrm{d}\left(e^{x}\right)+2\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \frac{9x\cdot e^{x}+2}{x}\,\mathrm{d}x=9e^{x}+2\ln\left|x\right|+C
\]

#### 147. `int.sum.mix.expand_trig`

**Integrate.**

\[
\int \csc\left(x\right)\cdot \left(7\csc\left(x\right)-\cot\left(x\right)\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \csc\left(x\right)\cdot \left(7\csc\left(x\right)-\cot\left(x\right)\right)\,\mathrm{d}x=-7\cot\left(x\right)+\csc\left(x\right)+C
\]

**Hint 1.** There is no product rule for integrals. Expand the product first.

**Hint 2.**

\[
\csc\left(x\right)\cdot \left(7\csc\left(x\right)-\cot\left(x\right)\right)=7\left(\csc\left(x\right)\right)^{2}-\csc\left(x\right)\cdot \cot\left(x\right)
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int \csc\left(x\right)\cdot \left(7\csc\left(x\right)-\cot\left(x\right)\right)\,\mathrm{d}x=7\int \mathrm{d}\left(-\cot\left(x\right)\right)-\int \mathrm{d}\left(-\csc\left(x\right)\right)
\]

The integral of d( ) is the function inside. Add C.

\[
\int \csc\left(x\right)\cdot \left(7\csc\left(x\right)-\cot\left(x\right)\right)\,\mathrm{d}x=-7\cot\left(x\right)+\csc\left(x\right)+C
\]

### int.linear — Linear inside

Level 2

#### 148. `int.linear.basic.power`

**Integrate.**

\[
\int \left(3x-8\right)^{2}\,\mathrm{d}x
\]

**Key.**

\[
\int \left(3x-8\right)^{2}\,\mathrm{d}x=\frac{\left(3x-8\right)^{3}}{9}+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
a=3,\quad \mathrm{d}x=\frac{1}{3}\,\mathrm{d}\left(3x-8\right)
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int \left(3x-8\right)^{2}\,\mathrm{d}x=\frac{1}{3}\int \left(3x-8\right)^{2}\,\mathrm{d}\left(3x-8\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int \left(3x-8\right)^{2}\,\mathrm{d}x=\frac{\left(3x-8\right)^{3}}{9}+C
\]

#### 149. `int.linear.basic.root`

**Integrate.**

\[
\int \sqrt{3x-2}\,\mathrm{d}x
\]

**Key.**

\[
\int \sqrt{3x-2}\,\mathrm{d}x=\frac{2\left(3x-2\right)^{\frac{3}{2}}}{9}+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
a=3,\quad \mathrm{d}x=\frac{1}{3}\,\mathrm{d}\left(3x-2\right)
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int \sqrt{3x-2}\,\mathrm{d}x=\frac{1}{3}\int \sqrt{3x-2}\,\mathrm{d}\left(3x-2\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int \sqrt{3x-2}\,\mathrm{d}x=\frac{2\left(3x-2\right)^{\frac{3}{2}}}{9}+C
\]

#### 150. `int.linear.basic.exponential`

**Integrate.**

\[
\int 3e^{-3x}\,\mathrm{d}x
\]

**Key.**

\[
\int 3e^{-3x}\,\mathrm{d}x=-e^{-3x}+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
a=-3,\quad \mathrm{d}x=-\frac{1}{3}\,\mathrm{d}\left(-3x\right)
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int 3e^{-3x}\,\mathrm{d}x=-\int e^{-3x}\,\mathrm{d}\left(-3x\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 3e^{-3x}\,\mathrm{d}x=-e^{-3x}+C
\]

#### 151. `int.linear.basic.sine_cosine`

**Integrate.**

\[
\int 3\sin\left(3x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 3\sin\left(3x\right)\,\mathrm{d}x=-\cos\left(3x\right)+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
a=3,\quad \mathrm{d}x=\frac{1}{3}\,\mathrm{d}\left(3x\right)
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int 3\sin\left(3x\right)\,\mathrm{d}x=\int \sin\left(3x\right)\,\mathrm{d}\left(3x\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 3\sin\left(3x\right)\,\mathrm{d}x=-\cos\left(3x\right)+C
\]

#### 152. `int.linear.mix.log`

**Integrate.**

\[
\int \frac{8}{3-4x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{8}{3-4x}\,\mathrm{d}x=-2\ln\left|3-4x\right|+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
a=-4,\quad \mathrm{d}x=-\frac{1}{4}\,\mathrm{d}\left(3-4x\right)
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int \frac{8}{3-4x}\,\mathrm{d}x=-2\int \frac{1}{3-4x}\,\mathrm{d}\left(3-4x\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int \frac{8}{3-4x}\,\mathrm{d}x=-2\ln\left|3-4x\right|+C
\]

#### 153. `int.linear.mix.reciprocal_power`

**Integrate.**

\[
\int \frac{9}{\left(x-1\right)^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{9}{\left(x-1\right)^{2}}\,\mathrm{d}x=-\frac{9}{x-1}+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
\frac{1}{\left(x-1\right)^{2}}=\left(x-1\right)^{-2},\quad \mathrm{d}x=\mathrm{d}\left(x-1\right)
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{9}{\left(x-1\right)^{2}}=9\left(x-1\right)^{-2}
\]

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int \frac{9}{\left(x-1\right)^{2}}\,\mathrm{d}x=9\int \left(x-1\right)^{-2}\,\mathrm{d}\left(x-1\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(x-1\right)^{-1}}{-1}=-\frac{1}{x-1}
\]

Use the table with the inside in the place of x. Add C.

\[
\int \frac{9}{\left(x-1\right)^{2}}\,\mathrm{d}x=-\frac{9}{x-1}+C
\]

#### 154. `int.linear.mix.trig_pairs`

**Integrate.**

\[
\int 8\csc\left(4x\right)\cdot \cot\left(4x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 8\csc\left(4x\right)\cdot \cot\left(4x\right)\,\mathrm{d}x=-2\csc\left(4x\right)+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
a=4,\quad \mathrm{d}x=\frac{1}{4}\,\mathrm{d}\left(4x\right)
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int 8\csc\left(4x\right)\cdot \cot\left(4x\right)\,\mathrm{d}x=2\int \csc\left(4x\right)\cdot \cot\left(4x\right)\,\mathrm{d}\left(4x\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 8\csc\left(4x\right)\cdot \cot\left(4x\right)\,\mathrm{d}x=-2\csc\left(4x\right)+C
\]

#### 155. `int.linear.mix.exponential_and_trig`

**Integrate.**

\[
\int \left(4e^{-4x}+2\cos\left(5x\right)\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(4e^{-4x}+2\cos\left(5x\right)\right)\,\mathrm{d}x=-e^{-4x}+\frac{2\sin\left(5x\right)}{5}+C
\]

**Hint 1.** When ax+b stands in the place of x, use the table and divide by a.

**Hint 2.**

\[
e^{-4x}\,\mathrm{d}x=-\frac{1}{4}e^{-4x}\,\mathrm{d}\left(-4x\right),\quad \cos\left(5x\right)\,\mathrm{d}x=\frac{1}{5}\cos\left(5x\right)\,\mathrm{d}\left(5x\right)
\]

**Hint 3 (worked solution).**

Each inside is linear, so each d(inside) is a number times dx.

\[
\int \left(4e^{-4x}+2\cos\left(5x\right)\right)\,\mathrm{d}x=-\int e^{-4x}\,\mathrm{d}\left(-4x\right)+\frac{2}{5}\int \cos\left(5x\right)\,\mathrm{d}\left(5x\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int \left(4e^{-4x}+2\cos\left(5x\right)\right)\,\mathrm{d}x=-e^{-4x}+\frac{2\sin\left(5x\right)}{5}+C
\]

### int.sub — Polynomial inside

Level 3

#### 156. `int.sub.basic.power`

**Integrate.**

\[
\int 2x\cdot \left(x^{2}+6\right)^{3}\,\mathrm{d}x
\]

**Key.**

\[
\int 2x\cdot \left(x^{2}+6\right)^{3}\,\mathrm{d}x=\frac{\left(x^{2}+6\right)^{4}}{4}+C
\]

**Hint 1.** Let u be the inside function. The other factor is its derivative, or a constant times it.

**Hint 2.**

\[
u=x^{2}+6,\quad \mathrm{d}u=2x\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
2x\,\mathrm{d}x=\mathrm{d}\left(x^{2}+6\right)
\]

Write the integral with d( ).

\[
\int 2x\cdot \left(x^{2}+6\right)^{3}\,\mathrm{d}x=\int \left(x^{2}+6\right)^{3}\,\mathrm{d}\left(x^{2}+6\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 2x\cdot \left(x^{2}+6\right)^{3}\,\mathrm{d}x=\frac{\left(x^{2}+6\right)^{4}}{4}+C
\]

#### 157. `int.sub.basic.function`

**Integrate.**

\[
\int 3x^{2}\cdot \sin\left(x^{3}-7\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 3x^{2}\cdot \sin\left(x^{3}-7\right)\,\mathrm{d}x=-\cos\left(x^{3}-7\right)+C
\]

**Hint 1.** Let u be the inside function. The other factor is its derivative, or a constant times it.

**Hint 2.**

\[
u=x^{3}-7,\quad \mathrm{d}u=3x^{2}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
3x^{2}\,\mathrm{d}x=\mathrm{d}\left(x^{3}-7\right)
\]

Write the integral with d( ).

\[
\int 3x^{2}\cdot \sin\left(x^{3}-7\right)\,\mathrm{d}x=\int \sin\left(x^{3}-7\right)\,\mathrm{d}\left(x^{3}-7\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 3x^{2}\cdot \sin\left(x^{3}-7\right)\,\mathrm{d}x=-\cos\left(x^{3}-7\right)+C
\]

#### 158. `int.sub.mix.power`

**Integrate.**

\[
\int 8x^{2}\cdot \left(x^{3}+9\right)^{6}\,\mathrm{d}x
\]

**Key.**

\[
\int 8x^{2}\cdot \left(x^{3}+9\right)^{6}\,\mathrm{d}x=\frac{8\left(x^{3}+9\right)^{7}}{21}+C
\]

**Hint 1.** Let u be the inside function. The other factor is its derivative, or a constant times it.

**Hint 2.**

\[
u=x^{3}+9,\quad \mathrm{d}u=3x^{2}\,\mathrm{d}x,\quad x^{2}\,\mathrm{d}x=\frac{1}{3}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x^{2}\,\mathrm{d}x=\frac{1}{3}\,\mathrm{d}\left(x^{3}+9\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int 8x^{2}\cdot \left(x^{3}+9\right)^{6}\,\mathrm{d}x=\frac{8}{3}\int \left(x^{3}+9\right)^{6}\,\mathrm{d}\left(x^{3}+9\right)
\]

Multiply the result from the table by the constant in front.

\[
\frac{8}{3}\cdot \frac{\left(x^{3}+9\right)^{7}}{7}=\frac{8\left(x^{3}+9\right)^{7}}{21}
\]

This is the antiderivative. Add C.

\[
\int 8x^{2}\cdot \left(x^{3}+9\right)^{6}\,\mathrm{d}x=\frac{8\left(x^{3}+9\right)^{7}}{21}+C
\]

#### 159. `int.sub.mix.root`

**Integrate.**

\[
\int \frac{x}{\sqrt{x^{2}+2}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{x}{\sqrt{x^{2}+2}}\,\mathrm{d}x=\sqrt{x^{2}+2}+C
\]

**Hint 1.** Let u be the inside function. The other factor is its derivative, or a constant times it.

**Hint 2.**

\[
u=x^{2}+2,\quad \mathrm{d}u=2x\,\mathrm{d}x,\quad x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

Write the root as a power.

\[
\frac{1}{\sqrt{x^{2}+2}}=\left(x^{2}+2\right)^{-\frac{1}{2}}
\]

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}\left(x^{2}+2\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{x}{\sqrt{x^{2}+2}}\,\mathrm{d}x=\frac{1}{2}\int \left(x^{2}+2\right)^{-\frac{1}{2}}\,\mathrm{d}\left(x^{2}+2\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(x^{2}+2\right)^{\frac{1}{2}}}{\frac{1}{2}}=2\sqrt{x^{2}+2}
\]

Multiply the result from the table by the constant in front.

\[
\frac{1}{2}\cdot 2\sqrt{x^{2}+2}=\sqrt{x^{2}+2}
\]

This is the antiderivative. Add C.

\[
\int \frac{x}{\sqrt{x^{2}+2}}\,\mathrm{d}x=\sqrt{x^{2}+2}+C
\]

#### 160. `int.sub.mix.reciprocal_power`

**Integrate.**

\[
\int \frac{7x}{\left(x^{2}+5\right)^{4}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{7x}{\left(x^{2}+5\right)^{4}}\,\mathrm{d}x=-\frac{7}{6\left(x^{2}+5\right)^{3}}+C
\]

**Hint 1.** Let u be the inside function. The other factor is its derivative, or a constant times it.

**Hint 2.**

\[
u=x^{2}+5,\quad \mathrm{d}u=2x\,\mathrm{d}x,\quad x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{1}{\left(x^{2}+5\right)^{4}}=\left(x^{2}+5\right)^{-4}
\]

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}\left(x^{2}+5\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{7x}{\left(x^{2}+5\right)^{4}}\,\mathrm{d}x=\frac{7}{2}\int \left(x^{2}+5\right)^{-4}\,\mathrm{d}\left(x^{2}+5\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(x^{2}+5\right)^{-3}}{-3}=-\frac{1}{3\left(x^{2}+5\right)^{3}}
\]

Multiply the result from the table by the constant in front.

\[
\frac{7}{2}\cdot \left(-\frac{1}{3\left(x^{2}+5\right)^{3}}\right)=-\frac{7}{6\left(x^{2}+5\right)^{3}}
\]

This is the antiderivative. Add C.

\[
\int \frac{7x}{\left(x^{2}+5\right)^{4}}\,\mathrm{d}x=-\frac{7}{6\left(x^{2}+5\right)^{3}}+C
\]

#### 161. `int.sub.mix.function`

**Integrate.**

\[
\int 2x^{2}\cdot \cos\left(x^{3}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 2x^{2}\cdot \cos\left(x^{3}\right)\,\mathrm{d}x=\frac{2\sin\left(x^{3}\right)}{3}+C
\]

**Hint 1.** Let u be the inside function. The other factor is its derivative, or a constant times it.

**Hint 2.**

\[
u=x^{3},\quad \mathrm{d}u=3x^{2}\,\mathrm{d}x,\quad x^{2}\,\mathrm{d}x=\frac{1}{3}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x^{2}\,\mathrm{d}x=\frac{1}{3}\,\mathrm{d}\left(x^{3}\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int 2x^{2}\cdot \cos\left(x^{3}\right)\,\mathrm{d}x=\frac{2}{3}\int \cos\left(x^{3}\right)\,\mathrm{d}\left(x^{3}\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 2x^{2}\cdot \cos\left(x^{3}\right)\,\mathrm{d}x=\frac{2\sin\left(x^{3}\right)}{3}+C
\]

### int.sub-fn — eˣ, ln x, trig or √x inside

Level 3

#### 162. `int.sub-fn.basic.trig_power`

**Integrate.**

\[
\int 6\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x
\]

**Key.**

\[
\int 6\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=-\left(\cos\left(x\right)\right)^{6}+C
\]

**Hint 1.** Look for a function and its derivative: −sin x is the derivative of cos x.

**Hint 2.**

\[
u=\cos\left(x\right),\quad \mathrm{d}u=-\sin\left(x\right)\,\mathrm{d}x,\quad \sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
\sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}\left(\cos\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int 6\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=-6\int \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}\left(\cos\left(x\right)\right)
\]

Multiply the result from the table by the constant in front.

\[
-6\cdot \frac{\left(\cos\left(x\right)\right)^{6}}{6}=-\left(\cos\left(x\right)\right)^{6}
\]

This is the antiderivative. Add C.

\[
\int 6\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=-\left(\cos\left(x\right)\right)^{6}+C
\]

#### 163. `int.sub-fn.basic.log_power`

**Integrate.**

\[
\int \frac{5\left(\ln\left(x\right)\right)^{4}}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{5\left(\ln\left(x\right)\right)^{4}}{x}\,\mathrm{d}x=\left(\ln\left(x\right)\right)^{5}+C
\]

**Hint 1.** Look for a function and its derivative: 1/x is the derivative of ln x.

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\ln\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{5\left(\ln\left(x\right)\right)^{4}}{x}\,\mathrm{d}x=5\int \left(\ln\left(x\right)\right)^{4}\,\mathrm{d}\left(\ln\left(x\right)\right)
\]

Multiply the result from the table by the constant in front.

\[
5\cdot \frac{\left(\ln\left(x\right)\right)^{5}}{5}=\left(\ln\left(x\right)\right)^{5}
\]

This is the antiderivative. Add C.

\[
\int \frac{5\left(\ln\left(x\right)\right)^{4}}{x}\,\mathrm{d}x=\left(\ln\left(x\right)\right)^{5}+C
\]

#### 164. `int.sub-fn.basic.exponential_power`

**Integrate.**

\[
\int e^{x}\cdot \left(e^{x}+8\right)^{5}\,\mathrm{d}x
\]

**Key.**

\[
\int e^{x}\cdot \left(e^{x}+8\right)^{5}\,\mathrm{d}x=\frac{\left(e^{x}+8\right)^{6}}{6}+C
\]

**Hint 1.** Look for a function and its derivative: eˣ is its own derivative.

**Hint 2.**

\[
u=e^{x}+8,\quad \mathrm{d}u=e^{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(e^{x}+8\right)
\]

Write the integral with d( ).

\[
\int e^{x}\cdot \left(e^{x}+8\right)^{5}\,\mathrm{d}x=\int \left(e^{x}+8\right)^{5}\,\mathrm{d}\left(e^{x}+8\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int e^{x}\cdot \left(e^{x}+8\right)^{5}\,\mathrm{d}x=\frac{\left(e^{x}+8\right)^{6}}{6}+C
\]

#### 165. `int.sub-fn.mix.exponential_of_trig`

**Integrate.**

\[
\int 4\sin\left(x\right)\cdot e^{\cos\left(x\right)}\,\mathrm{d}x
\]

**Key.**

\[
\int 4\sin\left(x\right)\cdot e^{\cos\left(x\right)}\,\mathrm{d}x=-4e^{\cos\left(x\right)}+C
\]

**Hint 1.** Look for a function and its derivative: −sin x is the derivative of cos x.

**Hint 2.**

\[
u=\cos\left(x\right),\quad \mathrm{d}u=-\sin\left(x\right)\,\mathrm{d}x,\quad \sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
\sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}\left(\cos\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int 4\sin\left(x\right)\cdot e^{\cos\left(x\right)}\,\mathrm{d}x=-4\int e^{\cos\left(x\right)}\,\mathrm{d}\left(\cos\left(x\right)\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 4\sin\left(x\right)\cdot e^{\cos\left(x\right)}\,\mathrm{d}x=-4e^{\cos\left(x\right)}+C
\]

#### 166. `int.sub-fn.mix.root_inside`

**Integrate.**

\[
\int \frac{4e^{\sqrt{x}}}{\sqrt{x}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{4e^{\sqrt{x}}}{\sqrt{x}}\,\mathrm{d}x=8e^{\sqrt{x}}+C
\]

**Hint 1.** Look for a function and its derivative: 1/(2√x) is the derivative of √x.

**Hint 2.**

\[
u=\sqrt{x},\quad \mathrm{d}u=\frac{1}{2\sqrt{x}}\,\mathrm{d}x,\quad \frac{1}{\sqrt{x}}\,\mathrm{d}x=2\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
\frac{1}{\sqrt{x}}\,\mathrm{d}x=2\,\mathrm{d}\left(\sqrt{x}\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{4e^{\sqrt{x}}}{\sqrt{x}}\,\mathrm{d}x=8\int e^{\sqrt{x}}\,\mathrm{d}\left(\sqrt{x}\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int \frac{4e^{\sqrt{x}}}{\sqrt{x}}\,\mathrm{d}x=8e^{\sqrt{x}}+C
\]

#### 167. `int.sub-fn.mix.trig_of_exponential`

**Integrate.**

\[
\int 4e^{x}\cdot \cos\left(e^{x}-4\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 4e^{x}\cdot \cos\left(e^{x}-4\right)\,\mathrm{d}x=4\sin\left(e^{x}-4\right)+C
\]

**Hint 1.** Look for a function and its derivative: eˣ is its own derivative.

**Hint 2.**

\[
u=e^{x}-4,\quad \mathrm{d}u=e^{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(e^{x}-4\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int 4e^{x}\cdot \cos\left(e^{x}-4\right)\,\mathrm{d}x=4\int \cos\left(e^{x}-4\right)\,\mathrm{d}\left(e^{x}-4\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int 4e^{x}\cdot \cos\left(e^{x}-4\right)\,\mathrm{d}x=4\sin\left(e^{x}-4\right)+C
\]

#### 168. `int.sub-fn.mix.trig_of_log`

**Integrate.**

\[
\int \frac{2\cos\left(\ln\left(x\right)\right)}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2\cos\left(\ln\left(x\right)\right)}{x}\,\mathrm{d}x=2\sin\left(\ln\left(x\right)\right)+C
\]

**Hint 1.** Look for a function and its derivative: 1/x is the derivative of ln x.

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\ln\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{2\cos\left(\ln\left(x\right)\right)}{x}\,\mathrm{d}x=2\int \cos\left(\ln\left(x\right)\right)\,\mathrm{d}\left(\ln\left(x\right)\right)
\]

Use the table with the inside in the place of x. Add C.

\[
\int \frac{2\cos\left(\ln\left(x\right)\right)}{x}\,\mathrm{d}x=2\sin\left(\ln\left(x\right)\right)+C
\]

#### 169. `int.sub-fn.mix.log_reciprocal`

**Integrate.**

\[
\int \frac{8}{x\cdot \left(\ln\left(x\right)\right)^{3}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{8}{x\cdot \left(\ln\left(x\right)\right)^{3}}\,\mathrm{d}x=-\frac{4}{\left(\ln\left(x\right)\right)^{2}}+C
\]

**Hint 1.** Look for a function and its derivative: 1/x is the derivative of ln x.

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{1}{\left(\ln\left(x\right)\right)^{3}}=\left(\ln\left(x\right)\right)^{-3}
\]

One factor is the derivative of the inside. Write this part with d( ).

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\ln\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{8}{x\cdot \left(\ln\left(x\right)\right)^{3}}\,\mathrm{d}x=8\int \left(\ln\left(x\right)\right)^{-3}\,\mathrm{d}\left(\ln\left(x\right)\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(\ln\left(x\right)\right)^{-2}}{-2}=-\frac{1}{2\left(\ln\left(x\right)\right)^{2}}
\]

Multiply the result from the table by the constant in front.

\[
8\left(-\frac{1}{2\left(\ln\left(x\right)\right)^{2}}\right)=-\frac{4}{\left(\ln\left(x\right)\right)^{2}}
\]

This is the antiderivative. Add C.

\[
\int \frac{8}{x\cdot \left(\ln\left(x\right)\right)^{3}}\,\mathrm{d}x=-\frac{4}{\left(\ln\left(x\right)\right)^{2}}+C
\]

### int.sub-log — Results with ln

Level 3

#### 170. `int.sub-log.basic.exact`

**Integrate.**

\[
\int \frac{2x+3}{x^{2}+3x+5}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2x+3}{x^{2}+3x+5}\,\mathrm{d}x=\ln\left(x^{2}+3x+5\right)+C
\]

**Hint 1.** When the top is the derivative of the bottom, or a constant times it, the integral is a multiple of ln|bottom|.

**Hint 2.**

\[
u=x^{2}+3x+5,\quad \mathrm{d}u=\left(2x+3\right)\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

The top is the derivative of the bottom. Write this part with d( ).

\[
\left(2x+3\right)\,\mathrm{d}x=\mathrm{d}\left(x^{2}+3x+5\right)
\]

Write the integral with d( ).

\[
\int \frac{2x+3}{x^{2}+3x+5}\,\mathrm{d}x=\int \frac{1}{x^{2}+3x+5}\,\mathrm{d}\left(x^{2}+3x+5\right)
\]

Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x. The bottom is always positive, so it needs no bars. Add C.

\[
\int \frac{2x+3}{x^{2}+3x+5}\,\mathrm{d}x=\ln\left(x^{2}+3x+5\right)+C
\]

#### 171. `int.sub-log.basic.tangent`

**Integrate.**

\[
\int \tan\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \tan\left(x\right)\,\mathrm{d}x=-\ln\left|\cos\left(x\right)\right|+C
\]

**Hint 1.** Write tan x as sin x/cos x. The top is then a constant times the derivative of the bottom.

**Hint 2.**

\[
u=\cos\left(x\right),\quad \mathrm{d}u=-\sin\left(x\right)\,\mathrm{d}x,\quad \sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}u
\]

**Hint 3 (worked solution).**

Write tan x as a fraction.

\[
\tan\left(x\right)=\frac{\sin\left(x\right)}{\cos\left(x\right)}
\]

The top is a constant times the derivative of the bottom. Write this part with d( ).

\[
\sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}\left(\cos\left(x\right)\right)
\]

Write the integral with d( ). The minus sign goes in front.

\[
\int \tan\left(x\right)\,\mathrm{d}x=-\int \frac{1}{\cos\left(x\right)}\,\mathrm{d}\left(\cos\left(x\right)\right)
\]

Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x. Add C.

\[
\int \tan\left(x\right)\,\mathrm{d}x=-\ln\left|\cos\left(x\right)\right|+C
\]

#### 172. `int.sub-log.mix.missing_constant`

**Integrate.**

\[
\int \frac{6x^{2}}{x^{3}+4}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{6x^{2}}{x^{3}+4}\,\mathrm{d}x=2\ln\left|x^{3}+4\right|+C
\]

**Hint 1.** When the top is the derivative of the bottom, or a constant times it, the integral is a multiple of ln|bottom|.

**Hint 2.**

\[
u=x^{3}+4,\quad \mathrm{d}u=3x^{2}\,\mathrm{d}x,\quad x^{2}\,\mathrm{d}x=\frac{1}{3}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

The top is a constant times the derivative of the bottom. Write this part with d( ).

\[
x^{2}\,\mathrm{d}x=\frac{1}{3}\,\mathrm{d}\left(x^{3}+4\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{6x^{2}}{x^{3}+4}\,\mathrm{d}x=2\int \frac{1}{x^{3}+4}\,\mathrm{d}\left(x^{3}+4\right)
\]

Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x. Add C.

\[
\int \frac{6x^{2}}{x^{3}+4}\,\mathrm{d}x=2\ln\left|x^{3}+4\right|+C
\]

#### 173. `int.sub-log.mix.exponential`

**Integrate.**

\[
\int \frac{2e^{x}}{e^{x}+6}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2e^{x}}{e^{x}+6}\,\mathrm{d}x=2\ln\left(e^{x}+6\right)+C
\]

**Hint 1.** When the top is the derivative of the bottom, or a constant times it, the integral is a multiple of ln|bottom|.

**Hint 2.**

\[
u=e^{x}+6,\quad \mathrm{d}u=e^{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

The top is a constant times the derivative of the bottom. Write this part with d( ).

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(e^{x}+6\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{2e^{x}}{e^{x}+6}\,\mathrm{d}x=2\int \frac{1}{e^{x}+6}\,\mathrm{d}\left(e^{x}+6\right)
\]

Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x. The bottom is always positive, so it needs no bars. Add C.

\[
\int \frac{2e^{x}}{e^{x}+6}\,\mathrm{d}x=2\ln\left(e^{x}+6\right)+C
\]

#### 174. `int.sub-log.mix.trig`

**Integrate.**

\[
\int \frac{2\cos\left(x\right)}{8+\sin\left(x\right)}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2\cos\left(x\right)}{8+\sin\left(x\right)}\,\mathrm{d}x=2\ln\left(8+\sin\left(x\right)\right)+C
\]

**Hint 1.** When the top is the derivative of the bottom, or a constant times it, the integral is a multiple of ln|bottom|.

**Hint 2.**

\[
u=8+\sin\left(x\right),\quad \mathrm{d}u=\cos\left(x\right)\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

The top is a constant times the derivative of the bottom. Write this part with d( ).

\[
\cos\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(8+\sin\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{2\cos\left(x\right)}{8+\sin\left(x\right)}\,\mathrm{d}x=2\int \frac{1}{8+\sin\left(x\right)}\,\mathrm{d}\left(8+\sin\left(x\right)\right)
\]

Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x. The bottom is always positive, so it needs no bars. Add C.

\[
\int \frac{2\cos\left(x\right)}{8+\sin\left(x\right)}\,\mathrm{d}x=2\ln\left(8+\sin\left(x\right)\right)+C
\]

### int.sub-back — An extra x

Level 3

#### 175. `int.sub-back.basic.power`

**Integrate.**

\[
\int x\cdot \left(x+9\right)^{6}\,\mathrm{d}x
\]

**Key.**

\[
\int x\cdot \left(x+9\right)^{6}\,\mathrm{d}x=\frac{\left(x+9\right)^{8}}{8}-\frac{9\left(x+9\right)^{7}}{7}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then expand.

**Hint 2.**

\[
u=x+9,\quad x=u-9,\quad \mathrm{d}u=\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=x+9,\quad x=u-9,\quad \mathrm{d}x=\mathrm{d}u
\]

Write every part of the integral with u.

\[
\int x\cdot \left(x+9\right)^{6}\,\mathrm{d}x=\int \left(u-9\right)\cdot u^{6}\,\mathrm{d}u
\]

Expand the product.

\[
\left(u-9\right)\cdot u^{6}=u^{7}-9u^{6}
\]

Integrate each term. Add C.

\[
\int \left(u^{7}-9u^{6}\right)\,\mathrm{d}u=\frac{u^{8}}{8}-\frac{9u^{7}}{7}+C
\]

Put x+9 back in the place of u.

\[
\int x\cdot \left(x+9\right)^{6}\,\mathrm{d}x=\frac{\left(x+9\right)^{8}}{8}-\frac{9\left(x+9\right)^{7}}{7}+C
\]

#### 176. `int.sub-back.basic.root`

**Integrate.**

\[
\int x\cdot \sqrt{x+9}\,\mathrm{d}x
\]

**Key.**

\[
\int x\cdot \sqrt{x+9}\,\mathrm{d}x=\frac{2\left(x+9\right)^{\frac{5}{2}}}{5}-6\left(x+9\right)^{\frac{3}{2}}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then expand.

**Hint 2.**

\[
u=x+9,\quad x=u-9,\quad \mathrm{d}u=\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=x+9,\quad x=u-9,\quad \mathrm{d}x=\mathrm{d}u
\]

Write every part of the integral with u.

\[
\int x\cdot \sqrt{x+9}\,\mathrm{d}x=\int \left(u-9\right)\cdot \sqrt{u}\,\mathrm{d}u
\]

Write √u as a power of u, then expand.

\[
\left(u-9\right)\cdot \sqrt{u}=u^{\frac{3}{2}}-9u^{\frac{1}{2}}
\]

Integrate each term. Add C.

\[
\int \left(u^{\frac{3}{2}}-9u^{\frac{1}{2}}\right)\,\mathrm{d}u=\frac{2u^{\frac{5}{2}}}{5}-6u^{\frac{3}{2}}+C
\]

Put x+9 back in the place of u.

\[
\int x\cdot \sqrt{x+9}\,\mathrm{d}x=\frac{2\left(x+9\right)^{\frac{5}{2}}}{5}-6\left(x+9\right)^{\frac{3}{2}}+C
\]

#### 177. `int.sub-back.basic.square`

**Integrate.**

\[
\int 12x\cdot \left(x-6\right)^{2}\,\mathrm{d}x
\]

**Key.**

\[
\int 12x\cdot \left(x-6\right)^{2}\,\mathrm{d}x=3\left(x-6\right)^{4}+24\left(x-6\right)^{3}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then expand.

**Hint 2.**

\[
u=x-6,\quad x=u+6,\quad \mathrm{d}u=\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=x-6,\quad x=u+6,\quad \mathrm{d}x=\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int 12x\cdot \left(x-6\right)^{2}\,\mathrm{d}x=12\int \left(u+6\right)\cdot u^{2}\,\mathrm{d}u
\]

Expand the product.

\[
\left(u+6\right)\cdot u^{2}=u^{3}+6u^{2}
\]

Integrate each term. Add C.

\[
12\int \left(u^{3}+6u^{2}\right)\,\mathrm{d}u=12\left(\frac{u^{4}}{4}+2u^{3}\right)+C
\]

Put x-6 back in the place of u. Multiply by the constant in front.

\[
\int 12x\cdot \left(x-6\right)^{2}\,\mathrm{d}x=3\left(x-6\right)^{4}+24\left(x-6\right)^{3}+C
\]

#### 178. `int.sub-back.basic.over_square`

**Integrate.**

\[
\int \frac{3x}{\left(x+9\right)^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{3x}{\left(x+9\right)^{2}}\,\mathrm{d}x=3\ln\left|x+9\right|+\frac{27}{x+9}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then divide each term of the top by the bottom.

**Hint 2.**

\[
u=x+9,\quad x=u-9,\quad \mathrm{d}u=\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=x+9,\quad x=u-9,\quad \mathrm{d}x=\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int \frac{3x}{\left(x+9\right)^{2}}\,\mathrm{d}x=3\int \frac{u-9}{u^{2}}\,\mathrm{d}u
\]

Divide each term of the top by the bottom.

\[
\frac{u-9}{u^{2}}=\frac{1}{u}-9u^{-2}
\]

Integrate each term. Add C.

\[
3\int \left(\frac{1}{u}-9u^{-2}\right)\,\mathrm{d}u=3\left(\ln\left|u\right|+\frac{9}{u}\right)+C
\]

Put x+9 back in the place of u. Multiply by the constant in front.

\[
\int \frac{3x}{\left(x+9\right)^{2}}\,\mathrm{d}x=3\ln\left|x+9\right|+\frac{27}{x+9}+C
\]

#### 179. `int.sub-back.mix.linear_power`

**Integrate.**

\[
\int x\cdot \left(3x+1\right)^{4}\,\mathrm{d}x
\]

**Key.**

\[
\int x\cdot \left(3x+1\right)^{4}\,\mathrm{d}x=\frac{\left(3x+1\right)^{6}}{54}-\frac{\left(3x+1\right)^{5}}{45}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then expand.

**Hint 2.**

\[
u=3x+1,\quad x=\frac{u-1}{3},\quad \mathrm{d}u=3\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=3x+1,\quad x=\frac{u-1}{3},\quad \mathrm{d}x=\frac{1}{3}\,\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int x\cdot \left(3x+1\right)^{4}\,\mathrm{d}x=\int \frac{u-1}{3}\cdot u^{4}\cdot \frac{1}{3}\,\mathrm{d}u=\frac{1}{9}\int \left(u-1\right)\cdot u^{4}\,\mathrm{d}u
\]

Expand the product.

\[
\left(u-1\right)\cdot u^{4}=u^{5}-u^{4}
\]

Integrate each term. Add C.

\[
\frac{1}{9}\int \left(u^{5}-u^{4}\right)\,\mathrm{d}u=\frac{1}{9}\cdot \left(\frac{u^{6}}{6}-\frac{u^{5}}{5}\right)+C
\]

Put 3x+1 back in the place of u. Multiply by the constant in front.

\[
\int x\cdot \left(3x+1\right)^{4}\,\mathrm{d}x=\frac{\left(3x+1\right)^{6}}{54}-\frac{\left(3x+1\right)^{5}}{45}+C
\]

#### 180. `int.sub-back.mix.linear_root`

**Integrate.**

\[
\int x\cdot \sqrt{2x+7}\,\mathrm{d}x
\]

**Key.**

\[
\int x\cdot \sqrt{2x+7}\,\mathrm{d}x=\frac{\left(2x+7\right)^{\frac{5}{2}}}{10}-\frac{7\left(2x+7\right)^{\frac{3}{2}}}{6}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then expand.

**Hint 2.**

\[
u=2x+7,\quad x=\frac{u-7}{2},\quad \mathrm{d}u=2\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=2x+7,\quad x=\frac{u-7}{2},\quad \mathrm{d}x=\frac{1}{2}\,\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int x\cdot \sqrt{2x+7}\,\mathrm{d}x=\int \frac{u-7}{2}\cdot \sqrt{u}\cdot \frac{1}{2}\,\mathrm{d}u=\frac{1}{4}\int \left(u-7\right)\cdot \sqrt{u}\,\mathrm{d}u
\]

Write √u as a power of u, then expand.

\[
\left(u-7\right)\cdot \sqrt{u}=u^{\frac{3}{2}}-7u^{\frac{1}{2}}
\]

Integrate each term. Add C.

\[
\frac{1}{4}\int \left(u^{\frac{3}{2}}-7u^{\frac{1}{2}}\right)\,\mathrm{d}u=\frac{1}{4}\cdot \left(\frac{2u^{\frac{5}{2}}}{5}-\frac{14u^{\frac{3}{2}}}{3}\right)+C
\]

Put 2x+7 back in the place of u. Multiply by the constant in front.

\[
\int x\cdot \sqrt{2x+7}\,\mathrm{d}x=\frac{\left(2x+7\right)^{\frac{5}{2}}}{10}-\frac{7\left(2x+7\right)^{\frac{3}{2}}}{6}+C
\]

#### 181. `int.sub-back.mix.under_root`

**Integrate.**

\[
\int \frac{x}{\sqrt{3x-8}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{x}{\sqrt{3x-8}}\,\mathrm{d}x=\frac{2\left(3x-8\right)^{\frac{3}{2}}}{27}+\frac{16\sqrt{3x-8}}{9}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then divide each term of the top by √u.

**Hint 2.**

\[
u=3x-8,\quad x=\frac{u+8}{3},\quad \mathrm{d}u=3\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=3x-8,\quad x=\frac{u+8}{3},\quad \mathrm{d}x=\frac{1}{3}\,\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int \frac{x}{\sqrt{3x-8}}\,\mathrm{d}x=\int \frac{u+8}{3}\cdot \frac{1}{\sqrt{u}}\cdot \frac{1}{3}\,\mathrm{d}u=\frac{1}{9}\int \frac{u+8}{\sqrt{u}}\,\mathrm{d}u
\]

Divide each term of the top by √u.

\[
\frac{u+8}{\sqrt{u}}=u^{\frac{1}{2}}+8u^{-\frac{1}{2}}
\]

Integrate each term. Add C.

\[
\frac{1}{9}\int \left(u^{\frac{1}{2}}+8u^{-\frac{1}{2}}\right)\,\mathrm{d}u=\frac{1}{9}\cdot \left(\frac{2u^{\frac{3}{2}}}{3}+16\sqrt{u}\right)+C
\]

Put 3x-8 back in the place of u. Multiply by the constant in front.

\[
\int \frac{x}{\sqrt{3x-8}}\,\mathrm{d}x=\frac{2\left(3x-8\right)^{\frac{3}{2}}}{27}+\frac{16\sqrt{3x-8}}{9}+C
\]

#### 182. `int.sub-back.mix.over_linear`

**Integrate.**

\[
\int \frac{8x}{2x-5}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{8x}{2x-5}\,\mathrm{d}x=4x+10\ln\left|2x-5\right|+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then divide each term of the top by the bottom.

**Hint 2.**

\[
u=2x-5,\quad x=\frac{u+5}{2},\quad \mathrm{d}u=2\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=2x-5,\quad x=\frac{u+5}{2},\quad \mathrm{d}x=\frac{1}{2}\,\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int \frac{8x}{2x-5}\,\mathrm{d}x=\int \frac{8\cdot \frac{u+5}{2}}{u}\cdot \frac{1}{2}\,\mathrm{d}u=2\int \frac{u+5}{u}\,\mathrm{d}u
\]

Divide each term of the top by the bottom.

\[
\frac{u+5}{u}=1+\frac{5}{u}
\]

Integrate each term. Add C.

\[
2\int \left(1+\frac{5}{u}\right)\,\mathrm{d}u=2\left(u+5\ln\left|u\right|\right)+C
\]

Put 2x-5 back in the place of u. Multiply by the constant in front. The constant -10 goes into C.

\[
\int \frac{8x}{2x-5}\,\mathrm{d}x=4x+10\ln\left|2x-5\right|+C
\]

#### 183. `int.sub-back.mix.over_square`

**Integrate.**

\[
\int \frac{9x}{\left(3x-8\right)^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{9x}{\left(3x-8\right)^{2}}\,\mathrm{d}x=\ln\left|3x-8\right|-\frac{8}{3x-8}+C
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then divide each term of the top by the bottom.

**Hint 2.**

\[
u=3x-8,\quad x=\frac{u+8}{3},\quad \mathrm{d}u=3\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=3x-8,\quad x=\frac{u+8}{3},\quad \mathrm{d}x=\frac{1}{3}\,\mathrm{d}u
\]

Write every part of the integral with u. Constant factors go in front.

\[
\int \frac{9x}{\left(3x-8\right)^{2}}\,\mathrm{d}x=\int \frac{9\cdot \frac{u+8}{3}}{u^{2}}\cdot \frac{1}{3}\,\mathrm{d}u=\int \frac{u+8}{u^{2}}\,\mathrm{d}u
\]

Divide each term of the top by the bottom.

\[
\frac{u+8}{u^{2}}=\frac{1}{u}+8u^{-2}
\]

Integrate each term. Add C.

\[
\int \left(\frac{1}{u}+8u^{-2}\right)\,\mathrm{d}u=\ln\left|u\right|-\frac{8}{u}+C
\]

Put 3x-8 back in the place of u.

\[
\int \frac{9x}{\left(3x-8\right)^{2}}\,\mathrm{d}x=\ln\left|3x-8\right|-\frac{8}{3x-8}+C
\]

### int.def — From the table

Level 4

#### 184. `int.def.basic.polynomial`

**Evaluate the integral.**

\[
\int_{-2}^{0} \left(x^{3}-5\right)\,\mathrm{d}x
\]

**Key.**

\[
\int_{-2}^{0} \left(x^{3}-5\right)\,\mathrm{d}x=-14
\]

**Hint 1.** Find an antiderivative F, then work out F(b) − F(a).

**Hint 2.**

\[
F(x)=\int \left(x^{3}-5\right)\,\mathrm{d}x,\quad a=-2,\quad b=0
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int_{-2}^{0} \left(x^{3}-5\right)\,\mathrm{d}x=\int_{-2}^{0} \mathrm{d}\left(\frac{x^{4}}{4}\right)-5\int_{-2}^{0} \mathrm{d}\left(x\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{-2}^{0} \left(x^{3}-5\right)\,\mathrm{d}x=\left[\frac{x^{4}}{4}-5x\right]_{-2}^{0}
\]

Put in the top limit.

\[
F\left(0\right)=\frac{0^{4}}{4}-5\cdot 0=0
\]

Put in the bottom limit.

\[
F\left(-2\right)=\frac{\left(-2\right)^{4}}{4}-5\cdot \left(-2\right)=14
\]

Subtract: F(b) − F(a).

\[
\int_{-2}^{0} \left(x^{3}-5\right)\,\mathrm{d}x=0-14=-14
\]

#### 185. `int.def.basic.exponential`

**Evaluate the integral.**

\[
\int_{-2}^{-1} 9e^{x}\,\mathrm{d}x
\]

**Key.**

\[
\int_{-2}^{-1} 9e^{x}\,\mathrm{d}x=9e^{-1}-9e^{-2}
\]

**Hint 1.** Find an antiderivative F, then work out F(b) − F(a).

**Hint 2.**

\[
F(x)=\int 9e^{x}\,\mathrm{d}x,\quad a=-2,\quad b=-1
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int_{-2}^{-1} 9e^{x}\,\mathrm{d}x=9\int_{-2}^{-1} \mathrm{d}\left(e^{x}\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{-2}^{-1} 9e^{x}\,\mathrm{d}x=\left[9e^{x}\right]_{-2}^{-1}
\]

Put in the top limit.

\[
F\left(-1\right)=9e^{-1}
\]

Put in the bottom limit.

\[
F\left(-2\right)=9e^{-2}
\]

Subtract: F(b) − F(a).

\[
\int_{-2}^{-1} 9e^{x}\,\mathrm{d}x=9e^{-1}-9e^{-2}
\]

#### 186. `int.def.basic.log`

**Evaluate the integral.**

\[
\int_{1}^{4} \frac{1}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int_{1}^{4} \frac{1}{x}\,\mathrm{d}x=\ln\left(4\right)
\]

**Hint 1.** Find an antiderivative F, then work out F(b) − F(a).

**Hint 2.**

\[
F(x)=\int \frac{1}{x}\,\mathrm{d}x,\quad a=1,\quad b=4
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ).

\[
\int_{1}^{4} \frac{1}{x}\,\mathrm{d}x=\int_{1}^{4} \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{1}^{4} \frac{1}{x}\,\mathrm{d}x=\left[\ln\left|x\right|\right]_{1}^{4}
\]

Put in the top limit.

\[
F\left(4\right)=\ln\left|4\right|=\ln\left(4\right)
\]

Put in the bottom limit.

\[
F\left(1\right)=\ln\left|1\right|=0
\]

Subtract: F(b) − F(a).

\[
\int_{1}^{4} \frac{1}{x}\,\mathrm{d}x=\ln\left(4\right)-0=\ln\left(4\right)
\]

#### 187. `int.def.basic.trig`

**Evaluate the integral.**

\[
\int_{0}^{\pi/4} 4\sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{\pi/4} 4\sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x=4\sqrt{2}-4
\]

**Hint 1.** Find an antiderivative F, then work out F(b) − F(a).

**Hint 2.**

\[
F(x)=\int 4\sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x,\quad a=0,\quad b=\frac{\pi}{4}
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int_{0}^{\pi/4} 4\sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x=4\int_{0}^{\pi/4} \mathrm{d}\left(\sec\left(x\right)\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{0}^{\pi/4} 4\sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x=\left[4\sec\left(x\right)\right]_{0}^{\pi/4}
\]

Put in the top limit.

\[
F\left(\frac{\pi}{4}\right)=4\sec\left(\frac{\pi}{4}\right)=4\sqrt{2}
\]

Put in the bottom limit.

\[
F\left(0\right)=4\sec\left(0\right)=4
\]

Subtract: F(b) − F(a).

\[
\int_{0}^{\pi/4} 4\sec\left(x\right)\cdot \tan\left(x\right)\,\mathrm{d}x=4\sqrt{2}-4
\]

#### 188. `int.def.mix.trig_and_constant`

**Evaluate the integral.**

\[
\int_{0}^{\pi/6} \left(2\cos\left(x\right)-6\right)\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{\pi/6} \left(2\cos\left(x\right)-6\right)\,\mathrm{d}x=1-\pi
\]

**Hint 1.** Find an antiderivative F, then work out F(b) − F(a).

**Hint 2.**

\[
F(x)=\int \left(2\cos\left(x\right)-6\right)\,\mathrm{d}x,\quad a=0,\quad b=\frac{\pi}{6}
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int_{0}^{\pi/6} \left(2\cos\left(x\right)-6\right)\,\mathrm{d}x=2\int_{0}^{\pi/6} \mathrm{d}\left(\sin\left(x\right)\right)-6\int_{0}^{\pi/6} \mathrm{d}\left(x\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{0}^{\pi/6} \left(2\cos\left(x\right)-6\right)\,\mathrm{d}x=\left[2\sin\left(x\right)-6x\right]_{0}^{\pi/6}
\]

Put in the top limit.

\[
F\left(\frac{\pi}{6}\right)=2\sin\left(\frac{\pi}{6}\right)-6\cdot \frac{\pi}{6}=1-\pi
\]

Put in the bottom limit.

\[
F\left(0\right)=2\sin\left(0\right)-6\cdot 0=0
\]

Subtract: F(b) − F(a).

\[
\int_{0}^{\pi/6} \left(2\cos\left(x\right)-6\right)\,\mathrm{d}x=1-\pi-0=1-\pi
\]

#### 189. `int.def.mix.divide`

**Evaluate the integral.**

\[
\int_{1}^{e} \frac{2x^{2}+1}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int_{1}^{e} \frac{2x^{2}+1}{x}\,\mathrm{d}x=e^{2}
\]

**Hint 1.** The bottom is one term. Divide each term of the top by it first. Then work out F(b) − F(a).

**Hint 2.**

\[
\frac{2x^{2}+1}{x}=2x+\frac{1}{x},\quad a=1,\quad b=e
\]

**Hint 3 (worked solution).**

The bottom is one term, so divide each term of the top by it.

\[
\frac{2x^{2}+1}{x}=2x+\frac{1}{x}
\]

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int_{1}^{e} \frac{2x^{2}+1}{x}\,\mathrm{d}x=2\int_{1}^{e} \mathrm{d}\left(\frac{x^{2}}{2}\right)+\int_{1}^{e} \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{1}^{e} \frac{2x^{2}+1}{x}\,\mathrm{d}x=\left[x^{2}+\ln\left|x\right|\right]_{1}^{e}
\]

Put in the top limit.

\[
F\left(e\right)=e^{2}+\ln\left|e\right|=e^{2}+1
\]

Put in the bottom limit.

\[
F\left(1\right)=1^{2}+\ln\left|1\right|=1
\]

Subtract: F(b) − F(a).

\[
\int_{1}^{e} \frac{2x^{2}+1}{x}\,\mathrm{d}x=e^{2}+1-1=e^{2}
\]

#### 190. `int.def.mix.root`

**Evaluate the integral.**

\[
\int_{4}^{9} \frac{6x-9}{\sqrt{x}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{4}^{9} \frac{6x-9}{\sqrt{x}}\,\mathrm{d}x=58
\]

**Hint 1.** The bottom is one term. Divide each term of the top by it first. Then work out F(b) − F(a).

**Hint 2.**

\[
\frac{6x-9}{\sqrt{x}}=6x^{\frac{1}{2}}-9x^{-\frac{1}{2}},\quad a=4,\quad b=9
\]

**Hint 3 (worked solution).**

The bottom is one term, so divide each term of the top by it.

\[
\frac{6x-9}{\sqrt{x}}=6x^{\frac{1}{2}}-9x^{-\frac{1}{2}}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{\frac{1}{2}}}{\frac{1}{2}}=2\sqrt{x}
\]

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int_{4}^{9} \frac{6x-9}{\sqrt{x}}\,\mathrm{d}x=6\int_{4}^{9} \mathrm{d}\left(\frac{2x^{\frac{3}{2}}}{3}\right)-9\int_{4}^{9} \mathrm{d}\left(2\sqrt{x}\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{4}^{9} \frac{6x-9}{\sqrt{x}}\,\mathrm{d}x=\left[4x^{\frac{3}{2}}-18\sqrt{x}\right]_{4}^{9}
\]

Put in the top limit.

\[
F\left(9\right)=4\cdot 9^{\frac{3}{2}}-18\sqrt{9}=54
\]

Put in the bottom limit.

\[
F\left(4\right)=4\cdot 4^{\frac{3}{2}}-18\sqrt{4}=-4
\]

Subtract: F(b) − F(a).

\[
\int_{4}^{9} \frac{6x-9}{\sqrt{x}}\,\mathrm{d}x=54-\left(-4\right)=58
\]

#### 191. `int.def.mix.arctan`

**Evaluate the integral.**

\[
\int_{-1}^{1} \left(\frac{8}{1+x^{2}}+7x^{3}\right)\,\mathrm{d}x
\]

**Key.**

\[
\int_{-1}^{1} \left(\frac{8}{1+x^{2}}+7x^{3}\right)\,\mathrm{d}x=4\pi
\]

**Hint 1.** Find an antiderivative F, then work out F(b) − F(a).

**Hint 2.**

\[
F(x)=\int \left(\frac{8}{1+x^{2}}+7x^{3}\right)\,\mathrm{d}x,\quad a=-1,\quad b=1
\]

**Hint 3 (worked solution).**

Integrate term by term. For each term, find the function with this derivative and write it in d( ).

\[
\int_{-1}^{1} \left(\frac{8}{1+x^{2}}+7x^{3}\right)\,\mathrm{d}x=8\int_{-1}^{1} \mathrm{d}\left(\arctan\left(x\right)\right)+7\int_{-1}^{1} \mathrm{d}\left(\frac{x^{4}}{4}\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{-1}^{1} \left(\frac{8}{1+x^{2}}+7x^{3}\right)\,\mathrm{d}x=\left[8\arctan\left(x\right)+\frac{7x^{4}}{4}\right]_{-1}^{1}
\]

Put in the top limit.

\[
F\left(1\right)=8\arctan\left(1\right)+\frac{7\cdot 1^{4}}{4}=2\pi+\frac{7}{4}
\]

Put in the bottom limit.

\[
F\left(-1\right)=8\arctan\left(-1\right)+\frac{7\cdot \left(-1\right)^{4}}{4}=\frac{7}{4}-2\pi
\]

Subtract: F(b) − F(a).

\[
\int_{-1}^{1} \left(\frac{8}{1+x^{2}}+7x^{3}\right)\,\mathrm{d}x=2\pi+\frac{7}{4}-\left(\frac{7}{4}-2\pi\right)=4\pi
\]

### int.def-sub — With substitution

Level 4

#### 192. `int.def-sub.basic.power`

**Evaluate the integral.**

\[
\int_{-1}^{1} 3x^{2}\cdot \left(x^{3}+1\right)^{3}\,\mathrm{d}x
\]

**Key.**

\[
\int_{-1}^{1} 3x^{2}\cdot \left(x^{3}+1\right)^{3}\,\mathrm{d}x=4
\]

**Hint 1.** Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).

**Hint 2.**

\[
u=x^{3}+1,\quad \mathrm{d}u=3x^{2}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
3x^{2}\,\mathrm{d}x=\mathrm{d}\left(x^{3}+1\right)
\]

Write the integral with d( ). The limits stay the same, because they are values of x.

\[
\int_{-1}^{1} 3x^{2}\cdot \left(x^{3}+1\right)^{3}\,\mathrm{d}x=\int_{-1}^{1} \left(x^{3}+1\right)^{3}\,\mathrm{d}\left(x^{3}+1\right)
\]

Use the table with the inside in the place of x. Call the result F(x).

\[
\int_{-1}^{1} 3x^{2}\cdot \left(x^{3}+1\right)^{3}\,\mathrm{d}x=\left[\frac{\left(x^{3}+1\right)^{4}}{4}\right]_{-1}^{1}
\]

Put in the top limit.

\[
F\left(1\right)=\frac{\left(1^{3}+1\right)^{4}}{4}=4
\]

Put in the bottom limit.

\[
F\left(-1\right)=\frac{\left(\left(-1\right)^{3}+1\right)^{4}}{4}=0
\]

Subtract: F(b) − F(a).

\[
\int_{-1}^{1} 3x^{2}\cdot \left(x^{3}+1\right)^{3}\,\mathrm{d}x=4-0=4
\]

#### 193. `int.def-sub.basic.exponential`

**Evaluate the integral.**

\[
\int_{1}^{2} 6x\cdot e^{-x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{1}^{2} 6x\cdot e^{-x^{2}}\,\mathrm{d}x=3e^{-1}-3e^{-4}
\]

**Hint 1.** Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).

**Hint 2.**

\[
u=-x^{2},\quad \mathrm{d}u=-2x\,\mathrm{d}x,\quad x\,\mathrm{d}x=-\frac{1}{2}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x\,\mathrm{d}x=-\frac{1}{2}\,\mathrm{d}\left(-x^{2}\right)
\]

Write the integral with d( ). Constant factors go in front. The limits stay the same, because they are values of x.

\[
\int_{1}^{2} 6x\cdot e^{-x^{2}}\,\mathrm{d}x=-3\int_{1}^{2} e^{-x^{2}}\,\mathrm{d}\left(-x^{2}\right)
\]

Use the table with the inside in the place of x. Call the result F(x).

\[
\int_{1}^{2} 6x\cdot e^{-x^{2}}\,\mathrm{d}x=\left[-3e^{-x^{2}}\right]_{1}^{2}
\]

Put in the top limit.

\[
F\left(2\right)=-3e^{-\left(2\right)^{2}}=-3e^{-4}
\]

Put in the bottom limit.

\[
F\left(1\right)=-3e^{-\left(1\right)^{2}}=-3e^{-1}
\]

Subtract: F(b) − F(a).

\[
\int_{1}^{2} 6x\cdot e^{-x^{2}}\,\mathrm{d}x=-3e^{-4}-\left(-3e^{-1}\right)=3e^{-1}-3e^{-4}
\]

#### 194. `int.def-sub.mix.trig_power`

**Evaluate the integral.**

\[
\int_{0}^{\pi/2} 8\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{\pi/2} 8\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=\frac{4}{3}
\]

**Hint 1.** Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).

**Hint 2.**

\[
u=\cos\left(x\right),\quad \mathrm{d}u=-\sin\left(x\right)\,\mathrm{d}x,\quad \sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}u
\]

**Hint 3 (worked solution).**

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
\sin\left(x\right)\,\mathrm{d}x=-\mathrm{d}\left(\cos\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front. The limits stay the same, because they are values of x.

\[
\int_{0}^{\pi/2} 8\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=-8\int_{0}^{\pi/2} \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}\left(\cos\left(x\right)\right)
\]

Multiply the result from the table by the constant in front.

\[
-8\cdot \frac{\left(\cos\left(x\right)\right)^{6}}{6}=-\frac{4\left(\cos\left(x\right)\right)^{6}}{3}
\]

Write the antiderivative with its limits. Call it F(x).

\[
\int_{0}^{\pi/2} 8\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=\left[-\frac{4\left(\cos\left(x\right)\right)^{6}}{3}\right]_{0}^{\pi/2}
\]

Put in the top limit.

\[
F\left(\frac{\pi}{2}\right)=-\frac{4\left(\cos\left(\frac{\pi}{2}\right)\right)^{6}}{3}=0
\]

Put in the bottom limit.

\[
F\left(0\right)=-\frac{4\left(\cos\left(0\right)\right)^{6}}{3}=-\frac{4}{3}
\]

Subtract: F(b) − F(a).

\[
\int_{0}^{\pi/2} 8\sin\left(x\right)\cdot \left(\cos\left(x\right)\right)^{5}\,\mathrm{d}x=0-\left(-\frac{4}{3}\right)=\frac{4}{3}
\]

#### 195. `int.def-sub.mix.root`

**Evaluate the integral.**

\[
\int_{0}^{1} 3x\cdot \sqrt{4-x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{1} 3x\cdot \sqrt{4-x^{2}}\,\mathrm{d}x=8-3\sqrt{3}
\]

**Hint 1.** Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).

**Hint 2.**

\[
u=4-x^{2},\quad \mathrm{d}u=-2x\,\mathrm{d}x,\quad x\,\mathrm{d}x=-\frac{1}{2}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

Write the root as a power.

\[
\sqrt{4-x^{2}}=\left(4-x^{2}\right)^{\frac{1}{2}}
\]

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x\,\mathrm{d}x=-\frac{1}{2}\,\mathrm{d}\left(4-x^{2}\right)
\]

Write the integral with d( ). Constant factors go in front. The limits stay the same, because they are values of x.

\[
\int_{0}^{1} 3x\cdot \sqrt{4-x^{2}}\,\mathrm{d}x=-\frac{3}{2}\int_{0}^{1} \left(4-x^{2}\right)^{\frac{1}{2}}\,\mathrm{d}\left(4-x^{2}\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(4-x^{2}\right)^{\frac{3}{2}}}{\frac{3}{2}}=\frac{2\left(4-x^{2}\right)^{\frac{3}{2}}}{3}
\]

Multiply the result from the table by the constant in front.

\[
-\frac{3}{2}\cdot \frac{2\left(4-x^{2}\right)^{\frac{3}{2}}}{3}=-\left(4-x^{2}\right)^{\frac{3}{2}}
\]

Write the antiderivative with its limits. Call it F(x).

\[
\int_{0}^{1} 3x\cdot \sqrt{4-x^{2}}\,\mathrm{d}x=\left[-\left(4-x^{2}\right)^{\frac{3}{2}}\right]_{0}^{1}
\]

Put in the top limit.

\[
F\left(1\right)=-\left(4-\left(1\right)^{2}\right)^{\frac{3}{2}}=-3\sqrt{3}
\]

Put in the bottom limit.

\[
F\left(0\right)=-\left(4-\left(0\right)^{2}\right)^{\frac{3}{2}}=-8
\]

Subtract: F(b) − F(a).

\[
\int_{0}^{1} 3x\cdot \sqrt{4-x^{2}}\,\mathrm{d}x=-3\sqrt{3}-\left(-8\right)=8-3\sqrt{3}
\]

#### 196. `int.def-sub.mix.log`

**Evaluate the integral.**

\[
\int_{2}^{3} \frac{3x}{x^{2}+7}\,\mathrm{d}x
\]

**Key.**

\[
\int_{2}^{3} \frac{3x}{x^{2}+7}\,\mathrm{d}x=\frac{3\ln\left(\frac{16}{11}\right)}{2}
\]

**Hint 1.** Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).

**Hint 2.**

\[
u=x^{2}+7,\quad \mathrm{d}u=2x\,\mathrm{d}x,\quad x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}u
\]

**Hint 3 (worked solution).**

The top is a constant times the derivative of the bottom. Write this part with d( ).

\[
x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}\left(x^{2}+7\right)
\]

Write the integral with d( ). Constant factors go in front. The limits stay the same, because they are values of x.

\[
\int_{2}^{3} \frac{3x}{x^{2}+7}\,\mathrm{d}x=\frac{3}{2}\int_{2}^{3} \frac{1}{x^{2}+7}\,\mathrm{d}\left(x^{2}+7\right)
\]

Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x. The bottom is always positive, so it needs no bars. Call the result F(x).

\[
\int_{2}^{3} \frac{3x}{x^{2}+7}\,\mathrm{d}x=\left[\frac{3\ln\left(x^{2}+7\right)}{2}\right]_{2}^{3}
\]

Put in the top limit.

\[
F\left(3\right)=\frac{3\ln\left(3^{2}+7\right)}{2}=\frac{3\ln\left(16\right)}{2}
\]

Put in the bottom limit.

\[
F\left(2\right)=\frac{3\ln\left(2^{2}+7\right)}{2}=\frac{3\ln\left(11\right)}{2}
\]

Subtract: F(b) − F(a). Use ln a − ln b = ln(a/b).

\[
\int_{2}^{3} \frac{3x}{x^{2}+7}\,\mathrm{d}x=\frac{3\ln\left(16\right)}{2}-\frac{3\ln\left(11\right)}{2}=\frac{3\ln\left(\frac{16}{11}\right)}{2}
\]

#### 197. `int.def-sub.mix.log_power`

**Evaluate the integral.**

\[
\int_{1}^{e} \frac{6\left(\ln\left(x\right)\right)^{5}}{x}\,\mathrm{d}x
\]

**Key.**

\[
\int_{1}^{e} \frac{6\left(\ln\left(x\right)\right)^{5}}{x}\,\mathrm{d}x=1
\]

**Hint 1.** Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

One factor is the derivative of the inside. Write this part with d( ).

\[
\frac{1}{x}\,\mathrm{d}x=\mathrm{d}\left(\ln\left(x\right)\right)
\]

Write the integral with d( ). Constant factors go in front. The limits stay the same, because they are values of x.

\[
\int_{1}^{e} \frac{6\left(\ln\left(x\right)\right)^{5}}{x}\,\mathrm{d}x=6\int_{1}^{e} \left(\ln\left(x\right)\right)^{5}\,\mathrm{d}\left(\ln\left(x\right)\right)
\]

Multiply the result from the table by the constant in front.

\[
6\cdot \frac{\left(\ln\left(x\right)\right)^{6}}{6}=\left(\ln\left(x\right)\right)^{6}
\]

Write the antiderivative with its limits. Call it F(x).

\[
\int_{1}^{e} \frac{6\left(\ln\left(x\right)\right)^{5}}{x}\,\mathrm{d}x=\left[\left(\ln\left(x\right)\right)^{6}\right]_{1}^{e}
\]

Put in the top limit.

\[
F\left(e\right)=\left(\ln\left(e\right)\right)^{6}=1
\]

Put in the bottom limit.

\[
F\left(1\right)=\left(\ln\left(1\right)\right)^{6}=0
\]

Subtract: F(b) − F(a).

\[
\int_{1}^{e} \frac{6\left(\ln\left(x\right)\right)^{5}}{x}\,\mathrm{d}x=1-0=1
\]

#### 198. `int.def-sub.mix.extra_x`

**Evaluate the integral.**

\[
\int_{-7}^{-6} x\cdot \sqrt{x+7}\,\mathrm{d}x
\]

**Key.**

\[
\int_{-7}^{-6} x\cdot \sqrt{x+7}\,\mathrm{d}x=-\frac{64}{15}
\]

**Hint 1.** When an x is left after the substitution, write it with u. Then the limits must be values of u.

**Hint 2.**

\[
u=x+7,\quad x=u-7,\quad \mathrm{d}u=\mathrm{d}x
\]

**Hint 3 (worked solution).**

Name the inside u. Write x and dx with u.

\[
u=x+7,\quad x=u-7,\quad \mathrm{d}x=\mathrm{d}u
\]

Change the limits from values of x to values of u.

\[
u=x+7,\quad x=-7\to u=0,\quad x=-6\to u=1
\]

Write every part of the integral with u.

\[
\int_{-7}^{-6} x\cdot \sqrt{x+7}\,\mathrm{d}x=\int_{0}^{1} \left(u-7\right)\cdot \sqrt{u}\,\mathrm{d}u
\]

Write √u as a power of u, then expand.

\[
\left(u-7\right)\cdot \sqrt{u}=u^{\frac{3}{2}}-7u^{\frac{1}{2}}
\]

Integrate each term.

\[
\int_{0}^{1} \left(u^{\frac{3}{2}}-7u^{\frac{1}{2}}\right)\,\mathrm{d}u=\left[\frac{2u^{\frac{5}{2}}}{5}-\frac{14u^{\frac{3}{2}}}{3}\right]_{0}^{1}
\]

Write the antiderivative with its limits. Call it F(u).

\[
\int_{-7}^{-6} x\cdot \sqrt{x+7}\,\mathrm{d}x=\left[\frac{2u^{\frac{5}{2}}}{5}-\frac{14u^{\frac{3}{2}}}{3}\right]_{0}^{1}
\]

Put in the top limit.

\[
F\left(1\right)=\frac{2\cdot 1^{\frac{5}{2}}}{5}-\frac{14\cdot 1^{\frac{3}{2}}}{3}=-\frac{64}{15}
\]

Put in the bottom limit.

\[
F\left(0\right)=\frac{2\cdot 0^{\frac{5}{2}}}{5}-\frac{14\cdot 0^{\frac{3}{2}}}{3}=0
\]

Subtract: F(b) − F(a).

\[
\int_{-7}^{-6} x\cdot \sqrt{x+7}\,\mathrm{d}x=-\frac{64}{15}-0=-\frac{64}{15}
\]

### int.parts — x times eˣ or trig

Level 5

#### 199. `int.parts.basic.exponential`

**Integrate.**

\[
\int 3x\cdot e^{x}\,\mathrm{d}x
\]

**Key.**

\[
\int 3x\cdot e^{x}\,\mathrm{d}x=3x\cdot e^{x}-3e^{x}+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be the power of x, because its derivative is simpler.

**Hint 2.**

\[
u=3x,\quad \mathrm{d}v=e^{x}\,\mathrm{d}x,\quad \mathrm{d}u=3\,\mathrm{d}x,\quad v=e^{x}
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(e^{x}\right)
\]

The integral is now ∫u dv.

\[
\int 3x\cdot e^{x}\,\mathrm{d}x=\int 3x\,\mathrm{d}\left(e^{x}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int 3x\,\mathrm{d}\left(e^{x}\right)=3x\cdot e^{x}-\int 3e^{x}\,\mathrm{d}x
\]

Integrate the part that is left. Add C.

\[
\int 3e^{x}\,\mathrm{d}x=3e^{x}+C
\]

Subtract this result from uv.

\[
\int 3x\cdot e^{x}\,\mathrm{d}x=3x\cdot e^{x}-3e^{x}+C
\]

#### 200. `int.parts.basic.trig`

**Integrate.**

\[
\int 9x\cdot \cos\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 9x\cdot \cos\left(x\right)\,\mathrm{d}x=9x\cdot \sin\left(x\right)+9\cos\left(x\right)+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be the power of x, because its derivative is simpler.

**Hint 2.**

\[
u=9x,\quad \mathrm{d}v=\cos\left(x\right)\,\mathrm{d}x,\quad \mathrm{d}u=9\,\mathrm{d}x,\quad v=\sin\left(x\right)
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
\cos\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\sin\left(x\right)\right)
\]

The integral is now ∫u dv.

\[
\int 9x\cdot \cos\left(x\right)\,\mathrm{d}x=\int 9x\,\mathrm{d}\left(\sin\left(x\right)\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int 9x\,\mathrm{d}\left(\sin\left(x\right)\right)=9x\cdot \sin\left(x\right)-\int 9\sin\left(x\right)\,\mathrm{d}x
\]

Integrate the part that is left. Add C.

\[
\int 9\sin\left(x\right)\,\mathrm{d}x=-9\cos\left(x\right)+C
\]

Subtract this result from uv.

\[
\int 9x\cdot \cos\left(x\right)\,\mathrm{d}x=9x\cdot \sin\left(x\right)+9\cos\left(x\right)+C
\]

#### 201. `int.parts.mix.linear_factor`

**Integrate.**

\[
\int \left(3x-5\right)\cdot \cos\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int \left(3x-5\right)\cdot \cos\left(x\right)\,\mathrm{d}x=\left(3x-5\right)\cdot \sin\left(x\right)+3\cos\left(x\right)+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be the linear factor, because its derivative is a number.

**Hint 2.**

\[
u=3x-5,\quad \mathrm{d}v=\cos\left(x\right)\,\mathrm{d}x,\quad \mathrm{d}u=3\,\mathrm{d}x,\quad v=\sin\left(x\right)
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
\cos\left(x\right)\,\mathrm{d}x=\mathrm{d}\left(\sin\left(x\right)\right)
\]

The integral is now ∫u dv.

\[
\int \left(3x-5\right)\cdot \cos\left(x\right)\,\mathrm{d}x=\int \left(3x-5\right)\,\mathrm{d}\left(\sin\left(x\right)\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int \left(3x-5\right)\,\mathrm{d}\left(\sin\left(x\right)\right)=\left(3x-5\right)\cdot \sin\left(x\right)-\int 3\sin\left(x\right)\,\mathrm{d}x
\]

Integrate the part that is left. Add C.

\[
\int 3\sin\left(x\right)\,\mathrm{d}x=-3\cos\left(x\right)+C
\]

Subtract this result from uv.

\[
\int \left(3x-5\right)\cdot \cos\left(x\right)\,\mathrm{d}x=\left(3x-5\right)\cdot \sin\left(x\right)+3\cos\left(x\right)+C
\]

#### 202. `int.parts.mix.definite`

**Evaluate the integral.**

\[
\int_{-1}^{0} 8x\cdot e^{x}\,\mathrm{d}x
\]

**Key.**

\[
\int_{-1}^{0} 8x\cdot e^{x}\,\mathrm{d}x=16e^{-1}-8
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be the power of x, because its derivative is simpler. Then work out F(b) − F(a).

**Hint 2.**

\[
u=8x,\quad \mathrm{d}v=e^{x}\,\mathrm{d}x,\quad \mathrm{d}u=8\,\mathrm{d}x,\quad v=e^{x}
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(e^{x}\right)
\]

The integral is now ∫u dv.

\[
\int_{-1}^{0} 8x\cdot e^{x}\,\mathrm{d}x=\int_{-1}^{0} 8x\,\mathrm{d}\left(e^{x}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int_{-1}^{0} 8x\,\mathrm{d}\left(e^{x}\right)=\left[8x\cdot e^{x}\right]_{-1}^{0}-\int_{-1}^{0} 8e^{x}\,\mathrm{d}x
\]

Integrate the part that is left.

\[
\int_{-1}^{0} 8e^{x}\,\mathrm{d}x=\left[8e^{x}\right]_{-1}^{0}
\]

Put the two parts into one bracket. Call the result F(x).

\[
\int_{-1}^{0} 8x\cdot e^{x}\,\mathrm{d}x=\left[8x\cdot e^{x}-8e^{x}\right]_{-1}^{0}
\]

Put in the top limit.

\[
F\left(0\right)=8\cdot 0\cdot e^{0}-8e^{0}=-8
\]

Put in the bottom limit.

\[
F\left(-1\right)=8\cdot \left(-1\right)\cdot e^{-1}-8e^{-1}=-16e^{-1}
\]

Subtract: F(b) − F(a).

\[
\int_{-1}^{0} 8x\cdot e^{x}\,\mathrm{d}x=-8-\left(-16e^{-1}\right)=16e^{-1}-8
\]

#### 203. `int.parts.mix.comes_back`

**Integrate.**

\[
\int 6e^{x}\cdot \cos\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 6e^{x}\cdot \cos\left(x\right)\,\mathrm{d}x=3e^{x}\cdot \left(\sin\left(x\right)+\cos\left(x\right)\right)+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Use it twice. Then the same integral comes back, and you can solve for it. Leave the number 6 in front.

**Hint 2.**

\[
u=\cos\left(x\right),\quad \mathrm{d}v=e^{x}\,\mathrm{d}x,\quad \mathrm{d}u=-\sin\left(x\right)\,\mathrm{d}x,\quad v=e^{x}
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
e^{x}\,\mathrm{d}x=\mathrm{d}\left(e^{x}\right)
\]

Let I be the integral without the number in front.

\[
I=\int e^{x}\cdot \cos\left(x\right)\,\mathrm{d}x=\int \cos\left(x\right)\,\mathrm{d}\left(e^{x}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
I=e^{x}\cdot \cos\left(x\right)-\int \left(-e^{x}\cdot \sin\left(x\right)\right)\,\mathrm{d}x
\]

Write the part that is left with d( ) too.

\[
\int \left(-e^{x}\cdot \sin\left(x\right)\right)\,\mathrm{d}x=\int \left(-\sin\left(x\right)\right)\,\mathrm{d}\left(e^{x}\right)
\]

Use the formula again. The derivative of −sin x is −cos x, so I comes back with a plus sign.

\[
\int \left(-\sin\left(x\right)\right)\,\mathrm{d}\left(e^{x}\right)=-e^{x}\cdot \sin\left(x\right)-\int e^{x}\cdot \left(-\cos\left(x\right)\right)\,\mathrm{d}x=-e^{x}\cdot \sin\left(x\right)+I
\]

Put this into the first result.

\[
I=e^{x}\cdot \cos\left(x\right)-\left(-e^{x}\cdot \sin\left(x\right)+I\right)
\]

Add I to both sides.

\[
2I=e^{x}\cdot \cos\left(x\right)+e^{x}\cdot \sin\left(x\right)
\]

Divide by 2 and multiply by 6. Add C.

\[
\int 6e^{x}\cdot \cos\left(x\right)\,\mathrm{d}x=3e^{x}\cdot \left(\sin\left(x\right)+\cos\left(x\right)\right)+C
\]

### int.parts-ln — With ln x

Level 5

#### 204. `int.parts-ln.basic.power`

**Integrate.**

\[
\int 4x\cdot \ln\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 4x\cdot \ln\left(x\right)\,\mathrm{d}x=2x^{2}\cdot \ln\left(x\right)-x^{2}+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be ln x, because you cannot integrate it yet, but its derivative is simple.

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}v=4x\,\mathrm{d}x,\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x,\quad v=2x^{2}
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
4x\,\mathrm{d}x=\mathrm{d}\left(2x^{2}\right)
\]

The integral is now ∫u dv.

\[
\int 4x\cdot \ln\left(x\right)\,\mathrm{d}x=\int \ln\left(x\right)\,\mathrm{d}\left(2x^{2}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int \ln\left(x\right)\,\mathrm{d}\left(2x^{2}\right)=2x^{2}\cdot \ln\left(x\right)-\int 2x^{2}\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
2x^{2}\cdot \frac{1}{x}=2x
\]

Integrate the part that is left. Add C.

\[
\int 2x\,\mathrm{d}x=x^{2}+C
\]

Subtract this result from uv.

\[
\int 4x\cdot \ln\left(x\right)\,\mathrm{d}x=2x^{2}\cdot \ln\left(x\right)-x^{2}+C
\]

#### 205. `int.parts-ln.basic.reciprocal_power`

**Integrate.**

\[
\int \frac{8\ln\left(x\right)}{x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{8\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=-\frac{8\ln\left(x\right)}{x}-\frac{8}{x}+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be ln x, because you cannot integrate it yet, but its derivative is simple.

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}v=\frac{8}{x^{2}}\,\mathrm{d}x,\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x,\quad v=-\frac{8}{x}
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{1}{x^{2}}=x^{-2}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{-1}}{-1}=-\frac{1}{x}
\]

Write dv as d(v).

\[
\frac{8}{x^{2}}\,\mathrm{d}x=\mathrm{d}\left(-\frac{8}{x}\right)
\]

The integral is now ∫u dv.

\[
\int \frac{8\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=\int \ln\left(x\right)\,\mathrm{d}\left(-\frac{8}{x}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int \ln\left(x\right)\,\mathrm{d}\left(-\frac{8}{x}\right)=-\frac{8\ln\left(x\right)}{x}-\int \left(-\frac{8}{x}\right)\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
\left(-\frac{8}{x}\right)\cdot \frac{1}{x}=-\frac{8}{x^{2}}
\]

Integrate the part that is left. Add C.

\[
\int \left(-\frac{8}{x^{2}}\right)\,\mathrm{d}x=\frac{8}{x}+C
\]

Subtract this result from uv.

\[
\int \frac{8\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=-\frac{8\ln\left(x\right)}{x}-\frac{8}{x}+C
\]

#### 206. `int.parts-ln.mix.alone`

**Integrate.**

\[
\int 4\ln\left(3x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int 4\ln\left(3x\right)\,\mathrm{d}x=4x\cdot \ln\left(3x\right)-4x+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be the logarithm. Then dv is dx with the number in front.

**Hint 2.**

\[
u=\ln\left(3x\right),\quad \mathrm{d}v=4\,\mathrm{d}x,\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x,\quad v=4x
\]

**Hint 3 (worked solution).**

Find du with the chain rule. The two factors 3 cancel.

\[
\mathrm{d}\left(\ln\left(3x\right)\right)=\frac{3}{3x}\,\mathrm{d}x=\frac{1}{x}\,\mathrm{d}x
\]

Write dv as d(v).

\[
4\,\mathrm{d}x=\mathrm{d}\left(4x\right)
\]

The integral is now ∫u dv.

\[
\int 4\ln\left(3x\right)\,\mathrm{d}x=\int \ln\left(3x\right)\,\mathrm{d}\left(4x\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int \ln\left(3x\right)\,\mathrm{d}\left(4x\right)=4x\cdot \ln\left(3x\right)-\int 4x\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
4x\cdot \frac{1}{x}=4
\]

Integrate the part that is left. Add C.

\[
\int 4\,\mathrm{d}x=4x+C
\]

Subtract this result from uv.

\[
\int 4\ln\left(3x\right)\,\mathrm{d}x=4x\cdot \ln\left(3x\right)-4x+C
\]

#### 207. `int.parts-ln.mix.root`

**Integrate.**

\[
\int \frac{7\ln\left(x\right)}{x^{\frac{3}{2}}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{7\ln\left(x\right)}{x^{\frac{3}{2}}}\,\mathrm{d}x=-\frac{14\ln\left(x\right)}{\sqrt{x}}-\frac{28}{\sqrt{x}}+C
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be ln x, because you cannot integrate it yet, but its derivative is simple.

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}v=\frac{7}{x^{\frac{3}{2}}}\,\mathrm{d}x,\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x,\quad v=-\frac{14}{\sqrt{x}}
\]

**Hint 3 (worked solution).**

Write the root as a power.

\[
\frac{1}{\sqrt{x}}=x^{-\frac{1}{2}}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{\frac{1}{2}}}{\frac{1}{2}}=2\sqrt{x}
\]

Write dv as d(v).

\[
\frac{7}{x^{\frac{3}{2}}}\,\mathrm{d}x=\mathrm{d}\left(-\frac{14}{\sqrt{x}}\right)
\]

The integral is now ∫u dv.

\[
\int \frac{7\ln\left(x\right)}{x^{\frac{3}{2}}}\,\mathrm{d}x=\int \ln\left(x\right)\,\mathrm{d}\left(-\frac{14}{\sqrt{x}}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int \ln\left(x\right)\,\mathrm{d}\left(-\frac{14}{\sqrt{x}}\right)=-\frac{14\ln\left(x\right)}{\sqrt{x}}-\int \left(-\frac{14}{\sqrt{x}}\right)\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
\left(-\frac{14}{\sqrt{x}}\right)\cdot \frac{1}{x}=-\frac{14}{x^{\frac{3}{2}}}
\]

Integrate the part that is left. Add C.

\[
\int \left(-\frac{14}{x^{\frac{3}{2}}}\right)\,\mathrm{d}x=\frac{28}{\sqrt{x}}+C
\]

Subtract this result from uv.

\[
\int \frac{7\ln\left(x\right)}{x^{\frac{3}{2}}}\,\mathrm{d}x=-\frac{14\ln\left(x\right)}{\sqrt{x}}-\frac{28}{\sqrt{x}}+C
\]

#### 208. `int.parts-ln.mix.definite`

**Evaluate the integral.**

\[
\int_{1}^{2} 4x\cdot \ln\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int_{1}^{2} 4x\cdot \ln\left(x\right)\,\mathrm{d}x=8\ln\left(2\right)-3
\]

**Hint 1.** Use ∫u dv = uv − ∫v du. Let u be ln x, because you cannot integrate it yet, but its derivative is simple. Then work out F(b) − F(a).

**Hint 2.**

\[
u=\ln\left(x\right),\quad \mathrm{d}v=4x\,\mathrm{d}x,\quad \mathrm{d}u=\frac{1}{x}\,\mathrm{d}x,\quad v=2x^{2}
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
4x\,\mathrm{d}x=\mathrm{d}\left(2x^{2}\right)
\]

The integral is now ∫u dv.

\[
\int_{1}^{2} 4x\cdot \ln\left(x\right)\,\mathrm{d}x=\int_{1}^{2} \ln\left(x\right)\,\mathrm{d}\left(2x^{2}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int_{1}^{2} \ln\left(x\right)\,\mathrm{d}\left(2x^{2}\right)=\left[2x^{2}\cdot \ln\left(x\right)\right]_{1}^{2}-\int_{1}^{2} 2x^{2}\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
2x^{2}\cdot \frac{1}{x}=2x
\]

Integrate the part that is left.

\[
\int_{1}^{2} 2x\,\mathrm{d}x=\left[x^{2}\right]_{1}^{2}
\]

Put the two parts into one bracket. Call the result F(x).

\[
\int_{1}^{2} 4x\cdot \ln\left(x\right)\,\mathrm{d}x=\left[2x^{2}\cdot \ln\left(x\right)-x^{2}\right]_{1}^{2}
\]

Put in the top limit.

\[
F\left(2\right)=2\cdot 2^{2}\cdot \ln\left(2\right)-\left(2\right)^{2}=8\ln\left(2\right)-4
\]

Put in the bottom limit.

\[
F\left(1\right)=2\cdot 1^{2}\cdot \ln\left(1\right)-\left(1\right)^{2}=-1
\]

Subtract: F(b) − F(a).

\[
\int_{1}^{2} 4x\cdot \ln\left(x\right)\,\mathrm{d}x=8\ln\left(2\right)-4-\left(-1\right)=8\ln\left(2\right)-3
\]

### int.divide — Divide first

Level 6

#### 209. `int.divide.basic.linear`

**Integrate.**

\[
\int \frac{3x-6}{x-3}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{3x-6}{x-3}\,\mathrm{d}x=3x+3\ln\left|x-3\right|+C
\]

**Hint 1.** When the degree of the top is not less than the degree of the bottom, divide first.

**Hint 2.**

\[
\frac{3x-6}{x-3}=3+\frac{3}{x-3}
\]

**Hint 3 (worked solution).**

Write the top as a multiple of the bottom plus a remainder.

\[
3x-6=3\left(x-3\right)+3
\]

The bottom is x plus or minus a number, so dx = d(bottom).

\[
\int \frac{3}{x-3}\,\mathrm{d}x=3\int \frac{1}{x-3}\,\mathrm{d}\left(x-3\right)
\]

The integral of 1/u is ln|u|. The other terms are in the table. Add C.

\[
\int \frac{3x-6}{x-3}\,\mathrm{d}x=3x+3\ln\left|x-3\right|+C
\]

#### 210. `int.divide.basic.quadratic`

**Integrate.**

\[
\int \frac{2x^{2}+2x+1}{x-1}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2x^{2}+2x+1}{x-1}\,\mathrm{d}x=x^{2}+4x+5\ln\left|x-1\right|+C
\]

**Hint 1.** When the degree of the top is not less than the degree of the bottom, divide first.

**Hint 2.**

\[
\frac{2x^{2}+2x+1}{x-1}=2x+4+\frac{5}{x-1}
\]

**Hint 3 (worked solution).**

Take out x − 1 one term at a time.

\[
2x^{2}+2x+1=2x\cdot \left(x-1\right)+4x+1=2x\cdot \left(x-1\right)+4\left(x-1\right)+5
\]

Write the top as a multiple of the bottom plus a remainder.

\[
2x^{2}+2x+1=\left(2x+4\right)\cdot \left(x-1\right)+5
\]

The bottom is x plus or minus a number, so dx = d(bottom).

\[
\int \frac{5}{x-1}\,\mathrm{d}x=5\int \frac{1}{x-1}\,\mathrm{d}\left(x-1\right)
\]

The integral of 1/u is ln|u|. The other terms are in the table. Add C.

\[
\int \frac{2x^{2}+2x+1}{x-1}\,\mathrm{d}x=x^{2}+4x+5\ln\left|x-1\right|+C
\]

#### 211. `int.divide.mix.arctan`

**Integrate.**

\[
\int \frac{x^{2}-8}{1+x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{x^{2}-8}{1+x^{2}}\,\mathrm{d}x=x-9\arctan\left(x\right)+C
\]

**Hint 1.** When the degree of the top is not less than the degree of the bottom, divide first.

**Hint 2.**

\[
\frac{x^{2}-8}{1+x^{2}}=1-\frac{9}{1+x^{2}}
\]

**Hint 3 (worked solution).**

Write the top as a multiple of the bottom plus a remainder.

\[
x^{2}-8=\left(1+x^{2}\right)-9
\]

Find the function with this derivative and write it in d( ).

\[
\int \left(-\frac{9}{1+x^{2}}\right)\,\mathrm{d}x=-9\int \mathrm{d}\left(\arctan\left(x\right)\right)
\]

The integral of d( ) is the function inside. The other terms are in the table. Add C.

\[
\int \frac{x^{2}-8}{1+x^{2}}\,\mathrm{d}x=x-9\arctan\left(x\right)+C
\]

#### 212. `int.divide.mix.linear_bottom`

**Integrate.**

\[
\int \frac{2x-7}{2x-3}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{2x-7}{2x-3}\,\mathrm{d}x=x-2\ln\left|2x-3\right|+C
\]

**Hint 1.** When the degree of the top is not less than the degree of the bottom, divide first.

**Hint 2.**

\[
\frac{2x-7}{2x-3}=1-\frac{4}{2x-3}
\]

**Hint 3 (worked solution).**

Write the top as a multiple of the bottom plus a remainder.

\[
2x-7=\left(2x-3\right)-4
\]

The bottom is linear, so dx is a number times d(bottom).

\[
\int \left(-\frac{4}{2x-3}\right)\,\mathrm{d}x=-2\int \frac{1}{2x-3}\,\mathrm{d}\left(2x-3\right)
\]

The integral of 1/u is ln|u|. The other terms are in the table. Add C.

\[
\int \frac{2x-7}{2x-3}\,\mathrm{d}x=x-2\ln\left|2x-3\right|+C
\]

### int.square — Complete the square

Level 6

#### 213. `int.square.basic.arctan`

**Integrate.**

\[
\int \frac{9}{x^{2}+4}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{9}{x^{2}+4}\,\mathrm{d}x=\frac{9}{2}\cdot \arctan\left(\frac{x}{2}\right)+C
\]

**Hint 1.** The bottom is x²+a². The integral of 1/(x²+a²) is (1/a) arctan(x/a).

**Hint 2.**

\[
a=2,\quad x^{2}+4=4\left(\left(\frac{x}{2}\right)^{2}+1\right)
\]

**Hint 3 (worked solution).**

Take 4 out of the bottom.

\[
x^{2}+4=4\left(\left(\frac{x}{2}\right)^{2}+1\right)
\]

Write dx with d( ).

\[
\mathrm{d}x=2\,\mathrm{d}\left(\frac{x}{2}\right)
\]

Constant factors go in front.

\[
\int \frac{9}{x^{2}+4}\,\mathrm{d}x=\frac{9\cdot 2}{4}\int \frac{1}{\left(\frac{x}{2}\right)^{2}+1}\,\mathrm{d}\left(\frac{x}{2}\right)
\]

The integral of 1/(u²+1) is arctan u. Reduce the fraction in front. Add C.

\[
\int \frac{9}{x^{2}+4}\,\mathrm{d}x=\frac{9}{2}\cdot \arctan\left(\frac{x}{2}\right)+C
\]

#### 214. `int.square.basic.arcsin`

**Integrate.**

\[
\int \frac{4}{\sqrt{4-x^{2}}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{4}{\sqrt{4-x^{2}}}\,\mathrm{d}x=4\arcsin\left(\frac{x}{2}\right)+C
\]

**Hint 1.** The bottom is √(a²−x²). The integral of 1/√(a²−x²) is arcsin(x/a).

**Hint 2.**

\[
a=2,\quad \sqrt{4-x^{2}}=2\sqrt{1-\left(\frac{x}{2}\right)^{2}}
\]

**Hint 3 (worked solution).**

Take 2 out of the root.

\[
\sqrt{4-x^{2}}=2\sqrt{1-\left(\frac{x}{2}\right)^{2}}
\]

Write dx with d( ).

\[
\mathrm{d}x=2\,\mathrm{d}\left(\frac{x}{2}\right)
\]

The two factors 2 cancel.

\[
\int \frac{4}{\sqrt{4-x^{2}}}\,\mathrm{d}x=4\int \frac{1}{\sqrt{1-\left(\frac{x}{2}\right)^{2}}}\,\mathrm{d}\left(\frac{x}{2}\right)
\]

The integral of 1/√(1−u²) is arcsin u. Add C.

\[
\int \frac{4}{\sqrt{4-x^{2}}}\,\mathrm{d}x=4\arcsin\left(\frac{x}{2}\right)+C
\]

#### 215. `int.square.mix.complete_arctan`

**Integrate.**

\[
\int \frac{7}{x^{2}+2x+2}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{7}{x^{2}+2x+2}\,\mathrm{d}x=7\arctan\left(x+1\right)+C
\]

**Hint 1.** The bottom does not factor, so complete the square. Then use arctan.

**Hint 2.**

\[
x^{2}+2x+2=\left(x+1\right)^{2}+1
\]

**Hint 3 (worked solution).**

The inside is x plus or minus a number, so dx = d(inside).

\[
\int \frac{7}{x^{2}+2x+2}\,\mathrm{d}x=7\int \frac{1}{\left(x+1\right)^{2}+1}\,\mathrm{d}\left(x+1\right)
\]

The integral of 1/(u²+1) is arctan u. Add C.

\[
\int \frac{7}{x^{2}+2x+2}\,\mathrm{d}x=7\arctan\left(x+1\right)+C
\]

#### 216. `int.square.mix.complete_arcsin`

**Integrate.**

\[
\int \frac{3}{\sqrt{2x-x^{2}}}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{3}{\sqrt{2x-x^{2}}}\,\mathrm{d}x=3\arcsin\left(x-1\right)+C
\]

**Hint 1.** Complete the square under the root. Then use arcsin.

**Hint 2.**

\[
2x-x^{2}=1-\left(x-1\right)^{2}
\]

**Hint 3 (worked solution).**

Take the minus sign out of the terms with x.

\[
2x-x^{2}=-\left(x^{2}-2x\right)
\]

Complete the square: half of −2 is −1.

\[
x^{2}-2x=\left(x-1\right)^{2}-1
\]

Put this in. Minus times minus gives plus 1.

\[
-\left(\left(x-1\right)^{2}-1\right)=1-\left(x-1\right)^{2}
\]

The inside is x plus or minus a number, so dx = d(inside).

\[
\int \frac{3}{\sqrt{2x-x^{2}}}\,\mathrm{d}x=3\int \frac{1}{\sqrt{1-\left(x-1\right)^{2}}}\,\mathrm{d}\left(x-1\right)
\]

The integral of 1/√(1−u²) is arcsin u. Add C.

\[
\int \frac{3}{\sqrt{2x-x^{2}}}\,\mathrm{d}x=3\arcsin\left(x-1\right)+C
\]

### int.partial — Partial fractions

Level 6

#### 217. `int.partial.basic.number_top`

**Integrate.**

\[
\int \frac{7}{\left(x-3\right)\cdot \left(x-2\right)}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{7}{\left(x-3\right)\cdot \left(x-2\right)}\,\mathrm{d}x=7\ln\left|x-3\right|-7\ln\left|x-2\right|+C
\]

**Hint 1.** Write one simple fraction for each factor of the bottom. Then integrate each fraction.

**Hint 2.**

\[
\frac{7}{\left(x-3\right)\cdot \left(x-2\right)}=\frac{A}{x-3}+\frac{B}{x-2}
\]

**Hint 3 (worked solution).**

Multiply both sides by the bottom.

\[
7=A\cdot \left(x-2\right)+B\cdot \left(x-3\right)
\]

Put in the x that makes the first factor 0. Then B goes away.

\[
x=3:\quad 7=A
\]

Put in the x that makes the second factor 0. Then A goes away.

\[
x=2:\quad 7=-B,\quad B=-7
\]

Put A and B into the fractions.

\[
\frac{7}{\left(x-3\right)\cdot \left(x-2\right)}=\frac{7}{x-3}-\frac{7}{x-2}
\]

The bottom is x plus or minus a number, so dx = d(bottom).

\[
\int \frac{7}{x-3}\,\mathrm{d}x=7\int \frac{1}{x-3}\,\mathrm{d}\left(x-3\right)
\]

Do the same for the other fraction.

\[
\int \left(-\frac{7}{x-2}\right)\,\mathrm{d}x=-7\int \frac{1}{x-2}\,\mathrm{d}\left(x-2\right)
\]

The integral of 1/u is ln|u|. Add C.

\[
\int \frac{7}{\left(x-3\right)\cdot \left(x-2\right)}\,\mathrm{d}x=7\ln\left|x-3\right|-7\ln\left|x-2\right|+C
\]

#### 218. `int.partial.basic.factor_first`

**Integrate.**

\[
\int \frac{5x-7}{x^{2}-3x+2}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{5x-7}{x^{2}-3x+2}\,\mathrm{d}x=3\ln\left|x-2\right|+2\ln\left|x-1\right|+C
\]

**Hint 1.** Factor the bottom and write one simple fraction for each factor. Then integrate each fraction.

**Hint 2.**

\[
\frac{5x-7}{\left(x-2\right)\cdot \left(x-1\right)}=\frac{A}{x-2}+\frac{B}{x-1}
\]

**Hint 3 (worked solution).**

Factor the bottom.

\[
x^{2}-3x+2=\left(x-2\right)\cdot \left(x-1\right)
\]

Multiply both sides by the bottom.

\[
5x-7=A\cdot \left(x-1\right)+B\cdot \left(x-2\right)
\]

Put in the x that makes the first factor 0. Then B goes away.

\[
x=2:\quad 3=A
\]

Put in the x that makes the second factor 0. Then A goes away.

\[
x=1:\quad -2=-B,\quad B=2
\]

Put A and B into the fractions.

\[
\frac{5x-7}{x^{2}-3x+2}=\frac{3}{x-2}+\frac{2}{x-1}
\]

The bottom is x plus or minus a number, so dx = d(bottom).

\[
\int \frac{3}{x-2}\,\mathrm{d}x=3\int \frac{1}{x-2}\,\mathrm{d}\left(x-2\right)
\]

Do the same for the other fraction.

\[
\int \frac{2}{x-1}\,\mathrm{d}x=2\int \frac{1}{x-1}\,\mathrm{d}\left(x-1\right)
\]

The integral of 1/u is ln|u|. Add C.

\[
\int \frac{5x-7}{x^{2}-3x+2}\,\mathrm{d}x=3\ln\left|x-2\right|+2\ln\left|x-1\right|+C
\]

#### 219. `int.partial.mix.leading_coefficient`

**Integrate.**

\[
\int \frac{-2x-1}{\left(x-4\right)\cdot \left(2x-5\right)}\,\mathrm{d}x
\]

**Key.**

\[
\int \frac{-2x-1}{\left(x-4\right)\cdot \left(2x-5\right)}\,\mathrm{d}x=-3\ln\left|x-4\right|+2\ln\left|2x-5\right|+C
\]

**Hint 1.** Write one simple fraction for each factor of the bottom. Then integrate each fraction.

**Hint 2.**

\[
\frac{-2x-1}{\left(x-4\right)\cdot \left(2x-5\right)}=\frac{A}{x-4}+\frac{B}{2x-5}
\]

**Hint 3 (worked solution).**

Multiply both sides by the bottom.

\[
-2x-1=A\cdot \left(2x-5\right)+B\cdot \left(x-4\right)
\]

Put in the x that makes the first factor 0. Then B goes away.

\[
x=4:\quad -9=3A,\quad A=-3
\]

Put in the x that makes the second factor 0. Then A goes away.

\[
x=\frac{5}{2}:\quad -6=-\frac{3}{2}B,\quad B=4
\]

Put A and B into the fractions.

\[
\frac{-2x-1}{\left(x-4\right)\cdot \left(2x-5\right)}=-\frac{3}{x-4}+\frac{4}{2x-5}
\]

The bottom is x plus or minus a number, so dx = d(bottom).

\[
\int \left(-\frac{3}{x-4}\right)\,\mathrm{d}x=-3\int \frac{1}{x-4}\,\mathrm{d}\left(x-4\right)
\]

The other bottom is 2x − 5, so dx = (1/2) d(2x − 5).

\[
\int \frac{4}{2x-5}\,\mathrm{d}x=2\int \frac{1}{2x-5}\,\mathrm{d}\left(2x-5\right)
\]

The integral of 1/u is ln|u|. Add C.

\[
\int \frac{-2x-1}{\left(x-4\right)\cdot \left(2x-5\right)}\,\mathrm{d}x=-3\ln\left|x-4\right|+2\ln\left|2x-5\right|+C
\]

#### 220. `int.partial.mix.definite`

**Evaluate the integral.**

\[
\int_{-1}^{1} \frac{2-4x}{\left(x-2\right)\cdot \left(x+4\right)}\,\mathrm{d}x
\]

**Key.**

\[
\int_{-1}^{1} \frac{2-4x}{\left(x-2\right)\cdot \left(x+4\right)}\,\mathrm{d}x=4\ln\left(3\right)-3\ln\left(5\right)
\]

**Hint 1.** Write one simple fraction for each factor of the bottom. Then integrate each fraction. Then work out F(b) − F(a).

**Hint 2.**

\[
\frac{2-4x}{\left(x-2\right)\cdot \left(x+4\right)}=\frac{A}{x-2}+\frac{B}{x+4}
\]

**Hint 3 (worked solution).**

Multiply both sides by the bottom.

\[
2-4x=A\cdot \left(x+4\right)+B\cdot \left(x-2\right)
\]

Put in the x that makes the first factor 0. Then B goes away.

\[
x=2:\quad -6=6A,\quad A=-1
\]

Put in the x that makes the second factor 0. Then A goes away.

\[
x=-4:\quad 18=-6B,\quad B=-3
\]

Put A and B into the fractions.

\[
\frac{2-4x}{\left(x-2\right)\cdot \left(x+4\right)}=-\frac{1}{x-2}-\frac{3}{x+4}
\]

The bottom is x plus or minus a number, so dx = d(bottom).

\[
\int_{-1}^{1} \left(-\frac{1}{x-2}\right)\,\mathrm{d}x=-\int_{-1}^{1} \frac{1}{x-2}\,\mathrm{d}\left(x-2\right)
\]

Do the same for the other fraction.

\[
\int_{-1}^{1} \left(-\frac{3}{x+4}\right)\,\mathrm{d}x=-3\int_{-1}^{1} \frac{1}{x+4}\,\mathrm{d}\left(x+4\right)
\]

The integral of 1/u is ln|u|. Call the result F(x).

\[
\int_{-1}^{1} \frac{2-4x}{\left(x-2\right)\cdot \left(x+4\right)}\,\mathrm{d}x=\left[-\ln\left|x-2\right|-3\ln\left|x+4\right|\right]_{-1}^{1}
\]

Put in the top limit.

\[
F\left(1\right)=-\ln\left(1\right)-3\ln\left(5\right)=-3\ln\left(5\right)
\]

Put in the bottom limit.

\[
F\left(-1\right)=-\ln\left(3\right)-3\ln\left(3\right)
\]

Subtract: F(b) − F(a).

\[
\int_{-1}^{1} \frac{2-4x}{\left(x-2\right)\cdot \left(x+4\right)}\,\mathrm{d}x=-3\ln\left(5\right)-\left(-\ln\left(3\right)-3\ln\left(3\right)\right)=4\ln\left(3\right)-3\ln\left(5\right)
\]

### int.imp-inf — To infinity

Level 7

#### 221. `int.imp-inf.basic.power`

**Evaluate the integral.**

\[
\int_{1}^{\infty} \frac{6}{x}\,\mathrm{d}x
\]

**Key.**

\[
\text{Diverges}
\]

**Hint 1.** Put b in the place of ∞, integrate, then let b go to ∞. When there is no finite limit, the integral diverges.

**Hint 2.**

\[
\int_{1}^{\infty} \frac{6}{x}\,\mathrm{d}x=\lim_{b\to \infty}\int_{1}^{b} \frac{6}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{6}{x}\,\mathrm{d}x=6\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside.

\[
\int_{1}^{b} \frac{6}{x}\,\mathrm{d}x=\left[6\ln\left|x\right|\right]_{1}^{b}
\]

Put in the limits. The term with b has no finite limit, so the integral diverges.

\[
\lim_{b\to \infty}6\ln\left|b\right|=\infty
\]

#### 222. `int.imp-inf.basic.exponential`

**Evaluate the integral.**

\[
\int_{0}^{\infty} 4e^{3x}\,\mathrm{d}x
\]

**Key.**

\[
\text{Diverges}
\]

**Hint 1.** Put b in the place of ∞, integrate, then let b go to ∞. When there is no finite limit, the integral diverges.

**Hint 2.**

\[
\int_{0}^{\infty} 4e^{3x}\,\mathrm{d}x=\lim_{b\to \infty}\int_{0}^{b} 4e^{3x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int 4e^{3x}\,\mathrm{d}x=\frac{4}{3}\int e^{3x}\,\mathrm{d}\left(3x\right)
\]

Use the table with the inside in the place of x. Call the result F(x).

\[
\int_{0}^{b} 4e^{3x}\,\mathrm{d}x=\left[\frac{4e^{3x}}{3}\right]_{0}^{b}
\]

Put in the number limit first.

\[
F\left(0\right)=\frac{4e^{3\cdot 0}}{3}=\frac{4}{3}
\]

Put in the limits. The term with b has no finite limit, so the integral diverges.

\[
\lim_{b\to \infty}\left(\frac{4e^{3b}}{3}-\frac{4}{3}\right)=\infty
\]

#### 223. `int.imp-inf.basic.arctan`

**Evaluate the integral.**

\[
\int_{-\infty}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{-\infty}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x=3\pi
\]

**Hint 1.** Both limits are infinite. Split the integral at 0. Each part needs its own limit.

**Hint 2.**

\[
\int_{-\infty}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x=\lim_{b\to -\infty}\int_{b}^{0} \frac{3}{1+x^{2}}\,\mathrm{d}x+\lim_{b\to \infty}\int_{0}^{b} \frac{3}{1+x^{2}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Both limits are infinite, so split the integral at 0.

\[
\int_{-\infty}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x=\int_{-\infty}^{0} \frac{3}{1+x^{2}}\,\mathrm{d}x+\int_{0}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x
\]

Change the limit −∞ to b, then let b go to −∞.

\[
\int_{-\infty}^{0} \frac{3}{1+x^{2}}\,\mathrm{d}x=\lim_{b\to -\infty}\int_{b}^{0} \frac{3}{1+x^{2}}\,\mathrm{d}x
\]

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{3}{1+x^{2}}\,\mathrm{d}x=3\int \mathrm{d}\left(\arctan\left(x\right)\right)
\]

The integral of d( ) is the function inside.

\[
\int_{b}^{0} \frac{3}{1+x^{2}}\,\mathrm{d}x=\left[3\arctan\left(x\right)\right]_{b}^{0}
\]

Put in the limits. arctan b goes to −π/2.

\[
\lim_{b\to -\infty}\left(-3\arctan\left(b\right)\right)=\frac{3\pi}{2}
\]

Change the limit ∞ to b, then let b go to ∞.

\[
\int_{0}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x=\lim_{b\to \infty}\int_{0}^{b} \frac{3}{1+x^{2}}\,\mathrm{d}x
\]

Use the same antiderivative.

\[
\int_{0}^{b} \frac{3}{1+x^{2}}\,\mathrm{d}x=\left[3\arctan\left(x\right)\right]_{0}^{b}
\]

Put in the limits. arctan b goes to π/2.

\[
\lim_{b\to \infty}3\arctan\left(b\right)=\frac{3\pi}{2}
\]

Add the two parts.

\[
\int_{-\infty}^{\infty} \frac{3}{1+x^{2}}\,\mathrm{d}x=\frac{3\pi}{2}+\frac{3\pi}{2}=3\pi
\]

#### 224. `int.imp-inf.mix.substitution`

**Evaluate the integral.**

\[
\int_{0}^{\infty} \frac{9x}{\left(x^{2}+6\right)^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{\infty} \frac{9x}{\left(x^{2}+6\right)^{2}}\,\mathrm{d}x=\frac{3}{4}
\]

**Hint 1.** Put b in the place of ∞, integrate, then let b go to ∞. When there is no finite limit, the integral diverges. Use substitution to find the antiderivative.

**Hint 2.**

\[
\int_{0}^{\infty} \frac{9x}{\left(x^{2}+6\right)^{2}}\,\mathrm{d}x=\lim_{b\to \infty}\int_{0}^{b} \frac{9x}{\left(x^{2}+6\right)^{2}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{1}{\left(x^{2}+6\right)^{2}}=\left(x^{2}+6\right)^{-2}
\]

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
x\,\mathrm{d}x=\frac{1}{2}\,\mathrm{d}\left(x^{2}+6\right)
\]

Write the integral with d( ). Constant factors go in front.

\[
\int \frac{9x}{\left(x^{2}+6\right)^{2}}\,\mathrm{d}x=\frac{9}{2}\int \left(x^{2}+6\right)^{-2}\,\mathrm{d}\left(x^{2}+6\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(x^{2}+6\right)^{-1}}{-1}=-\frac{1}{x^{2}+6}
\]

Multiply the result from the table by the constant in front.

\[
\frac{9}{2}\cdot \left(-\frac{1}{x^{2}+6}\right)=-\frac{9}{2\left(x^{2}+6\right)}
\]

Write the antiderivative with its limits. Call it F(x).

\[
\int_{0}^{b} \frac{9x}{\left(x^{2}+6\right)^{2}}\,\mathrm{d}x=\left[-\frac{9}{2\left(x^{2}+6\right)}\right]_{0}^{b}
\]

Put in the number limit first.

\[
F\left(0\right)=-\frac{9}{2\left(0^{2}+6\right)}=-\frac{3}{4}
\]

Put in the limits. The term with b goes to 0.

\[
\lim_{b\to \infty}\left(-\frac{9}{2\left(b^{2}+6\right)}+\frac{3}{4}\right)=\frac{3}{4}
\]

#### 225. `int.imp-inf.mix.parts`

**Evaluate the integral.**

\[
\int_{1}^{\infty} 6x\cdot e^{3x}\,\mathrm{d}x
\]

**Key.**

\[
\text{Diverges}
\]

**Hint 1.** Put b in the place of ∞, integrate, then let b go to ∞. When there is no finite limit, the integral diverges. Use parts to find the antiderivative.

**Hint 2.**

\[
\int_{1}^{\infty} 6x\cdot e^{3x}\,\mathrm{d}x=\lim_{b\to \infty}\int_{1}^{b} 6x\cdot e^{3x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
e^{3x}\,\mathrm{d}x=\mathrm{d}\left(\frac{e^{3x}}{3}\right)
\]

The integral is now ∫u dv.

\[
\int 6x\cdot e^{3x}\,\mathrm{d}x=\int 6x\,\mathrm{d}\left(\frac{e^{3x}}{3}\right)
\]

Use ∫u dv = uv − ∫v du.

\[
\int 6x\,\mathrm{d}\left(\frac{e^{3x}}{3}\right)=2x\cdot e^{3x}-\int 6\cdot \frac{e^{3x}}{3}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
6\cdot \frac{e^{3x}}{3}=2e^{3x}
\]

Integrate the part that is left. Add C.

\[
\int 2e^{3x}\,\mathrm{d}x=\frac{2e^{3x}}{3}+C
\]

Subtract this result from uv. Call the result F(x).

\[
\int_{1}^{b} 6x\cdot e^{3x}\,\mathrm{d}x=\left[2x\cdot e^{3x}-\frac{2e^{3x}}{3}\right]_{1}^{b}
\]

Put in the number limit first.

\[
F\left(1\right)=2\cdot 1\cdot e^{3\cdot 1}-\frac{2e^{3\cdot 1}}{3}=\frac{4e^{3}}{3}
\]

One term with b goes to ∞ and the other one to −∞. Take out the common factor.

\[
2b\cdot e^{3b}-\frac{2e^{3b}}{3}=\frac{2e^{3b}\cdot \left(3b-1\right)}{3}
\]

Put in the limits. Both factors with b have no finite limit, so the integral diverges.

\[
\lim_{b\to \infty}\left(2b\cdot e^{3b}-\frac{2e^{3b}}{3}-\frac{4e^{3}}{3}\right)=\infty
\]

#### 226. `int.imp-inf.mix.log_over_power`

**Evaluate the integral.**

\[
\int_{1}^{\infty} \frac{6\ln\left(x\right)}{x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{1}^{\infty} \frac{6\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=6
\]

**Hint 1.** Put b in the place of ∞, integrate, then let b go to ∞. When there is no finite limit, the integral diverges. Look at the factor next to ln x. If it is a constant times 1/x, write it as d(ln x). If not, use parts with u = ln x.

**Hint 2.**

\[
\int_{1}^{\infty} \frac{6\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=\lim_{b\to \infty}\int_{1}^{b} \frac{6\ln\left(x\right)}{x^{2}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{1}{x^{2}}=x^{-2}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{-1}}{-1}=-\frac{1}{x}
\]

Write dv as d(v).

\[
\frac{6}{x^{2}}\,\mathrm{d}x=\mathrm{d}\left(-\frac{6}{x}\right)
\]

The integral is now ∫u dv.

\[
\int \frac{6\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=\int \ln\left(x\right)\,\mathrm{d}\left(-\frac{6}{x}\right)
\]

Use ∫u dv = uv − ∫v du with u = ln x and du = (1/x) dx.

\[
\int \ln\left(x\right)\,\mathrm{d}\left(-\frac{6}{x}\right)=-\frac{6\ln\left(x\right)}{x}-\int \left(-\frac{6}{x}\right)\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
\left(-\frac{6}{x}\right)\cdot \frac{1}{x}=-\frac{6}{x^{2}}
\]

Integrate the part that is left. Add C.

\[
\int \left(-\frac{6}{x^{2}}\right)\,\mathrm{d}x=\frac{6}{x}+C
\]

Subtract this result from uv. Call the result F(x).

\[
\int_{1}^{b} \frac{6\ln\left(x\right)}{x^{2}}\,\mathrm{d}x=\left[-\frac{6\ln\left(x\right)}{x}-\frac{6}{x}\right]_{1}^{b}
\]

Put in the number limit first.

\[
F\left(1\right)=-\frac{6\ln\left(1\right)}{1}-\frac{6}{1}=-6
\]

Put in the limits. The power of b goes to ∞ faster than ln b, so the terms with b go to 0.

\[
\lim_{b\to \infty}\left(-\frac{6\ln\left(b\right)}{b}-\frac{6}{b}+6\right)=6
\]

### int.imp-point — Unbounded integrand

Level 7

#### 227. `int.imp-point.basic.at_zero`

**Evaluate the integral.**

\[
\int_{0}^{1} \frac{5}{x}\,\mathrm{d}x
\]

**Key.**

\[
\text{Diverges}
\]

**Hint 1.** Find the point where the integrand has no bound. Put b in the place of that limit, integrate, then let b go to the point from inside the interval. When there is no finite limit, the integral diverges.

**Hint 2.**

\[
\int_{0}^{1} \frac{5}{x}\,\mathrm{d}x=\lim_{b\to 0^{+}}\int_{b}^{1} \frac{5}{x}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{5}{x}\,\mathrm{d}x=5\int \mathrm{d}\left(\ln\left|x\right|\right)
\]

The integral of d( ) is the function inside.

\[
\int_{b}^{1} \frac{5}{x}\,\mathrm{d}x=\left[5\ln\left|x\right|\right]_{b}^{1}
\]

Put in the limits. The term with b has no finite limit, so the integral diverges.

\[
\lim_{b\to 0^{+}}\left(-5\ln\left|b\right|\right)=\infty
\]

#### 228. `int.imp-point.basic.at_a_limit`

**Evaluate the integral.**

\[
\int_{5}^{13} \frac{9}{\left(x-5\right)^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\text{Diverges}
\]

**Hint 1.** Find the point where the integrand has no bound. Put b in the place of that limit, integrate, then let b go to the point from inside the interval. When there is no finite limit, the integral diverges.

**Hint 2.**

\[
\int_{5}^{13} \frac{9}{\left(x-5\right)^{2}}\,\mathrm{d}x=\lim_{b\to 5^{+}}\int_{b}^{13} \frac{9}{\left(x-5\right)^{2}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write the fraction as a power.

\[
\frac{9}{\left(x-5\right)^{2}}=9\left(x-5\right)^{-2}
\]

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int \frac{9}{\left(x-5\right)^{2}}\,\mathrm{d}x=9\int \left(x-5\right)^{-2}\,\mathrm{d}\left(x-5\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(x-5\right)^{-1}}{-1}=-\frac{1}{x-5}
\]

Use the table with the inside in the place of x.

\[
\int_{b}^{13} \frac{9}{\left(x-5\right)^{2}}\,\mathrm{d}x=\left[-\frac{9}{x-5}\right]_{b}^{13}
\]

Put in the limits. The term with b has no finite limit, so the integral diverges.

\[
\lim_{b\to 5^{+}}\left(-\frac{9}{8}+\frac{9}{b-5}\right)=\infty
\]

#### 229. `int.imp-point.mix.inside_zero`

**Evaluate the integral.**

\[
\int_{-2}^{3} \frac{7}{x^{2}}\,\mathrm{d}x
\]

**Key.**

\[
\text{Diverges}
\]

**Hint 1.** Find the point where the integrand has no bound. It is inside the interval, so split there. Each part needs its own limit. When one part has no finite limit, the integral diverges.

**Hint 2.**

\[
\int_{-2}^{3} \frac{7}{x^{2}}\,\mathrm{d}x=\lim_{b\to 0^{-}}\int_{-2}^{b} \frac{7}{x^{2}}\,\mathrm{d}x+\lim_{b\to 0^{+}}\int_{b}^{3} \frac{7}{x^{2}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

The integrand has no bound at x = 0, inside the interval. Split the integral there.

\[
\int_{-2}^{3} \frac{7}{x^{2}}\,\mathrm{d}x=\int_{-2}^{0} \frac{7}{x^{2}}\,\mathrm{d}x+\int_{0}^{3} \frac{7}{x^{2}}\,\mathrm{d}x
\]

One part without a finite limit is enough. Change the limit 0 to b, then let b go to 0 from the left.

\[
\int_{-2}^{0} \frac{7}{x^{2}}\,\mathrm{d}x=\lim_{b\to 0^{-}}\int_{-2}^{b} \frac{7}{x^{2}}\,\mathrm{d}x
\]

Write the fraction as a power.

\[
\frac{7}{x^{2}}=7x^{-2}
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{x^{-1}}{-1}=-\frac{1}{x}
\]

Find the function with this derivative and write it in d( ). A constant factor stays in front.

\[
\int \frac{7}{x^{2}}\,\mathrm{d}x=7\int \mathrm{d}\left(-\frac{1}{x}\right)
\]

The integral of d( ) is the function inside. Call it F(x).

\[
\int_{-2}^{b} \frac{7}{x^{2}}\,\mathrm{d}x=\left[-\frac{7}{x}\right]_{-2}^{b}
\]

Put in the number limit first.

\[
F\left(-2\right)=-\frac{7}{-2}=\frac{7}{2}
\]

Put in the limits. The term with b has no finite limit, so the integral diverges.

\[
\lim_{b\to 0^{-}}\left(-\frac{7}{b}-\frac{7}{2}\right)=\infty
\]

#### 230. `int.imp-point.mix.inside_shifted`

**Evaluate the integral.**

\[
\int_{4}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{4}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=63
\]

**Hint 1.** Find the point where the integrand has no bound. It is inside the interval, so split there. Each part needs its own limit. When one part has no finite limit, the integral diverges.

**Hint 2.**

\[
\int_{4}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=\lim_{b\to 5^{-}}\int_{4}^{b} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x+\lim_{b\to 5^{+}}\int_{b}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

The integrand has no bound at x = 5, inside the interval. Split the integral there.

\[
\int_{4}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=\int_{4}^{5} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x+\int_{5}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x
\]

Change the limit 5 to b, then let b go to 5 from the left.

\[
\int_{4}^{5} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=\lim_{b\to 5^{-}}\int_{4}^{b} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x
\]

Write the fraction as a power.

\[
\frac{7}{\left(x-5\right)^{\frac{2}{3}}}=7\left(x-5\right)^{-\frac{2}{3}}
\]

The inside is linear, so d(inside) is a number times dx. Write dx with d(inside).

\[
\int \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=7\int \left(x-5\right)^{-\frac{2}{3}}\,\mathrm{d}\left(x-5\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(x-5\right)^{\frac{1}{3}}}{\frac{1}{3}}=3\left(x-5\right)^{\frac{1}{3}}
\]

Use the table with the inside in the place of x. Call the result F(x).

\[
\int_{4}^{b} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=\left[21\left(x-5\right)^{\frac{1}{3}}\right]_{4}^{b}
\]

Put in the number limit first.

\[
F\left(4\right)=21\left(4-5\right)^{\frac{1}{3}}=-21
\]

Put in the limits. The term with b goes to 0.

\[
\lim_{b\to 5^{-}}\left(21\left(b-5\right)^{\frac{1}{3}}+21\right)=21
\]

Change the limit 5 to b, then let b go to 5 from the right.

\[
\int_{5}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=\lim_{b\to 5^{+}}\int_{b}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x
\]

Use the same antiderivative.

\[
\int_{b}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=\left[21\left(x-5\right)^{\frac{1}{3}}\right]_{b}^{13}
\]

Put in the number limit first.

\[
F\left(13\right)=21\left(13-5\right)^{\frac{1}{3}}=42
\]

Put in the limits. The term with b goes to 0.

\[
\lim_{b\to 5^{+}}\left(42-21\left(b-5\right)^{\frac{1}{3}}\right)=42
\]

Add the two parts.

\[
\int_{4}^{13} \frac{7}{\left(x-5\right)^{\frac{2}{3}}}\,\mathrm{d}x=21+42=63
\]

#### 231. `int.imp-point.mix.substitution`

**Evaluate the integral.**

\[
\int_{0}^{1} \frac{2x}{\sqrt{1-x^{2}}}\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{1} \frac{2x}{\sqrt{1-x^{2}}}\,\mathrm{d}x=2
\]

**Hint 1.** Find the point where the integrand has no bound. Put b in the place of that limit, integrate, then let b go to the point from inside the interval. When there is no finite limit, the integral diverges. Use substitution to find the antiderivative.

**Hint 2.**

\[
\int_{0}^{1} \frac{2x}{\sqrt{1-x^{2}}}\,\mathrm{d}x=\lim_{b\to 1^{-}}\int_{0}^{b} \frac{2x}{\sqrt{1-x^{2}}}\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write the root as a power.

\[
\frac{1}{\sqrt{1-x^{2}}}=\left(1-x^{2}\right)^{-\frac{1}{2}}
\]

One factor is a constant times the derivative of the inside. Write this part with d( ).

\[
2x\,\mathrm{d}x=-\mathrm{d}\left(1-x^{2}\right)
\]

Write the integral with d( ). The minus sign goes in front.

\[
\int \frac{2x}{\sqrt{1-x^{2}}}\,\mathrm{d}x=-\int \left(1-x^{2}\right)^{-\frac{1}{2}}\,\mathrm{d}\left(1-x^{2}\right)
\]

Add one to the exponent, then divide by the new exponent.

\[
\frac{\left(1-x^{2}\right)^{\frac{1}{2}}}{\frac{1}{2}}=2\sqrt{1-x^{2}}
\]

Use the table with the inside in the place of x. Call the result F(x).

\[
\int_{0}^{b} \frac{2x}{\sqrt{1-x^{2}}}\,\mathrm{d}x=\left[-2\sqrt{1-x^{2}}\right]_{0}^{b}
\]

Put in the number limit first.

\[
F\left(0\right)=-2\sqrt{1-\left(0\right)^{2}}=-2
\]

Put in the limits. The term with b goes to 0.

\[
\lim_{b\to 1^{-}}\left(-2\sqrt{1-b^{2}}+2\right)=2
\]

#### 232. `int.imp-point.mix.log`

**Evaluate the integral.**

\[
\int_{0}^{2} 4\ln\left(x\right)\,\mathrm{d}x
\]

**Key.**

\[
\int_{0}^{2} 4\ln\left(x\right)\,\mathrm{d}x=8\ln\left(2\right)-8
\]

**Hint 1.** Find the point where the integrand has no bound. Put b in the place of that limit, integrate, then let b go to the point from inside the interval. When there is no finite limit, the integral diverges. Look at the factor next to ln x. If it is a constant times 1/x, write it as d(ln x). If not, use parts with u = ln x.

**Hint 2.**

\[
\int_{0}^{2} 4\ln\left(x\right)\,\mathrm{d}x=\lim_{b\to 0^{+}}\int_{b}^{2} 4\ln\left(x\right)\,\mathrm{d}x
\]

**Hint 3 (worked solution).**

Write dv as d(v).

\[
4\,\mathrm{d}x=\mathrm{d}\left(4x\right)
\]

The integral is now ∫u dv.

\[
\int 4\ln\left(x\right)\,\mathrm{d}x=\int \ln\left(x\right)\,\mathrm{d}\left(4x\right)
\]

Use ∫u dv = uv − ∫v du with u = ln x and du = (1/x) dx.

\[
\int \ln\left(x\right)\,\mathrm{d}\left(4x\right)=4x\cdot \ln\left(x\right)-\int 4x\cdot \frac{1}{x}\,\mathrm{d}x
\]

Simplify the part that is left.

\[
4x\cdot \frac{1}{x}=4
\]

Integrate the part that is left. Add C.

\[
\int 4\,\mathrm{d}x=4x+C
\]

Subtract this result from uv. Call the result F(x).

\[
\int_{b}^{2} 4\ln\left(x\right)\,\mathrm{d}x=\left[4x\cdot \ln\left(x\right)-4x\right]_{b}^{2}
\]

Put in the number limit first.

\[
F\left(2\right)=4\cdot 2\cdot \ln\left(2\right)-4\cdot 2=8\ln\left(2\right)-8
\]

Put in the limits. The power of b goes to 0 faster than ln b goes to −∞, so the terms with b go to 0.

\[
\lim_{b\to 0^{+}}\left(8\ln\left(2\right)-8-4b\cdot \ln\left(b\right)+4b\right)=8\ln\left(2\right)-8
\]

