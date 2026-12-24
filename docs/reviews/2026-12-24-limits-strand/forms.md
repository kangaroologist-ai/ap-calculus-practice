# Question forms of the strand Limits

One example for each planned template. `evidence/forms.py` writes this file and computes every key with SymPy.

## Level 1: Substitute

**`lim.sub`** A number comes out

| Template | Example | Key |
|---|---|---|
| `lim.sub.basic.poly` | $\lim_{x\to 2} \left(x^{2} + 3 x - 1\right)$ | $9$ |
| `lim.sub.basic.quotient` | $\lim_{x\to 3} \frac{x + 1}{x^{2} - 2}$ | $\frac{4}{7}$ |
| `lim.sub.basic.function` | $\lim_{x\to \frac{\pi}{2}} \frac{\sin x}{x}$ | $\frac{2}{\pi}$ |
| `lim.sub.mix.zero_top` | $\lim_{x\to 2} \frac{x - 2}{x + 3}$ | $0$ |
| `lim.sub.mix.exp_trig` | $\lim_{x\to 0} \frac{\cos x+3e^x}{2e^x}$ | $2$ |
| `lim.sub.mix.root_inside` | $\lim_{x\to 0} e^{x^2}\sqrt{x+4}$ | $2$ |

**`lim.piece`** Piecewise, each side

| Template | Example | Key |
|---|---|---|
| `lim.piece.basic.one_side` | $f(x)=\begin{cases}5 x - 3 & x<2\\ x^{2} - 4 x + 8 & x>2\end{cases}$; $\lim_{x\to 2^{-}} f(x)$ | $7$ |
| `lim.piece.basic.agree` | $f(x)=\begin{cases}x + 3 & x<1\\ 5 - x & x\ge 1\end{cases}$; $\lim_{x\to 1} f(x)$ | $4$ |
| `lim.piece.basic.differ` | $f(x)=\begin{cases}5 x - 3 & x<2\\ 4 x + 3 & x>2\end{cases}$; $\lim_{x\to 2} f(x)$ | DNE |
| `lim.piece.mix.dot` | $f(x)=\begin{cases}x^{2} - 1 & x\ne 2\\ 9 & x=2\end{cases}$; $\lim_{x\to 2} f(x)$ | $3$ |
| `lim.piece.mix.functions` | $f(x)=\begin{cases}e^{x} & x<0\\ \cos x & x\ge 0\end{cases}$; $\lim_{x\to 0} f(x)$ | $1$ |

## Level 2: Infinite limits

**`lim.pole`** Nonzero over zero

| Template | Example | Key |
|---|---|---|
| `lim.pole.basic.one_side` | $\lim_{x\to 2^{-}} \frac{3}{x-2}$ | $-\infty$ |
| `lim.pole.basic.even` | $\lim_{x\to -1} \frac{-2}{(x+1)^2}$ | $-\infty$ |
| `lim.pole.basic.odd` | $\lim_{x\to 3} \frac{1}{x - 3}$ | DNE |
| `lim.pole.mix.top_sign` | $\lim_{x\to 3^{+}} \frac{x - 5}{\left(x - 3\right)^{3}}$ | $-\infty$ |
| `lim.pole.mix.trig` | $\lim_{x\to \pi^{-}} \cot x$ | $-\infty$ |
| `lim.pole.mix.exp_bottom` | $\lim_{x\to 0^{-}} \frac{1}{e^{3x}-1}$ | $-\infty$ |

**`lim.pole-fn`** Inside ln or e

| Template | Example | Key |
|---|---|---|
| `lim.pole-fn.basic.ln` | $\lim_{x\to 0^{+}} \ln(3x)$ | $-\infty$ |
| `lim.pole-fn.basic.exp` | $\lim_{x\to 0^{-}} e^{1/x}$ | $0$ |
| `lim.pole-fn.mix.ln_square` | $\lim_{x\to 2} \ln\left(\frac{1}{(x-2)^2}\right)$ | $\infty$ |
| `lim.pole-fn.mix.exp_both` | $\lim_{x\to 0} \frac{1}{1+e^{1/x}}$ | DNE |
| `lim.pole-fn.mix.ln_factor` | $\lim_{x\to -1^{+}} (x-2)\ln(x+1)$ | $\infty$ |

## Level 3: 0/0: simplify

**`lim.factor`** Factor and cancel

| Template | Example | Key |
|---|---|---|
| `lim.factor.basic.difference` | $\lim_{x\to 2} \frac{x^{2} - 4}{x - 2}$ | $4$ |
| `lim.factor.basic.trinomial` | $\lim_{x\to 3} \frac{x^{2} - 9}{x^{2} + 2 x - 15}$ | $\frac{3}{4}$ |
| `lim.factor.mix.cubic` | $\lim_{x\to -4} \frac{x + 4}{x^{3} - 16 x}$ | $\frac{1}{32}$ |
| `lim.factor.mix.still_zero` | $\lim_{x\to 1^{+}} \frac{x^{2} - 1}{\left(x - 1\right)^{2}}$ | $\infty$ |
| `lim.factor.mix.trig` | $\lim_{x\to \frac{\pi}{2}} \frac{\cos^{2} x}{\sin x - 1}$ | $-2$ |

**`lim.frac`** A fraction inside a fraction

| Template | Example | Key |
|---|---|---|
| `lim.frac.basic.at_a` | $\lim_{x\to 2} \frac{\frac1x-\frac12}{x-2}$ | $- \frac{1}{4}$ |
| `lim.frac.basic.at_zero` | $\lim_{x\to 0} \frac{\frac{1}{x+3}-\frac13}{x}$ | $- \frac{1}{9}$ |
| `lim.frac.mix.square` | $\lim_{x\to 2} \frac{\frac{1}{x^2}-\frac14}{x-2}$ | $- \frac{1}{4}$ |
| `lim.frac.mix.upside_down` | $\lim_{x\to 0} \frac{x}{\frac{1}{x+2}-\frac12}$ | $-4$ |

**`lim.conj`** Conjugate

| Template | Example | Key |
|---|---|---|
| `lim.conj.basic.bottom` | $\lim_{x\to 9} \frac{x - 9}{\sqrt{x} - 3}$ | $6$ |
| `lim.conj.basic.top` | $\lim_{x\to 0} \frac{\sqrt{x + 4} - 2}{x}$ | $\frac{1}{4}$ |
| `lim.conj.mix.factor` | $\lim_{x\to 2} \frac{\sqrt{x + 7} - 3}{x^{2} - 4}$ | $\frac{1}{24}$ |
| `lim.conj.mix.surd` | $\lim_{x\to 2} \frac{x^2-4}{\sqrt x-\sqrt2}$ | $8 \sqrt{2}$ |

**`lim.abs`** With |x − a|

| Template | Example | Key |
|---|---|---|
| `lim.abs.basic.one_side` | $\lim_{x\to 3^{-}} \frac{\left|{x - 3}\right|}{x - 3}$ | $-1$ |
| `lim.abs.basic.both` | $\lim_{x\to 3} \frac{\left|{x - 3}\right|}{x - 3}$ | DNE |
| `lim.abs.mix.factor` | $\lim_{x\to 3^{-}} \frac{x^2-9}{|x-3|}$ | $-6$ |
| `lim.abs.mix.vanishes` | $\lim_{x\to 1} \frac{(x-1)^2(x+1)}{|x-1|}$ | $0$ |
| `lim.abs.mix.with_ln` | $\lim_{x\to 2} \frac{|x-2|}{x-2}\ln(x+1)$ | DNE |

## Level 4: Trig, squeeze, continuity

**`lim.sin`** sin u / u

| Template | Example | Key |
|---|---|---|
| `lim.sin.basic.sin` | $\lim_{x\to 0} \frac{\sin 3 x}{6 x}$ | $\frac{1}{2}$ |
| `lim.sin.basic.bottom` | $\lim_{x\to 0} \frac{2 x}{\sin 5 x}$ | $\frac{2}{5}$ |
| `lim.sin.mix.two` | $\lim_{x\to 0} \frac{\sin 3 x}{\sin 5 x}$ | $\frac{3}{5}$ |
| `lim.sin.mix.tan` | $\lim_{x\to 0} \frac{\tan 2x}{6x\sec 3x}$ | $\frac{1}{3}$ |
| `lim.sin.mix.shifted` | $\lim_{x\to 2} \frac{\sin{\left(x - 2 \right)}}{x^{2} - 4}$ | $\frac{1}{4}$ |
| `lim.sin.mix.one_minus_cos` | $\lim_{x\to 0} \frac{1-\cos x}{3x}$ | $0$ |

**`lim.squeeze`** Squeeze and oscillation

| Template | Example | Key |
|---|---|---|
| `lim.squeeze.basic.product` | $\lim_{x\to 0} x^2\sin\frac1x$ | $0$ |
| `lim.squeeze.basic.bounds` | $4 x - 4\le f(x)\le x^{2}$ near $2$; $\lim_{x\to 2} f(x)$ | $4$ |
| `lim.squeeze.mix.sum` | $\lim_{x\to 0} \left(2+x^2\cos\frac1x\right)$ | $2$ |
| `lim.squeeze.mix.bounds_trig` | $\cos x\le f(x)\le x^{2} + 1$ near $0$; $\lim_{x\to 0} f(x)$ | $1$ |
| `lim.squeeze.mix.free` | $\lim_{x\to 0} \sin \frac{2}{x}$ | DNE |

**`lim.cont`** Find the constant

| Template | Example | Key |
|---|---|---|
| `lim.cont.basic.pieces` | $f(x)=\begin{cases}k x + 1 & x<2\\ x^{2} + 3 & x\ge 2\end{cases}$ continuous; $k$ | $3$ |
| `lim.cont.basic.hole` | $f(x)=\begin{cases}\frac{x^{2} - 9}{x - 3} & x\ne 3\\ k & x=3\end{cases}$ continuous; $k$ | $6$ |
| `lim.cont.mix.sin` | $f(x)=\begin{cases}\frac{\sin 3 x}{6 x} & x\ne 0\\ k & x=0\end{cases}$ continuous; $k$ | $\frac{1}{2}$ |
| `lim.cont.mix.both` | $f(x)=\begin{cases}k^{2} + x^{2} & x<2\\ k x + 2 k & x\ge 2\end{cases}$ continuous; $k$ | $2$ |
| `lim.cont.mix.root` | $f(x)=\begin{cases}k \sqrt{x + 1} & x<3\\ x + 5 & x\ge 3\end{cases}$ continuous; $k$ | $4$ |

## Level 5: x → ±∞

**`lim.inf`** Polynomials

| Template | Example | Key |
|---|---|---|
| `lim.inf.basic.equal` | $\lim_{x\to \infty} \frac{5 x^{2} - 1}{2 x^{2} + 3 x}$ | $\frac{5}{2}$ |
| `lim.inf.basic.bottom` | $\lim_{x\to \infty} \frac{3 x + 2}{x^{2} + 4}$ | $0$ |
| `lim.inf.basic.top` | $\lim_{x\to -\infty} \frac{-2x^5+3}{x^2+4}$ | $\infty$ |
| `lim.inf.mix.product` | $\lim_{x\to \infty} \frac{\left(2 x + 1\right) \left(3 x - 2\right)}{x^{2} + 5}$ | $6$ |
| `lim.inf.mix.inside` | $\lim_{x\to \infty} \cos\frac{2x+1}{x}$ | $\cos{\left(2 \right)}$ |
| `lim.inf.mix.bounded` | $\lim_{x\to -\infty} \frac{3 x^{2} + \cos x}{2 x^{2} + 1}$ | $\frac{3}{2}$ |

**`lim.inf-root`** Square roots

| Template | Example | Key |
|---|---|---|
| `lim.inf-root.basic.plus` | $\lim_{x\to \infty} \frac{\sqrt{4 x^{2} + 9}}{3 x}$ | $\frac{2}{3}$ |
| `lim.inf-root.basic.minus` | $\lim_{x\to -\infty} \frac{\sqrt{4 x^{2} + 9}}{3 x}$ | $- \frac{2}{3}$ |
| `lim.inf-root.mix.two_roots` | $\lim_{x\to \infty} \frac{\sqrt{9 x^{4} + x}}{\sqrt{4 x^{4} + 1}}$ | $\frac{3}{2}$ |
| `lim.inf-root.mix.bottom` | $\lim_{x\to -\infty} \frac{2 x + 1}{\sqrt{x^{2} + 3}}$ | $-2$ |

**`lim.inf-exp`** Who grows faster

| Template | Example | Key |
|---|---|---|
| `lim.inf-exp.basic.one` | $\lim_{x\to \infty} e^{- 3 x}$ | $0$ |
| `lim.inf-exp.basic.power_exp` | $\lim_{x\to \infty} \frac{x^5}{e^x}$ | $0$ |
| `lim.inf-exp.basic.ln_power` | $\lim_{x\to \infty} \frac{\sqrt{x}}{\ln x}$ | $\infty$ |
| `lim.inf-exp.mix.exp_quotient` | $\lim_{x\to \infty} \frac{4+2^x}{3+2^x}$ | $1$ |
| `lim.inf-exp.mix.minus` | $\lim_{x\to -\infty} \frac{4+3^x}{7-2^x}$ | $\frac{4}{7}$ |
| `lim.inf-exp.mix.two_bases` | $\lim_{x\to \infty} \frac{2^x+x^2}{3^x}$ | $0$ |

## Level 6: With derivatives

**`lim.diff`** The limit is a derivative

| Template | Example | Key |
|---|---|---|
| `lim.diff.basic.power` | $\lim_{h\to 0} \frac{(2+h)^3-8}{h}$ | $12$ |
| `lim.diff.basic.exp` | $\lim_{h\to 0} \frac{e^{2+h}-e^2}{h}$ | $e^{2}$ |
| `lim.diff.basic.at_a` | $\lim_{x\to \frac{\pi}{3}} \frac{\sin x-\frac{\sqrt3}{2}}{x-\frac{\pi}{3}}$ | $\frac{1}{2}$ |
| `lim.diff.mix.ln` | $\lim_{h\to 0} \frac{\ln(e+h)-1}{h}$ | $e^{-1}$ |
| `lim.diff.mix.tan` | $\lim_{h\to 0} \frac{\tan\left(\frac{\pi}{4}+h\right)-1}{h}$ | $2$ |
| `lim.diff.mix.constant` | $\lim_{h\to 0} \frac{5(1+h)^4-5}{2h}$ | $10$ |

**`lim.lhop`** L'Hôpital

| Template | Example | Key |
|---|---|---|
| `lim.lhop.basic.exp_sin` | $\lim_{x\to 0} \frac{e^{2x}-1}{\sin x}$ | $2$ |
| `lim.lhop.basic.ln` | $\lim_{x\to 1} \frac{\ln x}{x^{2} - 1}$ | $\frac{1}{2}$ |
| `lim.lhop.mix.twice` | $\lim_{x\to 0} \frac{e^x-1-x}{x^2}$ | $\frac{1}{2}$ |
| `lim.lhop.mix.cos_twice` | $\lim_{x\to 0} \frac{1-\cos 3x}{x^2}$ | $\frac{9}{2}$ |
| `lim.lhop.mix.infinity` | $\lim_{x\to \infty} \frac{(\ln x)^2}{x}$ | $0$ |
