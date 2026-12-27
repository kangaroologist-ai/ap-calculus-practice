"""The question forms of the strand Limits, one example each, with the key checked by SymPy.
Run: /opt/anaconda3/bin/python3.12 evidence/forms.py  (writes forms.md beside plan.md; exits 1 on a wrong key)."""
import re as rx, signal, sys
from pathlib import Path
from sympy import *
def _late(*_): raise TimeoutError("8 s")
signal.signal(signal.SIGALRM, _late)
x, h, k = symbols("x h k", real=True)
P = Rational
DNE = "DNE"
LV = {1: "Substitute", 2: "Infinite limits", 3: "0/0: simplify", 4: "Trig, squeeze, continuity", 5: "x → ±∞", 6: "With derivatives"}
SK = [("lim.sub", 1, "A number comes out"), ("lim.piece", 1, "Piecewise, each side"), ("lim.pole", 2, "Nonzero over zero"),
      ("lim.pole-fn", 2, "Inside ln or e"), ("lim.factor", 3, "Factor and cancel"), ("lim.frac", 3, "A fraction inside a fraction"),
      ("lim.conj", 3, "Conjugate"), ("lim.abs", 3, "With |x − a|"), ("lim.sin", 4, "sin u / u"), ("lim.squeeze", 4, "Squeeze and oscillation"),
      ("lim.cont", 4, "Find the constant"), ("lim.inf", 5, "Polynomials"), ("lim.inf-root", 5, "Square roots"),
      ("lim.inf-exp", 5, "Who grows faster"), ("lim.diff", 6, "The limit is a derivative"), ("lim.lhop", 6, "L'Hôpital")]
# L: one expression (side "", "+" or "-"). S: pieces left and right of a. B: two bounds. K: solve lim left = lim right for k.
def L(e, a, key, side="", v=x): return dict(t="L", e=e, a=a, key=key, side=side, v=v)
def S(l, r, a, key, side="", at=None): return dict(t="S", l=l, r=r, a=a, key=key, side=side, at=at)
def B(g, u, a, key): return dict(t="B", g=g, u=u, a=a, key=key)
def K(l, r, a, key, at=False): return dict(t="K", l=l, r=r, a=a, key=key, at=at)
F = {
 "lim.sub": [("basic", "poly", L(x**2+3*x-1, 2, 9)), ("basic", "quotient", L((x+1)/(x**2-2), 3, P(4, 7))), ("basic", "function", L(sin(x)/x, pi/2, 2/pi)),
             ("mix", "zero_top", L((x-2)/(x+3), 2, 0)), ("mix", "exp_trig", L((cos(x)+3*exp(x))/(2*exp(x)), 0, 2)), ("mix", "root_inside", L(exp(x**2)*sqrt(x+4), 0, 2))],
 "lim.piece": [("basic", "one_side", S(5*x-3, x**2-4*x+8, 2, 7, "-")), ("basic", "agree", S(x+3, 5-x, 1, 4)), ("basic", "differ", S(5*x-3, 4*x+3, 2, DNE)),
               ("mix", "dot", S(x**2-1, x**2-1, 2, 3, at=9)), ("mix", "functions", S(exp(x), cos(x), 0, 1))],
 "lim.pole": [("basic", "one_side", L(3/(x-2), 2, -oo, "-")), ("basic", "even", L(-2/(x+1)**2, -1, -oo)), ("basic", "odd", L(1/(x-3), 3, DNE)),
              ("mix", "top_sign", L((x-5)/(x-3)**3, 3, -oo, "+")), ("mix", "trig", L(cot(x), pi, -oo, "-")), ("mix", "exp_bottom", L(1/(exp(3*x)-1), 0, -oo, "-"))],
 "lim.pole-fn": [("basic", "ln", L(log(3*x), 0, -oo, "+")), ("basic", "exp", L(exp(1/x), 0, 0, "-")), ("mix", "ln_square", L(log(1/(x-2)**2), 2, oo)),
                 ("mix", "exp_both", L(1/(1+exp(1/x)), 0, DNE)), ("mix", "ln_factor", L((x-2)*log(x+1), -1, oo, "+"))],
 "lim.factor": [("basic", "difference", L((x**2-4)/(x-2), 2, 4)), ("basic", "trinomial", L((x**2-9)/(x**2+2*x-15), 3, P(3, 4))),
                ("mix", "cubic", L((x+4)/(x**3-16*x), -4, P(1, 32))), ("mix", "still_zero", L((x**2-1)/(x-1)**2, 1, oo, "+")), ("mix", "trig", L(cos(x)**2/(sin(x)-1), pi/2, -2))],
 "lim.frac": [("basic", "at_a", L((1/x-P(1, 2))/(x-2), 2, -P(1, 4))), ("basic", "at_zero", L((1/(x+3)-P(1, 3))/x, 0, -P(1, 9))),
              ("mix", "square", L((1/x**2-P(1, 4))/(x-2), 2, -P(1, 4))), ("mix", "upside_down", L(x/(1/(x+2)-P(1, 2)), 0, -4))],
 "lim.conj": [("basic", "bottom", L((x-9)/(sqrt(x)-3), 9, 6)), ("basic", "top", L((sqrt(x+4)-2)/x, 0, P(1, 4))),
              ("mix", "factor", L((sqrt(x+7)-3)/(x**2-4), 2, P(1, 24))), ("mix", "surd", L((x**2-4)/(sqrt(x)-sqrt(2)), 2, 8*sqrt(2)))],
 "lim.abs": [("basic", "one_side", L(Abs(x-3)/(x-3), 3, -1, "-")), ("basic", "both", L(Abs(x-3)/(x-3), 3, DNE)),
             ("mix", "factor", L((x**2-9)/Abs(x-3), 3, -6, "-")), ("mix", "vanishes", L((x-1)**2*(x+1)/Abs(x-1), 1, 0)), ("mix", "with_ln", L(Abs(x-2)/(x-2)*log(x+1), 2, DNE))],
 "lim.sin": [("basic", "sin", L(sin(3*x)/(6*x), 0, P(1, 2))), ("basic", "bottom", L(2*x/sin(5*x), 0, P(2, 5))),
             ("mix", "two", L(sin(3*x)/sin(5*x), 0, P(3, 5))), ("mix", "tan", L(tan(2*x)/(6*x*sec(3*x)), 0, P(1, 3))), ("mix", "shifted", L(sin(x-2)/(x**2-4), 2, P(1, 4))), ("mix", "one_minus_cos", L((1-cos(x))/(3*x), 0, 0))],
 "lim.squeeze": [("basic", "product", L(x**2*sin(1/x), 0, 0)), ("basic", "bounds", B(4*x-4, x**2, 2, 4)),
                 ("mix", "sum", L(2+x**2*cos(1/x), 0, 2)), ("mix", "bounds_trig", B(cos(x), 1+x**2, 0, 1)), ("mix", "free", L(sin(2/x), 0, DNE))],
 "lim.cont": [("basic", "pieces", K(k*x+1, x**2+3, 2, 3)), ("basic", "hole", K((x**2-9)/(x-3), k, 3, 6, True)),
              ("mix", "sin", K(sin(3*x)/(6*x), k, 0, P(1, 2), True)), ("mix", "both", K(x**2+k**2, k*x+2*k, 2, 2)), ("mix", "root", K(k*sqrt(x+1), x+5, 3, 4))],
 "lim.inf": [("basic", "equal", L((5*x**2-1)/(2*x**2+3*x), oo, P(5, 2))), ("basic", "bottom", L((3*x+2)/(x**2+4), oo, 0)), ("basic", "top", L((-2*x**5+3)/(x**2+4), -oo, oo)),
             ("mix", "product", L((2*x+1)*(3*x-2)/(x**2+5), oo, 6)), ("mix", "inside", L(cos((2*x+1)/x), oo, cos(2))), ("mix", "bounded", L((3*x**2+cos(x))/(2*x**2+1), -oo, P(3, 2)))],
 "lim.inf-root": [("basic", "plus", L(sqrt(4*x**2+9)/(3*x), oo, P(2, 3))), ("basic", "minus", L(sqrt(4*x**2+9)/(3*x), -oo, -P(2, 3))),
                  ("mix", "two_roots", L(sqrt(9*x**4+x)/sqrt(4*x**4+1), oo, P(3, 2))), ("mix", "bottom", L((2*x+1)/sqrt(x**2+3), -oo, -2))],
 "lim.inf-exp": [("basic", "one", L(exp(-3*x), oo, 0)), ("basic", "power_exp", L(x**5/exp(x), oo, 0)), ("basic", "ln_power", L(sqrt(x)/log(x), oo, oo)),
                 ("mix", "exp_quotient", L((4+2**x)/(3+2**x), oo, 1)), ("mix", "minus", L((4+3**x)/(7-2**x), -oo, P(4, 7))), ("mix", "two_bases", L((2**x+x**2)/3**x, oo, 0))],
 "lim.diff": [("basic", "power", L(((2+h)**3-8)/h, 0, 12, v=h)), ("basic", "exp", L((exp(2+h)-exp(2))/h, 0, exp(2), v=h)), ("basic", "at_a", L((sin(x)-sqrt(3)/2)/(x-pi/3), pi/3, P(1, 2))),
              ("mix", "ln", L((log(E+h)-1)/h, 0, exp(-1), v=h)), ("mix", "tan", L((tan(pi/4+h)-1)/h, 0, 2, v=h)), ("mix", "constant", L((5*(1+h)**4-5)/(2*h), 0, 10, v=h))],
 "lim.lhop": [("basic", "exp_sin", L((exp(2*x)-1)/sin(x), 0, 2)), ("basic", "ln", L(log(x)/(x**2-1), 1, P(1, 2))),
              ("mix", "twice", L((exp(x)-1-x)/x**2, 0, P(1, 2))), ("mix", "cos_twice", L((1-cos(3*x))/x**2, 0, P(9, 2))), ("mix", "infinity", L(log(x)**2/x, oo, 0))],
}
def one(e, v, a, d):
    if a in (oo, -oo): return limit(e, v, a)
    if e.has(Abs):  # each side with its own sign
        e = e.replace(lambda n: isinstance(n, Abs), lambda n: n.args[0] * (1 if d == "+" else -1))
    return limit(e, v, a, d)
def value(e, v, a, side):
    if side or a in (oo, -oo): return one(e, v, a, side or "+")
    l, r = one(e, v, a, "-"), one(e, v, a, "+")
    if isinstance(l, AccumBounds) or isinstance(r, AccumBounds): return DNE
    return l if simplify(l - r) == 0 or l == r else DNE
def key_of(q):
    a = q["a"]
    if q["t"] == "L": return value(q["e"], q["v"], a, q["side"])
    if q["t"] == "S":
        l, r = limit(q["l"], x, a, "-"), limit(q["r"], x, a, "+")
        return l if q["side"] == "-" else r if q["side"] == "+" else l if simplify(l-r) == 0 else DNE
    if q["t"] == "B":  # the lower bound stays below the upper one near a
        assert all(N((q["u"]-q["g"]).subs(x, a+d)) > 0 for d in (-.5, -.1, -.01, .01, .1, .5)), "bounds cross"
        g, u = limit(q["g"], x, a), limit(q["u"], x, a); assert g == u, "bounds differ"; return g
    sol = solve(limit(q["l"], x, a, "-") - limit(q["r"], x, a, "+"), k); assert len(sol) == 1, f"k is not unique: {sol}"; return sol[0]
def tex_a(q):
    a = q["a"]; t = r"\infty" if a == oo else r"-\infty" if a == -oo else latex(a)
    return t + (f"^{{{q.get('side')}}}" if q.get("side") else "")
def tl(e):
    t = latex(e, ln_notation=True).replace(r"{\left(x \right)}", " x")
    return rx.sub(r"\{\\left\((\d x|\\frac\{\d\}\{x\}) \\right\)\}", r" \1", t)
RAW = {k: v for k, v in [l.split(" :: ") for l in r"""
lim.sub.exp_trig :: \frac{\cos x+3e^x}{2e^x}
lim.sub.root_inside :: e^{x^2}\sqrt{x+4}
lim.pole.one_side :: \frac{3}{x-2}
lim.pole.even :: \frac{-2}{(x+1)^2}
lim.pole.exp_bottom :: \frac{1}{e^{3x}-1}
lim.pole-fn.ln :: \ln(3x)
lim.pole-fn.exp :: e^{1/x}
lim.pole-fn.ln_square :: \ln\left(\frac{1}{(x-2)^2}\right)
lim.pole-fn.exp_both :: \frac{1}{1+e^{1/x}}
lim.pole-fn.ln_factor :: (x-2)\ln(x+1)
lim.frac.at_a :: \frac{\frac1x-\frac12}{x-2}
lim.frac.at_zero :: \frac{\frac{1}{x+3}-\frac13}{x}
lim.frac.square :: \frac{\frac{1}{x^2}-\frac14}{x-2}
lim.frac.upside_down :: \frac{x}{\frac{1}{x+2}-\frac12}
lim.conj.surd :: \frac{x^2-4}{\sqrt x-\sqrt2}
lim.abs.factor :: \frac{x^2-9}{|x-3|}
lim.abs.vanishes :: \frac{(x-1)^2(x+1)}{|x-1|}
lim.abs.with_ln :: \frac{|x-2|}{x-2}\ln(x+1)
lim.sin.tan :: \frac{\tan 2x}{6x\sec 3x}
lim.sin.one_minus_cos :: \frac{1-\cos x}{3x}
lim.squeeze.product :: x^2\sin\frac1x
lim.squeeze.sum :: \left(2+x^2\cos\frac1x\right)
lim.inf.top :: \frac{-2x^5+3}{x^2+4}
lim.inf.inside :: \cos\frac{2x+1}{x}
lim.inf-exp.power_exp :: \frac{x^5}{e^x}
lim.inf-exp.exp_quotient :: \frac{4+2^x}{3+2^x}
lim.inf-exp.minus :: \frac{4+3^x}{7-2^x}
lim.inf-exp.two_bases :: \frac{2^x+x^2}{3^x}
lim.diff.power :: \frac{(2+h)^3-8}{h}
lim.diff.exp :: \frac{e^{2+h}-e^2}{h}
lim.diff.at_a :: \frac{\sin x-\frac{\sqrt3}{2}}{x-\frac{\pi}{3}}
lim.diff.ln :: \frac{\ln(e+h)-1}{h}
lim.diff.tan :: \frac{\tan\left(\frac{\pi}{4}+h\right)-1}{h}
lim.diff.constant :: \frac{5(1+h)^4-5}{2h}
lim.lhop.exp_sin :: \frac{e^{2x}-1}{\sin x}
lim.lhop.twice :: \frac{e^x-1-x}{x^2}
lim.lhop.cos_twice :: \frac{1-\cos 3x}{x^2}
lim.lhop.infinity :: \frac{(\ln x)^2}{x}
""".strip().splitlines()]}
# A hand-written formula must be the expression that SymPy checks: compare the two at some points.
def same(raw, q):
    t = raw.replace(r"\frac1x", r"\frac{1}{x}").replace(r"\frac12", r"\frac{1}{2}").replace(r"\frac13", r"\frac{1}{3}").replace(r"\frac14", r"\frac{1}{4}").replace(r"\sqrt x", r"\sqrt{x}").replace(r"\sqrt2", r"\sqrt{2}").replace(r"\sqrt3", r"\sqrt{3}").replace(r"\left", "").replace(r"\right", "")
    def frac(t):
        while r"\frac{" in t:
            i = t.rindex(r"\frac{"); parts, j = [], i + 5
            for _ in range(2):
                d, st = 0, j
                while True:
                    d += (t[j] == "{") - (t[j] == "}"); j += 1
                    if d == 0: break
                parts.append(t[st+1:j-1])
            t = t[:i] + f"(({parts[0]})/({parts[1]}))" + t[j:]
        return t
    t = frac(t); t = rx.sub(r"\\sqrt\{(.*?)\}", r"sqrt(\1)", t); t = rx.sub(r"\|(.*?)\|", r"Abs(\1)", t)
    for f in ("sin", "cos", "tan", "sec", "ln"): t = rx.sub(rf"\\{f}\s*(\d?x|\(\(.*?\)/\(x\)\))", rf"{f}(\1)", t).replace("\\" + f, f)
    t = t.replace("\\pi", "pi").replace("{", "(").replace("}", ")").replace("^", "**")
    t = rx.sub(r"\be\b(?=\*\*|\+)", "E", t); t = rx.sub(r"(\d)(?=[a-zA-Z(])", r"\1*", t); t = rx.sub(r"(?<![a-zA-Z])x(?=[a-z(])", "x*", t); t = rx.sub(r"\)(?=[(a-zA-Z])", ")*", t); t = rx.sub(r"E\*\*x", "E**x", t)
    e = sympify(t, locals=dict(x=x, h=h, e=E, ln=log))
    pts = [P(7, 5), P(23, 10)] if q["v"] == x else [P(1, 5), P(3, 10)]
    return all(abs(N((e - q["e"]).subs(q["v"], p))) < 1e-9 for p in pts)
def show(s, n, q):
    if q["t"] == "L": return rf"$\lim_{{{q['v']}\to {tex_a(q)}}} {RAW.get(s + '.' + n, r'\left(' + tl(q['e']) + r'\right)' if q['e'].is_Add else tl(q['e']))}$"
    a = tex_a(dict(a=q["a"]))
    if q["t"] == "B": return rf"${tl(q['g'])}\le f(x)\le {tl(q['u'])}$ near ${a}$; $\lim_{{x\to {a}}} f(x)$"
    if q["t"] == "K":
        rows = rf"{tl(q['l'])} & x\ne {a}\\ k & x={a}" if q["at"] else rf"{tl(q['l'])} & x<{a}\\ {tl(q['r'])} & x\ge {a}"
        return rf"$f(x)=\begin{{cases}}{rows}\end{{cases}}$ continuous; $k$"
    rows = rf"{tl(q['l'])} & x\ne {a}\\ {q['at']} & x={a}" if q["at"] is not None else rf"{tl(q['l'])} & x<{a}\\ {tl(q['r'])} & x>{a}" if q["side"] or q["key"] == DNE else rf"{tl(q['l'])} & x<{a}\\ {tl(q['r'])} & x\ge {a}"
    return rf"$f(x)=\begin{{cases}}{rows}\end{{cases}}$; $\lim_{{x\to {tex_a(q)}}} f(x)$"
bad, n, out = 0, 0, ["# Question forms of the strand Limits", "", "One example for each planned template. `evidence/forms.py` writes this file and computes every key with SymPy.", ""]
for lv, name in LV.items():
    out += [f"## Level {lv}: {name}", ""]
    for sid, l, label in SK:
        if l != lv: continue
        roles = [r for r, *_ in F[sid]]; assert roles.count("basic") >= 2 and roles.count("mix") >= 2, sid
        out += [f"**`{sid}`** {label}", "", "| Template | Example | Key |", "|---|---|---|"]
        for role, nm, q in F[sid]:
            n += 1; signal.alarm(8)
            try: got = key_of(q)
            except Exception as err: got = f"error {type(err).__name__}: {err}"
            signal.alarm(0)
            ok = got == q["key"] or (not isinstance(got, str) and not isinstance(q["key"], str) and got not in (oo, -oo) and q["key"] not in (oo, -oo) and simplify(got - q["key"]) == 0)
            if (raw := RAW.get(sid + "." + nm)) and not same(raw, q): bad += 1; print("FORMULA", sid, nm, raw)
            if not ok: bad += 1; print("WRONG", sid, nm, "key", q["key"], "SymPy", got)
            kt = "DNE" if q["key"] == DNE else f"${tl(sympify(q['key']))}$"
            out.append(f"| `{sid}.{role}.{nm}` | {show(sid, nm, q)} | {kt} |".replace("|x", r"|x"))
        out.append("")
keys = [q["key"] for f in F.values() for *_, q in f]
print(n, "forms,", bad, "wrong;", sum(z == DNE for z in keys), "DNE,", sum(z in (oo, -oo) for z in keys), "infinite")
Path(__file__).resolve().parent.parent.joinpath("forms.md").write_text("\n".join(out), encoding="utf-8")
sys.exit(bool(bad))
