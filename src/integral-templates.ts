import type { Domain, Expr } from "./types";
import type { Built, Ctx, Template } from "./templates";
import {
  add as A,
  mul as M,
  div as Q,
  pow as P,
  neg as N,
  fn as F,
  latex,
} from "./math";
import { DIFF } from "./notation";

const dOf = (e: Expr): string => `${DIFF}\\left(${latex(e)}\\right)`;
/** An integral with its differential; `limits` can hold "Infinity". */
export function integralTex(
  integrand: Expr,
  variable: Domain["variable"] = "x",
  limits?: readonly [Expr, Expr],
  differential = `${DIFF}${latex(variable)}`,
): string {
  const bound = (e: Expr) => latex(e).replace("Infinity", "\\infty");
  const range = limits ? `_{${bound(limits[0])}}^{${bound(limits[1])}}` : "";
  const sum =
    Array.isArray(integrand) && ["Add", "Subtract"].includes(integrand[0]);
  const body = sum ? `\\left(${latex(integrand)}\\right)` : latex(integrand);
  return `\\int${range} ${integrand === 1 ? "" : `${body}\\,`}${differential}`;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const reduced = (n: number, d: number): [number, number] => {
  const g = gcd(n, d);
  return [n / g, d / g];
};
const signed = (sign: number, e: Expr): Expr => (sign < 0 ? N(e) : e);
// p/q in lowest terms with the sign in front; q is positive.
const ratio = (p: number, q: number): Expr =>
  signed(p, Q(...reduced(Math.abs(p), q)));

// n/d times an expression, for positive n and d without a common factor.
type Scaled = (n: number, d: number) => Expr;
const scale =
  (...factors: Expr[]): Scaled =>
  (n, d) =>
    Q(M(n, ...factors), d);
const under =
  (bottom: Expr): Scaled =>
  (n, d) =>
    Q(n, M(d, bottom));

// What the integrand needs of x; it decides where answers are compared.
type Place = "any" | "nonzero" | "positive" | "cos" | "sin" | "unit";
type Intervals = [number, number][];
function intervalsFor(places: Place[]): Intervals {
  const has = (place: Place) => places.includes(place);
  if (has("unit"))
    return [
      [-0.9, -0.1],
      [0.1, 0.9],
    ];
  if (has("positive"))
    return [
      [0.2, 1.3],
      [1.8, 3],
    ];
  if (has("cos"))
    return has("nonzero") || has("sin")
      ? [
          [-1.3, -0.2],
          [0.2, 1.3],
        ]
      : [
          [-1.3, 1.3],
          [1.8, 4.4],
        ];
  if (has("sin"))
    return [
      [-2.9, -0.3],
      [0.3, 2.9],
    ];
  return [
    [-2.5, -0.2],
    [0.2, 2.5],
  ];
}

// One line of the table: the integral of `core` du is `sign` times anti(1, 1).
interface Entry {
  core: Expr;
  times: Scaled;
  sign: 1 | -1;
  anti: Scaled;
  place: Place;
  // Hint step 1 in a question with several table terms.
  rule: string;
  // uⁿ⁺¹/(n+1) as it comes out, for a negative n.
  raw?: Expr;
  // The base a of aˣ.
  base?: number;
}
// u^(p/q), also written 1/u^n ("fraction") or √u and 1/√u ("root").
function power(
  p: number,
  q = 1,
  u: Expr = "x",
  form: "power" | "fraction" | "root" = "power",
): Entry {
  const bottom = form === "fraction" ? P(u, -p) : F("Sqrt", u);
  const reciprocal = form !== "power" && p < 0;
  const core = reciprocal
    ? Q(1, bottom)
    : form === "root"
      ? bottom
      : P(u, ratio(p, q));
  const m = p + q;
  return {
    core,
    times: reciprocal ? under(bottom) : scale(core),
    sign: m < 0 ? -1 : 1,
    anti: (n, d) =>
      (m < 0 ? under(P(u, -m)) : scale(P(u, ratio(m, q))))(
        ...reduced(n * q, d * Math.abs(m)),
      ),
    place: q === 2 ? "positive" : p < 0 ? "nonzero" : "any",
    rule: "For xⁿ, add one to the exponent, then divide by the new exponent.",
    raw: p < 0 ? Q(P(u, ratio(m, q)), ratio(m, q)) : undefined,
  };
}
const exponential = (u: Expr = "x"): Entry => {
  const core = F("Exp", u);
  return {
    core,
    times: scale(core),
    sign: 1,
    anti: scale(core),
    place: "any",
    rule: "The integral of eˣ is eˣ.",
  };
};
const otherBase = (base: number): Entry => {
  const core = P(base, "x");
  return {
    core,
    times: scale(core),
    sign: 1,
    anti: (n, d) => Q(M(n, core), M(d, F("Ln", base))),
    place: "any",
    rule: "The integral of aˣ is aˣ/ln a.",
    base,
  };
};
const reciprocal = (u: Expr = "x"): Entry => ({
  core: Q(1, u),
  times: under(u),
  sign: 1,
  anti: scale(F("Ln", F("Abs", u))),
  place: "nonzero",
  rule: "The integral of 1/x is ln|x|.",
});
type TrigPair = "sin" | "cos" | "sec2" | "csc2" | "sectan" | "csccot";
function trig(pair: TrigPair, u: Expr = "x"): Entry {
  const table: Record<TrigPair, [Expr[], 1 | -1, string, Place]> = {
    sin: [[F("Sin", u)], -1, "Cos", "any"],
    cos: [[F("Cos", u)], 1, "Sin", "any"],
    sec2: [[P(F("Sec", u), 2)], 1, "Tan", "cos"],
    csc2: [[P(F("Csc", u), 2)], -1, "Cot", "sin"],
    sectan: [[F("Sec", u), F("Tan", u)], 1, "Sec", "cos"],
    csccot: [[F("Csc", u), F("Cot", u)], -1, "Csc", "sin"],
  };
  const [factors, sign, result, place] = table[pair];
  return {
    core: M(...factors),
    times: scale(...factors),
    sign,
    anti: scale(F(result, u)),
    place,
    rule: "For a trig term, read the derivative table backwards.",
  };
}
const arctangent = (): Entry => {
  const bottom = A(1, P("x", 2));
  return {
    core: Q(1, bottom),
    times: under(bottom),
    sign: 1,
    anti: scale(F("Arctan", "x")),
    place: "any",
    rule: "1/(1+x²) is the derivative of arctan x.",
  };
};
const arcsine = (): Entry => {
  const bottom = F("Sqrt", A(1, N(P("x", 2))));
  return {
    core: Q(1, bottom),
    times: under(bottom),
    sign: 1,
    anti: scale(F("Arcsin", "x")),
    place: "unit",
    rule: "1/√(1−x²) is the derivative of arcsin x.",
  };
};

// The inside ax+b, when it is not x itself.
interface Inside {
  u: Expr;
  a: number;
  b: number;
}
// A coefficient times a table entry.
interface Term {
  entry: Entry;
  k: number;
  over: number;
  inside?: Inside;
  f: Expr;
  F: Expr;
}
function term(entry: Entry, k = 1, over = 1, inside?: Inside): Term {
  const a = inside?.a ?? 1;
  return {
    entry,
    k,
    over,
    inside,
    f: signed(k, entry.times(...reduced(Math.abs(k), over))),
    F: signed(
      Math.sign(k * a) * entry.sign,
      entry.anti(...reduced(Math.abs(k), over * Math.abs(a))),
    ),
  };
}
const integrandOf = (terms: Term[]): Expr => A(...terms.map((t) => t.f));
const keyOf = (terms: Term[]): Expr => A(...terms.map((t) => t.F));
const joined = (parts: string[]): string =>
  parts.join("+").replace(/\+-/g, "-");
const before = (p: number, q: number): string => {
  const value = ratio(p, q);
  return value === 1 ? "" : value === -1 ? "-" : latex(value);
};
// 3∫x² dx + 4∫eˣ dx
const splitTex = (terms: Term[]): string =>
  joined(
    terms.map((t) => `${before(t.k, t.over)}${integralTex(t.entry.core)}`),
  );
// The d(□) form: 3∫d(x³/3), or ¼∫(4x-1)⁶ d(4x-1) for a linear inside.
const dForm = ({ entry, k, over, inside }: Term): string =>
  inside
    ? `${before(k * Math.sign(inside.a), over * Math.abs(inside.a))}${integralTex(entry.core, "x", undefined, dOf(inside.u))}`
    : `${before(k, over)}\\int ${dOf(signed(entry.sign, entry.anti(1, 1)))}`;

type Step = { text: string; math: string };
interface Parts {
  terms: Term[];
  hint: Step;
  // The integrand of the question, when it is not yet the sum of the terms.
  source?: Expr;
  rewriteText?: string;
  // Hint step 1, when the rules of the terms do not say it.
  rule?: string;
  intervals?: Intervals;
  guards?: Expr[];
  uses?: string[];
}
const SEPARATELY = "Integrate each term separately.";
function antiderivativeBuilt(parts: Parts): Built {
  const { terms, hint } = parts;
  const sum = integrandOf(terms);
  const source = parts.source ?? sum;
  const key = keyOf(terms);
  const question = integralTex(source);
  const linear = terms.some((t) => t.inside);
  const several = terms.length > 1;
  const rules =
    several && !linear
      ? [SEPARATELY, ...new Set(terms.map((t) => t.entry.rule))].join(" ")
      : undefined;
  const steps: Step[] = [];
  if (JSON.stringify(sum) !== JSON.stringify(source))
    steps.push({
      text: parts.rewriteText ?? "Write the integrand as a sum of table terms.",
      math: `${latex(source)}=${latex(sum)}`,
    });
  const inFront = terms.some((t) => Math.abs(t.k) !== 1 || t.over !== 1);
  const dStep: Step = {
    text: linear
      ? several
        ? "Each inside is linear, so each d(inside) is a number times dx."
        : "The inside is linear, so d(inside) is a number times dx. Write dx with d(inside)."
      : several
        ? "Integrate term by term. For each term, find the function with this derivative and write it in d( )."
        : `Find the function with this derivative and write it in d( ).${inFront ? " A constant factor stays in front." : ""}`,
    math: `${question}=${joined(terms.map(dForm))}`,
  };
  const powerSteps = terms.flatMap(({ entry }): Step[] =>
    entry.raw === undefined
      ? []
      : [
          {
            text: "Add one to the exponent, then divide by the new exponent.",
            math: `${latex(entry.raw)}=${latex(signed(entry.sign, entry.anti(1, 1)))}`,
          },
        ],
  );
  // d(□) holds the integral of a table term, but only the inside of a linear one.
  steps.push(...(linear ? [dStep, ...powerSteps] : [...powerSteps, dStep]));
  steps.push({
    text: linear
      ? "Use the table with the inside in the place of x. Add C."
      : "The integral of d( ) is the function inside. Add C.",
    math: `${question}=${latex(key)}+C`,
  });
  return {
    answerKind: "antiderivative",
    source: [source],
    answers: [key],
    intervals:
      parts.intervals ?? intervalsFor(terms.map((t) => t.entry.place)),
    guards: parts.guards,
    rule: parts.rule ?? rules,
    hint,
    steps,
    uses: parts.uses,
  };
}

const whole = (c: Ctx, min: number, max: number): number =>
  min + Math.floor(c.r() * (max - min + 1));
const either = (c: Ctx): 1 | -1 => (c.r() < 0.5 ? 1 : -1);
const SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// `base` keeps 5·5ˣ out: a coefficient is never the base of its exponential.
const coefficient = (c: Ctx, base?: number): number =>
  c.pick(SIZES.filter((n) => n !== base));
const plusMinus = (c: Ctx, base?: number): number =>
  either(c) * coefficient(c, base);
// k, or 1/m, so that a table function on its own has enough different questions.
const numberInFront = (c: Ctx): [number, number] =>
  c.r() < 0.5 ? [coefficient(c), 1] : [1, whole(c, 2, 9)];

// Names the factor that goes into d( ): cos(x) dx = d(□).
const lookFor = (terms: Term[]): Step => ({
  text: "Which function goes into d( )?",
  math: terms
    .map(
      (t) => `${latex(t.entry.core)}\\,${DIFF}x=${DIFF}\\left(\\square\\right)`,
    )
    .join(",\\quad "),
});
const tableBuilt = (terms: Term[], uses?: string[]): Built =>
  antiderivativeBuilt({ terms, hint: lookFor(terms), uses });
function powerBuilt(
  k: number,
  p: number,
  q = 1,
  form: "power" | "fraction" | "root" = "power",
): Built {
  const shown = power(p, q, "x", form),
    plain = power(p, q);
  const rewrite =
    form === "power" ? "" : `${latex(shown.core)}=${latex(plain.core)},\\quad `;
  return antiderivativeBuilt({
    source: term(shown, k).f,
    terms: [term(plain, k)],
    rewriteText: "Write the integrand as a power of x.",
    hint: {
      text: "Find the exponent n, then add one.",
      math: `${rewrite}n=${latex(ratio(p, q))},\\quad n+1=${latex(ratio(p + q, q))}`,
    },
  });
}
const FRACTION_AS_POWER = "Write 1/xⁿ as x⁻ⁿ.";
const ROOT_AS_POWER = "Write √x as a power of x.";
// The source is a product or a quotient; the terms are its expanded form.
const rewriteBuilt = (
  source: Expr,
  terms: Term[],
  { rule, text }: { rule: string; text: string },
): Built =>
  antiderivativeBuilt({
    source,
    terms,
    rule,
    rewriteText: text,
    hint: {
      text: "Write the integrand as this sum.",
      math: `${latex(source)}=${latex(integrandOf(terms))}`,
    },
  });
const EXPAND = {
  rule: "There is no product rule for integrals. Expand the product first.",
  text: "Expand the product, so that each term is in the table.",
};
const DIVIDE = {
  rule: "The bottom is one term. Divide each term of the top by it first.",
  text: "The bottom is one term, so divide each term of the top by it.",
};

const FUNCTION_POOL = { h: ["int.exp", "int.trig"] } as const;
function functionTerm(c: Ctx, skill: string): Term {
  const entry =
    skill === "int.exp"
      ? c.r() < 0.5
        ? exponential()
        : otherBase(c.pick([2, 3, 5, 10]))
      : trig(c.pick(["sin", "cos", "sec2"] as const));
  return term(entry, plusMinus(c, entry.base));
}

// ax+b, written b-|a|x for a negative slope (b is then positive).
function linear(a: number, b: number): Inside {
  const ax = a === -1 ? N("x") : M(a, "x");
  return { a, b, u: a < 0 && b > 0 ? A(b, ax) : A(ax, b) };
}
// The size of b: a and b have no common factor.
const offset = (c: Ctx, a: number): number =>
  c.pick(SIZES.filter((n) => gcd(n, Math.abs(a)) === 1));
function steepInside(c: Ctx): Inside {
  const a = whole(c, 2, 5);
  return linear(a, either(c) * offset(c, a));
}
// Also x+b and b-x, for a bottom.
function bottomInside(c: Ctx): Inside {
  const down = c.r() < 0.5;
  const a = whole(c, 1, 5) * (down ? -1 : 1);
  return linear(a, (down ? 1 : either(c)) * offset(c, a));
}
const multipleOfX = (c: Ctx, sign: 1 | -1 = 1) =>
  linear(sign * whole(c, 2, 5), 0);
// Both sides of the zero of ax+b, or only the side where ax+b is positive.
function besideZero({ a, b }: Inside, positive: boolean): Intervals {
  const at = (value: number) => (value - b) / a;
  const between = (from: number, to: number): [number, number] =>
    a > 0 ? [at(from), at(to)] : [at(to), at(from)];
  return positive
    ? [between(0.2, 2), between(2.5, 6)]
    : [between(-6, -0.5), between(0.5, 6)];
}
// a=4, dx = ¼ d(4x-1); for a = 1 only dx = d(x-2).
function insideTex({ u, a }: Inside): string {
  const name = a === 1 ? "" : `a=${a},\\quad `;
  const space = Math.abs(a) === 1 ? "" : "\\,";
  return `${name}${DIFF}x=${before(Math.sign(a), Math.abs(a))}${space}${dOf(u)}`;
}
const linearBuilt = (
  t: Term,
  inside: Inside,
  intervals?: Intervals,
): Built =>
  antiderivativeBuilt({
    terms: [t],
    intervals,
    hint: {
      text: "Name the inside, then write dx with d(inside).",
      math: insideTex(inside),
    },
  });
// e^(-2x) dx = -½ e^(-2x) d(-2x)
const ownInsideTex = (entry: Entry, { u, a }: Inside): string =>
  `${latex(entry.core)}\\,${DIFF}x=${before(Math.sign(a), Math.abs(a))}${latex(entry.core)}\\,${dOf(u)}`;

export const INTEGRAL_TEMPLATES: Record<string, readonly Template[]> = {
  "int.power": [
    {
      key: "int.power.basic.positive",
      role: "basic",
      build: (c) => powerBuilt(coefficient(c), whole(c, 2, 6)),
    },
    {
      key: "int.power.basic.negative",
      role: "basic",
      build: (c) =>
        powerBuilt(
          coefficient(c),
          -whole(c, 2, 4),
          1,
          c.pick(["power", "fraction"] as const),
        ),
    },
    {
      key: "int.power.basic.fractional",
      role: "basic",
      build: (c) => {
        const k = coefficient(c);
        const [p, q, form] = c.pick([
          [1, 2, "root"],
          [-1, 2, "root"],
          [3, 2, "power"],
          [1, 3, "power"],
          [2, 3, "power"],
          [4, 3, "power"],
        ] as const);
        return powerBuilt(k, p, q, form);
      },
    },
    {
      key: "int.power.mix.with_function",
      role: "mix",
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        return tableBuilt(
          [
            term(power(whole(c, 2, 6)), coefficient(c)),
            functionTerm(c, skill),
          ],
          [skill],
        );
      },
    },
    {
      key: "int.power.mix.negative_and_log",
      role: "mix",
      requires: ["int.log"],
      build: (c) => {
        const p = -whole(c, 2, 4),
          k = coefficient(c),
          log = term(reciprocal(), plusMinus(c));
        const terms = [term(power(p), k), log];
        return antiderivativeBuilt({
          source: integrandOf([term(power(p, 1, "x", "fraction"), k), log]),
          terms,
          rewriteText: FRACTION_AS_POWER,
          hint: lookFor(terms),
        });
      },
    },
  ],
  "int.exp": [
    {
      key: "int.exp.basic.natural",
      role: "basic",
      build: (c) => tableBuilt([term(exponential(), ...numberInFront(c))]),
    },
    {
      key: "int.exp.basic.base",
      role: "basic",
      build: (c) => {
        const base = c.pick([2, 3, 5, 10]);
        return tableBuilt([term(otherBase(base), coefficient(c, base))]);
      },
    },
    {
      key: "int.exp.mix.with_power",
      role: "mix",
      requires: ["int.power"],
      build: (c) =>
        tableBuilt([
          term(exponential(), coefficient(c)),
          term(power(whole(c, 2, 6)), plusMinus(c)),
        ]),
    },
    {
      key: "int.exp.mix.base_and_log",
      role: "mix",
      requires: ["int.log"],
      build: (c) => {
        const base = c.pick([2, 3, 5, 10]);
        return tableBuilt([
          term(otherBase(base), coefficient(c, base)),
          term(reciprocal(), plusMinus(c)),
        ]);
      },
    },
  ],
  "int.log": [
    {
      key: "int.log.basic.scaled",
      role: "basic",
      build: (c) => {
        const k = coefficient(c);
        if (c.r() < 0.5) return tableBuilt([term(reciprocal(), k)]);
        const core = P("x", -1);
        return tableBuilt([
          term({ ...reciprocal(), core, times: scale(core) }, k),
        ]);
      },
    },
    {
      key: "int.log.basic.divided",
      role: "basic",
      build: (c) => {
        // The factor in the bottom stays there: k/(mx) in lowest terms.
        const m = whole(c, 2, 9);
        const k = c.pick([1, 2, 3, 4, 5].filter((n) => gcd(n, m) === 1));
        return tableBuilt([term(reciprocal(), k, m)]);
      },
    },
    {
      key: "int.log.mix.with_function",
      role: "mix",
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        return tableBuilt(
          [
            term(reciprocal(), coefficient(c)),
            functionTerm(c, skill),
          ],
          [skill],
        );
      },
    },
    {
      key: "int.log.mix.with_arctan",
      role: "mix",
      requires: ["int.arc"],
      build: (c) =>
        tableBuilt([
          term(reciprocal(), coefficient(c)),
          term(arctangent(), plusMinus(c)),
        ]),
    },
  ],
  "int.trig": [
    {
      key: "int.trig.basic.sine_cosine",
      role: "basic",
      build: (c) =>
        tableBuilt([
          term(trig(c.pick(["sin", "cos"] as const)), coefficient(c)),
        ]),
    },
    {
      key: "int.trig.basic.squares",
      role: "basic",
      build: (c) =>
        tableBuilt([
          term(trig(c.pick(["sec2", "csc2"] as const)), coefficient(c)),
        ]),
    },
    {
      key: "int.trig.basic.products",
      role: "basic",
      build: (c) =>
        tableBuilt([
          term(trig(c.pick(["sectan", "csccot"] as const)), coefficient(c)),
        ]),
    },
    {
      key: "int.trig.mix.with_power",
      role: "mix",
      requires: ["int.power"],
      build: (c) =>
        tableBuilt([
          term(
            trig(c.pick(["sin", "cos", "sec2", "csc2"] as const)),
            coefficient(c),
          ),
          term(power(whole(c, 2, 6)), plusMinus(c)),
        ]),
    },
    {
      key: "int.trig.mix.with_exponential",
      role: "mix",
      requires: ["int.exp"],
      build: (c) =>
        tableBuilt([
          term(exponential(), coefficient(c)),
          term(
            trig(c.pick(["sin", "cos", "sectan", "csccot"] as const)),
            plusMinus(c),
          ),
        ]),
    },
  ],
  "int.arc": [
    {
      key: "int.arc.basic.arctan",
      role: "basic",
      build: (c) => tableBuilt([term(arctangent(), ...numberInFront(c))]),
    },
    {
      key: "int.arc.basic.arcsin",
      role: "basic",
      build: (c) => tableBuilt([term(arcsine(), ...numberInFront(c))]),
    },
    {
      key: "int.arc.mix.with_power",
      role: "mix",
      requires: ["int.power"],
      build: (c) =>
        tableBuilt([
          term(c.r() < 0.5 ? arctangent() : arcsine(), coefficient(c)),
          term(power(whole(c, 2, 6)), plusMinus(c)),
        ]),
    },
    {
      key: "int.arc.mix.with_function",
      role: "mix",
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        return tableBuilt(
          [
            term(c.r() < 0.5 ? arctangent() : arcsine(), coefficient(c)),
            functionTerm(c, skill),
          ],
          [skill],
        );
      },
    },
  ],
  "int.sum": [
    {
      key: "int.sum.basic.polynomial",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const terms = [
          term(power(whole(c, 2, 6)), coefficient(c)),
          term(power(1), plusMinus(c)),
          term(power(0), plusMinus(c)),
        ];
        return antiderivativeBuilt({
          terms,
          rule: SEPARATELY,
          hint: {
            text: "Split the integral into one integral for each term.",
            math: `${integralTex(integrandOf(terms))}=${splitTex(terms)}`,
          },
        });
      },
    },
    {
      key: "int.sum.basic.expand_root",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const a = coefficient(c),
          b = plusMinus(c);
        return rewriteBuilt(
          M(F("Sqrt", "x"), A(M(a, "x"), b)),
          [term(power(3, 2), a), term(power(1, 2), b)],
          EXPAND,
        );
      },
    },
    {
      key: "int.sum.basic.expand_product",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const first = plusMinus(c);
        // Two different sizes: the x terms do not cancel, and no square appears.
        const second =
          either(c) * c.pick(SIZES.filter((n) => n !== Math.abs(first)));
        // One order of the factors, so that one product is one question.
        const a = Math.min(first, second),
          b = Math.max(first, second);
        return rewriteBuilt(
          M(A("x", a), A("x", b)),
          [term(power(2)), term(power(1), a + b), term(power(0), a * b)],
          EXPAND,
        );
      },
    },
    {
      key: "int.sum.basic.divide_power",
      role: "basic",
      requires: ["int.power", "int.log"],
      build: (c) => {
        const a = coefficient(c),
          b = plusMinus(c),
          k = plusMinus(c);
        return c.r() < 0.5
          ? rewriteBuilt(
              Q(A(M(a, P("x", 2)), term(power(1), b).f, k), "x"),
              [term(power(1), a), term(power(0), b), term(reciprocal(), k)],
              DIVIDE,
            )
          : rewriteBuilt(
              Q(A(M(a, P("x", 3)), term(power(1), b).f, k), P("x", 2)),
              [
                term(power(1), a),
                term(reciprocal(), b),
                term(power(-2), k),
              ],
              DIVIDE,
            );
      },
    },
    {
      key: "int.sum.basic.divide_root",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const a = coefficient(c),
          b = plusMinus(c);
        return rewriteBuilt(
          Q(A(M(a, "x"), b), F("Sqrt", "x")),
          [term(power(1, 2), a), term(power(-1, 2), b)],
          DIVIDE,
        );
      },
    },
    {
      key: "int.sum.mix.table_terms",
      role: "mix",
      requires: ["int.power", "int.log"],
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        const root = c.r() < 0.5;
        const [p, q] = root ? [1, 2] : [-whole(c, 2, 4), 1];
        const k = coefficient(c);
        const others = [
          functionTerm(c, skill),
          term(reciprocal(), plusMinus(c)),
        ];
        const shown = term(power(p, q, "x", root ? "root" : "fraction"), k);
        const source = integrandOf([shown, ...others]);
        const terms = [term(power(p, q), k), ...others];
        return antiderivativeBuilt({
          source,
          terms,
          rule: SEPARATELY,
          rewriteText: root ? ROOT_AS_POWER : FRACTION_AS_POWER,
          // √x and 1/x together need x > 0, so ln x without bars is right too.
          guards: root ? [F("Ln", "x")] : undefined,
          uses: [skill],
          hint: {
            text: "Split the integral into one integral for each term.",
            math: `${integralTex(source)}=${splitTex(terms)}`,
          },
        });
      },
    },
    {
      key: "int.sum.mix.divide_exponential",
      role: "mix",
      requires: ["int.exp", "int.log"],
      build: (c) => {
        const a = coefficient(c),
          b = plusMinus(c);
        return rewriteBuilt(
          Q(A(M(a, "x", F("Exp", "x")), b), "x"),
          [term(exponential(), a), term(reciprocal(), b)],
          DIVIDE,
        );
      },
    },
    {
      key: "int.sum.mix.expand_trig",
      role: "mix",
      requires: ["int.trig"],
      build: (c) => {
        const a = coefficient(c),
          b = plusMinus(c);
        const [outer, other, square, product] = c.pick([
          ["Sec", "Tan", "sec2", "sectan"],
          ["Csc", "Cot", "csc2", "csccot"],
        ] as const);
        return rewriteBuilt(
          M(
            F(outer, "x"),
            A(
              M(a, F(outer, "x")),
              signed(b, M(Math.abs(b), F(other, "x"))),
            ),
          ),
          [term(trig(square), a), term(trig(product), b)],
          EXPAND,
        );
      },
    },
  ],
  "int.linear": [
    {
      key: "int.linear.basic.power",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const inside = steepInside(c);
        return linearBuilt(
          term(power(whole(c, 2, 6), 1, inside.u), 1, 1, inside),
          inside,
        );
      },
    },
    {
      key: "int.linear.basic.root",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const inside = steepInside(c);
        return linearBuilt(
          term(power(1, 2, inside.u, "root"), 1, 1, inside),
          inside,
          besideZero(inside, true),
        );
      },
    },
    {
      key: "int.linear.basic.exponential",
      role: "basic",
      requires: ["int.exp"],
      build: (c) => {
        const inside = multipleOfX(c, either(c));
        return linearBuilt(
          term(exponential(inside.u), coefficient(c), 1, inside),
          inside,
        );
      },
    },
    {
      key: "int.linear.basic.sine_cosine",
      role: "basic",
      requires: ["int.trig"],
      build: (c) => {
        const inside = c.r() < 0.5 ? multipleOfX(c) : steepInside(c);
        const pair = c.pick(["sin", "cos"] as const);
        return linearBuilt(
          term(trig(pair, inside.u), coefficient(c), 1, inside),
          inside,
        );
      },
    },
    {
      key: "int.linear.mix.log",
      role: "mix",
      requires: ["int.log"],
      build: (c) => {
        const inside = bottomInside(c);
        return linearBuilt(
          term(reciprocal(inside.u), coefficient(c), 1, inside),
          inside,
          besideZero(inside, false),
        );
      },
    },
    {
      key: "int.linear.mix.reciprocal_power",
      role: "mix",
      requires: ["int.power"],
      build: (c) => {
        const inside = bottomInside(c),
          p = -whole(c, 2, 4),
          k = coefficient(c);
        const shown = power(p, 1, inside.u, "fraction"),
          plain = power(p, 1, inside.u);
        return antiderivativeBuilt({
          source: term(shown, k, 1, inside).f,
          terms: [term(plain, k, 1, inside)],
          rewriteText: "Write the fraction as a power.",
          intervals: besideZero(inside, false),
          hint: {
            text: "Write the fraction as a power. Name the inside, then write dx with d(inside).",
            math: `${latex(shown.core)}=${latex(plain.core)},\\quad ${insideTex(inside)}`,
          },
        });
      },
    },
    {
      key: "int.linear.mix.trig_pairs",
      role: "mix",
      requires: ["int.trig"],
      build: (c) => {
        const inside = multipleOfX(c);
        const pair = c.pick(["sec2", "csc2", "sectan", "csccot"] as const);
        const entry = trig(pair, inside.u);
        return linearBuilt(
          term(entry, coefficient(c), 1, inside),
          inside,
          intervalsFor([entry.place]).map(([from, to]): [number, number] => [
            from / inside.a,
            to / inside.a,
          ]),
        );
      },
    },
    {
      key: "int.linear.mix.exponential_and_trig",
      role: "mix",
      requires: ["int.exp", "int.trig"],
      build: (c) => {
        const first = multipleOfX(c, either(c)),
          second = multipleOfX(c);
        const e = exponential(first.u),
          wave = trig(c.pick(["sin", "cos"] as const), second.u);
        return antiderivativeBuilt({
          terms: [
            term(e, coefficient(c), 1, first),
            term(wave, plusMinus(c), 1, second),
          ],
          hint: {
            text: "Each term has its own inside. Write dx with d(inside) for each term.",
            math: `${ownInsideTex(e, first)},\\quad ${ownInsideTex(wave, second)}`,
          },
        });
      },
    },
  ],
};
