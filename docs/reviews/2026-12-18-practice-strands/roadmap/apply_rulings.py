"""Apply the lead's rulings on Astra's review (reviews/rulings.md) to the v1 charts in v1/.

Usage: uv run --with pyyaml python3 apply_rulings.py
Reads v1/<chart>.yaml and v1/<chart>-routes.json, writes <chart>.yaml and <chart>-routes.json here.
"""
from __future__ import annotations

import json
from pathlib import Path

import yaml

HERE = Path(__file__).parent


def load(chart: str):
    data = yaml.safe_load((HERE / "v1" / f"{chart}.yaml").read_text())
    routes = json.loads((HERE / "v1" / f"{chart}-routes.json").read_text())
    return data, {n["id"]: n for n in data["nodes"]}, routes


def save(chart: str, data, routes) -> None:
    text = yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=200)
    (HERE / f"{chart}.yaml").write_text(f"# v1.1: v1 plus the rulings in ../reviews/rulings.md\n{text}")
    (HERE / f"{chart}-routes.json").write_text(json.dumps(routes, ensure_ascii=False, indent=1) + "\n")


def branch(when: str, when_zh: str, to: str) -> dict:
    return {"when": when, "when_zh": when_zh, "to": to}


# ---------------------------------------------------------------- limits
data, n, routes = load("limits")
n["L0"]["en"] = "Write trig as sin/cos. Substitute (x → ±∞: let x grow). Result?"
n["L0"]["zh"] = ("第一步永远是代入：把 x=a 代进去（x→±∞ 时让 x 变大，看每一部分趋向什么）。按代入结果分类。"
                 "tan、cot、sec、csc 先写成 sin/cos 再代入。")
n["L0"]["branches"] = [
    branch("No formula: f is a graph, a table, or given limit values", "没有表达式：f 由图、表或给定的极限值给出（抽象函数层）", "LA"),
    branch("The formula changes at a: a piecewise break, or |x − a|", "表达式在 a 处换了：分段函数的分界点，或含 |x−a|", "L_sides"),
    branch("A number", "得到一个数", "LN"),
    branch("A nonzero number over 0", "非零数 / 0", "L_k0"),
    branch("0/0", "0/0", "L00"),
    branch("∞ appears in a part, or a part has no value", "某一部分是 ∞，或某一部分没有值（如 sin(1/0)）", "LX"),
]
n["L_sides"].update(
    en="Use each side's own piece; substitute each. Asked one side: stop there.",
    zh=("左右两侧各用自己那一段（|x−a| 按 x−a 的正负去掉绝对值），每一侧回到代入。只问单侧极限时只做那一侧。"
        "两侧相等才有双侧极限；不等则 DNE（跳跃间断）。问连续或求常数时，再让两侧的值等于 f(a)（见 L_cont）。"),
    answer_type="number",
)
n["L_k0"].update(
    en="Infinite: find the sign from each side. Inside another function: carry ±∞ outward.",
    then="L0",
)
n["L00"]["branches"] = [
    branch("A difference quotient: [f(a+h) − f(a)]/h or [f(x) − f(a)]/(x − a)", "差商形式：[f(a+h)−f(a)]/h 或 [f(x)−f(a)]/(x−a)", "L_deriv"),
    branch("sin u, tan u, or 1 − cos u, with u → 0", "含 sin u、tan u 或 1−cos u，且 u→0", "L_trig"),
    branch("A square root", "含根号", "L_conj"),
    branch("Only polynomials and fractions", "只有多项式和分式（含繁分式）", "L_factor"),
    branch("Anything else, or a tool above got stuck", "其他，或上面的工具卡住了", "L_lhop"),
]
n["L_factor"]["zh"] = ("先通分成一个分式（繁分式），因式分解后约去 (x−a)，再代入。"
                       "约分后得到 k/0：极限是无穷（竖直渐近线）；约掉的因子是可去间断。")
n["L_trig"]["en"] = "Build sin u/u (→ 1) or (1 − cos u)/u (→ 0). Stuck: L'Hôpital."
n["L_lhop"]["zh"] = ("洛必达（Topic 4.7）：只用于 0/0 和 ∞/∞，任何一种 0/0 都可以用它兜底。分子分母分别求导再代入；"
                     "抽象函数时用表中 f′(a)、g′(a) 的值。非零角度的三角函数（如 (cos x − sin x)/(1 − 2sin²x) 在 π/4）"
                     "也可以先用三角恒等式再约分。")
n["LX"]["branches"][0] = branch("∞/∞: top and bottom each have a term that grows without bound", "∞/∞：分子分母各有一项趋向无穷", "L_inf")
n["LX"]["branches"].insert(
    4, branch("A sum Σ of n terms with n → ∞ (a Riemann sum)", "n→∞ 的 n 项求和（黎曼和）", "L_sum"))
n["L_rewrite"].update(
    beyond_ap=True,
    zh=("∞−∞、0·∞：先改写成一个分式（根式乘共轭、对数合并 ln a − ln b = ln(a/b)、通分），再回到代入。"
        "CED LIM-4.A.1 的排除说明：∞−∞ 等其他不定式 AP 考试不考；老师自己的 Infinity 练习里有 4 道，所以留着并标为超出 AP。"),
)
n["L_laws"]["zh"] += "分母的极限是 0 时不能直接除：按 k/0 或 0/0 处理。"
n["L_cont"]["zh"] += "问一个区间上的连续性时，先找可能断的点（分母为 0、分段的分界点、对数和根号的定义域），再逐点检查。"
data["nodes"].append({
    "id": "L_sum", "kind": "leaf",
    "en": "This limit is a definite integral: find Δx and x_i, then integrate.",
    "zh": "黎曼和的极限就是定积分（CED 6.3）：认出 Δx 和 x_i，写成 ∫，再用积分路线图。老师的练习里还没有这类题。",
    "given": "formula", "technique": "riemann-sum-to-integral",
    "example": r"\lim_{n\to\infty}\sum_{i=1}^{n}\frac{2}{n}\left(1+\frac{2i}{n}\right)=\int_{1}^{3}x\,dx=4",
    "then": "done", "ap": "AB", "beyond_ap": False, "answer_type": "number",
})
r = routes["routes"]
for rid in ("limit-inclass2#7", "limit-quiz#10", "limit-hw3#5"):
    r[rid] = ["L_lhop"]
r["continuity-inclass1#7"] = ["L_lhop", "L_cont"]
r["continuity-hw1#15"] = ["L_lhop", "L_cont"]
r["limit-inclass2#6"] = ["L_trig"]
r["infinity#4"] = ["L_sides", "L_k0"]
# Lead's walk after the review: the conjugate leaves 4/(sqrt(x^2+4)+x), a k/∞ form.
r["infinity#62"] = ["L_rewrite", "L_known"]
for rid in ("continuity-inclass1#8", "continuity-inclass1#9", "continuity-inclass1#11", "continuity-inclass1#14",
            "continuity-hw1#3", "continuity-hw1#6", "continuity-hw1#8", "continuity-hw1#16"):
    r[rid] = ["L_sides"] + r[rid]
save("limits", data, routes)

# ---------------------------------------------------------------- derivatives
data, n, routes = load("derivatives")
n["D1"]["branches"][1]["when"] = "A limit of a difference quotient (one- or two-sided), or a table of f only"
n["D1"]["branches"][2]["when"] = "Asks dy/dx or a slope for x(t), y(t), a vector in t, or r(θ) (BC)"
n["D2"]["branches"][2]["when"] = "Last step multiplies two pieces that both contain x"
n["D2"]["branches"][0]["when"] = ("The piece itself is not in power form yet: a root, c/(...)^n with n >= 2, "
                                  "only x-powers in brackets or over one x-term, ln of a product, quotient or power")
# Lead's walk after the review: the derivative is given in this row; nothing is differentiated.
routes["unrouted"]["frq-practice#4c"] = "dy/dx is given; asks where the tangent is horizontal; no derivative computation"
routes["routes"].pop("frq-practice#4c")
# Found by routing the site's own 112 templates (inventory/site-derivatives.json, 10 problem rows):
# a constant such as e^5 matched the chain branch; a vector r'(t) matched no entry; a symbolic f
# with no table had no bottom leaf.
n["D1"]["branches"][2]["when"] = "x(t) and y(t), a vector in t, or a slope for r(θ) (BC)"
n["D2"]["branches"][4]["when"] = "Last step is a function (power, sin, e, ln, f ...) of an inside that contains x and is not plain x"
n["D2"]["branches"][5]["when"] = "One function of plain x, or no x at all (a constant)"
n["D3"]["branches"][-1]["when"] = "A letter f, g, h with no formula (symbols only, or a table, a graph, values, a given f')"
n["D15"].update(
    en="Write f'(inside). If values are given, read f and f' at that input.",
    zh="抽象函数层：结构判断不变，最后一步不是公式：写 f′(内层)。只有符号时到此为止；给了表、图或 f′ 的式子时，代入点后读值。",
)
n["D3"]["branches"].insert(1, branch("An integral with x in a limit of integration", "变限积分（积分限里有 x）", "D17"))
n["D4"]["branches"] = [b for b in n["D4"]["branches"] if b["to"] != "D17"]
n["D4"]["en"] = "Which special form is it?"
n["D4"]["zh"] = "不是直接求导的两种形式。"
n["D8"].update(
    en="Differentiate again from the start. Implicit: keep dy/dx, then replace it.",
    zh=("高阶导数：先求一阶导，把结果当新函数再从 D2 开始。隐函数：二阶导里保留 dy/dx，最后代入一阶导的结果。"
        "参数方程：d²y/dx² = (d/dt)(dy/dx) ÷ (dx/dt)。题目已给出 f′ 时从给出的那一阶开始。"),
)
n["D14"]["zh"] += "字母函数给了公式时，先把公式代进去，再回到 D2。"
n["D16"].update(en="This limit is f'(a): name f and a. One-sided: that side's slope only.")
n["D17"].update(
    en="Derivative of an integral: f(upper)·upper' − f(lower)·lower'.",
    zh="对变限积分求导（FTC 加链式法则）：f(上限)·上限′ − f(下限)·下限′。作为乘积或复合的一部分时，从 D2 一层层剥到这里。",
    then="done",
)
save("derivatives", data, routes)

# ---------------------------------------------------------------- integrals
data, n, routes = load("integrals")
n["I1"]["branches"][0]["when"] = "You must find d/dx of an integral with x in a limit"
n["I6"].update(
    en="f(upper)·upper' minus f(lower)·lower'.",
    zh="FTC 加链式法则：d/dx ∫_{g(x)}^{h(x)} f(t)dt = f(h(x))·h′(x) − f(g(x))·g′(x)。常数限那一项为 0。f 抽象时查 f 的值。",
    example=r"\frac{d}{dx}\int_{x}^{x^{2}} t\,dt = 2x^{3} - x",
)
n["I2"]["branches"][0]["when"] = "Every term is in the table, after a quick expand or a one-term division"
n["I2"]["zh"] += "tan x 先写成 sin x / cos x。高次幂 (ax+b)ⁿ 不展开，走凑微分。"
n["I3"]["branches"] = [
    branch("A table function of □ (1/□ counts: it gives ln|□|)", "剩下的是 □ 的表内函数（1/□ 也算：得 ln|□|）", "I14"),
    branch("A power of □ times an extra x, where □ = ax + b", "□ 的幂乘一个多出来的 x，□ = ax+b", "I15"),
    branch("Not a table function of □ (x or ln x is left over)", "不是 □ 的表内函数（x 或 ln x 留在外面）", "I16"),
]
n["I14"].update(
    en="Integrate as a function of □. Linear □: divide by a.",
    zh=("凑微分（换元）：会积的因子进 d(□)，剩下 □ 的表内函数直接积。三种常见情况：线性内层 dx = (1/a)d(ax+b)，除以 a；"
        "分子是分母的导数（差常数）：∫d(□)/□ = ln|□|；一般的内层。默认不写 u；老师的决定：不设 u 就不换限。"),
)
n["I4"]["branches"] = [
    branch("Top degree is at least the bottom degree", "分子次数不低于分母", "I17"),
    branch("A constant over a power of one linear factor, like 3/(x + 4)^2", "常数除以一个一次因式的幂，如 3/(x+4)²", "I14"),
    branch("A constant over the square root of a quadratic", "常数除以二次式的平方根", "I19"),
    branch("Bottom factors into different linear factors", "分母能分解成互不相同的一次因式", "I18"),
    branch("Top has an x term", "分子有 x 项", "I10"),
    branch("Otherwise: a constant over a quadratic that does not factor", "其他：常数除以不能分解的二次式", "I19"),
]
n["I10"]["en"] = "Split into terms. Top with x: a multiple of bottom' plus a constant."
n["I11"].update(
    en="None of these methods works. Definite: try a known area, or the calculator.",
    zh="没有因子能进 d，也不能改写：这些方法都用不上（如 e^{x²}）。定积分先看是不是已知图形的面积（半圆 √(r²−x²)），否则用计算器。",
)
n["I18"]["en"] = "One fraction per linear factor: A/(x−p) + B/(x−q). Find A, B."
n["I19"]["en"] = "Complete the square if needed; match the arctan or arcsin form with a."
n["I20"].update(en="x·g' with g = f or f': [x g] minus the integral of g.")
n["I21"].update(en="Put the constant into d(inner); change limits; use f values or the given integral.")
n["I22"].update(en="Integral of g' is g(b) − g(a), for g = f or f'.")
data["nodes"] = [x for x in data["nodes"] if x["id"] not in ("I12", "I13")]
for rid, path in routes["routes"].items():
    out: list[str] = []
    for leaf in path:
        leaf = "I14" if leaf in ("I12", "I13") else leaf
        if not out or out[-1] != leaf or leaf == "I16":
            out.append(leaf)
    routes["routes"][rid] = out
save("integrals", data, routes)
print("written")
