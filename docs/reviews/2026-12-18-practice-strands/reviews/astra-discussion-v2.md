# A2 · What goes back around the loop?

## 1. Does v2 finish?

<!--
Research — v2 YAML supplies hints absent from zh.mmd. Existing gaps include premature DNE (infinity#66), ambiguous expansion (diff97-tex#22), unreachable substitution advice (unit-6-items-data.py:147), and unchanged fractions (:337). Walks below distinguish possible readings from forced outcomes. CED weights do not establish item frequencies.
Spec — S1 preserve teacher constraints and trace ≥25 items per chart. S2 propose observable, connected alternatives within the requested format.
To Do
- [x] T1 S1 A2-discussion.md §§1–4. Verified 33/36/38 source locators and checked walks by hand. See §1 and §3 line 317.
- [x] T2 S2 A2-discussion.md §§5–6. Static checks passed for all three connected graphs, six binary decisions each, six sections, 1332 visible words excluding diagrams, §6 under 100.
-->

**Return only unfinished work.** Keep the approach side with each limit and mark which derivatives still need computing. Integration needs a stricter return rule. A legal step can make the next integral harder.

I followed the v2 YAML, including its hints. The .mmd files omit them. Below, each action implies its incoming decisions and L→S before the next pass. E means Q1 yes. Groups share a walk. Bold items flag missing guidance or a wrong turn.

### Limits

Numbers refer to `inventory-limits.json`, set `infinity` unless named.

- 25,28 and limit-quiz#5 → E (0,0,2). 1,2,3,11,12 → Q2→E2 (−∞,+∞,−∞,−∞,−∞), using only requested sides.
- 6 and limit-inclass2#2 → A3 cancel → E (4,4/5). 13,14 → A3 cancel → E2 (+∞ each). limit-inclass2#8 → A3 conjugate → A3 cancel → E (4).
- 30,33,34,42 → A3 divide → E (0,5/2,3/4,1). **40** needs the sign at A3. At −∞, √(x²)/x=−1 gives −2/3.
- 18,19 → oscillation side → DNE,0. limit-quiz#11 → sides → A3 cancel → E (−1,+1) → DNE.
- **8** tan at π/2⁻ fails Q1. Q2 needs sin/cos to reach E2 (+∞). **limit-inclass2#6** cos(5x)/(8x cot(2x)) fails Q1,Q2. Q3 no → A4 would be illegal. Rewrite first to [sin(2x)/(2x)]cos(5x)/(4cos(2x)) → 1/4.
- **29** cos((2x+1)/x) needs Q3 on the inside → A3 → cos(2). **16,24** need Q2 inside → E2 → resume outside. In 16, exp(−∞)→0. In 24, 1/(1+exp(1/x)) gives 1 left, 0 right. Comparing inner infinities first loses the outer calculation.
- **47** ln(x²+1)/ln x → A3 divide by ln x → unchanged. A4 instead → 2x²/(x²+1) → A3 → E (2). **55** x⁵/eˣ → A3 divides by eˣ but leaves the same ratio. Accept the stated growth comparison directly, or take A4 five times → 120/eˣ → E (0).
- 20 oscillation side → 0 for x²cos(1/x), then restore 2. **49,51,66** need scaling before that side test. Divide respectively by x²,eˣ,e²ˣ. The oscillating terms cos(x)/x², sin(x)/eˣ, e⁻ˣsin(x) vanish, giving 3/2,3/2,0. In 66 even the numerator lacks a limit, ruling out A4.
- **limit-hw2#11** side → E twice gives 7,11. Comparing rejects the requested right limit 11.

### Derivatives

Numbers refer to `inventory-derivatives.json`, set `diff97-tex`. R,S,P,Q,C abbreviate A2–A6 respectively. Parentheses show children. Omitted leaves reach E.

- 1,2,5,6,7,8,16 → E (table as in v1.2 D14). 9,12,13,14 → S including coefficient removal. 17,26 → R→S (x⁵+x², x²+2). 19,20,21 → P. 36 → Q(E,S). 37 → Q(P,E).
- 41,55,61,63 → C(S). 67 → C(S(C(S))) gives 3cos(3x)/(2+sin(3x)). 75 → C(P). 78 → C(C(E)). 91 → Q(P(E,C(S)),S).
- **22,38,97** need a cutoff at Q2. Expanding (x²+1)(sin x+cos x) creates four products. Declining gives P(S,S). In 38 and 97, Q then faces that choice again on mixed products. Keep Q(P(S,E),P(S,E)) and Q(P(S,C(S)),S).
- **27** (x²−1)/(x−1) → Q unless Q2 includes cancellation → R→S → 1 only for x≠1. **65** sin((x²+1)³) → C then Q2 could expand. C(C(S)) keeps 6x(x²+1)²cos((x²+1)³).
- **68** fgh → Q4 needs grouping → P(P,E). **abstract1020#7a,7b** need a target before Q1. With u=√(x²+1), evaluating f′(u) for f=x⁴ gives E→4u³. Differentiating f(u) needs C→R→C→S, giving 4x(x²+1).
- **diff-inclass3#1** 2xy²−3x²y=6x → implicit → S→P. Multiplying every y-containing term by y′ mishandles xy². Only differentiating y contributes y′, giving y²+2xyy′. diff-inclass3#4 inverse → E lookup → −1/2.

### Integrals

Numbers are `unit-6-items-data.py` source lines. U means Q3 yes→Q4 yes→A4, P means Q3 yes→Q4 no→A5, F means Q3 no→Q5 yes→A6.

- 62,63,65,67,68 → U(linear)→E. 79,82,84,85 → U(x³,−x²,x³+4,25−x² respectively)→E. 93,97,99,101,102 → U(sin x,ln x,√x,eˣ,cos x)→E. 110,113,114 → U(denominator after writing tan as sin/cos)→E.
- 128 definite → U→E→61/3. 137,139 data → U with bounds → lookup (3,4). 163,166,181 → P→E (remaining eˣ,sin x,x² up to constants). 324 x sec²x → P→tan x→U(cos x)→E, giving x tan x+ln|cos x|+C.
- **134** ∫₀²xe^(x²)dx → U→E would overshoot. The requested typed answer ends at A4, ½∫₀⁴eᵘdu.
- **147,150** x√(x+1), x/√(2x−1) → Q3 yes with linear u, Q4 sees leftover x → P. Keeping that same d(u) in P differentiates the entire integrand. Parts works if the radical factor goes into d instead. A4’s intended shortcut requires replacing x by u−1 or (u+1)/2 **before** Q4.
- **233,263** (2x+5)/(x+1), 1/[(x−1)(x+2)] admit d(ln|x+1|) and d(ln|x−1|) respectively. Q3 yes→Q4 no→A5 introduces logs. Saying no gives F→A2→U on reciprocals after division or partial fractions.
- **255** 1/√(3+2x−x²) → F. Factoring under the root misroutes it. Complete to 4−(x−1)² → U→E. **312** 1/(x²+8x+16) → F finds repeated factors, ineligible for splitting. Use (x+4)⁻² → U→E.
- **337** (2x+3)/(x²+1) → Q2 no. Q3 can integrate the numerator → P creates a squared denominator. Declining → F → unchanged square → repeat. Split 2x+3 over the denominator → U plus E → ln(x²+1)+3arctan x+C.
- **220** ln x → Q3 no→Q5 no→X despite the starred hand solution inside X (BC 6.11 covers parts, without promising this item). Allow d(x) here → P→E. **295** exp(x²) correctly reaches X. **222** exp(x)sin x → P→P returns I=eˣ(sin x−cos x)−I. A5’s solve instruction works if eˣ stays inside d both times. Reversing roles yields I=I.
- **373** ∫₀¹x⁻²dx fits the numeric-bounds side → E → undefined endpoint. Give improper priority → limit → diverges. 384 split at zero → E twice → −3/2+6=9/2.

## 2. Can students see the answer?

The diagrams below give the Chinese wording. Print the tests on the chart itself.

- Limits Q1 “Does continuity or a known endpoint give a value, including signed infinity?” Q2 “Does this quotient tend to nonzero over zero?” Q3 “Can I cancel a zero, expose sin(u)/u with u→0, or remove a dominant factor?” Check L’Hôpital eligibility separately.
- Derivatives Q1 “One table entry on bare x?” Q2 “Root, reciprocal power, cancellable factor, monomial divisor or small polynomial product?” Keep Q3–Q5’s last-operation tests. My four-term cutoff limits expansion to one distribution of two binomials or less. Count division by constants as scaling.
- Integrals Q1 “All terms direct after one distribution or monomial division?” Q2 “Outermost plus or minus?” Q3–Q4 “Can a visible factor supply d(□), up to scale, leaving only table terms in □?” Try each inside before parts. Q5 “Does division, a linear split, a derivative plus remainder, or a shifted square change this fraction?”

## 3. Order

Substitute first. Put identities and cancellation before L’Hôpital (limit-inclass2#6,8). Require a genuine 0/0 or ∞/∞ each pass (CED 4.7 excludes ∞−∞). A failed derivative limit proves nothing.

Normalize derivatives before rule selection (17,26), preserving nested powers (65). Keep E1’s direct check before splitting integrals. Line 317 √x(x+1) → Q1 expand → E on two powers. Test substitution before fraction work (110), then rewrite unmatched rational fractions before swapping (337). This restores v1.2 I4’s numerator check.

## 4. Side or loop?

CED (ced.txt:781–798) gives unit weights, so individual exam frequencies remain unknown. Put side selection and squeeze inside limits (LIM-1.D/E, 49,51,66). Keep definite bounds visible throughout, with improper setup first (6.7,6.13). Neither needs a technique diamond. Keep implicit, higher, inverse and parametric setup beside the entry (3.2–3.6, Unit 9). Move E2’s final comparison to the common exit. Make FTC available whenever a variable-bound integral appears inside a product. Graphs and tables supply the same slots, with estimates labeled. Move calculator advice to the exit, only when permitted.

## 5. Three connected loops

### Limits

Substitution stays first on each requested side. Scaling can reveal a squeeze before a student declares DNE.

```mermaid
flowchart TD
  S["按所求方向代入，双侧分开算<br/>分段取邻近式，复合式从内向外算"] --> V{"整个式子由连续性或端点规律<br/>得到数值或正负无穷？"}
  V -->|是| E(["写出所求极限，双侧才比较<br/>左右不同则不存在"])
  V -->|否| Z{"分子趋于非零常数<br/>且分母趋于零？"}
  Z -->|是| K["按该侧定正负无穷<br/>带回外层继续算"] --> S
  Z -->|否| R{"有未试过的约分、共轭、三角改写<br/>或能约去主项的同除法？"}
  R -->|是| A["通分约分、乘共轭、tan 和 cot 改为正余弦<br/>凑 sin u / u，须 u 趋零<br/>无穷远同除主项，根号注意绝对值"] --> S
  R -->|否| B{"有界项乘趋零量<br/>或上下界同趋一个数？"}
  B -->|是| T["用夹逼替换该项，保留其余部分"] --> S
  B -->|否| W{"能举出两列从该侧趋近的输入<br/>使原题结果趋于不同值？"}
  W -->|是| N["记录该侧极限不存在"] --> E
  W -->|否| H{"此商尚未试过洛必达且为 0/0 或 ∞/∞<br/>在所求侧附近均可导且分母导数非零？"}
  H -->|是| D["分子分母分别求导，保留原题<br/>导数比无极限或重复时撤回这步并标记已试"] --> S
  H -->|否| X(["回查原题与已知条件，暂不能判定"])
```

### Derivatives

One-way rewrites spare students a choice between expansion and the product rule. Empty slots show exactly what to differentiate next.

```mermaid
flowchart TD
  S["圈出要求导的部分，保留原定义域<br/>先改根号和倒数幂、约分、逐项除单项式<br/>只展开两个显式多项式因子且至多四项"] --> T{"常数或直接作用于 x 的<br/>单个表内函数或字母函数？"}
  T -->|是| F["用公式或给定导数填空，代回内层<br/>把 y 当作 y(x)，其导数填 y′"] --> M{"还有未填的导数？"}
  M -->|是| G["取下一个空格中待求导的式子"] --> S
  M -->|否| E(["合并结果，再按题意解方程或代值"])
  T -->|否| A{"最外层是加减或常数倍？"}
  A -->|是| L["保留系数与符号，各项留求导空格"] --> G
  A -->|否| P{"最外层是相乘？"}
  P -->|是| B["末因子作 v，其余作 u<br/>只留 u′ 和 v′ 两空，填入 u′v + uv′"] --> G
  P -->|否| Q{"最外层是相除？"}
  Q -->|是| J["只求 u′ 和 v′，填入 (u′v − uv′)/v²"] --> G
  Q -->|否| I{"是变限积分？"}
  I -->|是| U["用 FTC，写 f(b)b′ − f(a)a′<br/>只给上下限导数留空"] --> G
  I -->|否| C["写外层导数公式并代入原内层<br/>乘以内层导数，只给内层留空"] --> G
```

### Integrals

Students still put the factor they can integrate into d(□). Testing the leftover before swapping keeps line 337 out of parts and lets line 324 use two techniques.

```mermaid
flowchart TD
  W["记录上下限，无界处先拆开并设单侧极限<br/>记录题目要求停在哪一步"] --> S
  S["取下一项，提出常数<br/>只在能直接积完时展开或逐项除"] --> T{"已达题目要求，或各项均能<br/>查公式、用 FTC 或读出已知值？"}
  T -->|是| F["记下所求式或用公式、已知值完成本项"] --> M{"还有待积的项？"}
  M -->|是| S
  M -->|否| E(["交出所求式。求值时按变量配限算端点差<br/>反常积分各段须收敛，不定积分还原后加一次 C"])
  T -->|否| A{"最外层是加减？"}
  A -->|是| L["逐项排队，保留正负号"] --> S
  A -->|否| B["逐个看因子，试把会积的部分放进 d(□)<br/>对照内层导数补常数，tan 写成 sin/cos<br/>线性内层可反解剩余的 x"] --> U{"有一种配法使余下部分<br/>全是 □ 的表内项或已知积分？"}
  U -->|是| V["换元并整理，用新变量就同步换限<br/>原变量求原函数则保留原限"] --> S
  U -->|否| R{"有尚未做过的适用分式改写？<br/>长除、拆项、提分母导数或配方"}
  R -->|是| D["假分式先长除，部分分式只拆互异一次因子<br/>重根写成幂，根号下配方并缩放<br/>分母 D 为不可约二次式时先拆分子 kD′ + c"] --> S
  R -->|否| P{"能写成 A d(B)，使多项式降次、对数消去<br/>或形成指数乘正弦余弦的两步循环？"}
  P -->|是| J["保留 AB，余下 −∫B d(A)<br/>单独 ln x 用 d(x)，循环固定指数进 d<br/>原积分再现时移项求解并记为已知"] --> S
  P -->|否| X(["本卡未解，定积分再查面积信息<br/>题目允许时可用计算器"])
```

## 6. One connected chart?

Show one skeleton three times. A student who sees ∫ already knows which page to open. Give each page the same entry, return arrow and answer position. Label the few crossings explicitly, such as “improper endpoint → limits.” Ask students to type the next expression, then the result. That reveals whether they know what goes back around.
