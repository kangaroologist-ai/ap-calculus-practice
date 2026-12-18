# Integrals chart: notes (R3)

Inventory: `data.py` (129 items; it differs from the draft-2 md in B1-6, D1-2, D5-2, C2-6). 24 nodes, 19 leaves, 113 rows routed, 16 unrouted (Part 0 d( ) drills).

## (a) Design choices

1. **Entry question in front, card as hub.** Root I1 asks only "what kind": FTC derivative, abstract f, improper, definite, indefinite. The teacher's three-question card is I2 (① table / split) → I3 (② ③ into d(□), then "rest is a table function of □?" else swap) → I4 ("no factor goes into d: rewrite"). Depth counts the root: at most 3 questions on every path.
2. **Definite and improper are wrapper leaves** (I8, I7) whose `then` re-enters the card. A route lists the wrapper first, then the technique leaves. I8 carries "keep x-limits unless you name u".
3. **"Table function of □"** (表内函数) is the test that sends `ln x`, `x` left over to parts (C2-3, E3-8, C★-1).
4. **Linear inner ax+b is checked first** in I3 and I4, so 1/(x−k), (x+4)², and d(x+c) after completing the square land on one leaf (I12).
5. **Route convention:** after a split, divide or partial-fraction leaf, terms that land on the same leaf are listed once. Parts twice (C★-2, C★-3) lists I16 twice.

## (b) Questions for the teacher

- B6 items (x√(x+1), x(x−2)⁵): parts also solves them. I added an ordered branch "power of □ times an extra x" (I15) before parts. Keep it? Recommended: yes, it matches 6.9-EP6.
- The card's ① ("能直接积吗") cannot be the absolute root, because definite, improper, FTC and abstract wrap it. Keep the kind question in front? Recommended: yes.
- `tan x` (B4-3) goes to the product branch only if the student writes it as sin x / cos x. Teach that rewrite at I2? Recommended: yes.

## (c) Outside AP

None in the routed rows. Parts twice and cyclic parts (C★) are ordinary parts by the CED (6.11 has no restriction), so `beyond_ap: false`. Half-angle power reduction gets no leaf: the teacher postponed it to Unit 9.

## (d) AP techniques with no inventory row (gaps)

- I6 FTC derivative of ∫_a^{h(x)} f(t)dt (6.4-EP2).
- I22 ∫f′ = f(b) − f(a), initial value plus integral (6.7-EP2/EP3).
- I23 area from a graph (6.6-EP4).
- I24 properties: split, reverse, linearity, symmetry (6.6-EP1).
- aˣ antiderivatives; improper items with abstract f or partial fractions.
