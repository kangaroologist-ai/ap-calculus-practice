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
type Limits = [Expr, Expr];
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
  // The exponent 1/2 comes only from a question with a root sign, so it is a root again.
  const result = m === 1 && q === 2 ? F("Sqrt", u) : P(u, ratio(m, q));
  return {
    core,
    times: reciprocal ? under(bottom) : scale(core),
    sign: m < 0 ? -1 : 1,
    anti: (n, d) =>
      (m < 0 ? under(P(u, -m)) : scale(result))(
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
const dForm = (
  { entry, k, over, inside }: Term,
  limits?: Limits,
): string =>
  inside
    ? `${before(k * Math.sign(inside.a), over * Math.abs(inside.a))}${integralTex(entry.core, "x", limits, dOf(inside.u))}`
    : `${before(k, over)}${integralTex(1, "x", limits, dOf(signed(entry.sign, entry.anti(1, 1))))}`;

// Exact numbers, for the key of a definite integral: a sum of rational multiples
// of the units "1", "pi", "root:n" (√n), "e:n" (eⁿ) and "ln:p" (ln of a prime).
// A value outside this form throws Inexact, and the limits are drawn again.
class Inexact extends Error {}
type Ratio = [number, number];
type Exact = ReadonlyMap<string, Ratio>;
const fraction = (n: number, d: number): Ratio => {
  const g = gcd(Math.abs(n), Math.abs(d)) * Math.sign(d);
  return [n / g, d / g];
};
const multiple = (unit: string, n: number, d = 1): Exact =>
  new Map<string, Ratio>(n === 0 ? [] : [[unit, fraction(n, d)]]);
function plus(a: Exact, b: Exact): Exact {
  const sum = new Map(a);
  for (const [unit, [n, d]] of b) {
    const [m, over] = sum.get(unit) ?? [0, 1];
    if (n * over + m * d === 0) sum.delete(unit);
    else sum.set(unit, fraction(n * over + m * d, d * over));
  }
  return sum;
}
// √n = out·√rest
function squareParts(n: number): [number, number] {
  let out = Math.floor(Math.sqrt(n));
  while (n % (out * out)) out -= 1;
  return [out, n / (out * out)];
}
const kindOf = (unit: string): [string, number] => {
  const [kind, value] = unit.split(":");
  return [kind, Number(value)];
};
function unitProduct(a: string, b: string): Exact {
  if (a === "1") return multiple(b, 1);
  if (b === "1") return multiple(a, 1);
  const [kind, m] = kindOf(a),
    [other, n] = kindOf(b);
  if (kind === "root" && other === "root") {
    const [out, rest] = squareParts(m * n);
    return multiple(rest === 1 ? "1" : `root:${rest}`, out);
  }
  if (kind === "e" && other === "e")
    return multiple(m + n === 0 ? "1" : `e:${m + n}`, 1);
  throw new Inexact();
}
function times(a: Exact, b: Exact): Exact {
  let product = multiple("1", 0);
  for (const [first, [n, d]] of a)
    for (const [second, [m, over]] of b) {
      const [[unit, [p, q]]] = unitProduct(first, second);
      product = plus(product, multiple(unit, n * m * p, d * over * q));
    }
  return product;
}
function single(a: Exact): [string, Ratio] {
  if (a.size !== 1) throw new Inexact();
  return [...a][0];
}
function inverse(a: Exact): Exact {
  const [unit, [n, d]] = single(a);
  const [kind, value] = kindOf(unit);
  if (kind === "1") return multiple("1", d, n);
  if (kind === "root") return multiple(unit, d, n * value);
  if (kind === "e") return multiple(`e:${-value}`, d, n);
  throw new Inexact();
}
function squareRoot(a: Exact): Exact {
  if (!a.size) return a;
  const [unit, [n, d]] = single(a);
  if (unit !== "1" || n < 0) throw new Inexact();
  const [out, rest] = squareParts(n * d);
  return multiple(rest === 1 ? "1" : `root:${rest}`, out, d);
}
function size(a: Exact): number {
  let sum = 0;
  for (const [unit, [n, d]] of a) {
    const [kind, value] = kindOf(unit);
    const one =
      kind === "root"
        ? Math.sqrt(value)
        : kind === "e"
          ? Math.exp(value)
          : kind === "ln"
            ? Math.log(value)
            : kind === "pi"
              ? Math.PI
              : 1;
    sum += (n / d) * one;
  }
  return Math.abs(sum);
}
// S3: no power above 100 on the way to the key.
function small(a: Exact): Exact {
  if (size(a) > 100) throw new Inexact();
  return a;
}
function exactPower(a: Exact, exponent: Exact): Exact {
  const [unit, [p, q]] = single(exponent);
  if (unit !== "1" || q > 2 || (p < 0 && !a.size)) throw new Inexact();
  const root = q === 2 ? squareRoot(a) : a;
  const base = p < 0 ? inverse(root) : root;
  let result = multiple("1", 1);
  for (let i = 0; i < Math.abs(p); i++) result = times(result, base);
  return small(result);
}
function logOf(n: number): Exact {
  let sum = multiple("1", 0);
  for (let p = 2; n > 1; p++)
    for (; n % p === 0; n /= p) sum = plus(sum, multiple(`ln:${p}`, 1));
  return sum;
}
function exactLog(a: Exact): Exact {
  const [unit, [n, d]] = single(a);
  const [kind, value] = kindOf(unit);
  if (kind === "e" && n === d) return multiple("1", value);
  if (kind !== "1" || n < 0) throw new Inexact();
  return plus(logOf(n), times(multiple("1", -1), logOf(d)));
}
// sin of 0, π/6, π/4, π/3 and π/2; cos is the same list from the end.
const SINES: readonly Exact[] = [
  multiple("1", 0),
  multiple("1", 1, 2),
  multiple("root:2", 1, 2),
  multiple("root:3", 1, 2),
  multiple("1", 1),
];
function angleIndex(a: Exact): number {
  if (!a.size) return 0;
  const [unit, [n, d]] = single(a);
  const index = [6, 4, 3, 2].indexOf(d) + 1;
  if (unit !== "pi" || n !== 1 || !index) throw new Inexact();
  return index;
}
function exact(e: Expr): Exact {
  if (typeof e === "number") return multiple("1", e);
  if (e === "Pi") return multiple("pi", 1);
  if (e === "ExponentialE") return multiple("e:1", 1);
  if (typeof e === "string") throw new Inexact();
  const [op, ...args] = e;
  const values = args.map(exact);
  const [u, v] = values;
  const sin = () => SINES[angleIndex(u)],
    cos = () => SINES[4 - angleIndex(u)];
  switch (op) {
    case "Add":
      return values.reduce(plus);
    case "Negate":
      return times(multiple("1", -1), u);
    case "Multiply":
      return values.reduce(times);
    case "Divide":
      return times(u, inverse(v));
    case "Power":
      return exactPower(u, v);
    case "Sqrt":
      return squareRoot(u);
    case "Exp": {
      if (!u.size) return multiple("1", 1);
      const [unit, [n, d]] = single(u);
      if (unit !== "1" || d !== 1) throw new Inexact();
      return small(multiple(`e:${n}`, 1));
    }
    case "Abs": {
      const [unit, [n, d]] = single(u);
      return multiple(unit, Math.abs(n), d);
    }
    case "Ln":
      return exactLog(u);
    case "Sin":
      return sin();
    case "Cos":
      return cos();
    case "Tan":
      return times(sin(), inverse(cos()));
    case "Cot":
      return times(cos(), inverse(sin()));
    case "Sec":
      return inverse(cos());
    case "Csc":
      return inverse(sin());
    case "Arctan": {
      if (!u.size) return u;
      const [unit, [n, d]] = single(u);
      if (unit !== "1" || Math.abs(n) !== 1 || d !== 1) throw new Inexact();
      return multiple("pi", n, 4);
    }
    default:
      throw new Inexact();
  }
}
// The logarithms as one term: 3 ln 2 - ln 5 = ln(8/5), and 4 ln 2 stays.
function logTerm(logs: [number, Ratio][]): Expr {
  const over = logs.reduce((m, [, [, d]]) => (m * d) / gcd(m, d), 1);
  const powers = logs.map(([p, [n, d]]) => [p, (n * over) / d] as const);
  const common = powers.reduce((g, [, n]) => gcd(g, Math.abs(n)), 0);
  const product = (sign: 1 | -1) =>
    powers.reduce(
      (m, [p, n]) => (n * sign > 0 ? m * p ** ((n * sign) / common) : m),
      1,
    );
  const top = product(1),
    bottom = product(-1);
  return signed(
    top - bottom,
    scale(F("Ln", Q(Math.max(top, bottom), Math.min(top, bottom))))(
      ...reduced(common, over),
    ),
  );
}
// The number as a student writes it, with its positive terms first; undefined
// for 0, for more than three terms or one root, and for a number above 99.
function tidy(value: Exact): Expr | undefined {
  const entries = [...value].map(
    ([unit, ratio]) => [...kindOf(unit), ratio] as const,
  );
  const ofKind = (kind: string) => entries.filter((x) => x[0] === kind);
  const rational =
    (...unit: Expr[]) =>
    ([, , [n, d]]: (typeof entries)[number]): Expr =>
      signed(n, scale(...unit)(Math.abs(n), d));
  const logs = ofKind("ln").map(([, p, ratio]): [number, Ratio] => [p, ratio]);
  const terms = [
    ...ofKind("e")
      .sort((a, b) => b[1] - a[1])
      .map((x) =>
        rational(x[1] === 1 ? "ExponentialE" : F("Exp", x[1]))(x),
      ),
    ...ofKind("root").map((x) => rational(F("Sqrt", x[1]))(x)),
    ...ofKind("pi").map(rational("Pi")),
    ...(logs.length ? [logTerm(logs)] : []),
    ...ofKind("1").map(rational()),
  ];
  if (!terms.length || terms.length > 3 || ofKind("root").length > 1) return;
  const negative = (e: Expr) =>
    typeof e === "number" ? e < 0 : Array.isArray(e) && e[0] === "Negate";
  const key = A(
    ...terms.filter((e) => !negative(e)),
    ...terms.filter(negative),
  );
  const numbers = JSON.stringify(key).match(/\d+/g) ?? [];
  return numbers.every((n) => Number(n) < 100) ? key : undefined;
}
// The expression with a number in the place of x, and nothing worked out.
const putIn = (e: Expr, value: Expr): Expr =>
  Array.isArray(e)
    ? [e[0], ...e.slice(1).map((part) => putIn(part, value))]
    : e === "x"
      ? value
      : e;
const difference = (anti: Expr, [a, b]: Limits): Expr => [
  "Subtract",
  putIn(anti, b),
  putIn(anti, a),
];
/** F(b) − F(a) as an exact number, or undefined when it is not a natural key. */
function valueBetween(anti: Expr, [a, b]: Limits): Expr | undefined {
  try {
    const lower = times(multiple("1", -1), exact(putIn(anti, a)));
    return tidy(plus(exact(putIn(anti, b)), lower));
  } catch (error) {
    if (error instanceof Inexact) return undefined;
    throw error;
  }
}
// The limits are whole numbers, e, or π over a whole number.
const decimal = (limit: Expr): number =>
  typeof limit === "number"
    ? limit
    : limit === "ExponentialE"
      ? Math.E
      : Math.PI / Number(limit[2]);

type Step = { text: string; math: string };
// The last lines of a solution and the parts of the question that go with them.
// `lead` says how the antiderivative comes out.
function ending(
  source: Expr,
  anti: Expr,
  lead: string,
  limits?: Limits,
): Pick<Built, "answerKind" | "answers" | "limits" | "intervals"> & {
  last: Step[];
} {
  const question = integralTex(source, "x", limits);
  if (!limits)
    return {
      answerKind: "antiderivative",
      answers: [anti],
      last: [{ text: `${lead} Add C.`, math: `${question}=${latex(anti)}+C` }],
    };
  const key = valueBetween(anti, limits);
  if (key === undefined) throw Error(`${question} has no natural exact value.`);
  const [a, b] = limits;
  const at = (limit: Expr) => `F\\left(${latex(limit)}\\right)`;
  // With nothing left to work out, the numbers put in are the key already.
  const values = new Set([latex(difference(anti, limits)), latex(key)]);
  return {
    answerKind: "value",
    answers: [key],
    limits,
    intervals: [[decimal(a), decimal(b)]],
    last: [
      {
        text: lead,
        math: `${question}=\\left[${latex(anti)}\\right]_{${latex(a)}}^{${latex(b)}}`,
      },
      {
        text: "Put in the limits and work out F(b) − F(a).",
        math: [`${at(b)}-${at(a)}`, ...values].join("="),
      },
    ],
  };
}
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
  // Only for a definite integral.
  limits?: Limits;
}
const SEPARATELY = "Integrate each term separately.";
const WITH_INSIDE = "Use the table with the inside in the place of x.";
function antiderivativeBuilt(parts: Parts): Built {
  const { terms, hint, limits } = parts;
  const sum = integrandOf(terms);
  const source = parts.source ?? sum;
  const question = integralTex(source, "x", limits);
  const linear = terms.some((t) => t.inside);
  const several = terms.length > 1;
  const rules =
    several && !linear && !limits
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
    math: `${question}=${joined(terms.map((t) => dForm(t, limits)))}`,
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
  const { last, ...result } = ending(
    source,
    keyOf(terms),
    linear ? WITH_INSIDE : "The integral of d( ) is the function inside.",
    limits,
  );
  return {
    source: [source],
    intervals:
      parts.intervals ?? intervalsFor(terms.map((t) => t.entry.place)),
    guards: parts.guards,
    rule: parts.rule ?? rules,
    hint,
    steps: [...steps, ...last],
    uses: parts.uses,
    ...result,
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

// A substitution: `factor` dx = p/q d(u), where du/dx is `du`.
interface Swap {
  u: Expr;
  du: Expr;
  factor: Expr;
  p: number;
  q: number;
}
// The derivative of the inside stands in the integrand as it is.
const exactly = (swap: Swap): Swap => ({ ...swap, factor: swap.du, p: 1, q: 1 });
// xᵐ+b, or b-xᵐ.
function polynomialInside(m: number, b: number, down = false): Swap {
  const factor = P("x", m - 1);
  const top = P("x", m);
  return {
    u: down ? A(b, N(top)) : A(top, b),
    du: signed(down ? -1 : 1, M(m, factor)),
    factor,
    p: down ? -1 : 1,
    q: m,
  };
}
// x²+bx+c with its whole derivative 2x+b.
function quadraticInside(b: number, c = 0): Swap {
  const du = A(M(2, "x"), b);
  return { u: A(P("x", 2), term(power(1), b).f, c), du, factor: du, p: 1, q: 1 };
}
const FUNCTION_INSIDES = {
  sin: {
    u: F("Sin", "x"),
    du: F("Cos", "x"),
    factor: F("Cos", "x"),
    p: 1,
    q: 1,
    note: "cos x is the derivative of sin x",
  },
  cos: {
    u: F("Cos", "x"),
    du: N(F("Sin", "x")),
    factor: F("Sin", "x"),
    p: -1,
    q: 1,
    note: "−sin x is the derivative of cos x",
  },
  tan: {
    u: F("Tan", "x"),
    du: P(F("Sec", "x"), 2),
    factor: P(F("Sec", "x"), 2),
    p: 1,
    q: 1,
    note: "sec² x is the derivative of tan x",
  },
  ln: {
    u: F("Ln", "x"),
    du: Q(1, "x"),
    factor: Q(1, "x"),
    p: 1,
    q: 1,
    note: "1/x is the derivative of ln x",
  },
  root: {
    u: F("Sqrt", "x"),
    du: Q(1, M(2, F("Sqrt", "x"))),
    factor: Q(1, F("Sqrt", "x")),
    p: 2,
    q: 1,
    note: "1/(2√x) is the derivative of √x",
  },
  exp: {
    u: F("Exp", "x"),
    du: F("Exp", "x"),
    factor: F("Exp", "x"),
    p: 1,
    q: 1,
    note: "eˣ is its own derivative",
  },
} satisfies Record<string, Swap & { note: string }>;
const lookForPair = ({ note }: { note: string }): string =>
  `Look for a function and its derivative: ${note}.`;
// eˣ+b, b+sin x or b+cos x.
const moved = (swap: Swap, u: Expr): Swap => ({ ...swap, u });

// A product without products inside it.
const product = (...factors: Expr[]): Expr =>
  M(
    ...factors.flatMap((e) =>
      Array.isArray(e) && e[0] === "Multiply" ? (e.slice(1) as Expr[]) : [e],
    ),
  );
const perDx = (e: Expr): string => {
  const sum = Array.isArray(e) && e[0] === "Add";
  return `${sum ? `\\left(${latex(e)}\\right)` : latex(e)}\\,${DIFF}x`;
};
// p/q in front of a differential.
const beforeD = (p: number, q: number): string =>
  `${before(p, q)}${Math.abs(p) === q ? "" : "\\,"}`;
const isScaled = (e: Expr): boolean =>
  Array.isArray(e) &&
  (e[0] === "Divide" || (e[0] === "Multiply" && typeof e[1] === "number"));

interface Substitution {
  source: Expr;
  entry: Entry;
  swap: Swap;
  // The constant of the integrand that `swap.factor` does not hold.
  k?: number;
  // The inside is the bottom of a fraction.
  bottom?: boolean;
  rewrite?: Step;
  rule?: string;
  intervals?: Intervals;
  uses?: string[];
}
// A question that still needs its limits, when it has any.
interface Draft {
  anti: Expr;
  build(limits?: Limits): Built;
}
// When k·factor is du or -du, d( ) takes all of it: 2x dx = d(x²+b), not x dx = ½ d(x²+b).
function takeWhole(swap: Swap, k: number): { swap: Swap; k: number } {
  const { factor, p, q } = swap;
  if (Math.abs(k * p) !== q) return { swap, k };
  return {
    swap: { ...swap, factor: product(k, factor), p: Math.sign(k * p), q: 1 },
    k: 1,
  };
}
function substitution(parts: Substitution): Draft {
  const { source, entry, bottom, rewrite } = parts;
  const { swap, k } = takeWhole(parts.swap, parts.k ?? 1);
  const { u, du, factor, p, q } = swap;
  const front = reduced(Math.abs(k * p), q);
  const sign = Math.sign(k * p) * entry.sign;
  const anti = signed(sign, entry.anti(...front));
  const plain = entry.anti(1, 1);
  const same = p === q;
  // The top of the question holds k too; the top of a rewritten tan x or cot x does not.
  const upTo = (bottom && !rewrite ? k * p === q : same)
    ? ""
    : ", up to a constant";
  const hint = {
    text: bottom
      ? `Name the bottom u. The top is its derivative${upTo}.`
      : `Name the inside u. One factor is its derivative${upTo}.`,
    math: `u=${latex(u)},\\quad ${DIFF}u=${perDx(du)}${same ? "" : `,\\quad ${perDx(factor)}=${beforeD(p, q)}${DIFF}u`}`,
  };
  const build = (limits?: Limits): Built => {
    const constant =
      Math.abs(k * p) !== q
        ? " Constant factors go in front."
        : k * p < 0
          ? " The minus sign goes in front."
          : "";
    const steps: Step[] = [
      ...(rewrite ? [rewrite] : []),
      {
        text: `The ${bottom ? "top is the derivative of the bottom" : "integrand has the derivative of the inside"}${upTo}. Write this part with d( ).`,
        math: `${perDx(factor)}=${beforeD(p, q)}${dOf(u)}`,
      },
      {
        text: `Write the integral with d( ).${constant}${limits ? " The limits stay the same, because they are values of x." : ""}`,
        math: `${integralTex(source, "x", limits)}=${before(k * p, q)}${integralTex(entry.core, "x", limits, dOf(u))}`,
      },
    ];
    if (entry.raw !== undefined)
      steps.push({
        text: "Add one to the exponent, then divide by the new exponent.",
        math: `${latex(entry.raw)}=${latex(signed(entry.sign, plain))}`,
      });
    const multiply = Q(...front) !== 1 && isScaled(plain);
    if (multiply)
      steps.push({
        text: "Multiply the result from the table by the constant in front.",
        math: `${latex(signed(sign, M(Q(...front), plain)))}=${latex(anti)}`,
      });
    const { last, ...result } = ending(
      source,
      anti,
      multiply ? "This is the antiderivative." : WITH_INSIDE,
      limits,
    );
    return {
      source: [source],
      intervals: parts.intervals ?? intervalsFor(["any"]),
      rule: parts.rule,
      hint,
      steps: [...steps, ...last],
      uses: parts.uses,
      ...result,
    };
  };
  return { anti, build };
}

const halfTheTime = (c: Ctx): boolean => c.r() < 0.5;
// A constant that leaves a constant missing: not a multiple of m.
const notMultipleOf = (c: Ctx, m: number): number =>
  c.pick(SIZES.filter((n) => n % m !== 0));
// 1/uⁿ is written as u⁻ⁿ first.
function reciprocalPower(u: Expr, n: number): { entry: Entry; rewrite: Step } {
  const entry = power(-n, 1, u);
  return {
    entry,
    rewrite: {
      text: "Write the fraction as a power.",
      math: `${latex(Q(1, P(u, n)))}=${latex(entry.core)}`,
    },
  };
}
// √u or 1/√u is written as a power first; the new exponent is a fraction.
function rootPower(u: Expr, under: boolean): { entry: Entry; rewrite: Step } {
  const p = under ? -1 : 1;
  const entry = power(p, 2, u);
  const exponent = Q(p + 2, 2);
  return {
    entry: { ...entry, raw: Q(P(u, exponent), exponent) },
    rewrite: {
      text: "Write the root as a power.",
      math: `${latex(power(p, 2, u, "root").core)}=${latex(entry.core)}`,
    },
  };
}
// k·factor·√u, or the same factor over √u.
function rootSubstitution(
  swap: Swap,
  k: number,
  under: boolean,
  intervals?: Intervals,
): Draft {
  const root = F("Sqrt", swap.u);
  const top = product(k, swap.factor);
  return substitution({
    source: under ? Q(top, root) : product(top, root),
    ...rootPower(swap.u, under),
    swap,
    k,
    intervals,
  });
}
// ln|u|, or ln(u) when u is never negative.
const logarithm = (u: Expr, bars: boolean): Entry =>
  bars ? reciprocal(u) : { ...reciprocal(u), anti: scale(F("Ln", u)) };
const logSubstitution = (
  swap: Swap,
  k: number,
  bars: boolean,
  intervals?: Intervals,
): Draft =>
  substitution({
    source: Q(product(k, swap.factor), swap.u),
    entry: logarithm(swap.u, bars),
    swap,
    k,
    bottom: true,
    intervals,
  });
// Each part of the domain of 1/(xᵐ+b).
function besidePoles(m: number, b: number): Intervals | undefined {
  if (m === 3) {
    const pole = Math.cbrt(-b);
    return [
      [pole - 2, pole - 0.2],
      [pole + 0.2, pole + 2],
    ];
  }
  if (b > 0) return undefined;
  const pole = Math.sqrt(-b);
  return [
    [-pole - 2, -1.1 * pole],
    [-0.9 * pole, 0.9 * pole],
    [1.1 * pole, pole + 2],
  ];
}
// tan x = sin x/cos x and cot x = cos x/sin x.
function tangentBuilt(c: Ctx): Built {
  const k = coefficient(c);
  const [name, op, place, swap] = c.pick([
    ["tan", "Tan", "cos", FUNCTION_INSIDES.cos],
    ["cot", "Cot", "sin", FUNCTION_INSIDES.sin],
  ] as const);
  const whole = F(op, "x");
  const [top, bottom] = name === "tan" ? ["sin", "cos"] : ["cos", "sin"];
  return substitution({
    source: M(k, whole),
    entry: logarithm(swap.u, true),
    swap,
    k,
    bottom: true,
    rule: `Write ${name} x as ${top} x/${bottom} x. The top is then the derivative of the bottom${name === "tan" ? ", up to a constant" : ""}.`,
    rewrite: {
      text: `Write ${name} x as a fraction.`,
      math: `${latex(whole)}=${latex(Q(swap.factor, swap.u))}`,
    },
    intervals: intervalsFor([place]),
  }).build();
}

// x times a power of u = ax+b. An x is left over, so u gets its name here.
function extraXBuilt(
  { a, b, u }: Inside,
  form: { power: number } | "root" | "under",
  intervals?: Intervals,
): Built {
  const under = form === "under";
  const [p, q] =
    typeof form === "object" ? [form.power, 1] : [under ? -1 : 1, 2];
  const coreOf = (inside: Expr): Expr =>
    typeof form === "object" ? P(inside, p) : F("Sqrt", inside);
  const source = under ? Q("x", coreOf(u)) : M("x", coreOf(u));
  const solved = A("u", -b);
  const x = Q(solved, a);
  const inU = under ? Q(solved, coreOf("u")) : M(solved, coreOf("u"));
  const terms = [term(power(p + q, q, "u")), term(power(p, q, "u"), -b)];
  const sum = integrandOf(terms);
  const du = `${DIFF}u`;
  const front = before(1, a * a);
  const question = integralTex(source);
  const pieces = M(x, under ? Q(1, coreOf("u")) : coreOf("u"), Q(1, a));
  const { last, ...result } = ending(
    source,
    keyOf([
      term(power(p + q, q, u), 1, a * a),
      term(power(p, q, u), -b, a * a),
    ]),
    `Put ${latex(u)} back in the place of u.${a === 1 ? "" : " Multiply by the constant in front."}`,
  );
  return {
    source: [source],
    intervals: intervals ?? intervalsFor(["any"]),
    hint: {
      text: "Name the inside u. One x is left over, so solve for x.",
      math: `u=${latex(u)},\\quad x=${latex(x)},\\quad ${du}=${beforeD(a, 1)}${DIFF}x`,
    },
    steps: [
      {
        text: "Name the inside u. Write x and dx with u.",
        math: `u=${latex(u)},\\quad x=${latex(x)},\\quad ${DIFF}x=${beforeD(1, a)}${du}`,
      },
      {
        text: `Write every part of the integral with u.${a === 1 ? "" : " Constant factors go in front."}`,
        math: `${question}=${a === 1 ? "" : `\\int ${latex(pieces)}\\,${du}=`}${front}${integralTex(inU, "x", undefined, du)}`,
      },
      {
        text: under
          ? "Divide each term of the top by √u."
          : form === "root"
            ? "Write √u as a power of u, then expand."
            : "Expand the product.",
        math: `${latex(inU)}=${latex(sum)}`,
      },
      {
        text: "Integrate each term.",
        math: `${front}${integralTex(sum, "x", undefined, du)}=${latex(M(Q(1, a * a), keyOf(terms)))}+C`,
      },
      ...last,
    ],
    ...result,
  };
}

const pairsOf = (values: readonly Expr[]): Limits[] =>
  values.flatMap((a, i) => values.slice(i + 1).map((b): Limits => [a, b]));
const WHOLE_LIMITS = pairsOf([-2, -1, 0, 1, 2, 3, 4]);
const NEAR_LIMITS = pairsOf([-1, 0, 1, 2]);
const FROM_ZERO = pairsOf([0, 1, 2, 3, 4]);
const FROM_ONE = pairsOf([1, 2, 3, 4]);
const ONE_TO_E: Limits = [1, "ExponentialE"];
const ANGLES = pairsOf([0, ...[6, 4, 3, 2].map((n) => Q("Pi", n))]);
// Draws questions and limits until the key is a natural exact number.
function definite(c: Ctx, draw: () => [Draft, readonly Limits[]]): Built {
  for (let i = 0; i < 1000; i++) {
    const [{ anti, build }, choices] = draw();
    const limits = c.pick(choices);
    if (valueBetween(anti, limits) !== undefined) return build(limits);
  }
  throw Error("No limits give a natural exact value.");
}
const THEN_LIMITS = "Then work out F(b) − F(a).";
// A table antiderivative between two numbers; `rewrite` is the move before it.
const tableDraft = (
  terms: Term[],
  rewrite?: { source: Expr; rule: string; text: string },
): Draft => ({
  anti: keyOf(terms),
  build: (limits) => {
    const sum = integrandOf(terms);
    const [a, b] = (limits ?? []).map(latex);
    const parts = rewrite
      ? `${latex(rewrite.source)}=${latex(sum)}`
      : `F(x)=${integralTex(sum)}`;
    return antiderivativeBuilt({
      source: rewrite?.source,
      terms,
      limits,
      rule: rewrite && `${rewrite.rule} ${THEN_LIMITS}`,
      rewriteText: rewrite?.text,
      hint: {
        text: rewrite
          ? "Write the integrand as this sum. Put in the limits at the end."
          : "Find F first. Put in the limits at the end.",
        math: `${parts},\\quad a=${a},\\quad b=${b}`,
      },
    });
  },
});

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
  "int.sub": [
    {
      key: "int.sub.basic.power",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const m = c.pick([2, 3, 0]);
        // x²+bx for m = 0; an odd b leaves no common factor in 2x+b.
        const swap = m
          ? exactly(polynomialInside(m, plusMinus(c)))
          : quadraticInside(either(c) * c.pick([1, 3, 5, 7, 9]));
        const n = whole(c, 2, 6);
        return substitution({
          source: product(swap.du, P(swap.u, n)),
          entry: power(n, 1, swap.u),
          swap,
        }).build();
      },
    },
    {
      key: "int.sub.basic.function",
      role: "basic",
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        const b = halfTheTime(c) ? 0 : plusMinus(c);
        const swap = exactly(polynomialInside(c.pick([2, 3]), b));
        const entry =
          skill === "int.exp"
            ? exponential(swap.u)
            : trig(c.pick(["sin", "cos"] as const), swap.u);
        return substitution({
          source: product(swap.du, entry.core),
          entry,
          swap,
          uses: [skill],
        }).build();
      },
    },
    {
      key: "int.sub.mix.power",
      role: "mix",
      requires: ["int.power"],
      build: (c) => {
        const m = c.pick([2, 3]),
          n = whole(c, 2, 6),
          k = notMultipleOf(c, m);
        const swap = polynomialInside(m, plusMinus(c));
        return substitution({
          source: product(k, swap.factor, P(swap.u, n)),
          entry: power(n, 1, swap.u),
          swap,
          k,
        }).build();
      },
    },
    {
      key: "int.sub.mix.root",
      role: "mix",
      requires: ["int.power"],
      build: (c) => {
        const [m, down] = c.pick([
          [2, false],
          [2, true],
          [3, false],
        ] as const);
        const b = coefficient(c),
          k = notMultipleOf(c, m);
        const edge = b ** (1 / m);
        const left: [number, number] = [-0.9 * edge, -0.1 * edge];
        const intervals: Intervals | undefined = down
          ? [left, [0.1 * edge, 0.9 * edge]]
          : m === 3
            ? [left, [0.2, 2.5]]
            : undefined;
        const swap = polynomialInside(m, b, down);
        return rootSubstitution(swap, k, halfTheTime(c), intervals).build();
      },
    },
    {
      key: "int.sub.mix.reciprocal_power",
      role: "mix",
      requires: ["int.power"],
      build: (c) => {
        const n = whole(c, 2, 4),
          k = notMultipleOf(c, 2);
        const swap = polynomialInside(2, coefficient(c));
        return substitution({
          source: Q(product(k, swap.factor), P(swap.u, n)),
          ...reciprocalPower(swap.u, n),
          swap,
          k,
        }).build();
      },
    },
    {
      key: "int.sub.mix.function",
      role: "mix",
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        const m = c.pick([2, 3]),
          k = notMultipleOf(c, m);
        const swap = polynomialInside(m, 0, skill === "int.exp" && halfTheTime(c));
        const entry =
          skill === "int.exp"
            ? exponential(swap.u)
            : trig(c.pick(["sin", "cos"] as const), swap.u);
        return substitution({
          source: product(k, swap.factor, entry.core),
          entry,
          swap,
          k,
          uses: [skill],
        }).build();
      },
    },
  ],
  "int.sub-fn": [
    {
      key: "int.sub-fn.basic.trig_power",
      role: "basic",
      requires: ["int.power", "int.trig"],
      build: (c) => {
        const swap = FUNCTION_INSIDES[c.pick(["sin", "cos"] as const)];
        const k = coefficient(c),
          n = whole(c, 2, 6);
        return substitution({
          source: product(k, swap.factor, P(swap.u, n)),
          entry: power(n, 1, swap.u),
          swap,
          k,
          rule: lookForPair(swap),
        }).build();
      },
    },
    {
      key: "int.sub-fn.basic.log_power",
      role: "basic",
      requires: ["int.power", "int.log"],
      build: (c) => {
        const swap = FUNCTION_INSIDES.ln;
        const k = coefficient(c),
          n = whole(c, 1, 6);
        return substitution({
          source: Q(M(k, P(swap.u, n)), "x"),
          entry: power(n, 1, swap.u),
          swap,
          k,
          rule: lookForPair(swap),
          intervals: intervalsFor(["positive"]),
        }).build();
      },
    },
    {
      key: "int.sub-fn.basic.exponential_power",
      role: "basic",
      requires: ["int.power", "int.exp"],
      build: (c) => {
        const { exp } = FUNCTION_INSIDES;
        const swap = moved(exp, A(exp.u, plusMinus(c)));
        const n = whole(c, 2, 6);
        return substitution({
          source: product(swap.factor, P(swap.u, n)),
          entry: power(n, 1, swap.u),
          swap,
          rule: lookForPair(exp),
        }).build();
      },
    },
    {
      key: "int.sub-fn.mix.exponential_of_trig",
      role: "mix",
      requires: ["int.exp", "int.trig"],
      build: (c) => {
        const inside = c.pick(["sin", "cos", "tan"] as const);
        const swap = FUNCTION_INSIDES[inside];
        const k = coefficient(c),
          entry = exponential(swap.u);
        return substitution({
          source: product(k, swap.factor, entry.core),
          entry,
          swap,
          k,
          rule: lookForPair(swap),
          intervals: intervalsFor([inside === "tan" ? "cos" : "any"]),
        }).build();
      },
    },
    {
      key: "int.sub-fn.mix.root_inside",
      role: "mix",
      pools: FUNCTION_POOL,
      build: (c) => {
        const skill = c.pool("h");
        const swap = FUNCTION_INSIDES.root;
        const k = coefficient(c);
        const entry =
          skill === "int.exp"
            ? exponential(swap.u)
            : trig(c.pick(["sin", "cos"] as const), swap.u);
        return substitution({
          source: Q(M(k, entry.core), swap.u),
          entry,
          swap,
          k,
          rule: lookForPair(swap),
          intervals: intervalsFor(["positive"]),
          uses: [skill],
        }).build();
      },
    },
    {
      key: "int.sub-fn.mix.trig_of_exponential",
      role: "mix",
      requires: ["int.exp", "int.trig"],
      build: (c) => {
        const { exp } = FUNCTION_INSIDES;
        const k = coefficient(c);
        const swap = moved(exp, A(exp.u, halfTheTime(c) ? 0 : plusMinus(c)));
        const entry = trig(c.pick(["sin", "cos"] as const), swap.u);
        return substitution({
          source: product(k, swap.factor, entry.core),
          entry,
          swap,
          k,
          rule: lookForPair(exp),
        }).build();
      },
    },
    {
      key: "int.sub-fn.mix.trig_of_log",
      role: "mix",
      requires: ["int.log", "int.trig"],
      build: (c) => {
        const swap = FUNCTION_INSIDES.ln;
        const k = coefficient(c),
          entry = trig(c.pick(["sin", "cos"] as const), swap.u);
        return substitution({
          source: Q(M(k, entry.core), "x"),
          entry,
          swap,
          k,
          rule: lookForPair(swap),
          intervals: intervalsFor(["positive"]),
        }).build();
      },
    },
    {
      key: "int.sub-fn.mix.log_reciprocal",
      role: "mix",
      requires: ["int.power", "int.log"],
      build: (c) => {
        const swap = FUNCTION_INSIDES.ln;
        const k = coefficient(c),
          n = whole(c, 2, 4);
        return substitution({
          source: Q(k, M("x", P(swap.u, n))),
          ...reciprocalPower(swap.u, n),
          swap,
          k,
          rule: lookForPair(swap),
          // ln x is 0 at 1.
          intervals: [
            [0.2, 0.9],
            [1.2, 3],
          ],
        }).build();
      },
    },
  ],
  "int.sub-log": [
    {
      key: "int.sub-log.basic.exact",
      role: "basic",
      requires: ["int.log"],
      build: (c) => {
        const m = c.pick([2, 3, 0]);
        if (m) {
          const b = plusMinus(c);
          return logSubstitution(
            exactly(polynomialInside(m, b)),
            1,
            m === 3 || b < 0,
            besidePoles(m, b),
          ).build();
        }
        // x²+bx+c without a zero, so it is always positive.
        const b = c.pick([1, 3, 5]);
        const last = whole(c, Math.ceil((b * b) / 4), 9);
        return logSubstitution(
          quadraticInside(either(c) * b, last),
          1,
          false,
        ).build();
      },
    },
    {
      key: "int.sub-log.basic.tangent",
      role: "basic",
      requires: ["int.log", "int.trig"],
      build: tangentBuilt,
    },
    {
      key: "int.sub-log.mix.missing_constant",
      role: "mix",
      requires: ["int.log"],
      build: (c) => {
        const m = c.pick([2, 3]),
          b = plusMinus(c);
        return logSubstitution(
          polynomialInside(m, b),
          notMultipleOf(c, m),
          m === 3 || b < 0,
          besidePoles(m, b),
        ).build();
      },
    },
    {
      key: "int.sub-log.mix.exponential",
      role: "mix",
      requires: ["int.log", "int.exp"],
      build: (c) => {
        const { exp } = FUNCTION_INSIDES;
        const b = plusMinus(c),
          pole = Math.log(Math.abs(b));
        return logSubstitution(
          moved(exp, A(exp.u, b)),
          coefficient(c),
          b < 0,
          b < 0
            ? [
                [pole - 2, pole - 0.2],
                [pole + 0.2, pole + 2],
              ]
            : undefined,
        ).build();
      },
    },
    {
      key: "int.sub-log.mix.trig",
      role: "mix",
      requires: ["int.log", "int.trig"],
      build: (c) => {
        const swap = FUNCTION_INSIDES[c.pick(["sin", "cos"] as const)];
        // From 2 on, the bottom is always positive.
        return logSubstitution(
          moved(swap, A(whole(c, 2, 9), swap.u)),
          coefficient(c),
          false,
        ).build();
      },
    },
  ],
  "int.sub-back": [
    {
      key: "int.sub-back.basic.power",
      role: "basic",
      requires: ["int.power"],
      build: (c) =>
        extraXBuilt(linear(1, plusMinus(c)), { power: whole(c, 2, 6) }),
    },
    {
      key: "int.sub-back.basic.root",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const inside = linear(1, plusMinus(c));
        return extraXBuilt(inside, "root", besideZero(inside, true));
      },
    },
    {
      key: "int.sub-back.mix.linear_power",
      role: "mix",
      requires: ["int.power", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 3);
        return extraXBuilt(linear(a, either(c) * offset(c, a)), {
          power: whole(c, 2, 6),
        });
      },
    },
    {
      key: "int.sub-back.mix.linear_root",
      role: "mix",
      requires: ["int.power", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 4);
        const inside = linear(a, either(c) * offset(c, a));
        return extraXBuilt(inside, "root", besideZero(inside, true));
      },
    },
    {
      key: "int.sub-back.mix.under_root",
      role: "mix",
      requires: ["int.power", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 4);
        const inside = linear(a, either(c) * offset(c, a));
        return extraXBuilt(inside, "under", besideZero(inside, true));
      },
    },
  ],
  "int.def": [
    {
      key: "int.def.basic.polynomial",
      role: "basic",
      requires: ["int.power"],
      build: (c) =>
        definite(c, () => [
          tableDraft([
            term(power(whole(c, 2, 5)), coefficient(c)),
            term(power(0), plusMinus(c)),
          ]),
          WHOLE_LIMITS,
        ]),
    },
    {
      key: "int.def.basic.exponential",
      role: "basic",
      requires: ["int.exp"],
      build: (c) =>
        definite(c, () => [
          tableDraft([term(exponential(), coefficient(c))]),
          WHOLE_LIMITS,
        ]),
    },
    {
      key: "int.def.basic.log",
      role: "basic",
      requires: ["int.log"],
      build: (c) =>
        definite(c, () => [
          tableDraft([term(reciprocal(), coefficient(c))]),
          c.pick([[ONE_TO_E], FROM_ONE, pairsOf([-4, -3, -2, -1])]),
        ]),
    },
    {
      key: "int.def.basic.trig",
      role: "basic",
      requires: ["int.trig"],
      build: (c) => {
        const pairs = ["sin", "cos", "sec2", "csc2", "sectan", "csccot"] as const;
        const pair = c.pick(pairs);
        return definite(c, () => [
          tableDraft([term(trig(pair), coefficient(c))]),
          ANGLES,
        ]);
      },
    },
    {
      key: "int.def.mix.trig_and_constant",
      role: "mix",
      requires: ["int.power", "int.trig"],
      build: (c) => {
        const pair = c.pick(["sin", "cos", "sec2"] as const);
        return definite(c, () => [
          tableDraft([
            term(trig(pair), coefficient(c)),
            term(power(0), plusMinus(c)),
          ]),
          ANGLES,
        ]);
      },
    },
    {
      key: "int.def.mix.divide",
      role: "mix",
      requires: ["int.power", "int.log", "int.sum"],
      build: (c) =>
        definite(c, () => {
          const a = coefficient(c),
            b = plusMinus(c);
          return [
            tableDraft([term(power(1), a), term(reciprocal(), b)], {
              ...DIVIDE,
              source: Q(A(M(a, P("x", 2)), b), "x"),
            }),
            halfTheTime(c) ? [ONE_TO_E] : FROM_ONE,
          ];
        }),
    },
    {
      key: "int.def.mix.root",
      role: "mix",
      requires: ["int.power", "int.sum"],
      build: (c) => {
        const divide = halfTheTime(c);
        return definite(c, () => {
          const a = coefficient(c),
            b = plusMinus(c);
          const top = A(M(a, "x"), b),
            root = F("Sqrt", "x");
          return divide
            ? [
                tableDraft([term(power(1, 2), a), term(power(-1, 2), b)], {
                  ...DIVIDE,
                  source: Q(top, root),
                }),
                pairsOf([1, 4, 9]),
              ]
            : [
                tableDraft([term(power(3, 2), a), term(power(1, 2), b)], {
                  ...EXPAND,
                  source: M(root, top),
                }),
                pairsOf([0, 1, 4]),
              ];
        });
      },
    },
    {
      key: "int.def.mix.arctan",
      role: "mix",
      requires: ["int.power", "int.arc"],
      build: (c) =>
        definite(c, () => [
          tableDraft([
            term(arctangent(), coefficient(c)),
            term(power(whole(c, 1, 3)), plusMinus(c)),
          ]),
          pairsOf([-1, 0, 1]),
        ]),
    },
  ],
  "int.def-sub": [
    {
      key: "int.def-sub.basic.power",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const m = c.pick([2, 3]);
        return definite(c, () => {
          const swap = polynomialInside(m, either(c) * whole(c, 1, 3));
          const k = coefficient(c),
            n = whole(c, 2, 5);
          return [
            substitution({
              source: product(k, swap.factor, P(swap.u, n)),
              entry: power(n, 1, swap.u),
              swap,
              k,
            }),
            NEAR_LIMITS,
          ];
        });
      },
    },
    {
      key: "int.def-sub.basic.exponential",
      role: "basic",
      requires: ["int.exp"],
      build: (c) => {
        const swap = polynomialInside(c.pick([2, 3]), 0, halfTheTime(c));
        const entry = exponential(swap.u);
        return definite(c, () => {
          const k = coefficient(c);
          return [
            substitution({
              source: product(k, swap.factor, entry.core),
              entry,
              swap,
              k,
            }),
            NEAR_LIMITS,
          ];
        });
      },
    },
    {
      key: "int.def-sub.mix.trig_power",
      role: "mix",
      requires: ["int.power", "int.trig", "int.sub-fn"],
      build: (c) => {
        const swap = FUNCTION_INSIDES[c.pick(["sin", "cos"] as const)];
        return definite(c, () => {
          const k = coefficient(c),
            n = whole(c, 2, 5);
          return [
            substitution({
              source: product(k, swap.factor, P(swap.u, n)),
              entry: power(n, 1, swap.u),
              swap,
              k,
            }),
            ANGLES,
          ];
        });
      },
    },
    {
      key: "int.def-sub.mix.root",
      role: "mix",
      requires: ["int.power"],
      build: (c) => {
        const [m, down] = c.pick([
          [2, false],
          [2, true],
          [3, false],
        ] as const);
        // Under a fraction, b-x² would be 0 at the limit x = √b.
        const under = !down && halfTheTime(c);
        return definite(c, () => {
          const edge = whole(c, 1, 3);
          const swap = polynomialInside(
            m,
            down ? edge * edge : coefficient(c),
            down,
          );
          return [
            rootSubstitution(swap, coefficient(c), under),
            down ? FROM_ZERO.filter(([, b]) => Number(b) <= edge) : FROM_ZERO,
          ];
        });
      },
    },
    {
      key: "int.def-sub.mix.log",
      role: "mix",
      requires: ["int.log", "int.sub-log"],
      build: (c) => {
        const m = c.pick([2, 3]);
        return definite(c, () => [
          logSubstitution(
            polynomialInside(m, coefficient(c)),
            coefficient(c),
            false,
          ),
          FROM_ZERO,
        ]);
      },
    },
    {
      key: "int.def-sub.mix.log_power",
      role: "mix",
      requires: ["int.power", "int.log", "int.sub-fn"],
      build: (c) => {
        const swap = FUNCTION_INSIDES.ln;
        const k = coefficient(c),
          n = whole(c, 1, 6);
        return substitution({
          source: Q(M(k, P(swap.u, n)), "x"),
          entry: power(n, 1, swap.u),
          swap,
          k,
          intervals: intervalsFor(["positive"]),
        }).build(ONE_TO_E);
      },
    },
  ],
};
