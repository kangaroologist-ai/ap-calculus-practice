# A1 · First moves

I used the English tests in order and checked the route files separately. ★ introduces a new probe (C★ is a source section). I used the Python data as text where the draft differs. Arrows show the relevant walk, slashes between node IDs show competing exits, ∅ means no match. YAML snippets replace the indicated fields or insert branches.

- Limits (69) — N=infinity #1–24,39–41,46–55,62–68. H=limit-hw2 #9–12,17. Q=limit-quiz #6,7,12,14. T=limit-inclass2 #1,6,7,9,11-I. C=continuity-inclass1 #7,9–14. W=continuity-hw1 #8,9,11,15.
- Derivatives (54) — P=diff97-tex #1–8,16–21,24,26,27,29,48,65–68,75,78. J=diff-inclass3 #1–5,9–11,13–17. A=abstract1020 #1e,1i,3b,4d,6b,7a,8c,9a. R=frq-practice #2a,2c-i–iii,4d. K=quiz1019 #1a–c.
- Integrals (56) — u6list data indices B1-1,3,5, B2–B4, B5-5,6, B6, C1-1,2, C2-3, C4, C★, D1-1, D2-2, D3-2, D4–D5, E2-12,15,16, E3-1,6,11,12, F3–F4. Bare sections include every item.

## Findings

1. **P0 · Limits · L0→L00→L_factor.** C7’s claimed L_k0 is false. At 2, both numerator and denominator vanish. Derivative ratio 14/8 gives 7/4. W15 at 1 similarly gives 12/6=2. Both functions are undefined there. Nonzero-angle trig forces factoring without a common visible factor. T7 first factors 1−2sin²x into (cos x−sin x)(cos x+sin x). N13–14 still have poles after cancellation, contrary to L_factor’s removable-hole gloss.  
   `en: "Use identities, cancel common factors, then retest. If stuck, check L’Hôpital."`

2. **P0 · Limits · L0→LX→L_dne.** N66’s numerator oscillates without tending to infinity, so claimed L_inf is unavailable. Dividing by e²ˣ leaves a damped sine and limit 0. N65,67 reach DNE for a valid reason only after scaling. N49,51 match L_inf and the oscillation wording. ★sin²x+cos²x at infinity gives 1. “Not pushed to 0” asks for the conclusion.  
   `en: "Simplify and scale first. Show two different limiting values along different approaches."`

3. **P0 · Derivatives/Integrals · D1→D4→D17→I1.** ★d/dx ∫[x,x²] t dt reaches I6 giving 2x³ instead of 2x³−x. ★∫[x,4] t dt differentiated reaches ∅, answer −x. D17’s done requires a manual handoff. CED 6.4,6.6,3.1.  
   `- {when: "Differentiate an integral with either bound variable", to: I6}`  
   `en: "For continuous f, subtract f(lower)·lower′ from f(upper)·upper′."`

4. **P0 · Derivatives · D1→D4→D16→D2→D3→D15.** R2c-i,ii specify 0⁺,0⁻, missing D4’s literal two-sided test. Even allowing both, “is f′” fails. Right slope −½, left quotient approaches −∞ (2 over 0⁻), R2c-iii DNE. No table exists. ★(|x−4|−0)/(x−4) at 4 also hits limits L0→L00→L_deriv/L_sides, slopes ±1 (2.1,2.4). Test absolute values first.  
   `- {when: "One-sided or two-sided difference quotient limit", to: D16}`  
   `en: "Use the requested side. A derivative requires matching finite slopes from both sides."`

5. **P0 · Integrals · I1→I5→I20 or I22.** C4-2 needs [xf′]−[f]=6−4=2. I20’s English substitutes f for the required f′. ★∫[0,2] f″ with f′(0)=3,f′(2)=8 needs 5, whereas I22 requests f. Both C4 rows and B5-5,6 also match I8. B5-6 reaches I21 but needs the given integral 8 halved, not a value of f.  
   I21 `en: "Use the given integral or subtract antiderivative values at the new bounds."`  
   I20 and I22 `en: "For g=f or f′, integrate xg′ as [xg]−∫g, g′ alone as [g]."`

6. **P0 · Integrals · I1→I8→I2→I11.** ★∫[−2,2] √(4−x²) equals 2π by geometry (6.6). ★∫cos(ln x)dx goes I1→I2→I11 yet parts twice gives x(cos(ln x)+sin(ln x))/2+C. Missing inner derivatives cannot establish nonexistence.  
   `en: "Check geometry, identities and parts. Approximate definite integrals when permitted."`

7. **P1 · Limits · L0→L_k0→done.** N15–17,24 need outer functions. N16 gives 0, N24 gives left 1, right 0. H11,12,Q7 reach L0→L_sides but request only 11,4,4 respectively. W11 mixes ½ and +∞, missing “two different numbers.” T9,11-I and N23 need L0→L00→L_sides with explicit absolute-value splitting. T11-I also matches L_deriv if read as a difference quotient, yet only requests −1.  
   `en: "Substitute along requested sides, inside out. Finish outer functions before comparing sides."`

8. **P1 · Limits · L0→LN→L_direct or L_cont.** ★f(x)=x+6 except f(1)=0 has limit 7 without continuity. C9,11,W8 yield symbolic pairs, neither equal nor unequal yet. C12–14 have no single input. C10,W9 stop at L0→L00→L_trig before L_cont (c=½,⅝). CED 1.10–1.13.  
   `en: "Check domains and joins. For continuity, equate finite side limits and function values."`

9. **P1 · Limits · L0→L00.** Q12 matches L_deriv/L_factor. ★(√(1+x)−1)/x at zero matches L_deriv/L_conj. ★(sin x−x)/x³ and ★(1−cos x)/x² at zero stall at L_trig (−1/6,½). ★√x/x at 0⁺ stalls at L_conj (+∞). N47 and ★ln(5x+1)/ln(3x) at infinity reach LX→L_inf but dividing by a logarithm restates the comparison. CED 4.7 allows both indeterminate ratios. Reserve conjugates for radical sums/differences. After testing rule conditions, compare limits only when the derivative ratio has a limit.  
   `- {when: "Unresolved 0/0 or ∞/∞", to: L_lhop}`  
   `en: "Check differentiability nearby and nonzero denominator derivative. Take the derivative-ratio limit if available."`

10. **P1 · Limits · L0→LA.** T1,Q6 match L_laws and L_table/L_graph. H9–10 require inner direction before L_graph. A constant inner segment could even require the dot. Q14 reaches L_squeeze without established equal limiting bounds. Point values 4,6 cannot supply them. ★lim f=7, lim g=0 sends f/g to L_laws without denominator signs. ★For f/g at zero, tabulated f(0)=g(0)=0, f′(0)=2,g′(0)=3 match L_lhop/L_laws/L_table. Point derivatives alone establish ⅔ by difference quotients, not convergence of f′/g′.  
    `en: "Track inner direction. Check denominator signs and equal bounding limits before using laws."`

11. **P1 · Limits · LX→L_rewrite.** CED 4.7 explicitly excludes other indeterminate forms. Keep N46,62–64 (∞−∞) and T6’s 0·∞ route teacher-only. T6 also admits direct cotangent rewriting (1.6). N62 rationalizes to 4/(√(x²+4)+x), so re-entry is L0→LX→L_known, not claimed L_inf.  
    `beyond_ap: true`

12. **P1 · Derivatives · D1→D6/D8 or D1→D5→D19 or D20.** R4d cannot follow claimed D6→D8. Carry y′ through the quotient rule before evaluating. ★For x=t²,y=t³ at t=2, D19 gives slope 3. Differentiating in t gives 3/2, but d²y/dx²=3/8. ★r=θ² requesting dr/dθ needs 2θ directly. J15–17,K1a,A6b,9a match D8 and D2. J17 needs four passes, K1a just one from f′. D8 loses requested order and supplied derivatives (3.6,5.12,9.2,9.7).  
    `en: "Track remaining order from supplied derivatives. For parametric slopes apply (1/x′)d/dt again."`

13. **P1 · Derivatives · D1→D2→D3.** ★f=x³ at inverse input 0 hits D7 with zero divisor (3.3). ★Named f=x²+cos x hits D14 without a formula-table entry, also risking J13 after inversion. J1–3,14 go D1→D6→D2 where y alone has no explicit base rule.  
    `en: "Treat y as y(x). Use the chain rule and solve for y′."`  
    J9,11 lack explicit arcsec/arccsc exits after optional D13. Topic 3.4 names no exclusion or three-function cap.  
    `en: "Expand named formulas. For inverses, check existence and nonzero slope before reciprocating."`

14. **P1 · Derivatives · D1→D2→D3→D15.** After D13, A1i needs symbolic output. K1c,A8c need supplied derivative formulas. ★The graph of y=|x−7| has unequal slopes at 7. R2a reaches D1→D4→D18, whose nearest pair could cross the jump at 6. ★Estimate at 1.9 from (1,1),(1.8,1.8),(2,9) with a jump at 2. D18 gives 36 instead of the same-piece estimate 1. CED 2.3–2.4.  
    `en: "Keep symbols, evaluate given derivatives, or estimate slopes within one continuous piece."`

15. **P1 · Integrals · I1→I2→I4.** “No root” contradicts distinct linear factors if read as “no real zero.” Chinese specifies no radical. D4–5,E2-12,15,E3-6 lose I18. Constant numerators reach ∅. D4-3 falls to I10, which competes with intended I18. D1-1 matches I17/I10. E3-12’s I10 must split the numerator. ★1/[x(x−1)(x−2)] needs three fractions (6.12). D2-2,D3-2 have factorable radicands outside literal I19. Both also meet I2’s missing-derivative test.  
    `- {when: "Constant over √(a²−(bx+c)²) after completing the square", to: I19}`  
    ★x/(x+3)² hits I12/I10 with x remaining. ★(x+1)/(x²+4x+8) loops through I10 unless numerator becomes (2x+4)/2−1.  
    `- {when: "Proper rational fraction with distinct linear factors only", to: I18}`  
    `en: "Use one fraction per factor. Handle radicals separately. Match numerators before splitting."`

16. **P1 · Integrals · I1→I7/I8.** F3–4 match both. Restrict I8 to remaining proper formula cases. ★∫[0,2](x−1)/(x−1)dx has a removable hole (6.6). ★∫[−1,1]1/x dx diverges despite symmetric cancellation (6.13).  
    `- {when: "Infinite endpoint or unbounded integrand, test each side independently", to: I7}`

17. **P1 · Integrals · I1→I5→∅.** ★Trapezoids through (0,1),(1,3),(3,4) give 9. ★Translating ∫[1,3]x dx to a Riemann limit reaches I1→I8. Conversely ★lim(n→∞) Σᵢ₌₁ⁿ(2/n)(1+2i/n) stalls at L0→LX, value 4. Topics 6.2–3 require both directions and numerical sums. BC 9.5 needs vector integration, 10.15 series operations here and at D1. Add task exits via a separate task selector to preserve the six-branch cap.  
    `- {when: "Riemann sum limit or integral conversion", to: I_sum}`  
    `- {when: "Left, right, midpoint or trapezoidal sum requested", to: I_estimate}`  
    `en: "Integrate vectors componentwise. Operate termwise inside the radius of convergence."`

18. **P1 · Integrals · I1→I2→I3.** B1-1,B2-1,3,B6-2,E3-11 expand into I9 before substitution. B1-1,5 match I12/I14, B1-5 and B4-1,2,4–6 also I13/I14. B6 and E3-11 match I15/I16. B1-3,E2-16,F4-3 go I4→I12 after recognizing the square. F3-3 repeats the I12/I14 collision after I7. B4-3 and E3-1’s residual tan lack the sine/cosine rewrite. C★-1 needs implicit 1, C★-3 loops I16→I2 without solving for the original integral. C1-1,2 and C★-2 allow the wrong factor into d(□).  
    `en: "Match inner derivatives before expanding. Otherwise leave polynomial/log outside. Solve repeated integrals algebraically."`

19. **P1 · Derivatives · D1→D2.** P17,18,48 match D9/D11. P26,A1e match D9/D12. P29’s nested root and K1c’s inner root make rewrite priority unclear. P27 simplifies to x+1 off x=1 before D12. ★ln(x²) at −2 matches D9/D13 and needs absolute values if split. ★x/3 lacks a variable denominator. A7a needs f′(u)=4u³ before substitution. Using D13 adds a spurious inner derivative.  
    `en: "Choose the outer operation first. Normalize constant divisors. Preserve domains when rewriting."`

20. **P1 · Derivatives · D1→D2→D11→D2.** ★Differentiating x∫[0,x] sin t dt strands the integral factor outside D4. ★Write the derivative of 3ˣ at 2 as a limit goes D1→D2→D3→D14, the wrong direction (2.1–2.2). K1b stops at D1→D2→D12→D2→D3→D15 before the tangent equation y−F(a)=F′(a)(x−a) for F=1/f.  
    `then: D1` on D11 for subproblems. Route both directions through D1→D4 and add  
    `- {when: "Asked for a derivative as a limit", to: D16}`  
    `en: "Build [f(a+h)−f(a)]/h as h approaches zero, or recognize that limit."`

21. **P2 · All · L0,LX,L_inf,D2,I1–4.** N40 needs |x|=−x at −∞, where “let x grow” misleads. L_inf’s growth ordering assumes positive powers and bases above one. Scope “no value” to leftovers after 0/0 and k/0. D2’s “x (times)” confuses symbol and operation. I1 unboundedness, I2 expansion and derivative matching, I3 factor choice and I4 factorability require work before answering. Put explicit actions before those tests.  
    `en: "At infinity track signs and magnitudes. At finite inputs substitute from requested sides."`  
    `when: "The last operation multiplies two variable factors"`  
    `en: "Locate singularities, test one-sided limits, then classify the integral."`  
    `en: "Differentiate the inside and compare factors. For quadratics, compute the discriminant."`

## Seed ideas

All fit the node cap (22/20/24). Each is too large to memorize verbatim. Teach these cores.

- **Limits** — Substitute as in H17. Fold LN into a continuity check after evaluation. N24 needs side tracking.
- **Derivatives** — Start at D2 as in P75. Keep D1 as task labels. A3b ends in lookup.
- **Integrals** — Teach E1 first. B2-4 matches a differential, C1-1 needs parts. Merge I12–14 into substitution with a reciprocal reminder. Keep I1 as annotations.
