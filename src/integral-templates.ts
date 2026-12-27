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
import { skillById } from "./catalog";

const dOf = (e: Expr): string => `${DIFF}\\left(${latex(e)}\\right)`;
type Limits = [Expr, Expr];
// A limit of an integral or a bracket: small print, so a fraction stays on one line.
const boundTex = (e: Expr): string =>
  latex(e)
    .replace(/\\frac\{(.+?)\}\{(.+?)\}/, "$1/$2")
    .replace("Infinity", "\\infty");
const rangeTex = ([a, b]: readonly [Expr, Expr]): string =>
  `_{${boundTex(a)}}^{${boundTex(b)}}`;
// [F(x)] between two limits.
const bracketTex = (anti: Expr, limits: Limits): string =>
  `\\left[${latex(anti)}\\right]${rangeTex(limits)}`;
/** An integral with its differential; `limits` can hold "Infinity". */
export function integralTex(
  integrand: Expr,
  variable: Domain["variable"] = "x",
  limits?: readonly [Expr, Expr],
  differential = `${DIFF}${latex(variable)}`,
): string {
  const range = limits ? rangeTex(limits) : "";
  const grouped =
    Array.isArray(integrand) &&
    ["Add", "Subtract", "Negate"].includes(integrand[0]);
  const body = grouped ? `\\left(${latex(integrand)}\\right)` : latex(integrand);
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
// The same with a sign, and in lowest terms; d is positive.
const piece = (n: number, d: number, ...factors: Expr[]): Expr =>
  signed(n, scale(...factors)(...reduced(Math.abs(n), d)));
// -e, without a double minus sign.
function opposite(e: Expr): Expr {
  if (Array.isArray(e) && e[0] === "Negate") return e[1];
  if (Array.isArray(e) && e[0] === "Add")
    return A(...(e.slice(1) as Expr[]).map(opposite));
  return N(e);
}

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
  const bottom = form === "fraction" ? P(u, ratio(-p, q)) : F("Sqrt", u);
  const reciprocal = form !== "power" && p < 0;
  const core = reciprocal
    ? Q(1, bottom)
    : form === "root"
      ? bottom
      : P(u, ratio(p, q));
  const m = p + q;
  // The exponent 1/2 is written with a root sign, as in the question.
  const result =
    Math.abs(m) === 1 && q === 2 ? F("Sqrt", u) : P(u, ratio(Math.abs(m), q));
  return {
    core,
    times: reciprocal ? under(bottom) : scale(core),
    sign: m < 0 ? -1 : 1,
    anti: (n, d) =>
      (m < 0 ? under(result) : scale(result))(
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
// Only of a whole number or a fraction whose root is rational, as 8 or -1.
function cubeRoot(a: Exact): Exact {
  if (!a.size) return a;
  const [unit, [n, d]] = single(a);
  const top = Math.round(Math.cbrt(n)),
    bottom = Math.round(Math.cbrt(d));
  if (unit !== "1" || top ** 3 !== n || bottom ** 3 !== d) throw new Inexact();
  return multiple("1", top, bottom);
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
  if (unit !== "1" || q > 3 || (p < 0 && !a.size)) throw new Inexact();
  const root = q === 2 ? squareRoot(a) : q === 3 ? cubeRoot(a) : a;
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
// The logarithms as one term: 3 ln 2 - ln 5 = ln(8/5), and 4 ln 2 stays. With a
// `factor` that divides them all, it stands in front: 4 ln 4, not 8 ln 2.
function logTerm(logs: [number, Ratio][], factor?: Ratio): Expr {
  const over = logs.reduce((m, [, [, d]]) => (m * d) / gcd(m, d), 1);
  const common = logs.reduce(
    (g, [, [n, d]]) => gcd(g, Math.abs((n * over) / d)),
    0,
  );
  const divides = ([top, bottom]: Ratio) =>
    logs.every(([, [n, d]]) => (n * bottom) % (d * top) === 0);
  const [front, below] = factor && divides(factor) ? factor : [common, over];
  const product = (sign: 1 | -1) =>
    logs.reduce((m, [p, [n, d]]) => {
      const power = (sign * n * below) / (d * front);
      return power > 0 ? m * p ** power : m;
    }, 1);
  const top = product(1),
    bottom = product(-1);
  return signed(
    front * (top - bottom),
    scale(F("Ln", Q(Math.max(top, bottom), Math.min(top, bottom))))(
      ...reduced(Math.abs(front), below),
    ),
  );
}
// The number as a student writes it, with its positive terms first; undefined
// for 0, for more than three terms or one root, for a number above 99, and for
// an e to a power beyond ±4. With `overE`, 6e⁻¹ is written 6/e.
function tidy(
  value: Exact,
  logFactor?: Ratio,
  overE = false,
): Expr | undefined {
  const entries = [...value].map(
    ([unit, ratio]) => [...kindOf(unit), ratio] as const,
  );
  const ofKind = (kind: string) => entries.filter((x) => x[0] === kind);
  const rational =
    (...unit: Expr[]) =>
    ([, , [n, d]]: (typeof entries)[number]): Expr =>
      signed(n, scale(...unit)(Math.abs(n), d));
  const logs = ofKind("ln").map(([, p, ratio]): [number, Ratio] => [p, ratio]);
  const powerOfE = (n: number): Expr => (n === 1 ? "ExponentialE" : F("Exp", n));
  const terms = [
    ...ofKind("e")
      .sort((a, b) => b[1] - a[1])
      .map((x) => {
        const [, power, [n, d]] = x;
        return overE && power < 0
          ? signed(n, under(powerOfE(-power))(Math.abs(n), d))
          : rational(powerOfE(power))(x);
      }),
    ...ofKind("root").map((x) => rational(F("Sqrt", x[1]))(x)),
    ...ofKind("pi").map(rational("Pi")),
    ...(logs.length ? [logTerm(logs, logFactor)] : []),
    ...ofKind("1").map(rational()),
  ];
  if (!terms.length || terms.length > 3 || ofKind("root").length > 1) return;
  if (ofKind("e").some(([, power]) => Math.abs(power) > 4)) return;
  const negative = (e: Expr) =>
    typeof e === "number" ? e < 0 : Array.isArray(e) && e[0] === "Negate";
  const key = A(
    ...terms.filter((e) => !negative(e)),
    ...terms.filter(negative),
  );
  const numbers = JSON.stringify(key).match(/\d+/g) ?? [];
  return numbers.every((n) => Number(n) < 100) ? key : undefined;
}
// The expression with a number in the place of the variable, and nothing worked out.
type Name = "x" | "u";
const putIn = (e: Expr, value: Expr, name: Name = "x"): Expr =>
  Array.isArray(e)
    ? [e[0], ...e.slice(1).map((part) => putIn(part, value, name))]
    : e === name
      ? value
      : e;
// The same as a formula: 2·1·e^{1} with dots, and e^{-(1)^{3}} with parentheses.
// No command that latex() writes for these functions holds an x or a u.
function putInTex(e: Expr, value: Expr, name: Name): string {
  const number = latex(value);
  return latex(e).replace(
    new RegExp(`(.?)${name}(\\^?)`, "g"),
    (_match: string, before: string, power: string) => {
      const grouped = number.startsWith("-")
        ? power || (before && !"{(|".includes(before))
        : power &&
          (Array.isArray(value) ||
            (before === "-" && typeof value === "number"));
      const dot = /\d/.test(before) && value !== "ExponentialE" ? "\\cdot " : "";
      return `${before}${dot}${grouped ? `\\left(${number}\\right)` : number}${power}`;
    },
  );
}
// What stands in front of the logarithm of F at this limit, when F has only one.
function logFactorAt(anti: Expr, limit: Expr, name: Name): Ratio | undefined {
  if (JSON.stringify(anti).split('"Ln"').length !== 2) return undefined;
  const logAs = (e: Expr, value: number): Expr =>
    !Array.isArray(e)
      ? e
      : e[0] === "Ln"
        ? value
        : [e[0], ...(e.slice(1) as Expr[]).map((part) => logAs(part, value))];
  const at = (value: number) => exact(putIn(logAs(anti, value), limit, name));
  const factor = plus(at(1), times(multiple("1", -1), at(0)));
  return factor.size === 1 ? factor.get("1") : undefined;
}
/** F(b), F(a) and F(b) − F(a) as exact numbers, or undefined when one is not natural. */
function valuesBetween(
  anti: Expr,
  [a, b]: Limits,
  name: Name = "x",
): { upper: Expr; lower: Expr; key: Expr } | undefined {
  try {
    const written = (value: Exact, factor?: Ratio): Expr | undefined =>
      tidy(value, factor) ?? tidy(value);
    const at = (limit: Expr) => {
      const value = exact(putIn(anti, limit, name)),
        factor = logFactorAt(anti, limit, name);
      return { value, factor, shown: value.size ? written(value, factor) : 0 };
    };
    const top = at(b),
      bottom = at(a);
    // ln 1 = 0 leaves no logarithm, so the number in front of it does not count.
    const factors = [top, bottom]
      .filter(({ value }) => [...value.keys()].some((unit) => kindOf(unit)[0] === "ln"))
      .map(({ factor }) => factor);
    const sameFactor =
      new Set(factors.map((factor) => JSON.stringify(factor))).size === 1;
    const key = written(
      plus(top.value, times(multiple("1", -1), bottom.value)),
      sameFactor ? factors[0] : undefined,
    );
    if (
      key === undefined ||
      top.shown === undefined ||
      bottom.shown === undefined
    )
      return undefined;
    return { upper: top.shown, lower: bottom.shown, key };
  } catch (error) {
    if (error instanceof Inexact) return undefined;
    throw error;
  }
}
// A sum of logarithms between two limits, joined one rule at a time.
interface LogValues {
  upper: Expr;
  lower: Expr;
  key: Expr;
  // F(b) and F(a) with every logarithm, also ln 1.
  put: { upper: string; lower: string };
  // The lines between F(b) − F(a) and the key, and the rules that they use.
  joins: string[];
  law: string;
}
const sumPositiveFirst = (parts: Expr[]): Expr => {
  const negative = (e: Expr) => Array.isArray(e) && e[0] === "Negate";
  return A(...parts.filter((e) => !negative(e)), ...parts.filter(negative));
};
// c·ln of the product of `tops` over the product of `bottoms`, before and after
// it is worked out; undefined for ln 1 and for a number above 99.
function joinLogs(c: number, tops: number[], bottoms: number[]) {
  const [top, bottom] = [tops, bottoms].map((list) =>
    list.reduce((m, n) => m * n, 1),
  );
  if (top === bottom || Math.max(top, bottom) > 99) return undefined;
  const [n, d] = reduced(top, bottom);
  // -ln 8, not ln(1/8); but ln(3/8), not -ln(8/3).
  const write = (up: Expr, down: Expr): Expr =>
    n === 1 ? N(M(c, F("Ln", Q(down, up)))) : M(c, F("Ln", Q(up, down)));
  return {
    raw: write(M(...tops), M(...bottoms)),
    key: write(n, d),
    product: tops.length > 1 || bottoms.length > 1,
    quotient: tops.length > 0 && bottoms.length > 0,
  };
}
/** F(b) − F(a) for F = Σ k·ln|x+h|; every k is a whole number, and x+h is never 0. */
function logsBetween(terms: Term[], [a, b]: Limits): LogValues | undefined {
  const at = (limit: Expr) =>
    terms.map(({ k, inside }): [number, number] => [
      k,
      Math.abs(Number(limit) + (inside?.b ?? 0)),
    ]);
  const written = (logs: [number, number][]): Expr =>
    A(...logs.map(([k, n]) => piece(k, 1, F("Ln", n))));
  const worked = (logs: [number, number][]): Expr =>
    written(logs.filter(([, n]) => n !== 1));
  const top = at(b),
    bottom = at(a);
  // The number in front of each logarithm of the difference.
  const fronts = new Map<number, number>();
  for (const [k, n] of [
    ...top,
    ...bottom.map(([k, n]): [number, number] => [-k, n]),
  ])
    if (n !== 1) fronts.set(n, (fronts.get(n) ?? 0) + k);
  const logs = [...fronts].filter(([, k]) => k !== 0);
  if (!logs.length) return undefined;
  const join = (list: [number, number][], front: number) => {
    const powers = (sign: 1 | -1) =>
      list
        .filter(([, k]) => k * sign > 0)
        .map(([n, k]) => n ** (Math.abs(k) / front));
    return joinLogs(front, powers(1), powers(-1));
  };
  const sizes = [...new Set(logs.map(([, k]) => Math.abs(k)))];
  const groups = sizes.flatMap(
    (size) => join(logs.filter(([, k]) => Math.abs(k) === size), size) ?? [],
  );
  const separate =
    groups.length === sizes.length && groups.length <= 2
      ? sumPositiveFirst(groups.map(({ key }) => key))
      : undefined;
  const front = sizes.reduce((g, size) => gcd(g, size));
  const together = sizes.length > 1 ? join(logs, front) : undefined;
  const asPowers =
    together !== undefined &&
    (separate === undefined ||
      latex(together.key).length <= latex(separate).length);
  const key = asPowers ? together.key : separate;
  if (key === undefined) return undefined;
  const used = asPowers ? [together] : groups;
  const rules = [
    ...(asPowers ? ["n ln a = ln(aⁿ)"] : []),
    ...(used.some(({ product }) => product) ? ["ln a + ln b = ln(ab)"] : []),
    ...(used.some(({ quotient }) => quotient) ? ["ln a − ln b = ln(a/b)"] : []),
  ];
  return {
    upper: worked(top),
    lower: worked(bottom),
    key,
    put: { upper: latex(written(top)), lower: latex(written(bottom)) },
    joins: [
      ...(asPowers
        ? [
            latex(
              sumPositiveFirst(
                logs.map(([n, k]) =>
                  piece(
                    Math.sign(k) * front,
                    1,
                    F("Ln", P(n, Math.abs(k) / front)),
                  ),
                ),
              ),
            ),
          ]
        : []),
      latex(sumPositiveFirst(used.map(({ raw }) => raw))),
    ],
    law: rules.length ? ` Use ${rules.join(", then ")}.` : "",
  };
}
// The limits are whole numbers, e, or π over a whole number.
const decimal = (limit: Expr): number =>
  typeof limit === "number"
    ? limit
    : limit === "ExponentialE"
      ? Math.E
      : Math.PI / Number(limit[2]);

type Step = { text: string; math: string };
const INSIDE_D = "The integral of d( ) is the function inside.";
const ANTIDERIVATIVE = "This is the antiderivative.";
const WITH_LIMITS = "Write the antiderivative with its limits.";
const SAME_AGAIN = "Use the same antiderivative.";
// The sentence over a bracket with limits.
const overBracket = (lead: string): string =>
  lead === ANTIDERIVATIVE ? WITH_LIMITS : lead;
const callF = (lead: string, name: Name = "x"): string =>
  `${lead} Call ${[INSIDE_D, WITH_LIMITS, SAME_AGAIN].includes(lead) ? "it" : "the result"} F(${name}).`;
// A formula in a sentence: 3x − 1.
const inWords = (e: Expr): string =>
  latex(e).replace(/[+-]/g, (sign) => (sign === "+" ? " + " : " − "));
const numberInWords = (n: number): string => String(n).replace("-", "−");
// Equal formulas in one line; a part that repeats the one before is left out.
const chain = (...parts: string[]): string =>
  parts.filter((part, i) => part !== parts[i - 1]).join("=");
// The law that joins the logarithms of F(b) and F(a) in the key.
function logLaw(upper: Expr, lower: Expr, key: Expr): string {
  const logIn = (e: Expr): Expr | undefined =>
    (Array.isArray(e) && e[0] === "Add" ? (e.slice(1) as Expr[]) : [e]).find(
      (part) => JSON.stringify(part).includes('"Ln"'),
    );
  const first = logIn(upper),
    second = logIn(lower);
  if (first === undefined || second === undefined || logIn(key) === undefined)
    return "";
  const argument = (e: Expr) => /"Ln",.*?\]/.exec(JSON.stringify(e))![0];
  if (argument(first) === argument(second)) return "";
  const negative = (e: Expr) => Array.isArray(e) && e[0] === "Negate";
  return negative(first) === negative(second)
    ? " Use ln a − ln b = ln(a/b)."
    : " Use ln a + ln b = ln(ab).";
}
interface EndingOptions {
  // An earlier line has the + C already.
  hasC?: boolean;
  // The limits as values of u; F is then a function of u.
  inU?: Limits;
  // The values of a sum of logarithms, which are joined in small steps.
  logs?: LogValues;
}
// The last lines of a solution and the parts of the question that go with them.
// `lead` says how the antiderivative comes out. F(b) and F(a) have their own
// lines, because a long F does not fit a phone twice in one line.
function ending(
  source: Expr,
  anti: Expr,
  lead: string,
  limits?: Limits,
  { hasC, inU, logs }: EndingOptions = {},
): Pick<Built, "answerKind" | "answers" | "limits" | "intervals"> & {
  last: Step[];
} {
  const question = integralTex(source, "x", limits);
  if (!limits)
    return {
      answerKind: "antiderivative",
      answers: [anti],
      last: [
        {
          text: `${lead}${hasC ? "" : " Add C."}`,
          math: `${question}=${latex(anti)}+C`,
        },
      ],
    };
  const name: Name = inU ? "u" : "x",
    range = inU ?? limits;
  const values = logs ?? valuesBetween(anti, range, name);
  if (!values) throw Error(`${question} has no natural exact value.`);
  const { upper, lower, key } = values;
  const [a, b] = limits;
  const numbers = (
    limit: Expr,
    value: Expr,
    put = putInTex(anti, limit, name),
  ): string =>
    chain(`F\\left(${latex(limit)}\\right)`, put, latex(value));
  return {
    answerKind: "value",
    answers: [key],
    limits,
    intervals: [[decimal(a), decimal(b)]],
    last: [
      {
        text: callF(overBracket(lead), name),
        math: `${question}=${bracketTex(anti, range)}`,
      },
      {
        text: "Put in the top limit.",
        math: numbers(range[1], upper, logs?.put.upper),
      },
      {
        text: "Put in the bottom limit.",
        math: numbers(range[0], lower, logs?.put.lower),
      },
      {
        text: `Subtract: F(b) − F(a).${logs?.law ?? logLaw(upper, lower, key)}`,
        math: chain(
          question,
          latex(["Subtract", upper, lower]),
          ...(logs?.joins ?? []),
          latex(key),
        ),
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
const WITH_BOTTOM =
  "Use ∫ 1/x dx = ln|x| + C with the bottom in the place of x.";
const NO_BARS = " The bottom is always positive, so it needs no bars.";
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
    linear ? WITH_INSIDE : INSIDE_D,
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
// Skills that only some questions of a template use. The template opens when all
// of them are open, and `uses` names those of the question.
const sometimes = (...ids: string[]): Record<string, readonly string[]> =>
  Object.fromEntries(ids.map((id) => [id, [id]]));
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
  // Whether these limits give a natural value, when valuesBetween() does not decide.
  natural?: (limits: Limits) => boolean;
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
  const constantTimes = (bottom && !rewrite ? k * p === q : same)
    ? ""
    : "a constant times ";
  const hint = {
    text: bottom
      ? `Name the bottom u. The top is ${constantTimes}its derivative.`
      : `Name the inside u. One factor is ${constantTimes}its derivative.`,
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
        text: `${bottom ? "The top" : "One factor"} is ${constantTimes}the derivative of the ${bottom ? "bottom" : "inside"}. Write this part with d( ).`,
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
    // Each sign stays with its own factor: ½·(-1/u) = -1/(2u).
    if (multiply)
      steps.push({
        text: "Multiply the result from the table by the constant in front.",
        math: `${latex(signed(k * p, M(Q(...front), signed(entry.sign, plain))))}=${latex(anti)}`,
      });
    const bars = JSON.stringify(plain).includes('"Abs"');
    const { last, ...result } = ending(
      source,
      anti,
      multiply
        ? ANTIDERIVATIVE
        : bottom
          ? `${WITH_BOTTOM}${bars ? "" : NO_BARS}`
          : WITH_INSIDE,
      limits,
    );
    return {
      source: [source],
      intervals: parts.intervals ?? intervalsFor(["any"]),
      rule: parts.rule,
      hint: limits
        ? {
            ...hint,
            text: `${hint.text} ${CHANGE_LIMITS} With d( ), the limits stay in x.`,
          }
        : hint,
      steps: [...steps, ...last],
      uses: parts.uses,
      ...result,
    };
  };
  return { anti, build };
}
const CHANGE_LIMITS = "With u, change the limits too.";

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
    rule: `Write ${name} x as ${top} x/${bottom} x. The top is then ${name === "tan" ? "a constant times " : ""}the derivative of the bottom.`,
    rewrite: {
      text: `Write ${name} x as a fraction.`,
      math: `${latex(whole)}=${latex(Q(swap.factor, swap.u))}`,
    },
    intervals: intervalsFor([place]),
  }).build();
}

// x times a power of u = ax+b. An x is left over, so u gets its name here, and the
// limits of a definite integral become values of u.
function extraX(
  { a, b, u }: Inside,
  form: { power: number } | "root" | "under",
  intervals?: Intervals,
  uses?: string[],
): Draft {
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
  const pieces = M(x, under ? Q(1, coreOf("u")) : coreOf("u"), Q(1, a));
  const antiIn = (inside: Expr): Expr =>
    keyOf([
      term(power(p + q, q, inside), 1, a * a),
      term(power(p, q, inside), -b, a * a),
    ]);
  const anti = antiIn(u);
  const multiply = a === 1 ? "" : "Multiply by the constant in front.";
  const build = (limits?: Limits): Built => {
    const valueOfU = (limit: Expr): number => a * Number(limit) + b;
    const range: Limits | undefined = limits && [
      valueOfU(limits[0]),
      valueOfU(limits[1]),
    ];
    const withU = (e: Expr): string => integralTex(e, "x", range, du);
    const { last, ...result } = ending(
      source,
      range ? antiIn("u") : anti,
      range
        ? multiply || ANTIDERIVATIVE
        : `Put ${latex(u)} back in the place of u. ${multiply}`.trimEnd(),
      limits,
      { hasC: true, inU: range },
    );
    return {
      source: [source],
      intervals: intervals ?? intervalsFor(["any"]),
      rule: limits
        ? "When an x is left after the substitution, write it with u. Then the limits must be values of u."
        : under
          ? "When an x is left after the substitution, write it with u. Then divide each term of the top by √u."
          : undefined,
      hint: {
        text: `Name the inside u. One x is left over, so solve for x.${limits ? ` ${CHANGE_LIMITS}` : ""}`,
        math: `u=${latex(u)},\\quad x=${latex(x)},\\quad ${du}=${beforeD(a, 1)}${DIFF}x`,
      },
      steps: [
        {
          text: "Name the inside u. Write x and dx with u.",
          math: `u=${latex(u)},\\quad x=${latex(x)},\\quad ${DIFF}x=${beforeD(1, a)}${du}`,
        },
        ...(limits
          ? [
              {
                text: "Change the limits from values of x to values of u.",
                math: [
                  `u=${latex(u)}`,
                  ...limits.map(
                    (limit) => `x=${latex(limit)}\\to u=${valueOfU(limit)}`,
                  ),
                ].join(",\\quad "),
              },
            ]
          : []),
        {
          text: `Write every part of the integral with u.${a === 1 ? "" : " Constant factors go in front."}`,
          math: `${integralTex(source, "x", limits)}=${a === 1 ? "" : `${withU(pieces)}=`}${front}${withU(inU)}`,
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
          text: `Integrate each term.${range ? "" : " Add C."}`,
          math: `${front}${withU(sum)}=${range ? `${front}${bracketTex(keyOf(terms), range)}` : `${latex(M(Q(1, a * a), keyOf(terms)))}+C`}`,
        },
        ...last,
      ],
      uses,
      ...result,
    };
  };
  return { anti, build };
}

// k·x·uᵖ for u = ax+b and k = m·a², so that a² cancels: both terms of the answer
// have a whole number in front. p is 2, -1 or -2.
function extraXWhole({ a, b, u }: Inside, m: number, p: 2 | -1 | -2): Built {
  const over = p < 0;
  const coreOf = (inside: Expr): Expr => P(inside, Math.abs(p));
  const k = m * a * a;
  const source = over ? Q(M(k, "x"), coreOf(u)) : M(k, "x", coreOf(u));
  const solved = A("u", -b);
  const x = Q(solved, a);
  const inU = over ? Q(solved, coreOf("u")) : M(solved, coreOf("u"));
  const table = (n: number, inside: Expr): Entry =>
    n === -1 ? reciprocal(inside) : power(n, 1, inside);
  const both = (inside: Expr, front: number): Term[] => [
    term(table(p + 1, inside), front),
    term(table(p, inside), -b * front),
  ];
  // 1 is integrated to u, which gives ax and a constant that goes into C.
  const anti =
    p === -1
      ? A(M(m * a, "x"), both(u, m)[1].F)
      : keyOf(both(u, m));
  const terms = both("u", 1),
    sum = integrandOf(terms),
    du = `${DIFF}u`,
    front = before(m, 1);
  const withU = (e: Expr): string => integralTex(e, "x", undefined, du);
  const pieces = over
    ? Q(M(k, x), coreOf("u"))
    : M(k, x, coreOf("u"));
  const multiply = m === 1 ? "" : " Multiply by the constant in front.";
  const { last, ...result } = ending(
    source,
    anti,
    `Put ${latex(u)} back in the place of u.${multiply}${p === -1 ? ` The constant ${m * b} goes into C.` : ""}`,
    undefined,
    { hasC: true },
  );
  return {
    source: [source],
    intervals: over ? besideZero({ a, b, u }, false) : intervalsFor(["any"]),
    rule: over
      ? "When an x is left after the substitution, write it with u. Then divide each term of the top by the bottom."
      : undefined,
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
        text: "Write every part of the integral with u. Constant factors go in front.",
        math: `${integralTex(source)}=${a === 1 ? "" : `${withU(M(pieces, Q(1, a)))}=`}${front}${withU(inU)}`,
      },
      {
        text: over ? "Divide each term of the top by the bottom." : "Expand the product.",
        math: `${latex(inU)}=${latex(sum)}`,
      },
      {
        text: "Integrate each term. Add C.",
        math: `${front}${withU(sum)}=${m === 1 ? latex(keyOf(terms)) : `${m}\\left(${latex(keyOf(terms))}\\right)`}+C`,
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
    const [{ anti, build, natural }, choices] = draw();
    const limits = c.pick(choices);
    if (natural ? natural(limits) : valuesBetween(anti, limits))
      return build(limits);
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

const PARTS = "Use ∫u dv = uv − ∫v du.";
// The same step in a question that can also need d(ln x).
const PARTS_WITH_LN =
  "Use ∫u dv = uv − ∫v du with u = ln x and du = (1/x) dx.";
const timesDx = (e: Expr): string => (e === 1 ? `${DIFF}x` : perDx(e));
const partsHint = (
  u: Expr,
  dv: Expr,
  du: Expr,
  v: Expr,
  // A number that stays in front of the integral.
  front = 1,
): Step => ({
  text:
    front === 1
      ? "Name u and dv. Then find du and v."
      : `Leave the number ${front} in front. Name u and dv for the rest. Then find du and v.`,
  math: `u=${latex(u)},\\quad ${DIFF}v=${timesDx(dv)},\\quad ${DIFF}u=${timesDx(du)},\\quad v=${latex(v)}`,
});
// ∫u dv = uv − ∫v du, where dv is `dv` dx and du is `du` dx.
interface ByParts {
  source: Expr;
  u: Expr;
  dv: Expr;
  du: Expr;
  v: Expr;
  uv: Expr;
  // v·du/dx as it comes out, then simplified, then its integral.
  raw: Expr;
  rest: Expr;
  done: Expr;
  // How v or du comes out, when the table does not give it at once.
  first?: Step[];
  // The sentence of the step with the formula.
  formula?: string;
  rule?: string;
  intervals?: Intervals;
  uses?: string[];
}
function byParts(parts: ByParts): Draft {
  const { source, u, dv, du, v, uv, raw, rest, done } = parts;
  const anti = A(uv, opposite(done));
  const build = (limits?: Limits): Built => {
    const between = (e: Expr): string =>
      limits ? bracketTex(e, limits) : latex(e);
    const inD = integralTex(u, "x", limits, dOf(v));
    const { last, ...result } = ending(
      source,
      anti,
      limits
        ? "Put the two parts into one bracket."
        : "Subtract this result from uv.",
      limits,
      { hasC: true },
    );
    return {
      source: [source],
      intervals: parts.intervals ?? intervalsFor(["any"]),
      rule: limits && parts.rule ? `${parts.rule} ${THEN_LIMITS}` : parts.rule,
      hint: partsHint(u, dv, du, v),
      steps: [
        ...(parts.first ?? []),
        // dx = d(x) says nothing new.
        ...(v === "x"
          ? []
          : [{ text: "Write dv as d(v).", math: `${perDx(dv)}=${dOf(v)}` }]),
        {
          text: "The integral is now ∫u dv.",
          math: `${integralTex(source, "x", limits)}=${inD}`,
        },
        {
          text: parts.formula ?? PARTS,
          math: `${inD}=${between(uv)}-${integralTex(raw, "x", limits)}`,
        },
        ...(latex(raw) === latex(rest)
          ? []
          : [
              {
                text: "Simplify the part that is left.",
                math: `${latex(raw)}=${latex(rest)}`,
              },
            ]),
        {
          text: `Integrate the part that is left.${limits ? "" : " Add C."}`,
          math: `${integralTex(rest, "x", limits)}=${between(done)}${limits ? "" : "+C"}`,
        },
        ...last,
      ],
      uses: parts.uses,
      ...result,
    };
  };
  return { anti, build };
}

type Wave = "Exp" | "Sin" | "Cos";
// The function after one and after two integrations, each with its sign.
const TWICE: Record<Wave, [string, 1 | -1, string, 1 | -1]> = {
  Exp: ["Exp", 1, "Exp", 1],
  Sin: ["Cos", -1, "Sin", -1],
  Cos: ["Sin", 1, "Cos", -1],
};
const U_IS_POWER = `${PARTS} Let u be the power of x, because its derivative is simpler.`;
const U_IS_LINEAR = `${PARTS} Let u be the linear factor, because its derivative is a number.`;
// (ax+b) times e^(mx), sin mx or cos mx.
function linearTimesWave(
  a: number,
  b: number,
  wave: Wave,
  m: number,
  skills: string[] = [],
): Draft {
  const inside = m === -1 ? N("x") : M(m, "x");
  const [once, firstSign, again, secondSign] = TWICE[wave];
  const sign = firstSign * Math.sign(m),
    over = Math.abs(m);
  const u = A(M(a, "x"), b),
    dv = F(wave, inside),
    V = F(once, inside);
  const v = piece(sign, over, V);
  return byParts({
    source: b ? M(u, dv) : M(a, "x", dv),
    u,
    dv,
    du: a,
    v,
    uv: b ? piece(sign, over, u, V) : piece(a * sign, over, "x", V),
    raw: M(a, v),
    rest: piece(a * sign, over, V),
    done: piece(a * secondSign, m * m, F(again, inside)),
    rule: b ? U_IS_LINEAR : U_IS_POWER,
    uses: [...skills, ...linearSkill(m)],
  });
}
// e^(mx), sin mx and cos mx have a linear inside, but not for m = 1.
const linearSkill = (m: number): string[] => (m === 1 ? [] : ["int.linear"]);
const waveOf = (c: Ctx, skill: string): Wave =>
  skill === "int.exp" ? "Exp" : c.pick(["Sin", "Cos"] as const);
// eˣ and a trig function: after two rounds the same integral comes back.
function comesBackBuilt(c: Ctx): Built {
  const k = coefficient(c),
    way = either(c),
    isSin = halfTheTime(c);
  const e = F("Exp", way > 0 ? "x" : N("x")),
    sin = F("Sin", "x"),
    cos = F("Cos", "x");
  const [u, other] = isSin ? [sin, cos] : [cos, sin];
  // du = slope·other dx
  const slope = isSin ? 1 : -1;
  const du = signed(slope, other),
    v = signed(way, e),
    uv = signed(way, M(e, u)),
    rest = signed(way * slope, M(e, other)),
    second = signed(slope, M(e, other));
  const again = integralTex(du, "x", undefined, dOf(e));
  const source = M(k, e, u);
  const plus = isSin !== way > 0;
  const { last, ...result } = ending(
    source,
    piece(isSin && way < 0 ? -k : k, 2, e, A(sin, plus ? cos : N(cos))),
    k === 1
      ? "Divide by 2."
      : k === 2
        ? "2I is the integral of the question."
        : `Divide by 2 and multiply by ${k}.`,
  );
  return {
    source: [source],
    intervals: intervalsFor(["any"]),
    rule: `${PARTS} Use it twice. Then the same integral comes back, and you can solve for it.${k === 1 ? "" : ` Leave the number ${k} in front.`}`,
    hint: partsHint(u, e, du, v, k),
    steps: [
      { text: "Write dv as d(v).", math: `${perDx(e)}=${dOf(v)}` },
      {
        text: `Let I be the integral${k === 1 ? "" : " without the number in front"}.`,
        math: `I=${integralTex(M(e, u))}=${integralTex(u, "x", undefined, dOf(v))}`,
      },
      { text: PARTS, math: `I=${latex(uv)}-${integralTex(rest)}` },
      {
        text: "Write the part that is left with d( ) too.",
        math: `${integralTex(rest)}=${again}`,
      },
      {
        text: `Use the formula again. The derivative of ${isSin ? "cos x is −sin x" : "−sin x is −cos x"}, so I comes back with a plus sign.`,
        math: `${again}=${latex(second)}-${integralTex(M(e, N(u)))}=${latex(second)}+I`,
      },
      {
        text: "Put this into the first result.",
        math: `I=${latex(uv)}-\\left(${latex(second)}+I\\right)`,
      },
      {
        text: "Add I to both sides.",
        math: `2I=${latex(A(uv, opposite(second)))}`,
      },
      ...last,
    ],
    uses: linearSkill(way),
    ...result,
  };
}

// k·x^(p/q)·ln x
function powerTimesLog(
  k: number,
  p: number,
  q = 1,
  formula?: string,
): Draft {
  const m = p + q;
  // n/d · x^(e/q) · more, with a negative power in the bottom.
  const withPower = (n: number, d: number, e: number, ...more: Expr[]): Expr => {
    const size = Math.abs(e);
    const x = size === 1 && q === 2 ? F("Sqrt", "x") : P("x", ratio(size, q));
    if (e >= 0) return piece(n, d, x, ...more);
    const [top, bottom] = reduced(Math.abs(n), d);
    return signed(n, Q(M(top, ...more), M(bottom, x)));
  };
  const ln = F("Ln", "x"),
    du = Q(1, "x");
  const n = k * q * Math.sign(m),
    d = Math.abs(m);
  const v = withPower(n, d, m);
  const first: Step[] = [];
  if (q === 2 || p < 0) {
    const { entry, rewrite } =
      q === 2 ? rootPower("x", p < 0) : reciprocalPower("x", -p);
    first.push(rewrite, {
      text: "Add one to the exponent, then divide by the new exponent.",
      math: `${latex(entry.raw ?? entry.core)}=${latex(signed(entry.sign, entry.anti(1, 1)))}`,
    });
  }
  return byParts({
    source: withPower(k, 1, p, ln),
    u: ln,
    dv: withPower(k, 1, p),
    du,
    v,
    uv: withPower(n, d, m, ln),
    raw: M(v, du),
    rest: withPower(n, d, p),
    done: withPower(k * q * q, m * m, m),
    first,
    formula,
    rule: skillById("int.parts-ln").rule,
    intervals: intervalsFor(["positive"]),
  });
}
// k·ln(ax): dv is only k dx.
function logAlone(k: number, a: number, formula?: string): Draft {
  const u = F("Ln", M(a, "x")),
    du = Q(1, "x"),
    v = M(k, "x");
  return byParts({
    source: M(k, u),
    u,
    dv: k,
    du,
    v,
    uv: M(k, "x", u),
    raw: M(v, du),
    rest: k,
    done: v,
    first:
      a === 1
        ? []
        : [
            {
              text: `Find du with the chain rule. The two factors ${a} cancel.`,
              math: `${dOf(u)}=${perDx(Q(a, M(a, "x")))}=${perDx(du)}`,
            },
          ],
    formula,
    rule: `${PARTS} Let u be the logarithm. Then dv is dx${k === 1 ? "" : " with the number in front"}.`,
    intervals: intervalsFor(["positive"]),
  });
}

// A fraction that becomes a sum: `whole` terms from the table, then simple fractions.
interface Split {
  source: Expr;
  whole: Term[];
  fractions: Term[];
  // How the sum comes out, and the sentence for the sum itself.
  first: Step[];
  text: string;
  lead: string;
  hint?: Step;
  rule?: string;
  intervals: Intervals;
}
// How dx is written for one of the fractions; `i` counts them.
function fractionText({ k, over, inside }: Term, i: number): string {
  if (!inside)
    return "Find the function with this derivative and write it in d( ).";
  const bottom = inWords(inside.u);
  if (i)
    return inside.a === 1
      ? "Do the same for the other fraction."
      : `The other bottom is ${bottom}, so dx = (1/${inside.a}) d(${bottom}).`;
  if (inside.a !== 1)
    return "The bottom is linear, so dx is a number times d(bottom).";
  return over === 1
    ? "The bottom is x plus or minus a number, so dx = d(bottom)."
    : `Take ${numberInWords(k)}/${over} out. Then the bottom is ${bottom}, and dx = d(${bottom}).`;
}
function splitDraft(parts: Split): Draft {
  const { source, whole, fractions } = parts;
  const terms = [...whole, ...fractions];
  const anti = keyOf(terms);
  const math = `${latex(source)}=${latex(integrandOf(terms))}`;
  // Only fractions with a logarithm have limits.
  const logs = (limits: Limits) => logsBetween(fractions, limits);
  const build = (limits?: Limits): Built => {
    const { last, ...result } = ending(source, anti, parts.lead, limits, {
      logs: limits && logs(limits),
    });
    return {
      source: [source],
      intervals: parts.intervals,
      rule: limits && parts.rule ? `${parts.rule} ${THEN_LIMITS}` : parts.rule,
      hint: parts.hint ?? {
        text: "Divide first. Write the integrand as this sum.",
        math,
      },
      steps: [
        ...parts.first,
        { text: parts.text, math },
        ...fractions.map((t, i) => ({
          text: fractionText(t, i),
          math: `${integralTex(t.f, "x", limits)}=${dForm(t, limits)}`,
        })),
        ...last,
      ],
      ...result,
    };
  };
  return { anti, build, natural: (limits) => logs(limits) !== undefined };
}
const LOG_RULE = "The integral of 1/u is ln|u|.";
const OTHERS_IN_TABLE = "The other terms are in the table.";
// n·bottom + r, with the bottom in parentheses also for n = 1.
const multiplePlus = (n: number, bottom: Expr, r: number): string =>
  joined([
    n === 1 ? `\\left(${latex(bottom)}\\right)` : latex(piece(n, 1, bottom)),
    latex(r),
  ]);
const dividedBuilt = (
  top: Expr,
  bottom: Expr,
  // The top, written as quotient·bottom + remainder.
  withBottom: string,
  whole: Term[],
  fraction: Term,
  opening: Step[] = [],
): Built =>
  splitDraft({
    source: Q(top, bottom),
    whole,
    fractions: [fraction],
    first: [
      ...opening,
      {
        text: "Write the top as a multiple of the bottom plus a remainder.",
        math: `${latex(top)}=${withBottom}`,
      },
    ],
    text: "Divide each part by the bottom.",
    lead: `${fraction.inside ? LOG_RULE : INSIDE_D} ${OTHERS_IN_TABLE}`,
    intervals: fraction.inside
      ? besideZero(fraction.inside, false)
      : intervalsFor(["any"]),
  }).build();
const SIGNED = [...SIZES.map((n) => -n), ...SIZES];
// ax+b between two limits where it is a square, so that √(ax+b) is a whole number.
// a and b have no common factor.
const squareEnds = (slopes: number[], squares: number[]) =>
  slopes.flatMap((a) =>
    SIGNED.filter((b) => gcd(Math.abs(b), a) === 1).flatMap((b) =>
      pairsOf(
        squares
          .map((square) => (square - b) / a)
          .filter((x) => Number.isInteger(x) && Math.abs(x) <= 9),
      ).map((limits) => ({ inside: linear(a, b), limits })),
    ),
  );
// x·√u needs u to the power 5/2, which stays below 100 only up to u = 4. Under
// the root, u = 0 would make the integral improper.
const EXTRA_X_ENDS = {
  root: squareEnds([1, 2], [0, 1, 4]),
  under: squareEnds([2, 3, 4], [1, 4, 9, 16]),
};
// A remainder r that keeps `base` + r, the last number of the top, small.
const remainder = (c: Ctx, base: number): number =>
  c.pick(SIGNED.filter((r) => Math.abs(base + r) <= 9));

// 1/(u²+a²), or 1/√(a²−u²) with `root`, for u = x+h.
function arcDraft(
  k: number,
  a: number,
  h: number,
  root: boolean,
  rule?: string,
): Draft {
  const u = A("x", h),
    w = a === 1 ? u : Q(u, a),
    square = a * a;
  const under = (e: Expr): Expr => (root ? F("Sqrt", e) : e);
  const inner = root
    ? A(square - h * h, piece(-2 * h, 1, "x"), N(P("x", 2)))
    : A(P("x", 2), piece(2 * h, 1, "x"), h * h + square);
  const completed = root ? A(square, N(P(u, 2))) : A(P(u, 2), square);
  const unit = root ? A(1, N(P(w, 2))) : A(P(w, 2), 1);
  const source = Q(k, under(inner));
  const anti = root
    ? M(k, F("Arcsin", w))
    : M(ratio(k, a), F("Arctan", w));
  const half = `Complete the square: half of ${numberInWords(2 * h)} is ${numberInWords(h)}`;
  const completing = root
    ? `${half}.`
    : `${half}, and ${h * h + square} − ${h * h} = ${square}.`;
  const steps: Step[] = [];
  if (h && root) {
    const withX = A(P("x", 2), piece(2 * h, 1, "x")),
      asSquare = A(P(u, 2), -h * h);
    const taken = (e: Expr): string => latex(A(square - h * h, N(e)));
    steps.push(
      {
        text: "Take the minus sign out of the terms with x.",
        math: `${latex(inner)}=${taken(withX)}`,
      },
      { text: completing, math: `${latex(withX)}=${latex(asSquare)}` },
      {
        text: `Put this in. Minus times minus gives plus ${h * h}.`,
        math: `${taken(asSquare)}=${latex(completed)}`,
      },
    );
  } else if (h)
    steps.push({ text: completing, math: `${latex(inner)}=${latex(completed)}` });
  const takenOut = `${latex(under(completed))}=${latex(M(root ? a : square, under(unit)))}`;
  if (a !== 1)
    steps.push(
      {
        text: root ? `Take ${a} out of the root.` : `Take ${square} out of the bottom.`,
        math: takenOut,
      },
      { text: "Write dx with d( ).", math: `${DIFF}x=${a}\\,${dOf(w)}` },
    );
  const front = a === 1 || root ? before(k, 1) : latex(Q(M(k, a), square));
  const build = (limits?: Limits): Built => {
    const { last, ...result } = ending(
      source,
      anti,
      root
        ? "The integral of 1/√(1−u²) is arcsin u."
        : `The integral of 1/(u²+1) is arctan u.${a === 1 ? "" : " Reduce the fraction in front."}`,
      limits,
    );
    return {
      source: [source],
      intervals: root
        ? [
            [-h - 0.9 * a, -h - 0.1 * a],
            [-h + 0.1 * a, -h + 0.9 * a],
          ]
        : intervalsFor(["any"]),
      rule,
      hint: h
        ? {
            text: root
              ? `Take the minus sign out of the terms with x. ${completing}`
              : completing,
            math: `${latex(inner)}=${latex(completed)}`,
          }
        : {
            text: "Write the bottom with x/a.",
            math: `a=${a},\\quad ${takenOut}`,
          },
      steps: [
        ...steps,
        {
          text:
            a === 1
              ? "The inside is x plus or minus a number, so dx = d(inside)."
              : root
                ? `The two factors ${a} cancel.`
                : "Constant factors go in front.",
          math: `${integralTex(source, "x", limits)}=${front}${integralTex(Q(1, under(unit)), "x", limits, dOf(w))}`,
        },
        ...last,
      ],
      ...result,
    };
  };
  return { anti, build };
}
const ARCTAN_RULE =
  "The bottom is x²+a². The integral of 1/(x²+a²) is (1/a) arctan(x/a).";

// A/(first) + B/(second), for the whole numbers or fractions A and B.
function partialDraft(
  [first, second]: [Inside, Inside],
  [A1, B1]: [Ratio, Ratio],
  top: Expr,
  rule?: string,
  expanded?: Expr,
): Draft {
  const factored = M(first.u, second.u);
  const letters = `${latex(Q(top, factored))}=${latex(A(Q("A", first.u), Q("B", second.u)))}`;
  // The value of the second factor at the root of the first one is cross/first.a.
  const cross = first.a * second.b - second.a * first.b;
  // The top is value·letter, where value is n/d.
  const solve = (
    letter: string,
    { a, b }: Inside,
    n: number,
    [p, q]: Ratio,
  ): string =>
    `x=${latex(ratio(-b, a))}:\\quad ${latex(ratio(p * n, q * a))}=${before(n, a)}${letter}${n === a ? "" : `,\\quad ${letter}=${latex(ratio(p, q))}`}`;
  const roots = [first, second].map(({ a, b }) => -b / a).sort((x, y) => x - y);
  const [low, high] = roots,
    gap = high - low;
  return splitDraft({
    source: Q(top, expanded ?? factored),
    whole: [],
    fractions: [
      term(reciprocal(first.u), ...A1, first),
      term(reciprocal(second.u), ...B1, second),
    ],
    first: [
      ...(expanded
        ? [
            {
              text: "Factor the bottom.",
              math: `${latex(expanded)}=${latex(factored)}`,
            },
          ]
        : []),
      { text: "Write one fraction for each factor.", math: letters },
      {
        text: "Multiply both sides by the bottom.",
        math: `${latex(top)}=${latex(A(M("A", second.u), M("B", first.u)))}`,
      },
      {
        text: "Put in the x that makes the first factor 0. Then B goes away.",
        math: solve("A", first, cross, A1),
      },
      {
        text: "Put in the x that makes the second factor 0. Then A goes away.",
        math: solve("B", second, -cross, B1),
      },
    ],
    text: "Put A and B into the fractions.",
    lead: LOG_RULE,
    hint: {
      text: `${expanded ? "Factor the bottom. " : ""}Write one fraction for each factor. Then find A and B.`,
      math: letters,
    },
    rule,
    intervals: [
      [low - 3, low - 0.3],
      [low + 0.2 * gap, high - 0.2 * gap],
      [high + 0.3, high + 3],
    ],
  });
}
const ONE_FOR_EACH =
  "Write one simple fraction for each factor of the bottom. Then integrate each fraction.";
const SMALL = [-4, -3, -2, -1, 1, 2, 3, 4];
// The top slope·x + constant of A/(first) + B/(second), with small numbers. The
// first factor is x+h. For B = a·A the top is a number times the derivative of the
// bottom, and one substitution is enough.
function numerators(c: Ctx, first: Inside, second: Inside) {
  const choices = SMALL.flatMap((p) =>
    SMALL.map((q) => ({
      p,
      q,
      slope: p * second.a + q * first.a,
      constant: p * second.b + q * first.b,
    })),
  );
  const { p, q, slope, constant } = c.pick(
    choices.filter(
      (x) =>
        x.p !== x.q &&
        x.q !== second.a * x.p &&
        Math.abs(x.slope) <= 9 &&
        Math.abs(x.constant) <= 9,
    ),
  );
  const values: [Ratio, Ratio] = [
    [p, 1],
    [q, 1],
  ];
  const ax = piece(slope, 1, "x");
  // 5-3x, not -3x+5.
  return {
    values,
    top: slope < 0 && constant > 0 ? A(constant, ax) : A(ax, constant),
  };
}
// Two different roots, the larger one first.
const ROOTS = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
const ROOT_PAIRS = ROOTS.flatMap((p) =>
  ROOTS.filter((q) => q < p).map((q): [number, number] => [p, q]),
);

// One end of an improper integral. `end` is the limit of F there.
interface OpenPart {
  limits: Limits;
  // Which of the two limits is the improper one.
  open: 0 | 1;
  end: Expr;
  // Why F goes to `end`; an infinite end always has the same text.
  reason: string;
  // The terms with b as one product, when alone they go to ∞ and to −∞.
  product?: Expr;
}
const NO_LIMIT =
  "The term with b has no finite limit, so the integral diverges.";
const NO_LIMITS =
  "Both factors with b have no finite limit, so the integral diverges.";
interface Improper {
  draft: Draft;
  // Two parts when the integral must be split first.
  parts: OpenPart[];
  split?: string;
  rule?: string;
  // The skills of this question that the template does not always use.
  uses?: string[];
  // Write 6/e, not 6e⁻¹.
  overE?: boolean;
}
const MINUS_INFINITY: Expr = ["Negate", "Infinity"];
const isInfinite = (e: Expr): boolean =>
  JSON.stringify(e).includes("Infinity");
const MINUS_ONE = multiple("1", -1);
// F at the number limit gets its own line when there is something to work out.
const needsOwnLine = (anti: Expr, limit: Expr): boolean =>
  (Array.isArray(anti) && anti[0] === "Add") ||
  (typeof limit === "number" && limit < 0) ||
  /"(Power|Sqrt|Exp)"/.test(JSON.stringify(anti));
// The limit of one part, or undefined when its numbers are not natural.
function workOut(
  anti: Expr,
  { limits, open, end, reason, product }: OpenPart,
  overE?: boolean,
) {
  const fixed = limits[open ? 0 : 1],
    point = limits[open];
  const infinite = isInfinite(end);
  let factor: Ratio | undefined;
  const written = (value: Exact) =>
    value.size
      ? (tidy(value, factor, overE) ?? tidy(value, undefined, overE))
      : 0;
  let atFixed: Expr | undefined,
    constant: Expr | undefined,
    result: Expr | undefined,
    value = multiple("1", 0);
  try {
    const at = exact(putIn(anti, fixed));
    const own = open ? times(MINUS_ONE, at) : at;
    // -5 ln 4, not -10 ln 2, when -5 stands in front of the logarithm.
    factor = logFactorAt(anti, fixed, "x");
    atFixed = written(at);
    constant = written(own);
    if (infinite) result = open ? end : opposite(end);
    else {
      value = plus(own, open ? exact(end) : times(MINUS_ONE, exact(end)));
      result = written(value);
    }
  } catch (error) {
    if (error instanceof Inexact) return undefined;
    throw error;
  }
  if (atFixed === undefined || constant === undefined || result === undefined)
    return undefined;
  const name = isInfinite(point) ? (open ? "∞" : "−∞") : latex(point);
  const side = isInfinite(point) ? "" : ` from the ${open ? "left" : "right"}`;
  const number: Step | undefined = needsOwnLine(anti, fixed)
    ? {
        text: "Put in the number limit first.",
        math: chain(
          `F\\left(${latex(fixed)}\\right)`,
          putInTex(anti, fixed, "x"),
          latex(atFixed),
        ),
      }
    : undefined;
  const inB = putIn(anti, "b"),
    own = open ? inB : opposite(inB);
  const expression = open ? A(own, constant) : A(constant, own);
  const grouped =
    Array.isArray(expression) && ["Add", "Negate"].includes(expression[0]);
  const goal = isInfinite(point)
    ? latex(point).replace("Infinity", "\\infty")
    : `${latex(point)}^{${open ? "-" : "+"}}`;
  const limit = `\\lim_{b\\to ${goal}}`;
  const inner: Limits = open ? [fixed, "b"] : ["b", fixed];
  return {
    limits,
    inner,
    infinite,
    value,
    result,
    limit,
    text: `Change the limit ${name} to b, then let b go to ${name}${side}.`,
    number,
    together: product && {
      text: "One term with b goes to ∞ and the other one to −∞. Take out the common factor.",
      math: `${latex(own)}=${latex(product)}`,
    },
    last: {
      text: `Put in the limits. ${product ? NO_LIMITS : infinite ? NO_LIMIT : reason}`,
      math: `${limit}${grouped ? `\\left(${latex(expression)}\\right)` : latex(expression)}=${latex(result).replace("Infinity", "\\infty")}`,
    },
  };
}
function improper({
  draft,
  parts,
  split,
  rule,
  uses = [],
  overE,
}: Improper): Built | undefined {
  const { anti, build } = draft;
  const worked = parts.flatMap((part) => workOut(anti, part, overE) ?? []);
  if (worked.length < parts.length) return undefined;
  const divergent = worked.find((part) => part.infinite);
  const key = divergent
    ? "Diverges"
    : worked.length === 1
      ? worked[0].result || undefined
      : tidy(worked.map((part) => part.value).reduce(plus), undefined, overE);
  if (key === undefined) return undefined;
  const limits: Limits = [
    parts[0].limits[0],
    parts[parts.length - 1].limits[1],
  ];
  const { source = [], steps: found = [], uses: ofDraft = [] } = build();
  const integral = (range: Limits) => integralTex(source[0], "x", range);
  type Worked = (typeof worked)[number];
  const withB = (part: Worked) => `${part.limit}${integral(part.inner)}`;
  const asLimit = (part: Worked) => `${integral(part.limits)}=${withB(part)}`;
  const sumOf = (write: (part: Worked) => string) =>
    `${integral(limits)}=${worked.map(write).join("+")}`;
  const steps: Step[] = [];
  const hint: Step = { text: split ?? worked[0].text, math: sumOf(withB) };
  if (split)
    steps.push({ text: split, math: sumOf((part) => integral(part.limits)) });
  let named = false;
  // One part without a finite limit decides; otherwise every part counts.
  for (const [i, part] of (divergent ? [divergent] : worked).entries()) {
    const enough =
      split && divergent ? "One part without a finite limit is enough. " : "";
    steps.push({ text: `${enough}${part.text}`, math: asLimit(part) });
    // The antiderivative comes out once. Its last line stands in the bracket.
    if (!i) steps.push(...found.slice(0, -1));
    const lead = i
      ? SAME_AGAIN
      : overBracket(found[found.length - 1].text.replace(" Add C.", ""));
    steps.push(
      {
        text: part.number && !named ? callF(lead) : lead,
        math: `${integral(part.inner)}=${bracketTex(anti, part.inner)}`,
      },
      ...(part.number ? [part.number] : []),
      ...(part.together ? [part.together] : []),
      part.last,
    );
    if (part.number) named = true;
  }
  if (split && !divergent)
    steps.push({
      text: "Add the two parts.",
      math: `${integral(limits)}=${latex(["Add", ...worked.map((part) => part.result)])}=${latex(key)}`,
    });
  const [low, high] = limits.map((e) => (isInfinite(e) ? undefined : decimal(e)));
  return {
    answerKind: "improper",
    source,
    answers: [key],
    limits,
    intervals: [[low ?? (high ?? 0) - 5, high ?? (low ?? 0) + 5]],
    rule,
    hint,
    steps,
    uses: [...uses, ...ofDraft],
  };
}
// Draws numbers until the key and the lines before it are natural. The template
// decides before this whether the integral diverges, so the share stays the same.
function improperBuilt(draw: () => Improper): Built {
  for (let i = 0; i < 1000; i++) {
    const built = improper(draw());
    if (built) return built;
  }
  throw Error("No limits give a natural improper integral.");
}
const VANISHES = "The term with b goes to 0.";
const exponentialWins = (up: boolean): string =>
  `The exponential goes to 0 faster than b goes to ${up ? "∞" : "−∞"}, so the terms with b go to 0.`;
const LOG_AT_ZERO =
  "The power of b goes to 0 faster than ln b goes to −∞, so the terms with b go to 0.";
const LOG_AT_INFINITY =
  "The power of b goes to ∞ faster than ln b, so the terms with b go to 0.";
// From a to ∞, or from −∞ to a.
const ray = (up: boolean, a: Expr, end: Expr, reason: string): OpenPart =>
  up
    ? { limits: [a, "Infinity"], open: 1, end, reason }
    : { limits: [MINUS_INFINITY, a], open: 0, end, reason };
const rayRule = (up: boolean, method = ""): string => {
  const end = up ? "∞" : "−∞";
  return `Put b in the place of ${end}, integrate, then let b go to ${end}. When there is no finite limit, the integral diverges.${method}`;
};
const POINT_RULE = skillById("int.imp-point").rule;
const BY_SUBSTITUTION = " Use substitution to find the antiderivative.";
const termDraft = (t: Term, source?: Expr): Draft => ({
  anti: t.F,
  build: () =>
    antiderivativeBuilt({
      source,
      terms: [t],
      rewriteText: "Write the fraction as a power.",
      hint: lookFor([t]),
    }),
});
// The table skill of 1/u^(p/q).
const POWER_OR_LOG = sometimes("int.power", "int.log");
const powerOrLog = ([p, q]: Ratio): string[] => [
  p === q ? "int.log" : "int.power",
];
// k/u^(p/q) for u = x or a linear inside.
function overPower(k: number, [p, q]: Ratio, inside?: Inside): Draft {
  const u = inside?.u ?? "x";
  if (p === q) return termDraft(term(reciprocal(u), k, 1, inside));
  const shown = power(-p, q, u, p === 1 && q === 2 ? "root" : "fraction");
  return termDraft(
    term(power(-p, q, u), k, 1, inside),
    term(shown, k, 1, inside).f,
  );
}
const waveDraft = (k: number, m: number): Draft => {
  const inside = m === 1 ? undefined : linear(m, 0);
  return termDraft(term(exponential(inside?.u), k, 1, inside));
};
// The one rule for ln x over x (substitution) and for ln x with another power (parts).
const LOG_METHOD =
  " Look at the factor next to ln x. If it is a constant times 1/x, write it as d(ln x). If not, use parts with u = ln x.";
const logOverX = (k: number): Draft => {
  const swap = FUNCTION_INSIDES.ln;
  return substitution({
    source: Q(M(k, swap.u), "x"),
    entry: power(1, 1, swap.u),
    swap,
    k,
  });
};
// A substitution gives a logarithm or a power; ln x goes into d( ) or needs parts.
const SUB_SKILLS = sometimes("int.power", "int.log", "int.sub", "int.sub-log");
const subSkills = (log: boolean): string[] =>
  log ? ["int.log", "int.sub-log"] : ["int.power", "int.sub"];
const LN_SKILLS = sometimes("int.log", "int.sub-fn", "int.parts-ln");
const lnSkills = (inside: boolean): string[] =>
  inside ? ["int.log", "int.sub-fn"] : ["int.parts-ln"];
// Exponents of the bottom near a point without a bound: a finite area or not.
const FINITE: readonly Ratio[] = [
  [1, 2],
  [1, 3],
  [2, 3],
];
const NOT_FINITE: readonly Ratio[] = [
  [1, 1],
  [2, 1],
  [3, 1],
];
// Their square roots or cube roots are natural, or the draw is repeated.
const DISTANCES = [1, 2, 3, 4, 8, 9];
// k/(x-h)^(p/q) between two numbers, with h between them.
function insideBuilt(c: Ctx, shifted: boolean): Built {
  const diverges = halfTheTime(c);
  const exponent = c.pick(diverges ? NOT_FINITE.slice(0, 2) : FINITE.slice(1));
  return improperBuilt(() => {
    const h = shifted ? whole(c, 1, 5) : 0;
    const near = diverges ? [1, 2, 3, 4] : [1, 8];
    const infinite = (sign: number): Expr =>
      sign > 0 ? "Infinity" : MINUS_INFINITY;
    const reason = VANISHES;
    return {
      uses: powerOrLog(exponent),
      draft: overPower(
        coefficient(c),
        exponent,
        shifted ? linear(1, -h) : undefined,
      ),
      parts: [
        {
          limits: [h - c.pick(near), h],
          open: 1,
          // -1/(x-h) goes to ∞ on the left of h, and ln|x-h| to -∞.
          end: diverges ? infinite(exponent[0] === 2 ? 1 : -1) : 0,
          reason,
        },
        {
          limits: [h, h + c.pick(near)],
          open: 0,
          end: diverges ? infinite(-1) : 0,
          reason,
        },
      ],
      split: `The integrand has no bound at x = ${h}, inside the interval. Split the integral there.`,
      rule: "Find the point where the integrand has no bound. It is inside the interval, so split there. Each part needs its own limit. When one part has no finite limit, the integral diverges.",
    };
  });
}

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
        // From 3 on, expanding is not the shorter way.
        const n = whole(c, 3, 6);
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
          n = whole(c, 3, 6),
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
        extraX(linear(1, plusMinus(c)), { power: whole(c, 3, 6) }).build(),
    },
    {
      key: "int.sub-back.basic.root",
      role: "basic",
      requires: ["int.power"],
      build: (c) => {
        const inside = linear(1, plusMinus(c));
        return extraX(inside, "root", besideZero(inside, true)).build();
      },
    },
    {
      key: "int.sub-back.basic.square",
      role: "basic",
      requires: ["int.power"],
      build: (c) => extraXWhole(linear(1, plusMinus(c)), 12, 2),
    },
    {
      key: "int.sub-back.basic.over_square",
      role: "basic",
      requires: ["int.power", "int.log"],
      build: (c) => extraXWhole(linear(1, plusMinus(c)), whole(c, 1, 5), -2),
    },
    {
      key: "int.sub-back.mix.linear_power",
      role: "mix",
      requires: ["int.power", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 3);
        return extraX(linear(a, either(c) * offset(c, a)), {
          power: whole(c, 3, 5),
        }).build();
      },
    },
    {
      key: "int.sub-back.mix.linear_root",
      role: "mix",
      requires: ["int.power", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 4);
        const inside = linear(a, either(c) * offset(c, a));
        return extraX(inside, "root", besideZero(inside, true)).build();
      },
    },
    {
      key: "int.sub-back.mix.under_root",
      role: "mix",
      requires: ["int.power", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 4);
        const inside = linear(a, either(c) * offset(c, a));
        return extraX(inside, "under", besideZero(inside, true)).build();
      },
    },
    {
      key: "int.sub-back.mix.over_linear",
      role: "mix",
      requires: ["int.log", "int.linear"],
      build: (c) => {
        const [a, m] = c.pick([
          [2, 1],
          [2, 2],
          [3, 1],
        ]);
        return extraXWhole(linear(a, either(c) * offset(c, a)), m, -1);
      },
    },
    {
      key: "int.sub-back.mix.over_square",
      role: "mix",
      requires: ["int.power", "int.log", "int.linear"],
      build: (c) => {
        const [a, m] = c.pick([
          [2, 1],
          [2, 2],
          [3, 1],
        ]);
        return extraXWhole(linear(a, either(c) * offset(c, a)), m, -2);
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
      requires: ["int.power", "int.sub"],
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
      requires: ["int.exp", "int.sub"],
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
      requires: ["int.power", "int.sub"],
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
            // x³+b is negative for some x.
            m === 3,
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
    {
      key: "int.def-sub.mix.extra_x",
      role: "mix",
      requires: ["int.power", "int.sub-back"],
      pools: sometimes("int.linear"),
      build: (c) => {
        const form = halfTheTime(c) ? "under" : "root";
        return definite(c, () => {
          const { inside, limits } = c.pick(EXTRA_X_ENDS[form]);
          const skills = linearSkill(inside.a);
          return [extraX(inside, form, undefined, skills), [limits]];
        });
      },
    },
  ],
  "int.parts": [
    {
      key: "int.parts.basic.exponential",
      role: "basic",
      requires: ["int.exp"],
      pools: sometimes("int.linear"),
      build: (c) =>
        linearTimesWave(
          coefficient(c),
          0,
          "Exp",
          either(c) * whole(c, 1, 5),
        ).build(),
    },
    {
      key: "int.parts.basic.trig",
      role: "basic",
      requires: ["int.trig"],
      pools: sometimes("int.linear"),
      build: (c) =>
        linearTimesWave(
          coefficient(c),
          0,
          waveOf(c, "int.trig"),
          whole(c, 1, 5),
        ).build(),
    },
    {
      key: "int.parts.mix.linear_factor",
      role: "mix",
      pools: { ...FUNCTION_POOL, ...sometimes("int.linear") },
      build: (c) => {
        const skill = c.pool("h");
        const a = whole(c, 1, 5),
          wave = waveOf(c, skill);
        const m = whole(c, 1, 4) * (wave === "Exp" ? either(c) : 1);
        return linearTimesWave(a, either(c) * offset(c, a), wave, m, [
          skill,
        ]).build();
      },
    },
    {
      key: "int.parts.mix.definite",
      role: "mix",
      requires: ["int.def"],
      pools: { ...FUNCTION_POOL, ...sometimes("int.linear") },
      build: (c) => {
        const skill = c.pool("h");
        const wave = waveOf(c, skill);
        return definite(c, () => {
          const m = whole(c, 1, 3) * (wave === "Exp" ? either(c) : 1);
          return [
            linearTimesWave(coefficient(c), 0, wave, m, [skill]),
            wave === "Exp" ? NEAR_LIMITS : ANGLES.filter(([a]) => a === 0),
          ];
        });
      },
    },
    {
      key: "int.parts.mix.comes_back",
      role: "mix",
      requires: ["int.exp", "int.trig"],
      pools: sometimes("int.linear"),
      build: comesBackBuilt,
    },
  ],
  "int.parts-ln": [
    {
      key: "int.parts-ln.basic.power",
      role: "basic",
      requires: ["int.power"],
      build: (c) => powerTimesLog(coefficient(c), whole(c, 1, 5)).build(),
    },
    {
      key: "int.parts-ln.basic.reciprocal_power",
      role: "basic",
      requires: ["int.power"],
      build: (c) => powerTimesLog(coefficient(c), -whole(c, 2, 4)).build(),
    },
    {
      key: "int.parts-ln.mix.alone",
      role: "mix",
      requires: ["int.power"],
      build: (c) => logAlone(coefficient(c), whole(c, 1, 5)).build(),
    },
    {
      key: "int.parts-ln.mix.root",
      role: "mix",
      requires: ["int.power"],
      build: (c) => powerTimesLog(coefficient(c), either(c), 2).build(),
    },
    {
      key: "int.parts-ln.mix.definite",
      role: "mix",
      requires: ["int.power", "int.def"],
      build: (c) => {
        const toE = halfTheTime(c);
        return definite(c, () => [
          powerTimesLog(coefficient(c), whole(c, 1, 3)),
          toE ? [ONE_TO_E] : FROM_ONE.filter(([a]) => a === 1),
        ]);
      },
    },
  ],
  "int.divide": [
    {
      key: "int.divide.basic.linear",
      role: "basic",
      requires: ["int.power", "int.log", "int.linear"],
      build: (c) => {
        const n = whole(c, 1, 4),
          h = either(c) * whole(c, 1, 4);
        const r = remainder(c, n * h);
        const inside = linear(1, h);
        return dividedBuilt(
          A(M(n, "x"), n * h + r),
          inside.u,
          multiplePlus(n, inside.u, r),
          [term(power(0), n)],
          term(reciprocal(inside.u), r, 1, inside),
        );
      },
    },
    {
      key: "int.divide.basic.quadratic",
      role: "basic",
      requires: ["int.power", "int.log", "int.linear"],
      build: (c) => {
        const m = either(c) * whole(c, 1, 4),
          h = either(c) * whole(c, 1, 4);
        const r = remainder(c, m * h);
        const inside = linear(1, h);
        const top = A(P("x", 2), piece(m + h, 1, "x"), m * h + r),
          first = M("x", inside.u);
        return dividedBuilt(
          top,
          inside.u,
          latex(A(M(A("x", m), inside.u), r)),
          [term(power(1)), term(power(0), m)],
          term(reciprocal(inside.u), r, 1, inside),
          [
            {
              text: `Take out ${inWords(inside.u)} one term at a time.`,
              math: `${latex(top)}=${latex(A(first, piece(m, 1, "x"), m * h + r))}=${joined([latex(first), multiplePlus(m, inside.u, r)])}`,
            },
          ],
        );
      },
    },
    {
      key: "int.divide.mix.arctan",
      role: "mix",
      requires: ["int.power", "int.arc"],
      build: (c) => {
        const n = coefficient(c);
        const r = remainder(c, n);
        const bottom = A(1, P("x", 2));
        return dividedBuilt(
          A(M(n, P("x", 2)), n + r),
          bottom,
          multiplePlus(n, bottom, r),
          [term(power(0), n)],
          term(arctangent(), r),
        );
      },
    },
    {
      key: "int.divide.mix.linear_bottom",
      role: "mix",
      requires: ["int.power", "int.log", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 4);
        const n = whole(c, 1, Math.floor(9 / a)),
          b = either(c) * c.pick([1, 2, 3, 4].filter((x) => gcd(x, a) === 1));
        const r = remainder(c, n * b);
        const inside = linear(a, b);
        return dividedBuilt(
          A(M(n * a, "x"), n * b + r),
          inside.u,
          multiplePlus(n, inside.u, r),
          [term(power(0), n)],
          term(reciprocal(inside.u), r, 1, inside),
        );
      },
    },
  ],
  "int.square": [
    {
      key: "int.square.basic.arctan",
      role: "basic",
      requires: ["int.arc", "int.linear"],
      build: (c) =>
        arcDraft(coefficient(c), whole(c, 2, 3), 0, false, ARCTAN_RULE).build(),
    },
    {
      key: "int.square.basic.arcsin",
      role: "basic",
      requires: ["int.arc", "int.linear"],
      build: (c) =>
        arcDraft(
          coefficient(c),
          whole(c, 2, 3),
          0,
          true,
          "The bottom is √(a²−x²). The integral of 1/√(a²−x²) is arcsin(x/a).",
        ).build(),
    },
    {
      key: "int.square.mix.complete_arctan",
      role: "mix",
      requires: ["int.arc", "int.linear"],
      build: (c) =>
        arcDraft(
          coefficient(c),
          whole(c, 1, 2),
          either(c) * whole(c, 1, 2),
          false,
          "The bottom does not factor, so complete the square. Then use arctan.",
        ).build(),
    },
    {
      key: "int.square.mix.complete_arcsin",
      role: "mix",
      requires: ["int.arc", "int.linear"],
      build: (c) => {
        const [a, h] = c.pick([
          [1, 1],
          [2, 1],
          [3, 1],
          [2, 2],
          [3, 2],
          [3, 3],
          [4, 3],
          [4, 4],
          [5, 4],
        ] as const);
        // Without a number under the root, 2x-x² reads better than -2x-x².
        return arcDraft(
          coefficient(c),
          a,
          a === h ? -h : either(c) * h,
          true,
          "Complete the square under the root. Then use arcsin.",
        ).build();
      },
    },
  ],
  "int.partial": [
    {
      key: "int.partial.basic.number_top",
      role: "basic",
      requires: ["int.log", "int.linear"],
      build: (c) => {
        const [p, q] = c.pick(ROOT_PAIRS),
          k = coefficient(c);
        return partialDraft(
          [linear(1, -p), linear(1, -q)],
          [fraction(k, p - q), fraction(-k, p - q)],
          k,
          ONE_FOR_EACH,
        ).build();
      },
    },
    {
      key: "int.partial.basic.factor_first",
      role: "basic",
      requires: ["int.log", "int.linear"],
      build: (c) => {
        const [p, q] = c.pick(ROOT_PAIRS.filter(([a, b]) => Math.abs(a * b) <= 9));
        const factors: [Inside, Inside] = [linear(1, -p), linear(1, -q)];
        const { values, top } = numerators(c, ...factors);
        return partialDraft(
          factors,
          values,
          top,
          undefined,
          A(P("x", 2), piece(-p - q, 1, "x"), p * q),
        ).build();
      },
    },
    {
      key: "int.partial.mix.leading_coefficient",
      role: "mix",
      requires: ["int.log", "int.linear"],
      build: (c) => {
        const a = whole(c, 2, 3);
        const factors: [Inside, Inside] = [
          linear(1, either(c) * whole(c, 1, 4)),
          linear(
            a,
            either(c) * c.pick([1, 2, 3, 4, 5].filter((n) => gcd(n, a) === 1)),
          ),
        ];
        const { values, top } = numerators(c, ...factors);
        return partialDraft(factors, values, top, ONE_FOR_EACH).build();
      },
    },
    {
      key: "int.partial.mix.definite",
      role: "mix",
      requires: ["int.log", "int.linear", "int.def"],
      build: (c) =>
        definite(c, () => {
          const roots = c.pick(ROOT_PAIRS);
          const factors: [Inside, Inside] = [
            linear(1, -roots[0]),
            linear(1, -roots[1]),
          ];
          const { values, top } = numerators(c, ...factors);
          return [
            partialDraft(factors, values, top, ONE_FOR_EACH),
            // The integrand is defined on the whole interval.
            WHOLE_LIMITS.filter(([a, b]) =>
              roots.every((root) => root < Number(a) || root > Number(b)),
            ),
          ];
        }),
    },
  ],
  "int.imp-inf": [
    {
      key: "int.imp-inf.basic.power",
      role: "basic",
      pools: POWER_OR_LOG,
      build: (c) => {
        // Above one half, because the arctan template never diverges.
        const diverges = c.r() < 0.6;
        const exponent = c.pick<Ratio>(
          diverges
            ? [
                [1, 1],
                [1, 2],
              ]
            : [
                [2, 1],
                [3, 1],
                [4, 1],
                [3, 2],
              ],
        );
        return improperBuilt(() => ({
          uses: powerOrLog(exponent),
          draft: overPower(coefficient(c), exponent),
          parts: [
            ray(true, whole(c, 1, 4), diverges ? "Infinity" : 0, VANISHES),
          ],
          rule: rayRule(true),
        }));
      },
    },
    {
      key: "int.imp-inf.basic.exponential",
      role: "basic",
      requires: ["int.exp"],
      pools: sometimes("int.linear"),
      build: (c) => {
        const diverges = c.r() < 0.6,
          up = halfTheTime(c);
        const sign = up === diverges ? 1 : -1;
        const end = up ? "Infinity" : MINUS_INFINITY;
        return improperBuilt(() => {
          const m = sign * whole(c, 1, 5);
          return {
            uses: linearSkill(m),
            draft: waveDraft(coefficient(c), m),
            parts: [ray(up, whole(c, -1, 1), diverges ? end : 0, VANISHES)],
            rule: rayRule(up),
          };
        });
      },
    },
    {
      key: "int.imp-inf.basic.arctan",
      role: "basic",
      requires: ["int.arc"],
      pools: sometimes("int.square"),
      build: (c) => {
        const range = c.pick(["up", "down", "both"] as const);
        return improperBuilt(() => {
          const k = coefficient(c),
            a = whole(c, 1, 3);
          const inside = a === 1 ? "arctan b" : `arctan(b/${a})`;
          const side = (up: boolean, from: number) =>
            ray(
              up,
              from,
              piece(up ? k : -k, 2 * a, "Pi"),
              `${inside} goes to ${up ? "π/2" : "−π/2"}.`,
            );
          return {
            uses: a === 1 ? [] : ["int.square"],
            draft:
              a === 1
                ? termDraft(term(arctangent(), k))
                : arcDraft(k, a, 0, false),
            parts:
              range === "both"
                ? [side(false, 0), side(true, 0)]
                : [side(range === "up", c.pick([-a, 0, a]))],
            split:
              range === "both"
                ? "Both limits are infinite, so split the integral at 0."
                : undefined,
            rule:
              range === "both"
                ? "Both limits are infinite. Split the integral at 0. Each part needs its own limit."
                : rayRule(range === "up"),
          };
        });
      },
    },
    {
      key: "int.imp-inf.mix.substitution",
      role: "mix",
      pools: SUB_SKILLS,
      build: (c) => {
        const diverges = halfTheTime(c);
        const n = whole(c, 2, 3);
        return improperBuilt(() => {
          const k = coefficient(c),
            swap = polynomialInside(2, coefficient(c));
          return {
            uses: subSkills(diverges),
            draft: diverges
              ? logSubstitution(swap, k, false)
              : substitution({
                  source: Q(product(k, swap.factor), P(swap.u, n)),
                  ...reciprocalPower(swap.u, n),
                  swap,
                  k,
                }),
            parts: [
              ray(true, whole(c, 0, 3), diverges ? "Infinity" : 0, VANISHES),
            ],
            rule: rayRule(true, BY_SUBSTITUTION),
          };
        });
      },
    },
    {
      key: "int.imp-inf.mix.parts",
      role: "mix",
      requires: ["int.exp", "int.parts"],
      pools: sometimes("int.linear"),
      build: (c) => {
        const diverges = halfTheTime(c),
          up = halfTheTime(c);
        const sign = up === diverges ? 1 : -1;
        return improperBuilt(() => {
          const k = coefficient(c),
            size = whole(c, 1, 4);
          const part = ray(
            up,
            whole(c, -1, 1),
            diverges ? "Infinity" : 0,
            exponentialWins(up),
          );
          return {
            draft: linearTimesWave(k, 0, "Exp", sign * size),
            parts: [
              diverges
                ? {
                    ...part,
                    product: piece(
                      k,
                      size * size,
                      F("Exp", M(sign * size, "b")),
                      A(piece(size, 1, "b"), up ? -1 : 1),
                    ),
                  }
                : part,
            ],
            rule: rayRule(up, " Use parts to find the antiderivative."),
          };
        });
      },
    },
    {
      key: "int.imp-inf.mix.log_over_power",
      role: "mix",
      requires: ["int.power"],
      pools: LN_SKILLS,
      build: (c) => {
        const diverges = halfTheTime(c);
        const n = whole(c, 2, 4);
        return improperBuilt(() => {
          const k = coefficient(c);
          return {
            uses: lnSkills(diverges),
            overE: true,
            draft: diverges
              ? logOverX(k)
              : powerTimesLog(k, -n, 1, PARTS_WITH_LN),
            parts: [
              ray(
                true,
                c.pick<Expr>([1, "ExponentialE"]),
                diverges ? "Infinity" : 0,
                LOG_AT_INFINITY,
              ),
            ],
            rule: rayRule(true, LOG_METHOD),
          };
        });
      },
    },
  ],
  "int.imp-point": [
    {
      key: "int.imp-point.basic.at_zero",
      role: "basic",
      pools: POWER_OR_LOG,
      build: (c) => {
        const diverges = halfTheTime(c);
        const exponent = c.pick(diverges ? NOT_FINITE : FINITE);
        return improperBuilt(() => ({
          uses: powerOrLog(exponent),
          draft: overPower(coefficient(c), exponent),
          parts: [
            {
              limits: [0, c.pick(DISTANCES)],
              open: 0,
              end: diverges ? MINUS_INFINITY : 0,
              reason: VANISHES,
            },
          ],
          rule: POINT_RULE,
        }));
      },
    },
    {
      key: "int.imp-point.basic.at_a_limit",
      role: "basic",
      requires: ["int.linear"],
      pools: POWER_OR_LOG,
      build: (c) => {
        const diverges = halfTheTime(c),
          upper = halfTheTime(c);
        const exponent = c.pick(diverges ? NOT_FINITE : FINITE);
        const reason = VANISHES;
        return improperBuilt(() => {
          const h = whole(c, 1, 5),
            far = c.pick(DISTANCES);
          // 1/(h-x) below h, or 1/(x-h) above it.
          return {
            uses: powerOrLog(exponent),
            draft: overPower(
              coefficient(c),
              exponent,
              upper ? linear(-1, h) : linear(1, -h),
            ),
            parts: [
              upper
                ? {
                    limits: [h - far, h],
                    open: 1,
                    end: diverges ? "Infinity" : 0,
                    reason,
                  }
                : {
                    limits: [h, h + far],
                    open: 0,
                    end: diverges ? MINUS_INFINITY : 0,
                    reason,
                  },
            ],
            rule: POINT_RULE,
          };
        });
      },
    },
    {
      key: "int.imp-point.mix.inside_zero",
      role: "mix",
      pools: POWER_OR_LOG,
      build: (c) => insideBuilt(c, false),
    },
    {
      key: "int.imp-point.mix.inside_shifted",
      role: "mix",
      requires: ["int.linear"],
      pools: POWER_OR_LOG,
      build: (c) => insideBuilt(c, true),
    },
    {
      key: "int.imp-point.mix.substitution",
      role: "mix",
      pools: SUB_SKILLS,
      build: (c) => {
        const diverges = halfTheTime(c);
        return improperBuilt(() => {
          const a = whole(c, 1, 3),
            k = coefficient(c);
          const swap = polynomialInside(2, a * a, true);
          return {
            uses: subSkills(diverges),
            draft: diverges
              ? logSubstitution(swap, k, true)
              : rootSubstitution(swap, k, true),
            parts: [
              {
                limits: [whole(c, 0, a - 1), a],
                open: 1,
                end: diverges ? "Infinity" : 0,
                reason: VANISHES,
              },
            ],
            rule: `${POINT_RULE}${BY_SUBSTITUTION}`,
          };
        });
      },
    },
    {
      key: "int.imp-point.mix.log",
      role: "mix",
      requires: ["int.power"],
      pools: LN_SKILLS,
      build: (c) => {
        const diverges = halfTheTime(c),
          root = halfTheTime(c);
        return improperBuilt(() => {
          const k = coefficient(c);
          return {
            uses: lnSkills(diverges),
            draft: diverges
              ? logOverX(k)
              : root
                ? powerTimesLog(k, -1, 2, PARTS_WITH_LN)
                : logAlone(k, 1, PARTS_WITH_LN),
            parts: [
              {
                limits: [0, c.pick<Expr>([1, 2, 3, 4, "ExponentialE"])],
                open: 0,
                end: diverges ? "Infinity" : 0,
                reason: LOG_AT_ZERO,
              },
            ],
            rule: `${POINT_RULE}${LOG_METHOD}`,
          };
        });
      },
    },
  ],
};
