import type Decimal from "decimal.js";
import type { Expr, Question } from "./types";
import type { Built, Ctx, Template } from "./templates";
import {
  add as A,
  mul as M,
  div as Q,
  pow as P,
  neg as N,
  fn as F,
  evaluator,
  latex,
} from "./math";
import {
  SIZES,
  chain,
  coefficient,
  either,
  gcd,
  inWords,
  numberInWords,
  piece,
  plusMinus,
  putInTex as putInWithGuards,
  ratio,
  reduced,
  signed,
  whole,
} from "./template-tools";
import { skillById } from "./catalog";

type Place = NonNullable<Question["limit"]>;
type Side = "left" | "right";
type Step = { text: string; math: string };
const MINUS_INFINITY: Expr = ["Negate", "Infinity"];

/** A key or a one-sided limit as a formula, also ∞, −∞ and DNE. */
export const keyTex = (e: Expr): string =>
  e === "DNE" ? "\\text{DNE}" : latex(e).replace("Infinity", "\\infty");
// The point, with a small sign for one side: 2^{-}.
function goalTex(point: Expr, side?: Side): string {
  const at = keyTex(point);
  if (!side) return at;
  return `${at.includes("\\frac") ? `\\left(${at}\\right)` : at}^{${side === "left" ? "-" : "+"}}`;
}
const limTex = (point: Expr, side?: Side, variable = "x"): string =>
  `\\lim_{${variable}\\to ${goalTex(point, side)}}`;
// After the limit sign a sum, and anything that starts with a minus sign, needs parentheses.
const grouped = (e: Expr): string => {
  const tex = latex(e);
  return tex.startsWith("-") ||
    (Array.isArray(e) && ["Add", "Subtract"].includes(e[0]))
    ? `\\left(${tex}\\right)`
    : tex;
};
// A positive number in the place of x stands without parentheses: -3^{2}, 7-0^{2}.
const putInTex = (e: Expr, value: Expr): string =>
  putInWithGuards(e, value, "x", false);
const isNamed = ({ form, value }: Place): boolean =>
  form !== "one" || value !== undefined;
// What stands behind the limit sign: the formula itself, or f(x) when it is given above.
const bodyTex = (source: Expr[], limit: Place, variable: string): string =>
  isNamed(limit) ? `f(${variable})` : ` ${grouped(source[0])}`;
// The constant k stands beside x or a root without a dot: kx, k√(x+8). Before a number
// the dot stays: k·3.
const besideK = (tex: string): string =>
  tex.replace(/k\\cdot (?=[xh]|\\sqrt)/g, "k");
/** What a limit question asks: \lim_{x\to 2^{-}} and the formula, or f(x). */
export const limitPrompt = (
  source: Expr[],
  limit: Place,
  variable = "x",
): string =>
  `${limTex(limit.point, limit.side, variable)}${bodyTex(source, limit, variable)}`;
/** The formula above the question; undefined when the question holds its formula. */
export function givenTex(
  source: Expr[],
  limit: Place,
  variable = "x",
): string | undefined {
  if (!isNamed(limit)) return undefined;
  const [first, second] = source.map((e) => besideK(latex(e)));
  const f = `f(${variable})`;
  const at = latex(limit.point);
  if (limit.form === "bounds")
    return `${first}\\le ${f}\\le ${second},\\quad ${variable}\\text{ near }${at}`;
  const rows: [string, string][] =
    limit.value !== undefined
      ? [
          [first, "\\ne "],
          [latex(limit.value), "="],
        ]
      : [
          [first, limit.closed === "left" ? "\\le " : "<"],
          [second, limit.closed === "right" ? "\\ge " : ">"],
        ];
  return `${f}=\\begin{cases}${rows.map(([value, sign]) => `${value} & ${variable}${sign}${at}`).join("\\\\ ")}\\end{cases}`;
}

// The value of an expression as an ordinary number. Overflow gives ±Infinity and a
// point outside the domain gives NaN, which is what a look close to a pole needs.
function numberAt(e: Expr, values: Record<string, number> = {}): number {
  if (typeof e === "number") return e;
  if (typeof e === "string") {
    if (e === "Pi") return Math.PI;
    if (e === "ExponentialE") return Math.E;
    if (e === "Infinity") return Infinity;
    return values[e] ?? NaN;
  }
  const [op, ...args] = e;
  const [u, v] = args.map((x) => numberAt(x, values));
  switch (op) {
    case "Add":
      return args.reduce<number>((sum, x) => sum + numberAt(x, values), 0);
    case "Multiply":
      return args.reduce<number>((product, x) => product * numberAt(x, values), 1);
    case "Negate":
      return -u;
    case "Subtract":
      return u - v;
    case "Divide":
      return u / v;
    case "Power":
      return u ** v;
    case "Sqrt":
      return Math.sqrt(u);
    case "Exp":
      return Math.exp(u);
    case "Ln":
      return Math.log(u);
    case "Sin":
      return Math.sin(u);
    case "Cos":
      return Math.cos(u);
    case "Tan":
      return Math.tan(u);
    case "Cot":
      return Math.cos(u) / Math.sin(u);
    case "Sec":
      return 1 / Math.cos(u);
    case "Csc":
      return 1 / Math.sin(u);
    case "Abs":
      return Math.abs(u);
    default:
      throw Error(`A limit question cannot hold ${op}.`);
  }
}
// No closer than 1e-6: 1-cos x is then 5e-13, and an ordinary number still holds enough
// of its digits. Eight uneven distances, so that no oscillation looks settled or growing.
const DISTANCES = [1e-4, 4.3e-5, 2.1e-5, 1.1e-5, 6e-6, 3.7e-6, 1.9e-6, 1e-6];
// The same for x → ±∞. At 1e12, 9·ln x/√x is below 3e-4. An ordinary number cannot hold
// 2^x there, so farValue() works with 60 digits and an exponent of any size.
const FAR = [1e8, 4.3e8, 2.1e9, 1.1e10, 6e10, 1.7e11, 4.1e11, 1e12];
const { D: Far } = evaluator(60);
function farValue(e: Expr, variable: string, x: Decimal): Decimal {
  if (typeof e === "number") return new Far(e);
  if (e === variable) return x;
  if (e === "Pi") return Far.acos(-1);
  if (e === "ExponentialE") return Far.exp(1);
  if (typeof e === "string") return new Far(NaN);
  const [op, ...args] = e;
  const values = args.map((part) => farValue(part, variable, x));
  const [u, v] = values;
  switch (op) {
    case "Add":
      return values.reduce((sum, value) => sum.plus(value));
    case "Multiply":
      return values.reduce((product, value) => product.times(value));
    case "Negate":
      return u.neg();
    case "Subtract":
      return u.minus(v);
    case "Divide":
      return u.div(v);
    case "Power":
      return u.pow(v);
    case "Sqrt":
      return u.sqrt();
    case "Exp":
      return u.exp();
    case "Ln":
      return u.ln();
    case "Sin":
      return u.sin();
    case "Cos":
      return u.cos();
    default:
      throw Error(`A limit question for x → ±∞ cannot hold ${op}.`);
  }
}
const same = (a: number, b: number): boolean =>
  a === b || Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(a));
// Where the values close to the point go: a number, ±Infinity, or "unsettled".
function approach(values: number[]): number | "unsettled" {
  const last = values[values.length - 1];
  if (values.every((value) => Math.abs(value - last) < 0.05)) return last;
  const grows = values.every(
    (value, i) =>
      Math.sign(value) === Math.sign(last) &&
      (!i || Math.abs(value) >= Math.abs(values[i - 1])),
  );
  return grows ? Math.sign(last) * Infinity : "unsettled";
}
/** Throws when the key is not what the values close to the point, or far out, say. */
export function checkLimit(
  name: string,
  constant: boolean,
  source: Expr[],
  limit: Place,
  key: Expr,
  variable = "x",
): void {
  const { form, side, value } = limit;
  const point = numberAt(limit.point);
  if (Number.isNaN(point)) throw Error(`${name}: the point is not a number.`);
  const far = !Number.isFinite(point);
  if (far && (constant || side || form !== "one"))
    throw Error(`${name}: a limit for x → ±∞ has one formula and no side.`);
  const [first, second = first] = source;
  const near = (e: Expr, from: Side, k: number): number[] => {
    if (far) {
      const seen = FAR.map((x) =>
        farValue(e, variable, new Far(Math.sign(point) * x)).toNumber(),
      );
      if (seen.some(Number.isNaN)) throw Error(`${name}: no value far out.`);
      return seen;
    }
    const seen = DISTANCES.map((distance) =>
      numberAt(e, {
        k,
        [variable]: from === "left" ? point - distance : point + distance,
      }),
    );
    if (seen.some(Number.isNaN))
      throw Error(`${name}: no value on the ${from} of the point.`);
    return seen;
  };
  const oneSided = (from: Side, k: number): number | "unsettled" => {
    if (form !== "bounds")
      return approach(
        near(form === "pieces" && from === "right" ? second : first, from, k),
      );
    const lower = near(first, from, k),
      upper = near(second, from, k);
    const [a, b] = [approach(lower), approach(upper)];
    if (
      a === "unsettled" ||
      b === "unsettled" ||
      !same(a, b) ||
      lower.some((low, i) => low > upper[i] + 1e-12)
    )
      throw Error(`${name}: the two bounds do not hold f at the point.`);
    return a;
  };
  // Far out there is one direction only.
  const sides: Side[] = side ? [side] : far ? ["left"] : ["left", "right"];
  const found = (k = NaN): number | "DNE" => {
    const [a, b = a] = sides.map((from) => oneSided(from, k));
    return a !== "unsettled" && b !== "unsettled" && same(a, b) ? a : "DNE";
  };
  if (constant) {
    const fits = (k: number): boolean => {
      const at = found(k);
      return (
        at !== "DNE" &&
        Number.isFinite(at) &&
        (value === undefined || same(at, numberAt(value, { k })))
      );
    };
    const k = numberAt(key);
    if (
      !fits(k) ||
      [k - 1, k + 1, -k].some((other) => !same(other, k) && fits(other))
    )
      throw Error(`${name}: ${latex(key)} is not the only k.`);
    return;
  }
  const at = found();
  if (key === "DNE" ? at !== "DNE" : at === "DNE" || !same(at, numberAt(key)))
    throw Error(`${name}: the key is ${keyTex(key)}, but the numbers say ${at}.`);
}

interface Parts {
  source: Expr[];
  limit: Place;
  key: Expr;
  hint: Step;
  steps: Step[];
  // Hint step 1, when the rule of the skill does not fit the question.
  rule?: string;
  // "constant": the question asks for the k that makes f continuous.
  answerKind?: "limit" | "constant";
  variable?: "x" | "h";
}
function limitBuilt({
  source,
  limit,
  key,
  hint,
  steps,
  rule,
  answerKind = "limit",
  variable = "x",
}: Parts): Built {
  const point = numberAt(limit.point);
  // For x → ±∞ the points lie around ±4.
  const at = Number.isFinite(point) ? point : Math.sign(point) * 4;
  return {
    answerKind,
    source,
    limit,
    variable,
    answers: [key],
    intervals: [
      limit.side === "left" ? [at - 0.5, at - 0.1] : [at + 0.1, at + 0.5],
    ],
    rule,
    hint,
    steps,
  };
}

const NONZERO = [...SIZES.map((n) => -n), ...SIZES];
// Draws numbers until they are natural.
function until<T>(draw: () => T | undefined): T {
  for (let i = 0; i < 1000; i++) {
    const drawn = draw();
    if (drawn !== undefined) return drawn;
  }
  throw Error("No numbers give a natural limit.");
}
// p/q in lowest terms, for any sign of q.
const fractionOf = (p: number, q: number): Expr =>
  ratio(p * Math.sign(q), Math.abs(q));
// nπ/d
const angle = (n: number, d: number): Expr =>
  signed(n, Q(M(Math.abs(n), "Pi"), d));

// In a sentence: −1, π/2, e.
const pointInWords = (point: Expr): string =>
  latex(point)
    .replace(/\\frac\{(.+?)\}\{(.+?)\}/, "$1/$2")
    .replace("\\pi", "π")
    .replace("-", "−");
const goes = (e: Expr, to: string): string => `${latex(e)}\\to ${to}`;
const arrow = (point: Expr, side?: Side): string =>
  `x\\to ${goalTex(point, side)}`;
const zeroFrom = (sign: number): string => (sign > 0 ? "0^{+}" : "0^{-}");
const infinite = (sign: number): Expr =>
  sign > 0 ? "Infinity" : MINUS_INFINITY;
const signName = (sign: number): string => (sign > 0 ? "positive" : "negative");
const infinityName = (sign: number): string => (sign > 0 ? "∞" : "−∞");
const timesInfinity = (number: number, sign: number): string =>
  `A ${signName(number)} number times ${infinityName(sign)} gives ${infinityName(number * sign)}.`;
const direction = (side: Side): 1 | -1 => (side === "right" ? 1 : -1);
const anySide = (c: Ctx): Side => (c.r() < 0.5 ? "left" : "right");
const isBeside = (side: Side, point: Expr): string =>
  `x${side === "left" ? "<" : ">"}${latex(point)}`;

// The last lines of a two-sided question: both sides, then the answer.
function verdict(source: Expr[], limit: Place, left: Expr, right: Expr): Step[] {
  const body = bodyTex(source, limit, "x");
  const at = (side: Side, value: Expr) =>
    `${limTex(limit.point, side)}${body}=${keyTex(value)}`;
  const agree = JSON.stringify(left) === JSON.stringify(right);
  const ask = limitPrompt(source, limit);
  return [
    {
      text: agree ? "The two sides are equal." : "The two sides are different.",
      math: `${at("left", left)},\\quad ${at("right", right)}`,
    },
    agree
      ? { text: "So this number is the limit.", math: `${ask}=${keyTex(left)}` }
      : {
          text: "So the limit does not exist (DNE).",
          math: `${ask}\\text{ does not exist}`,
        },
  ];
}

// Level 1: a polynomial with its values, from the highest power down. A line with a
// negative slope starts with its positive constant: 5-x.
interface Polynomial {
  e: Expr;
  at(x: number): number;
  terms(x: number): number[];
}
function polynomial(...coefficients: number[]): Polynomial {
  const degree = coefficients.length - 1;
  const parts = coefficients.map((k, i) => ({ k, n: degree - i }));
  if (degree === 1 && coefficients[0] < 0 && coefficients[1] > 0)
    parts.reverse();
  const terms = (x: number) => parts.map(({ k, n }) => k * x ** n);
  return {
    e: A(
      ...parts.map(({ k, n }) =>
        n === 0 || k === 0 ? k : piece(k, 1, P("x", n)),
      ),
    ),
    terms,
    at: (x) => terms(x).reduce((sum, term) => sum + term, 0),
  };
}
const isSmall = ({ terms, at }: Polynomial, x: number): boolean =>
  [...terms(x), at(x)].every((n) => Math.abs(n) <= 99);
// 5·2-3=10-3=7
const workedOut = (p: Polynomial, x: number): string =>
  chain(putInTex(p.e, x), latex(A(...p.terms(x))), latex(p.at(x)));

const NOT_ZERO = "not to 0. So a number comes out.";
function polynomialBuilt(c: Ctx): Built {
  const { p, point } = until(() => {
    const point = c.pick([-4, -3, -2, -1, 1, 2, 3, 4]);
    const p =
      c.r() < 0.5
        ? polynomial(whole(c, 1, 5), plusMinus(c), plusMinus(c))
        : polynomial(whole(c, 1, 3), 0, plusMinus(c), plusMinus(c));
    return isSmall(p, point) ? { p, point } : undefined;
  });
  const source = [p.e],
    limit: Place = { point, form: "one" };
  const put = putInTex(p.e, point);
  return limitBuilt({
    source,
    limit,
    key: p.at(point),
    hint: {
      text: `A polynomial has a value everywhere. Put ${numberInWords(point)} in the place of x.`,
      math: `x=${point}:\\quad ${put}`,
    },
    steps: [
      {
        text: "A polynomial has no breaks, so substitute.",
        math: `${limitPrompt(source, limit)}=${put}`,
      },
      { text: "Work out each term, then add.", math: workedOut(p, point) },
    ],
  });
}
function quotientBuilt(c: Ctx): Built {
  const { top, bottom, point, p, q } = until(() => {
    const point = c.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const top = polynomial(whole(c, 1, 3), plusMinus(c)),
      bottom = polynomial(1, 0, plusMinus(c));
    const p = top.at(point),
      q = bottom.at(point);
    return p !== 0 && Math.abs(q) > 1
      ? { top, bottom, point, p, q }
      : undefined;
  });
  const source = [Q(top.e, bottom.e)],
    limit: Place = { point, form: "one" };
  const key = fractionOf(p, q);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `The bottom goes to ${numberInWords(q)}, ${NOT_ZERO}`,
      math: goes(bottom.e, latex(q)),
    },
    steps: [
      {
        text: "Check the bottom first. It does not go to 0.",
        math: workedOut(bottom, point),
      },
      {
        text: "So substitute in the top and in the bottom.",
        math: chain(
          limitPrompt(source, limit),
          putInTex(source[0], point),
          latex(Q(p, q)),
          latex(key),
        ),
      },
    ],
  });
}
// sin, cos or tan at nπ/d is v/w.
const TRIG_VALUES = [
  ["Sin", 1, 6, 1, 2],
  ["Sin", 1, 2, 1, 1],
  ["Sin", 5, 6, 1, 2],
  ["Sin", 3, 2, -1, 1],
  ["Cos", 1, 3, 1, 2],
  ["Cos", 1, 1, -1, 1],
  ["Cos", 2, 3, -1, 2],
  ["Cos", 2, 1, 1, 1],
  ["Tan", 1, 4, 1, 1],
  ["Tan", 3, 4, -1, 1],
] as const;
const FUNCTION_NAMES: Record<string, string> = {
  Sin: "sine",
  Cos: "cosine",
  Tan: "tangent",
};
// A function over x, at a point where the function has an exact value.
function functionBuilt(c: Ctx): Built {
  const k = coefficient(c);
  const build = (
    f: Expr,
    point: Expr,
    top: Expr,
    key: Expr,
    values: Step[],
  ): Built => {
    const source = [Q(M(k, f), "x")],
      limit: Place = { point, form: "one" };
    const ask = limitPrompt(source, limit),
      put = putInTex(source[0], point);
    const last = chain(ask, latex(Q(top, point)), latex(key));
    return limitBuilt({
      source,
      limit,
      key,
      hint: {
        text: `The bottom goes to ${pointInWords(point)}, ${NOT_ZERO}`,
        math: goes("x", latex(point)),
      },
      steps: [
        {
          text: `The bottom goes to ${pointInWords(point)}, not to 0. So substitute.`,
          math: `${ask}=${put}`,
        },
        ...values,
        ...(last === `${ask}=${put}`
          ? []
          : [{ text: "Simplify the fraction.", math: last }]),
      ],
    });
  };
  if (c.r() < 0.6) {
    const [op, n, d, v, w] = c.pick(TRIG_VALUES);
    const point = angle(n, d);
    const [up, down] = reduced(Math.abs(k * v * d), w * n);
    return build(
      F(op, "x"),
      point,
      ratio(k * v, w),
      signed(v, Q(up, M(down, "Pi"))),
      [
        {
          text: `Use the exact value of the ${FUNCTION_NAMES[op]}.`,
          math: `${latex(F(op, point))}=${latex(ratio(v, w))}`,
        },
      ],
    );
  }
  if (c.r() < 0.4)
    return build(F("Ln", "x"), "ExponentialE", k, Q(k, "ExponentialE"), [
      { text: "ln e is 1.", math: `${latex(F("Ln", "ExponentialE"))}=1` },
    ]);
  const point = whole(c, 1, 4);
  const power: Expr = point === 1 ? "ExponentialE" : F("Exp", point);
  const [up, down] = reduced(k, point);
  return build(
    F("Exp", "x"),
    point,
    M(k, power),
    Q(M(up, power), down),
    [],
  );
}
function zeroTopBuilt(c: Ctx): Built {
  const { top, bottom, point, q } = until(() => {
    const point = c.pick(NONZERO);
    const k = whole(c, 2, 4);
    const square = Math.abs(point) <= 3 && c.r() < 0.5;
    const top = square
      ? polynomial(1, 0, -point * point)
      : c.r() < 0.5 && Math.abs(k * point) <= 9
        ? polynomial(k, -k * point)
        : polynomial(1, -point);
    const b = plusMinus(c);
    const bottom = c.r() < 0.5 ? polynomial(1, b) : polynomial(1, 0, b);
    const q = bottom.at(point);
    // With b = ±a the bottom can share a factor with x²-a².
    return Math.abs(q) > 1 && Math.abs(q) <= 99 && Math.abs(b) !== Math.abs(point)
      ? { top, bottom, point, q }
      : undefined;
  });
  const source = [Q(top.e, bottom.e)],
    limit: Place = { point, form: "one" };
  return limitBuilt({
    source,
    limit,
    key: 0,
    hint: {
      text: `Only the top goes to 0. The bottom goes to ${numberInWords(q)}.`,
      math: goes(bottom.e, latex(q)),
    },
    steps: [
      {
        text: "The bottom does not go to 0. So substitute.",
        math: `${limitPrompt(source, limit)}=${putInTex(source[0], point)}`,
      },
      {
        text: "When only the top is 0, the fraction is 0.",
        math: `${limitPrompt(source, limit)}=\\frac{0}{${q}}=0`,
      },
    ],
  });
}
// (a cos x + b eˣ)/(c eˣ), or with sin x, where the trig function is 0 or 1.
function expTrigBuilt(c: Ctx): Built {
  const [op, point, v] = c.pick<[string, Expr, number]>([
    ["Cos", 0, 1],
    ["Sin", 0, 0],
    ["Cos", angle(1, 2), 0],
    ["Sin", "Pi", 0],
  ]);
  const { a, b } = until(() => {
    const a = coefficient(c),
      b = plusMinus(c);
    return a * v + b === 0 ? undefined : { a, b };
  });
  const under = whole(c, 2, 9),
    power = F("Exp", "x"),
    wave = F(op, "x");
  const source = [
    Q(A(M(a, wave), piece(b, 1, power)), M(under, power)),
  ];
  const limit: Place = { point, form: "one" };
  const ask = limitPrompt(source, limit),
    key = fractionOf(a * v + b, under),
    name = FUNCTION_NAMES[op],
    at = pointInWords(point);
  const powerAt = F("Exp", point),
    waveAt = `${latex(F(op, point))}=${v}`;
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `The ${name} and the power of e have values at ${at}. The bottom does not go to 0.`,
      math: `${goes(wave, String(v))},\\quad ${goes(power, point === 0 ? "1" : latex(powerAt))}`,
    },
    steps:
      point === 0
        ? [
            {
              text: `At 0, the ${name} is ${v} and eˣ is 1.`,
              math: `${waveAt},\\quad ${latex(powerAt)}=1`,
            },
            {
              text: `The bottom goes to ${under}, not to 0. So substitute.`,
              math: chain(
                ask,
                latex(Q(A(a * v, b), under)),
                latex(Q(a * v + b, under)),
                latex(key),
              ),
            },
          ]
        : [
            { text: `At ${at}, the ${name} is 0.`, math: waveAt },
            {
              text: "A power of e is never 0, so substitute. The two powers of e cancel.",
              math: chain(
                ask,
                latex(Q(piece(b, 1, powerAt), M(under, powerAt))),
                latex(key),
              ),
            },
          ],
  });
}
// k·e^g·√(x+b), where g goes to 0 and x+b to a square.
function rootInsideBuilt(c: Ctx): Built {
  const { point, root, b } = until(() => {
    const point = whole(c, -5, 7),
      root = whole(c, 2, 4);
    const b = root * root - point;
    return b !== 0 && Math.abs(b) <= 9 ? { point, root, b } : undefined;
  });
  const k = whole(c, 1, 5);
  const exponent =
    point === 0
      ? c.pick([P("x", 2), P("x", 3), M(whole(c, 2, 5), "x")])
      : Math.abs(point) <= 3 && c.r() < 0.5
        ? A(P("x", 2), -point * point)
        : A("x", -point);
  const inside = A("x", b);
  const source = [M(k, F("Exp", exponent), F("Sqrt", inside))];
  const limit: Place = { point, form: "one" };
  const ask = limitPrompt(source, limit);
  return limitBuilt({
    source,
    limit,
    key: k * root,
    hint: {
      text: "Look at the exponent and at the inside of the root. Each goes to a number that you can put in.",
      math: `${goes(exponent, "0")},\\quad ${goes(inside, String(root * root))}`,
    },
    steps: [
      {
        text: `The inside of the root goes to ${root * root}, which is positive. So substitute.`,
        math: `${ask}=${putInTex(source[0], point)}`,
      },
      {
        text: `e⁰ is 1, and the root of ${root * root} is ${root}.`,
        math: `${ask}=${latex(M(k, F("Exp", 0), F("Sqrt", root * root)))}=${k * root}`,
      },
    ],
  });
}

// One piece of f, with its value at the point.
interface Piece {
  e: Expr;
  value: number;
  worked: string;
}
const polynomialPiece = (p: Polynomial, x: number): Piece => ({
  e: p.e,
  value: p.at(x),
  worked: workedOut(p, x),
});
const drawPolynomial = (c: Ctx): Polynomial =>
  c.r() < 0.6
    ? polynomial(plusMinus(c), plusMinus(c))
    : polynomial(whole(c, 1, 3), plusMinus(c), plusMinus(c));
const anyPoint = (c: Ctx): number => whole(c, -5, 5);
const holdsBeside = (side: Side, point: Expr, e: Expr): string =>
  `${isBeside(side, point)}:\\quad f(x)=${besideK(latex(e))}`;
function pieceBuilt(
  c: Ctx,
  point: Expr,
  left: Piece,
  right: Piece,
  side?: Side,
): Built {
  const closed = c.pick([undefined, "left", "right"] as const);
  const source = [left.e, right.e];
  const limit: Place = {
    point,
    ...(side ? { side } : {}),
    form: "pieces",
    ...(closed ? { closed } : {}),
  };
  const at = pointInWords(point),
    ask = limitPrompt(source, limit);
  const holds = (from: Side): string =>
    holdsBeside(from, point, from === "left" ? left.e : right.e);
  if (side) {
    const used = side === "left" ? left : right,
      name = side === "left" ? "first" : "second";
    return limitBuilt({
      source,
      limit,
      key: used.value,
      rule: "For a one-sided limit, use only the formula of that side.",
      hint: {
        text: `On the ${side} of ${at}, the ${name} formula holds. Substitute into that one.`,
        math: holds(side),
      },
      steps: [
        {
          text: `x comes from the ${side}, where x is ${side === "left" ? "less" : "greater"} than ${at}. So use the ${name} formula.`,
          math: `${ask}=${limTex(point, side)} ${grouped(used.e)}`,
        },
        { text: `Substitute x = ${at}.`, math: `${ask}=${used.worked}` },
      ],
    });
  }
  return limitBuilt({
    source,
    limit,
    key: left.value === right.value ? left.value : "DNE",
    hint: {
      text: `On the left of ${at} the first formula holds, and on the right the second one. Substitute into each formula.`,
      math: `${holds("left")},\\quad ${holds("right")}`,
    },
    steps: [
      { text: "On the left, use the first formula.", math: left.worked },
      { text: "On the right, use the second formula.", math: right.worked },
      ...verdict(source, limit, left.value, right.value),
    ],
  });
}
// Two pieces with different values at the point.
const differentPieces = (c: Ctx): { point: number; pieces: [Piece, Piece] } =>
  until(() => {
    const point = anyPoint(c);
    const first = drawPolynomial(c),
      second = drawPolynomial(c);
    return isSmall(first, point) &&
      isSmall(second, point) &&
      first.at(point) !== second.at(point)
      ? {
          point,
          pieces: [
            polynomialPiece(first, point),
            polynomialPiece(second, point),
          ],
        }
      : undefined;
  });
const inAnyOrder = (c: Ctx, a: Piece, b: Piece): [Piece, Piece] =>
  c.r() < 0.5 ? [a, b] : [b, a];
function agreeBuilt(c: Ctx): Built {
  const { point, first, second } = until(() => {
    const point = anyPoint(c),
      first = drawPolynomial(c),
      slope = plusMinus(c);
    const b = first.at(point) - slope * point;
    const second = polynomial(slope, b);
    return isSmall(first, point) &&
      b !== 0 &&
      Math.abs(b) <= 9 &&
      latex(second.e) !== latex(first.e)
      ? { point, first, second }
      : undefined;
  });
  return pieceBuilt(
    c,
    point,
    ...inAnyOrder(
      c,
      polynomialPiece(first, point),
      polynomialPiece(second, point),
    ),
  );
}
// One formula, and a separate value at the point.
function dotBuilt(c: Ctx): Built {
  const { p, point } = until(() => {
    const point = anyPoint(c),
      p = drawPolynomial(c);
    return isSmall(p, point) ? { p, point } : undefined;
  });
  const key = p.at(point);
  const value = c.pick(NONZERO.filter((n) => n !== key));
  const source = [p.e],
    limit: Place = { point, form: "one", value };
  const at = numberInWords(point),
    ask = limitPrompt(source, limit);
  return limitBuilt({
    source,
    limit,
    key,
    rule: "The limit looks at x near a, not at x = a. Substitute into the formula that holds near a.",
    hint: {
      text: `The first formula holds on both sides of ${at}. The value f(${at}) does not count.`,
      math: `x\\ne ${point}:\\quad f(x)=${latex(p.e)}`,
    },
    steps: [
      {
        text: `Near ${at}, but not at ${at}, use the first formula.`,
        math: `${ask}=${limTex(point)} ${grouped(p.e)}`,
      },
      {
        text: `Substitute x = ${at}. The value f(${at}) = ${numberInWords(value)} does not change the limit.`,
        math: `${ask}=${workedOut(p, point)}`,
      },
    ],
  });
}
// Functions with a whole value at each point.
const WHOLE_VALUES: readonly [Expr, readonly [Expr, number][]][] = [
  [
    0,
    [
      [F("Exp", "x"), 1],
      [F("Cos", "x"), 1],
      [F("Sin", "x"), 0],
    ],
  ],
  [
    1,
    [
      [F("Ln", "x"), 0],
      [F("Sqrt", "x"), 1],
      [P("x", 2), 1],
    ],
  ],
  [
    "Pi",
    [
      [F("Sin", "x"), 0],
      [F("Cos", "x"), -1],
    ],
  ],
  [
    angle(1, 2),
    [
      [F("Sin", "x"), 1],
      [F("Cos", "x"), 0],
    ],
  ],
];
function functionPiecesBuilt(c: Ctx): Built {
  const [point, functions] = c.pick(WHOLE_VALUES);
  const pieceOf = (f: Expr, v: number, k: number, n: number): Piece => {
    const e = A(M(k, f), n);
    return {
      e,
      value: k * v + n,
      worked: chain(
        putInTex(e, point),
        latex(A(k * v, n)),
        latex(k * v + n),
      ),
    };
  };
  const agree = c.r() < 0.5;
  const pieces = until((): [Piece, Piece] | undefined => {
    const [f, v] = c.pick(functions);
    const [g, w] = c.pick(functions.filter(([other]) => other !== f));
    const k = coefficient(c),
      m = coefficient(c);
    const n = k * v + (agree ? 0 : plusMinus(c)) - m * w;
    return Math.abs(n) <= 9
      ? inAnyOrder(c, pieceOf(f, v, k, 0), pieceOf(g, w, m, n))
      : undefined;
  });
  return pieceBuilt(c, point, ...pieces);
}

// Level 2. The bottom of a pole: x-a, a-x or a power of it.
const RAISED: Record<number, string> = {
  1: "",
  2: "²",
  3: "³",
  4: "⁴",
  5: "⁵",
  6: "⁶",
};
const raisedInWords = (base: Expr, n: number): string =>
  n === 1
    ? inWords(base)
    : `${base === "x" ? "x" : `(${inWords(base)})`}${RAISED[n]}`;
const quotientSign = (
  top: number,
  bottom: number,
  values = "the values",
): string => {
  const sign = top * bottom;
  const name = signName(top);
  return `${name[0].toUpperCase()}${name.slice(1)} over ${signName(bottom)} is ${signName(sign)}, so ${values} go to ${infinityName(sign)}.`;
};
// The same for a pole inside e or ln, which has no line of its own about the bottom.
const insidePole = (top: number, bottom: number): string =>
  `The bottom goes to 0, so the values have no bound. ${quotientSign(top, bottom, "they")}`;
// A top that is a number goes nowhere; the sentence names it.
const topGoes = (top: Expr, value: number): string =>
  typeof top === "number" ? "" : `${goes(top, latex(value))},\\quad `;
const noBound = (point: Expr, top: Expr, value: number, bottom: Expr): Step => ({
  text: `The top ${typeof top === "number" ? "is" : "goes to"} ${numberInWords(value)}, and the bottom goes to 0. So the values have no bound.`,
  math: `${arrow(point)}:\\quad ${topGoes(top, value)}${goes(bottom, "0")}`,
});
interface Pole {
  top: Expr;
  // Where the top goes; it is not 0.
  value: number;
  base: Expr;
  n: number;
  point: number;
  side: Side;
  // The sign of the base on that side.
  sign: number;
}
// The sign of the whole bottom on that side, also as a part of a sentence.
function bottomSignOf({ base, n, point, side, sign }: Omit<Pole, "top" | "value">) {
  const even = n % 2 === 0;
  const bottomSign = even ? 1 : sign;
  const signIs = `${raisedInWords(base, even ? n : 1)} is ${signName(bottomSign)} on the ${side} of ${numberInWords(point)}`;
  return { even, bottomSign, signIs };
}
// The solution of a one-sided pole; `ask` is the question.
function poleSteps(pole: Pole, ask: string): Step[] {
  const { top, value, base, n, point, side } = pole,
    bottom = P(base, n);
  const { even, bottomSign, signIs } = bottomSignOf(pole);
  return [
    noBound(point, top, value, bottom),
    {
      text: even
        ? `${inWords(base)} is not 0 here, so its even power is positive.`
        : `${n === 1 ? "Find the sign of the bottom" : "An odd power keeps the sign"}: ${signIs}.`,
      math: `${isBeside(side, point)}:\\quad ${latex(bottom)}${bottomSign > 0 ? ">" : "<"}0`,
    },
    {
      text: quotientSign(value, bottomSign),
      math: `${ask}=${keyTex(infinite(value * bottomSign))}`,
    },
  ];
}
// The same for an even power, from both sides.
function evenSteps(
  top: Expr,
  value: number,
  base: Expr,
  n: number,
  point: number,
  ask: string,
): Step[] {
  const bottom = P(base, n);
  return [
    noBound(point, top, value, bottom),
    {
      text: `An even power is positive on both sides of ${numberInWords(point)}.`,
      math: `x\\ne ${point}:\\quad ${latex(bottom)}>0`,
    },
    {
      text: quotientSign(value, 1),
      math: `${ask}=${keyTex(infinite(value))}`,
    },
  ];
}
function poleBuilt(pole: Pole): Built {
  const { top, value, base, n, point, side } = pole,
    bottom = P(base, n);
  const source = [Q(top, bottom)],
    limit: Place = { point, side, form: "one" };
  const { bottomSign, signIs } = bottomSignOf(pole);
  return limitBuilt({
    source,
    limit,
    key: infinite(value * bottomSign),
    hint: {
      text: `Substituting gives ${numberInWords(value)} over 0, and ${signIs}.`,
      math: `${arrow(point, side)}:\\quad ${topGoes(top, value)}${goes(bottom, zeroFrom(bottomSign))}`,
    },
    steps: poleSteps(pole, limitPrompt(source, limit)),
  });
}
// x-a, or a-x for a positive a; `slope` is the sign of its slope.
function drawBase(c: Ctx, point: number): { base: Expr; slope: 1 | -1 } {
  return point > 0 && c.r() < 0.4
    ? { base: A(point, N("x")), slope: -1 }
    : { base: A("x", -point), slope: 1 };
}
// x alone is no question at 0, but x³ is.
const polePoint = (c: Ctx, n: number): number =>
  n === 1 ? c.pick(NONZERO) : whole(c, -9, 9);
function oneSideBuilt(c: Ctx): Built {
  const n = c.pick([1, 1, 3]),
    side = anySide(c),
    value = plusMinus(c),
    point = polePoint(c, n);
  const { base, slope } = drawBase(c, point);
  const sign = slope * direction(side);
  return poleBuilt({ top: value, value, base, n, point, side, sign });
}
function topSignBuilt(c: Ctx): Built {
  const side = anySide(c);
  const { n, point, value } = until(() => {
    const n = whole(c, 1, 3),
      point = polePoint(c, n),
      value = plusMinus(c);
    return Math.abs(point - value) <= 9 ? { n, point, value } : undefined;
  });
  return poleBuilt({
    top: A("x", value - point),
    value,
    base: A("x", -point),
    n,
    point,
    side,
    sign: direction(side),
  });
}
function evenBuilt(c: Ctx): Built {
  const n = c.pick([2, 4]),
    point = whole(c, -9, 9),
    value = plusMinus(c);
  const base = A("x", -point),
    bottom = P(base, n);
  const source = [Q(value, bottom)],
    limit: Place = { point, form: "one" };
  const at = numberInWords(point);
  return limitBuilt({
    source,
    limit,
    key: infinite(value),
    hint: {
      text: `Substituting gives ${numberInWords(value)} over 0, and ${raisedInWords(base, n)} is positive on both sides of ${at}.`,
      math: `${arrow(point)}:\\quad ${goes(bottom, zeroFrom(1))}`,
    },
    steps: evenSteps(value, value, base, n, point, limitPrompt(source, limit)),
  });
}
function oddBuilt(c: Ctx): Built {
  const n = c.pick([1, 3]),
    point = polePoint(c, n),
    value = plusMinus(c);
  const { base, slope } = drawBase(c, point);
  const bottom = P(base, n);
  const source = [Q(value, bottom)],
    limit: Place = { point, form: "one" };
  const at = numberInWords(point),
    name = raisedInWords(base, n);
  const signAt = (side: Side) => slope * direction(side);
  const goal = (side: Side) =>
    `${arrow(point, side)}:\\quad ${goes(bottom, zeroFrom(signAt(side)))}`;
  const compared = (side: Side) =>
    `${isBeside(side, point)}:\\quad ${latex(bottom)}${signAt(side) > 0 ? ">" : "<"}0`;
  return limitBuilt({
    source,
    limit,
    key: "DNE",
    hint: {
      text: `Substituting gives ${numberInWords(value)} over 0, and ${name} changes its sign at ${at}. Look at each side.`,
      math: `${goal("left")},\\quad ${goal("right")}`,
    },
    steps: [
      noBound(point, value, value, bottom),
      {
        text: `The bottom is ${signName(signAt("left"))} on the left of ${at} and ${signName(signAt("right"))} on the right.`,
        math: `${compared("left")},\\quad ${compared("right")}`,
      },
      ...verdict(
        source,
        limit,
        infinite(value * signAt("left")),
        infinite(value * signAt("right")),
      ),
    ],
  });
}
// The function as top over bottom, in words too, and the zeros nπ/d of the bottom.
const COS_ZEROS = [
  [1, 2],
  [-1, 2],
  [3, 2],
] as const;
const SIN_ZEROS = [
  [0, 1],
  [1, 1],
  [-1, 1],
  [2, 1],
] as const;
const TRIG_POLES = [
  ["Tan", "Sin", "Cos", COS_ZEROS],
  ["Sec", undefined, "Cos", COS_ZEROS],
  ["Cot", "Cos", "Sin", SIN_ZEROS],
  ["Csc", undefined, "Sin", SIN_ZEROS],
] as const;
function trigPoleBuilt(c: Ctx): Built {
  const [op, up, down, zeros] = c.pick(TRIG_POLES);
  const [n, d] = c.pick<readonly [number, number]>(zeros);
  const point = angle(n, d),
    side = anySide(c),
    k = coefficient(c);
  const top = up ? M(k, F(up, "x")) : k,
    bottom = F(down, "x");
  const at = numberAt(point);
  const value = Math.round(numberAt(top, { x: at }));
  const sign = Math.sign(numberAt(bottom, { x: at + 0.1 * direction(side) }));
  const source = [M(k, F(op, "x"))],
    limit: Place = { point, side, form: "one" };
  const name = `${op.toLowerCase()} x`,
    bottomName = `${down.toLowerCase()} x`,
    topName = up ? `${up.toLowerCase()} x` : "1";
  // Further away the sign changes again.
  const signIs = `${bottomName} is ${signName(sign)} just to the ${side} of ${pointInWords(point)}`;
  return limitBuilt({
    source,
    limit,
    key: infinite(value * sign),
    rule: `Write the function as a fraction with sine and cosine. ${skillById("lim.pole").rule}`,
    hint: {
      text: `${name} is ${topName} over ${bottomName}. Substituting gives ${numberInWords(value)} over 0, and ${signIs}.`,
      math: `${arrow(point, side)}:\\quad ${topGoes(top, value)}${goes(bottom, zeroFrom(sign))}`,
    },
    steps: [
      {
        text: `Write ${name} as a fraction.`,
        math: `${latex(source[0])}=${latex(Q(top, bottom))}`,
      },
      noBound(point, top, value, bottom),
      {
        text: `Find the sign of the bottom: ${signIs}.`,
        math: `${arrow(point, side)}:\\quad ${goes(bottom, zeroFrom(sign))}`,
      },
      {
        text: quotientSign(value, sign),
        math: `${limitPrompt(source, limit)}=${keyTex(infinite(value * sign))}`,
      },
    ],
  });
}
// k/(e^g-1) or k/(1-e^g), where g goes to 0 and rises.
function expBottomBuilt(c: Ctx): Built {
  const side = anySide(c),
    value = plusMinus(c),
    flipped = c.r() < 0.4;
  const point = c.r() < 0.5 ? 0 : c.pick(NONZERO);
  const exponent = point === 0 ? M(coefficient(c), "x") : A("x", -point);
  const power = F("Exp", exponent);
  const bottom = flipped ? A(1, N(power)) : A(power, -1);
  const up = direction(side),
    sign = flipped ? -up : up;
  const source = [Q(value, bottom)],
    limit: Place = { point, side, form: "one" };
  const where = `On the ${side} of ${numberInWords(point)}`,
    size = up > 0 ? "greater" : "less",
    than = up > 0 ? ">" : "<";
  return limitBuilt({
    source,
    limit,
    key: infinite(value * sign),
    hint: {
      text: `Substituting gives ${numberInWords(value)} over 0, because e⁰ is 1. ${where}, the power of e is ${size} than 1.`,
      math: `${arrow(point, side)}:\\quad ${goes(bottom, zeroFrom(sign))}`,
    },
    steps: [
      noBound(point, value, value, bottom),
      {
        text: `${where}, the exponent is ${signName(up)}. So the power of e is ${size} than 1.`,
        // At 0 the exponent x says the same as the side.
        math: `${isBeside(side, point)}:\\quad ${exponent === "x" ? "" : `${latex(exponent)}${than}0,\\quad `}${latex(power)}${than}1`,
      },
      {
        text: `So the bottom is ${signName(sign)}.`,
        math: `${isBeside(side, point)}:\\quad ${latex(bottom)}${sign > 0 ? ">" : "<"}0`,
      },
      {
        text: quotientSign(value, sign),
        math: `${limitPrompt(source, limit)}=${keyTex(infinite(value * sign))}`,
      },
    ],
  });
}

const LN_AT_ZERO = "ln u goes to −∞ when u goes to 0 from the right.";
const LN_AT_INFINITY = "ln u goes to ∞ when u goes to ∞.";
// An inside that is positive on one side of its zero only.
function drawInside(c: Ctx, side: Side, slope: number) {
  const point =
    side === "right"
      ? c.pick([0, ...NONZERO].filter((n) => Math.abs(n * slope) <= 9))
      : c.pick([0, ...SIZES].filter((n) => n * slope <= 9));
  const m = slope * direction(side);
  return { point, inside: polynomial(m, -m * point).e };
}
// k·ln(inside)
function lnBuilt(c: Ctx): Built {
  const side = anySide(c),
    k = plusMinus(c);
  const { point, inside } = drawInside(c, side, c.pick([1, 2, 3, 4, 5]));
  const ln = F("Ln", inside);
  const source = [piece(k, 1, ln)],
    limit: Place = { point, side, form: "one" };
  const last = `${limitPrompt(source, limit)}=${keyTex(infinite(-k))}`;
  const where = `on the ${side} of ${numberInWords(point)}`,
    name = inWords(inside);
  return limitBuilt({
    source,
    limit,
    key: infinite(-k),
    hint: {
      text: `Substituting gives ln 0, which has no value. The inside is positive ${where} and goes to 0.`,
      math: `${arrow(point, side)}:\\quad ${goes(inside, zeroFrom(1))}`,
    },
    steps: [
      {
        text: `The inside goes to 0, and ${name} is positive ${where}.`,
        math: `u=${latex(inside)},\\quad u\\to ${zeroFrom(1)}`,
      },
      ...(k === 1
        ? [{ text: LN_AT_ZERO, math: last }]
        : [
            {
              text: LN_AT_ZERO,
              math: `${limTex(point, side)} ${latex(ln)}=-\\infty`,
            },
            {
              text: `Multiply by ${numberInWords(k)}. ${timesInfinity(k, -1)}`,
              math: last,
            },
          ]),
    ],
  });
}
// e^(k/(x-a))
function expPoleBuilt(c: Ctx): Built {
  const side = anySide(c),
    goal = either(c),
    point = whole(c, -9, 9);
  const base = A("x", -point),
    sign = direction(side),
    k = goal * sign * coefficient(c);
  const exponent = signed(k, Q(Math.abs(k), base));
  const source = [F("Exp", exponent)],
    limit: Place = { point, side, form: "one" };
  const key: Expr = goal > 0 ? "Infinity" : 0;
  const at = numberInWords(point),
    end = infinityName(goal);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `The exponent is ${numberInWords(k)} over 0, and ${inWords(base)} is ${signName(sign)} on the ${side} of ${at}. First see where the exponent goes.`,
      math: `${arrow(point, side)}:\\quad ${goes(exponent, keyTex(infinite(goal)))}`,
    },
    steps: [
      {
        text: `Look at the exponent first. ${insidePole(k, sign)}`,
        math: `${limTex(point, side)} ${grouped(exponent)}=${keyTex(infinite(goal))}`,
      },
      {
        text: `eᵘ goes to ${goal > 0 ? "∞" : "0"} when u goes to ${end}.`,
        math: `${limitPrompt(source, limit)}=${keyTex(key)}`,
      },
    ],
  });
}
// ln(m/(x-a)²) or ln(m(x-a)²)
function lnSquareBuilt(c: Ctx): Built {
  const over = c.r() < 0.5,
    n = c.pick([2, 4]),
    m = coefficient(c),
    point = whole(c, -9, 9);
  const base = A("x", -point),
    square = P(base, n);
  const inside = over ? Q(m, square) : M(m, square);
  const source = [F("Ln", inside)],
    limit: Place = { point, form: "one" };
  const key = infinite(over ? 1 : -1);
  const at = numberInWords(point),
    name = raisedInWords(base, n);
  return limitBuilt({
    source,
    limit,
    key,
    rule: `${skillById("lim.pole-fn").rule} ${LN_AT_INFINITY}`,
    hint: {
      text: over
        ? `The inside is ${m} over 0, and ${name} is positive on both sides of ${at}. First see where the inside goes.`
        : `The inside goes to 0, and ${name} is positive on both sides of ${at}.`,
      math: `${arrow(point)}:\\quad ${goes(inside, over ? "\\infty" : zeroFrom(1))}`,
    },
    steps: [
      {
        text: `An even power is positive on both sides of ${at}.`,
        math: `x\\ne ${point}:\\quad ${latex(square)}>0`,
      },
      {
        text: over
          ? `Look at the inside first. ${insidePole(1, 1)}`
          : "So the inside goes to 0 from the right.",
        math: over
          ? `${limTex(point)} ${latex(inside)}=\\infty`
          : `u=${latex(inside)},\\quad u\\to ${zeroFrom(1)}`,
      },
      {
        text: over ? LN_AT_INFINITY : LN_AT_ZERO,
        math: `${limitPrompt(source, limit)}=${keyTex(key)}`,
      },
    ],
  });
}
// k/(m+e^(j/(x-a)))
function expBothBuilt(c: Ctx): Built {
  const k = coefficient(c),
    m = coefficient(c),
    j = either(c) * whole(c, 1, 3),
    point = whole(c, -9, 9);
  const base = A("x", -point),
    exponent = signed(j, Q(Math.abs(j), base)),
    power = F("Exp", exponent),
    bottom = A(m, power);
  const source = [Q(k, bottom)],
    limit: Place = { point, form: "one" };
  const signAt = (side: Side) => j * direction(side);
  const valueAt = (side: Side): Expr => (signAt(side) > 0 ? 0 : ratio(k, m));
  const goal = (side: Side) =>
    `${arrow(point, side)}:\\quad ${goes(exponent, keyTex(infinite(signAt(side))))}`;
  const sideStep = (side: Side): Step => {
    const up = signAt(side) > 0;
    return {
      text: `On the ${side}, the exponent goes to ${infinityName(signAt(side))}. So the power of e goes to ${up ? "∞, and the fraction goes to 0" : "0"}.`,
      math: `${arrow(point, side)}:\\quad ${goes(power, up ? "\\infty" : "0")},\\quad ${goes(bottom, up ? "\\infty" : String(m))}`,
    };
  };
  return limitBuilt({
    source,
    limit,
    key: "DNE",
    hint: {
      text: `The exponent is ${numberInWords(j)} over 0, and ${inWords(base)} changes its sign at ${numberInWords(point)}. Look at each side.`,
      math: `${goal("left")},\\quad ${goal("right")}`,
    },
    steps: [
      sideStep("left"),
      sideStep("right"),
      ...verdict(source, limit, valueAt("left"), valueAt("right")),
    ],
  });
}
// (x-b)·ln(x-a), or with ln(a-x)
function lnFactorBuilt(c: Ctx): Built {
  // The sign is drawn first: a point on one side of 0 would favour one sign.
  const side = anySide(c),
    sign = either(c);
  const { point, inside, value } = until(() => {
    const drawn = drawInside(c, side, 1),
      value = sign * coefficient(c);
    return Math.abs(drawn.point - value) <= 9 ? { ...drawn, value } : undefined;
  });
  const factor = A("x", value - point),
    ln = F("Ln", inside);
  const source = [M(factor, ln)],
    limit: Place = { point, side, form: "one" };
  const key = infinite(-value);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `Substituting gives ${numberInWords(value)} times ln 0. The inside of ln is positive on the ${side} of ${numberInWords(point)} and goes to 0.`,
      math: `${arrow(point, side)}:\\quad ${goes(factor, latex(value))},\\quad ${goes(inside, zeroFrom(1))}`,
    },
    steps: [
      { text: LN_AT_ZERO, math: `${limTex(point, side)} ${latex(ln)}=-\\infty` },
      {
        text: `The other factor goes to ${numberInWords(value)}, which is ${signName(value)}.`,
        math: `${limTex(point, side)} ${grouped(factor)}=${value}`,
      },
      {
        text: timesInfinity(value, -1),
        math: `${limitPrompt(source, limit)}=${keyTex(key)}`,
      },
    ],
  });
}

// Level 3. Substituting gives 0 over 0, so the solution rewrites the formula first.
const ZERO_OVER_ZERO = "Substituting gives 0 over 0.";
const bothToZero = (limit: Place, top: Expr, bottom: Expr): string =>
  `${arrow(limit.point, limit.side)}:\\quad ${goes(top, "0")},\\quad ${goes(bottom, "0")}`;
const minus = (a: number): Expr => A("x", -a);
const valueAt = (e: Expr, x: Expr): number => numberAt(e, { x: numberAt(x) });
// (x-a)(x-b), multiplied out
const quadratic = (a: number, b: number): Expr =>
  polynomial(1, -(a + b), a * b).e;
// The question as the limit of another formula.
const rewritten = (source: Expr[], limit: Place, e: Expr): string =>
  `${limitPrompt(source, limit)}=${limTex(limit.point, limit.side)} ${grouped(e)}`;
function cancelled(
  source: Expr[],
  limit: Place,
  name: string,
  left: Expr,
  often = "",
): Step {
  const at = pointInWords(limit.point);
  return {
    text: `Near ${at}, but not at ${at}, ${name} is not 0. So cancel it${often}.`,
    math: rewritten(source, limit, left),
  };
}
const substituted = (
  source: Expr[],
  limit: Place,
  left: Expr,
  ...values: Expr[]
): Step => ({
  text: "Substitute again.",
  math: chain(
    limitPrompt(source, limit),
    putInTex(left, limit.point),
    ...values.map(latex),
  ),
});
// Another zero b for (x-a)(x-b); often -a, which gives x²-a².
function otherZero(c: Ctx, a: number, not?: number): number {
  if (c.r() < 0.4 && -a !== not) return -a;
  return until(() => {
    const b = c.pick(NONZERO);
    return b !== a && b !== not && Math.abs(a + b) <= 9 && Math.abs(a * b) <= 64
      ? b
      : undefined;
  });
}

// A quotient whose top and bottom hold the same factor; each list holds `factor` once.
interface Shared {
  top: Expr[];
  bottom: Expr[];
  factor: Expr;
}
function factorSteps(
  source: Expr[],
  limit: Place,
  { top, bottom, factor }: Shared,
): { key: Expr; steps: Step[] } {
  const [up, down] = [top, bottom].map((factors) =>
    M(...factors.filter((e) => e !== factor)),
  );
  const [p, q] = [up, down].map((e) => valueAt(e, limit.point));
  const key = fractionOf(p, q),
    left = Q(up, down);
  const parts = [
    ...(top.length > 1 ? ["the top"] : []),
    ...(bottom.length > 1 ? ["the bottom"] : []),
  ];
  return {
    key,
    steps: [
      {
        text: `Factor ${parts.join(" and ")}.`,
        math: `${latex(source[0])}=${latex(Q(M(...top), M(...bottom)))}`,
      },
      cancelled(source, limit, inWords(factor), left),
      substituted(source, limit, left, Q(p, q), key),
    ],
  };
}
function factorBuilt(
  top: Expr,
  bottom: Expr,
  shared: Shared,
  point: number,
  firstSteps: Step[] = [],
): Built {
  const source = [Q(top, bottom)],
    limit: Place = { point, form: "one" };
  const { key, steps } = factorSteps(source, limit, shared);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} Both are polynomials, so both have the factor ${inWords(shared.factor)}.`,
      math: bothToZero(limit, top, bottom),
    },
    steps: [...firstSteps, ...steps],
  });
}
function differenceBuilt(c: Ctx): Built {
  const a = c.pick(NONZERO),
    factor = minus(a),
    square = quadratic(a, -a),
    split = [factor, minus(-a)];
  return c.r() < 0.6
    ? factorBuilt(square, factor, { top: split, bottom: [factor], factor }, a)
    : factorBuilt(factor, square, { top: [factor], bottom: split, factor }, a);
}
function trinomialBuilt(c: Ctx): Built {
  const a = c.pick(NONZERO),
    b = otherZero(c, a),
    d = otherZero(c, a, b),
    factor = minus(a);
  return factorBuilt(
    quadratic(a, b),
    quadratic(a, d),
    { top: [factor, minus(b)], bottom: [factor, minus(d)], factor },
    a,
  );
}
// x(x-a)(x-b) over x-a, or upside down
function cubicBuilt(c: Ctx): Built {
  const { a, b } = until(() => {
    const a = c.pick(NONZERO),
      b = otherZero(c, a);
    return Math.abs(a * (a - b)) <= 99 ? { a, b } : undefined;
  });
  const cubic = polynomial(1, -(a + b), a * b, 0).e,
    factor = minus(a),
    split = ["x", factor, minus(b)],
    under = c.r() < 0.6;
  const takeOut: Step[] = [
    {
      text: `Take x out of the ${under ? "bottom" : "top"} first.`,
      math: `${latex(cubic)}=${latex(M("x", quadratic(a, b)))}`,
    },
  ];
  return under
    ? factorBuilt(factor, cubic, { top: [factor], bottom: split, factor }, a, takeOut)
    : factorBuilt(cubic, factor, { top: split, bottom: [factor], factor }, a, takeOut);
}
// (x-a)(x-b) over (x-a)² or (x-a)³: a pole is left after the cancelling.
function stillZeroBuilt(c: Ctx): Built {
  const { a, value } = until(() => {
    const a = c.pick(NONZERO),
      value = plusMinus(c),
      b = a - value;
    return Math.abs(b) <= 9 && Math.abs(a + b) <= 9 && Math.abs(a * b) <= 64
      ? { a, value }
      : undefined;
  });
  const n = c.pick([2, 2, 3]),
    base = minus(a),
    other = minus(a - value),
    top = quadratic(a, a - value),
    bottom = P(base, n);
  const side = n === 2 ? anySide(c) : undefined;
  const source = [Q(top, bottom)],
    limit: Place = { point: a, ...(side ? { side } : {}), form: "one" };
  const ask = limitPrompt(source, limit),
    name = inWords(base),
    sign = side ? direction(side) : 1;
  return limitBuilt({
    source,
    limit,
    key: infinite(value * sign),
    hint: {
      text: `${ZERO_OVER_ZERO} The top has the factor ${name} once, and the bottom has it ${n === 2 ? "twice" : "three times"}.`,
      math: bothToZero(limit, top, bottom),
    },
    steps: [
      {
        text: "Factor the top.",
        math: `${latex(top)}=${latex(M(base, other))}`,
      },
      cancelled(source, limit, name, Q(other, P(base, n - 1)), " once"),
      ...(side
        ? poleSteps({ top: other, value, base, n: 1, point: a, side, sign }, ask)
        : evenSteps(other, value, base, 2, a, ask)),
    ],
  });
}
// The bottom holds m·S(x), which is v at nπ/d. The top is 1-(m·S(x))², written with the
// other function: cos²x, or 4cos²x-3 for m = 2.
const TRIG_FACTORS = [
  ["Sin", 1, 1, 1, 2],
  ["Sin", 1, -1, 3, 2],
  ["Sin", 1, -1, -1, 2],
  ["Cos", 1, 1, 0, 1],
  ["Cos", 1, 1, 2, 1],
  ["Cos", 1, -1, 1, 1],
  ["Cos", 1, -1, -1, 1],
] as const;
const HALF_FACTORS = [
  ["Sin", 2, 1, 1, 6],
  ["Sin", 2, 1, 5, 6],
  ["Sin", 2, -1, -1, 6],
  ["Sin", 2, -1, 7, 6],
  ["Cos", 2, 1, 1, 3],
  ["Cos", 2, 1, -1, 3],
  ["Cos", 2, -1, 2, 3],
  ["Cos", 2, -1, 4, 3],
] as const;
function trigFactorBuilt(c: Ctx): Built {
  const half = c.r() < 0.25;
  const [op, m, v, n, d] = half ? c.pick(HALF_FACTORS) : c.pick(TRIG_FACTORS);
  const k = half ? 1 : coefficient(c),
    point = angle(n, d),
    at = pointInWords(point);
  const own = M(m, F(op, "x")),
    other = F(op === "Sin" ? "Cos" : "Sin", "x"),
    name = FUNCTION_NAMES[op];
  const less = A(1, N(own)),
    more = A(1, own);
  // The bottom is `gone` or its opposite, and `stays` is left of the top.
  const [gone, stays] = v > 0 ? [less, more] : [more, less];
  const opposite = v > 0 && c.r() < 0.5;
  const top = half ? A(M(4, P(other, 2)), -3) : M(k, P(other, 2)),
    bottom = opposite ? A(own, -1) : gone;
  const source = [Q(top, bottom)],
    limit: Place = { point, form: "one" };
  const front = opposite ? -k : k,
    left = M(front, stays),
    key = 2 * front;
  const ownInWords = `${m === 1 ? "" : `${m} `}${op.toLowerCase()} x`,
    goneInWords = `1 ${v > 0 ? "−" : "+"} ${ownInWords}`;
  const square = A(1, N(P(F(op, "x"), 2)));
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} The bottom has only the ${name}, so write the top with the ${name} too.`,
      math: bothToZero(limit, top, bottom),
    },
    steps: [
      {
        text: "Use sin²x + cos²x = 1 in the top.",
        math: half
          ? `${latex(top)}=${latex(A(M(4, square), -3))}=${latex(A(1, N(M(4, P(F(op, "x"), 2)))))}`
          : `${latex(P(other, 2))}=${latex(square)}`,
      },
      {
        text: "This is a difference of squares.",
        math: `${latex(half ? A(1, N(M(4, P(F(op, "x"), 2)))) : square)}=${latex(M(less, more))}`,
      },
      ...(opposite
        ? [
            {
              text: `The bottom is the opposite of ${goneInWords}.`,
              math: `${latex(bottom)}=${latex(M(-1, gone))}`,
            },
          ]
        : []),
      cancelled(source, limit, goneInWords, left),
      {
        text: `Substitute again. At ${at}, ${ownInWords} is ${numberInWords(v)}.`,
        math: chain(
          limitPrompt(source, limit),
          latex(M(front, A(1, 1))),
          latex(key),
        ),
      },
    ],
  });
}

// k/u ± k/size, where u goes to ±size: over one denominator the top is `factored`.
interface SmallFractions {
  k: number;
  size: number;
  sign: 1 | -1;
  under: Expr;
}
const smallFractions = ({ k, size, sign, under }: SmallFractions): Expr =>
  A(Q(k, under), signed(sign, Q(k, size)));
function oneFraction(
  small: SmallFractions,
  factored: Expr,
  place: "top" | "bottom",
): Step[] {
  const { k, size, sign, under } = small;
  const common = M(size, under),
    second = M(k, under);
  return [
    {
      text: `Write the small fractions in the ${place} over one common denominator.`,
      math: `${latex(smallFractions(small))}=${latex(A(Q(k * size, common), signed(sign, Q(second, common))))}`,
    },
    {
      text: `${sign < 0 ? "Subtract" : "Add"} them, then simplify the ${place}.`,
      math: chain(
        latex(Q(A(k * size, signed(sign, second)), common)),
        latex(Q(factored, common)),
      ),
    },
  ];
}
const dividedBy = (
  source: Expr[],
  limit: Place,
  factor: Expr,
  e: Expr,
): Step => ({
  text: `Divide by ${inWords(factor)}: it goes into the bottom.`,
  math: rewritten(source, limit, e),
});
const smallFractionsHint = (place: "top" | "bottom"): string =>
  `${ZERO_OVER_ZERO} Work on the small fractions in the ${place} first.`;
// (k/x-k/a)/(x-a), or (k/(x+a)-k/a)/x with the point 0
function fractionBuilt(c: Ctx, atZero: boolean, upsideDown = false): Built {
  const a = c.pick(NONZERO),
    size = Math.abs(a),
    sign = a > 0 ? -1 : 1;
  const k = c.pick([1, 2, 3, 4, 5].filter((n) => gcd(n, size) === 1));
  const under = atZero ? A("x", a) : "x",
    factor = atZero ? "x" : minus(a),
    point = atZero ? 0 : a;
  const small = { k, size, sign, under } as const;
  const both = smallFractions(small),
    factored = M(sign * k, factor),
    common = M(size, under);
  const limit: Place = { point, form: "one" };
  const place = upsideDown ? "bottom" : "top";
  const source = [upsideDown ? Q(factor, both) : Q(both, factor)];
  const withFactor = M(size, under, factor);
  const left = upsideDown
    ? Q(M(sign * size, under), k)
    : Q(sign * k, common);
  const [p, q] = upsideDown ? [sign * size * a, k] : [sign * k, size * a];
  const key = fractionOf(p, q);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: smallFractionsHint(place),
      math: upsideDown
        ? bothToZero(limit, factor, both)
        : bothToZero(limit, both, factor),
    },
    steps: [
      ...oneFraction(small, factored, place),
      upsideDown
        ? {
            text: "To divide by a fraction, multiply by its reciprocal.",
            math: rewritten(source, limit, Q(withFactor, factored)),
          }
        : dividedBy(source, limit, factor, Q(factored, withFactor)),
      cancelled(source, limit, inWords(factor), left),
      substituted(source, limit, left, Q(p, q), key),
    ],
  });
}
// (k/x²-k/a²)/(x-a)
function squareFractionBuilt(c: Ctx): Built {
  const a = either(c) * whole(c, 1, 3),
    size = a * a;
  const k = c.pick(SIZES.filter((n) => gcd(n, size) === 1));
  const under = P("x", 2),
    factor = minus(a),
    other = minus(-a);
  const small = { k, size, sign: -1, under } as const;
  const both = smallFractions(small),
    factored = M(-k, factor, other),
    common = M(size, under);
  const source = [Q(both, factor)],
    limit: Place = { point: a, form: "one" };
  const left = Q(M(-k, other), common),
    key = fractionOf(-2 * k, a ** 3);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: smallFractionsHint("top"),
      math: bothToZero(limit, both, factor),
    },
    steps: [
      ...oneFraction(small, factored, "top"),
      dividedBy(source, limit, factor, Q(factored, M(size, under, factor))),
      cancelled(source, limit, inWords(factor), left),
      substituted(source, limit, left, Q(-2 * k * a, size * size), key),
    ],
  });
}

// A quotient with √inside-root, or root-√inside, where the inside goes to `square`.
interface Conjugate {
  inside: Expr;
  root: Expr;
  square: number;
  point: number;
  onTop: boolean;
  flipped: boolean;
  // The other part of the quotient is `rest` times x-point; `split` shows its factors.
  other: Expr;
  rest: Expr;
  split?: Expr;
}
function conjugateBuilt(parts: Conjugate): Built {
  const { inside, root, square, point, onTop, flipped, other, rest, split } =
    parts;
  const sign = flipped ? -1 : 1,
    factor = minus(point),
    radical = F("Sqrt", inside);
  const difference = flipped ? A(root, N(radical)) : A(radical, N(root)),
    sum = flipped ? A(root, radical) : A(radical, root);
  const source = [onTop ? Q(difference, other) : Q(other, difference)],
    limit: Place = { point, form: "one" };
  const product = M(difference, sum),
    longer = M(other, sum);
  const radicalInWords = inside === "x" ? "√x" : `√(${inWords(inside)})`,
    rootInWords = typeof root === "number" ? String(root) : `√${square}`;
  const pair = (between: string) =>
    (flipped ? [rootInWords, radicalInWords] : [radicalInWords, rootInWords]).join(
      ` ${between} `,
    );
  const squares = flipped
    ? A(P(root, 2), N(P(radical, 2)))
    : A(P(radical, 2), N(P(root, 2)));
  const signedSum =
    typeof rest === "number" ? M(sign * rest, sum) : M(sign, rest, sum);
  const left = onTop ? Q(sign, M(rest, sum)) : signedSum;
  const restAt = valueAt(rest, point),
    sumAt: Expr = typeof root === "number" ? 2 * root : M(2, root);
  const last = onTop ? Q(sign, M(restAt, sumAt)) : M(sign * restAt, sumAt);
  let key: Expr;
  if (typeof root === "number")
    key = onTop
      ? fractionOf(sign, restAt * 2 * root)
      : sign * restAt * 2 * root;
  else
    key = onTop
      ? signed(sign * restAt, Q(1, M(2 * Math.abs(restAt), root)))
      : M(sign * restAt * 2, root);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} The square ${typeof root === "number" ? "root is" : "roots are"} in the ${onTop ? "top" : "bottom"}, and the conjugate of ${pair("−")} is ${pair("+")}.`,
      math: onTop
        ? bothToZero(limit, difference, other)
        : bothToZero(limit, other, difference),
    },
    steps: [
      {
        text: `Multiply the top and the bottom by the conjugate, ${pair("+")}.`,
        math: `${latex(source[0])}=${latex(onTop ? Q(product, longer) : Q(longer, product))}`,
      },
      {
        text: "The product of the conjugates has no square root: (a − b)(a + b) = a² − b².",
        math: chain(
          latex(product),
          latex(squares),
          latex(flipped ? A(square, N(inside)) : A(inside, -square)),
          latex(M(sign, factor)),
        ),
      },
      ...(split === undefined
        ? []
        : [
            {
              text: `Factor the ${onTop ? "bottom" : "top"}.`,
              math: `${latex(other)}=${latex(split)}`,
            },
          ]),
      cancelled(source, limit, inWords(factor), left),
      substituted(source, limit, left, last, key),
    ],
  });
}
// √(x+b) that goes to a whole number
function drawRoot(c: Ctx, points: readonly number[]) {
  return until(() => {
    const root = whole(c, 1, 4),
      point = c.pick(points);
    const b = root * root - point;
    return Math.abs(b) <= 9
      ? { point, root, square: root * root, inside: A("x", b) }
      : undefined;
  });
}
const conjugateNumber = (c: Ctx): number => (c.r() < 0.5 ? 1 : coefficient(c));
function conjugateBottomBuilt(c: Ctx): Built {
  const drawn = drawRoot(c, [0, ...NONZERO]),
    rest = conjugateNumber(c);
  return conjugateBuilt({
    ...drawn,
    onTop: false,
    flipped: c.r() < 0.3,
    other: M(rest, minus(drawn.point)),
    rest,
  });
}
function conjugateTopBuilt(c: Ctx): Built {
  const drawn = drawRoot(c, c.r() < 0.5 ? [0] : NONZERO),
    rest = conjugateNumber(c);
  return conjugateBuilt({
    ...drawn,
    onTop: true,
    flipped: c.r() < 0.3,
    other: M(rest, minus(drawn.point)),
    rest,
  });
}
function conjugateFactorBuilt(c: Ctx): Built {
  const { b, ...drawn } = until(() => {
    const drawn = drawRoot(c, NONZERO),
      b = otherZero(c, drawn.point);
    return Math.abs(2 * drawn.root * (drawn.point - b)) <= 99
      ? { ...drawn, b }
      : undefined;
  });
  return conjugateBuilt({
    ...drawn,
    onTop: true,
    flipped: c.r() < 0.3,
    other: quadratic(drawn.point, b),
    rest: minus(b),
    split: M(minus(drawn.point), minus(b)),
  });
}
// √x-√a, where √a is no whole number
function surdBuilt(c: Ctx): Built {
  const a = c.pick([2, 3, 5, 6, 7]),
    form = c.pick(["squares", "bottom", "top"] as const),
    squares = form === "squares";
  return conjugateBuilt({
    inside: "x",
    root: F("Sqrt", a),
    square: a,
    point: a,
    onTop: form === "top",
    flipped: c.r() < 0.4,
    other: squares ? quadratic(a, -a) : minus(a),
    rest: squares ? minus(-a) : 1,
    ...(squares ? { split: M(minus(a), minus(-a)) } : {}),
  });
}

// |x-a| on one side of a, without bars
const withoutBars = (base: Expr, side: Side): Expr => M(direction(side), base);
const barsInWords = (base: Expr): string => `|${inWords(base)}|`;
const withoutBarsInWords = (base: Expr, side: Side): string =>
  side === "right"
    ? inWords(base)
    : base === "x"
      ? "−x"
      : `−(${inWords(base)})`;
const barsMath = (base: Expr, point: number, side: Side): string =>
  `${isBeside(side, point)}:\\quad ${latex(F("Abs", base))}=${latex(withoutBars(base, side))}`;
// On the left of 3, x − 3 is negative. So |x − 3| is −(x − 3).
const barsSentences = (base: Expr, point: number, side: Side): string =>
  `On the ${side} of ${numberInWords(point)}, ${inWords(base)} is ${signName(direction(side))}. So ${barsInWords(base)} is ${withoutBarsInWords(base, side)}.`;
const bothBarsHint = (base: Expr, point: number, where = ""): Step => ({
  text: `Substituting gives 0 over 0${where}. Write ${barsInWords(base)} without bars on each side of ${numberInWords(point)}.`,
  math: `${barsMath(base, point, "left")},\\quad ${barsMath(base, point, "right")}`,
});
// k|x-a| over m(x-a), or upside down
function drawBars(c: Ctx) {
  const point = whole(c, -9, 9),
    base = minus(point),
    bars = F("Abs", base),
    onTop = c.r() < 0.6;
  const m = c.r() < 0.6 ? 1 : coefficient(c);
  const k = c.pick(SIZES.filter((n) => gcd(n, m) === 1));
  const source = [onTop ? Q(M(k, bars), M(m, base)) : Q(M(k, base), M(m, bars))];
  const onSide = (side: Side) => {
    const sign = direction(side);
    const [p, q] = onTop ? [sign * k, m] : [k, sign * m];
    return {
      open: Q(M(p, base), M(q, base)),
      number: Q(p, q),
      value: fractionOf(p, q),
    };
  };
  return { point, base, source, onSide };
}
function barsOneSideBuilt(c: Ctx): Built {
  const { point, base, source, onSide } = drawBars(c),
    side = anySide(c);
  const limit: Place = { point, side, form: "one" };
  const { open, number, value } = onSide(side);
  return limitBuilt({
    source,
    limit,
    key: value,
    hint: {
      text: `${ZERO_OVER_ZERO} ${barsSentences(base, point, side)}`,
      math: barsMath(base, point, side),
    },
    steps: [
      {
        text: barsSentences(base, point, side),
        math: rewritten(source, limit, open),
      },
      {
        text: cancelled(source, limit, inWords(base), number).text,
        math: chain(limitPrompt(source, limit), latex(number), latex(value)),
      },
    ],
  });
}
function barsBothBuilt(c: Ctx): Built {
  const { point, base, source, onSide } = drawBars(c);
  const limit: Place = { point, form: "one" };
  const sideStep = (side: Side): Step => {
    const { open, number, value } = onSide(side);
    return {
      text: `${barsSentences(base, point, side)} Then cancel ${inWords(base)}.`,
      math: `${isBeside(side, point)}:\\quad ${chain(latex(source[0]), latex(open), latex(number), latex(value))}`,
    };
  };
  return limitBuilt({
    source,
    limit,
    key: "DNE",
    hint: bothBarsHint(base, point),
    steps: [
      sideStep("left"),
      sideStep("right"),
      ...verdict(source, limit, onSide("left").value, onSide("right").value),
    ],
  });
}
// (x-a)(x-b) over |x-a|, or upside down
function barsFactorBuilt(c: Ctx): Built {
  const a = c.pick(NONZERO),
    b = otherZero(c, a),
    side = anySide(c),
    onTop = c.r() < 0.4;
  const base = minus(a),
    other = minus(b),
    bars = F("Abs", base),
    product = quadratic(a, b),
    split = M(base, other),
    sign = direction(side),
    open = withoutBars(base, side);
  const source = [onTop ? Q(bars, product) : Q(product, bars)],
    limit: Place = { point: a, side, form: "one" };
  const left = onTop ? Q(sign, other) : M(sign, other),
    value = a - b,
    key = onTop ? fractionOf(sign, value) : sign * value;
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} ${barsSentences(base, a, side)}`,
      math: barsMath(base, a, side),
    },
    steps: [
      {
        text: barsSentences(base, a, side),
        math: rewritten(source, limit, onTop ? Q(open, product) : Q(product, open)),
      },
      {
        text: `Factor the ${onTop ? "bottom" : "top"}.`,
        math: `${latex(product)}=${latex(split)}`,
      },
      cancelled(source, limit, inWords(base), left),
      substituted(source, limit, left, onTop ? Q(sign, value) : key, key),
    ],
  });
}
// (x-a)²(x-b) over |x-a|: both sides go to 0.
function barsVanishBuilt(c: Ctx): Built {
  const a = whole(c, -9, 9),
    b = c.pick([0, ...NONZERO].filter((n) => n !== a));
  const base = minus(a),
    other = minus(b);
  const source = [Q(M(P(base, 2), other), F("Abs", base))],
    limit: Place = { point: a, form: "one" };
  const sideStep = (side: Side): Step => {
    const left = M(direction(side), base, other);
    return {
      text: `${barsSentences(base, a, side)} Cancel ${inWords(base)} once, then substitute again.`,
      math: chain(
        `${limTex(a, side)} ${latex(source[0])}`,
        `${limTex(a, side)} ${grouped(left)}`,
        "0",
      ),
    };
  };
  return limitBuilt({
    source,
    limit,
    key: 0,
    hint: bothBarsHint(base, a),
    steps: [
      sideStep("left"),
      sideStep("right"),
      ...verdict(source, limit, 0, 0),
    ],
  });
}
// |x-a|/(x-a)·ln(x+b), where the inside of ln does not go to 1
function barsLnBuilt(c: Ctx): Built {
  const { a, b, value } = until(() => {
    const a = whole(c, -9, 9),
      value = whole(c, 2, 9),
      b = value - a;
    return Math.abs(b) <= 9 ? { a, b, value } : undefined;
  });
  const base = minus(a),
    bars = F("Abs", base),
    onTop = c.r() < 0.6,
    inside = A("x", b);
  const fraction = onTop ? Q(bars, base) : Q(base, bars);
  const source = [M(fraction, F("Ln", inside))],
    limit: Place = { point: a, form: "one" };
  const goal = F("Ln", value);
  const sideStep = (side: Side): Step => {
    const open = withoutBars(base, side);
    return {
      text: `${barsSentences(base, a, side)} So the fraction is ${numberInWords(direction(side))}.`,
      math: `${isBeside(side, a)}:\\quad ${chain(latex(fraction), latex(onTop ? Q(open, base) : Q(base, open)), String(direction(side)))}`,
    };
  };
  return limitBuilt({
    source,
    limit,
    key: "DNE",
    hint: bothBarsHint(base, a, " in the fraction"),
    steps: [
      sideStep("left"),
      sideStep("right"),
      {
        text: `The inside of ln goes to ${value}, and ln ${value} is not 0.`,
        math: `${limTex(a)} ${latex(F("Ln", inside))}=${latex(goal)}`,
      },
      ...verdict(source, limit, N(goal), goal),
    ],
  });
}

// Level 4. sin u over u goes to 1.
const times = (...factors: string[]): string => factors.join("\\cdot ");
const multiple = (n: number): Expr => M(n, "x");
const multipleInWords = (n: number): string => (n === 1 ? "x" : `${n}x`);
const sineOver = (u: Expr, upsideDown = false): Expr =>
  upsideDown ? Q(u, F("Sin", u)) : Q(F("Sin", u), u);
// sin 3x, sin(x − 2)
const sineInWords = (u: Expr): string =>
  Array.isArray(u) && u[0] === "Add" ? `sin(${inWords(u)})` : `sin ${inWords(u)}`;
const sineGoes = (u: Expr, point: Expr = 0): Step => ({
  text: `${inWords(u)} goes to 0, so ${sineInWords(u)} over ${inWords(u)} goes to 1.`,
  math: `${limTex(point)} ${latex(sineOver(u))}=1`,
});
const RECIPROCAL_TOO = " The reciprocal goes to 1 too.";
const ownU = (u: Expr): string => `Give the sine its own u. Here u is ${inWords(u)}.`;
// Two different numbers, so that a number stays in front of sin u over u.
function drawMultiples(c: Ctx): [number, number] {
  const a = coefficient(c);
  return [a, coefficient(c, a)];
}
// sin ax over bx, or upside down
function sineSteps(
  source: Expr[],
  limit: Place,
  a: number,
  b: number,
  upsideDown: boolean,
): { key: Expr; hint: Step; steps: Step[] } {
  const u = multiple(a),
    front = upsideDown ? Q(b, a) : Q(a, b),
    key = upsideDown ? fractionOf(b, a) : fractionOf(a, b),
    sine = F("Sin", u);
  const goal = sineGoes(u);
  return {
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} The sine holds u = ${multipleInWords(a)}, so it needs ${multipleInWords(a)} in the ${upsideDown ? "top" : "bottom"}.`,
      math: upsideDown
        ? bothToZero(limit, multiple(b), sine)
        : bothToZero(limit, sine, multiple(b)),
    },
    steps: [
      {
        text: ownU(u),
        math: `${latex(source[0])}=${times(latex(front), latex(sineOver(u, upsideDown)))}`,
      },
      upsideDown ? { ...goal, text: goal.text + RECIPROCAL_TOO } : goal,
      {
        text: "Put 1 in the place of that part.",
        math: chain(
          limitPrompt(source, limit),
          times(latex(front), "1"),
          latex(key),
        ),
      },
    ],
  };
}
const sineSource = (a: number, b: number, upsideDown: boolean): Expr[] => [
  upsideDown
    ? Q(multiple(b), F("Sin", multiple(a)))
    : Q(F("Sin", multiple(a)), multiple(b)),
];
function sineBuilt(c: Ctx, upsideDown: boolean): Built {
  const [a, b] = drawMultiples(c);
  const source = sineSource(a, b, upsideDown),
    limit: Place = { point: 0, form: "one" };
  return limitBuilt({
    source,
    limit,
    ...sineSteps(source, limit, a, b, upsideDown),
  });
}
function twoSinesBuilt(c: Ctx): Built {
  const [a, b] = drawMultiples(c);
  const u = multiple(a),
    v = multiple(b);
  const source = [Q(F("Sin", u), F("Sin", v))],
    limit: Place = { point: 0, form: "one" };
  const front = latex(Q(a, b)),
    key = fractionOf(a, b),
    second = sineGoes(v);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} ${sineInWords(u)} needs ${multipleInWords(a)} in the bottom, and ${sineInWords(v)} needs ${multipleInWords(b)} in the top.`,
      math: bothToZero(limit, F("Sin", u), F("Sin", v)),
    },
    steps: [
      {
        text: `Give each sine its own u: ${multipleInWords(a)} and ${multipleInWords(b)}.`,
        math: `${latex(source[0])}=${times(front, latex(sineOver(u)), latex(sineOver(v, true)))}`,
      },
      sineGoes(u),
      { ...second, text: second.text + RECIPROCAL_TOO },
      {
        text: "Put 1 in the place of each of these parts.",
        math: chain(
          limitPrompt(source, limit),
          times(front, "1", "1"),
          latex(key),
        ),
      },
    ],
  });
}
// tan ax over bx, or over bx·sec dx
function tangentBuilt(c: Ctx): Built {
  const [a, b] = drawMultiples(c);
  const d = c.r() < 0.4 ? 0 : coefficient(c, a);
  const u = multiple(a),
    cosine = F("Cos", u),
    // One over the secant; 1 when there is no secant.
    upper: Expr = d ? F("Cos", multiple(d)) : 1;
  const bottom = d
    ? M(b, "x", F("Sec", multiple(d)))
    : multiple(b);
  const source = [Q(F("Tan", u), bottom)],
    limit: Place = { point: 0, form: "one" };
  const front = latex(Q(a, b)),
    key = fractionOf(a, b);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} Write the tangent as sine over cosine. The sine needs ${multipleInWords(a)} in the bottom.`,
      math: bothToZero(limit, F("Tan", u), bottom),
    },
    steps: [
      {
        text: `The tangent is sine over cosine.${d ? " One over the secant is the cosine." : ""}`,
        math: `${latex(source[0])}=${latex(Q(M(F("Sin", u), upper), M(b, "x", cosine)))}`,
      },
      {
        text: ownU(u),
        math: `${latex(source[0])}=${times(front, latex(sineOver(u)), latex(Q(upper, cosine)))}`,
      },
      sineGoes(u),
      {
        text: `${d ? "Each cosine" : "The cosine"} goes to cos 0, which is 1.`,
        math: `${limTex(0)} ${latex(Q(upper, cosine))}=\\frac{1}{1}=1`,
      },
      {
        text: "Put 1 in the place of each of these parts.",
        math: chain(
          limitPrompt(source, limit),
          times(front, "1", "1"),
          latex(key),
        ),
      },
    ],
  });
}
// sin(x-a) over (x-a)(x-b), or upside down
function shiftedSineBuilt(c: Ctx): Built {
  const a = c.pick(NONZERO),
    b = otherZero(c, a),
    upsideDown = c.r() < 0.4;
  const u = minus(a),
    other = minus(b),
    product = quadratic(a, b),
    sine = F("Sin", u);
  const source = [upsideDown ? Q(product, sine) : Q(sine, product)],
    limit: Place = { point: a, form: "one" };
  const value = a - b,
    key = upsideDown ? value : fractionOf(1, value),
    rest = upsideDown ? other : Q(1, other);
  const inGroup = (tex: string) =>
    upsideDown ? `\\left(${tex}\\right)` : tex;
  const goal = sineGoes(u, a);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} The sine holds u = ${inWords(u)}, and the ${upsideDown ? "top" : "bottom"} has the factor ${inWords(u)}.`,
      math: upsideDown
        ? bothToZero(limit, product, sine)
        : bothToZero(limit, sine, product),
    },
    steps: [
      {
        text: `Factor the ${upsideDown ? "top" : "bottom"}.`,
        math: `${latex(product)}=${latex(M(u, other))}`,
      },
      {
        text: ownU(u),
        math: `${latex(source[0])}=${times(latex(sineOver(u, upsideDown)), inGroup(latex(rest)))}`,
      },
      upsideDown ? { ...goal, text: goal.text + RECIPROCAL_TOO } : goal,
      {
        text: "Put 1 in the place of that part, and substitute in the other part.",
        math: chain(
          limitPrompt(source, limit),
          times("1", inGroup(putInTex(rest, a))),
          ...(upsideDown ? [] : [latex(Q(1, value))]),
          latex(key),
        ),
      },
    ],
  });
}
// (1-cos ax) over bx
function oneMinusCosBuilt(c: Ctx): Built {
  const a = coefficient(c),
    b = coefficient(c);
  const u = multiple(a),
    under = multiple(b),
    sine = F("Sin", u),
    cosine = F("Cos", u),
    less = A(1, N(cosine)),
    more = A(1, cosine);
  const source = [Q(less, under)],
    limit: Place = { point: 0, form: "one" };
  const front = a === b ? [] : [latex(Q(a, b))],
    name = multipleInWords(a),
    squared = (f: string) => (a === 1 ? `${f}²x` : `${f}²(${name})`);
  return limitBuilt({
    source,
    limit,
    key: 0,
    hint: {
      text: `${ZERO_OVER_ZERO} Multiply the top and the bottom by 1 + cos ${name}, so that a sine comes out.`,
      math: bothToZero(limit, less, under),
    },
    steps: [
      {
        text: `Multiply the top and the bottom by 1 + cos ${name}. Near 0, 1 + cos ${name} is not 0.`,
        math: `${latex(source[0])}=${latex(Q(M(less, more), M(b, "x", more)))}`,
      },
      {
        text: `The new top is 1 − ${squared("cos")}, which is ${squared("sin")}.`,
        math: chain(
          latex(M(less, more)),
          latex(A(1, N(P(cosine, 2)))),
          latex(P(sine, 2)),
        ),
      },
      {
        text: `Give one sine its own u. Here u is ${name}.`,
        math: `${latex(source[0])}=${times(...front, latex(sineOver(u)), latex(Q(sine, more)))}`,
      },
      sineGoes(u),
      {
        text: "The top of the last fraction goes to 0, and its bottom goes to 2. So the product goes to 0.",
        math: chain(
          limitPrompt(source, limit),
          times(...front, "1", "\\frac{0}{1+1}"),
          "0",
        ),
      },
    ],
  });
}

// (x-a)ⁿ·sin(m/(x-a)) with an even n, alone or with a number added
function squeezeBuilt(c: Ctx, added: number): Built {
  // With a number added the formula cannot break, and at 320 px only x fits in it, not x + 7.
  const point = added || c.r() < 0.5 ? 0 : c.pick(NONZERO),
    n = c.pick([2, 2, 4]),
    k = c.r() < 0.5 ? 1 : coefficient(c),
    op = c.pick(["Sin", "Cos"]),
    base = minus(point);
  const wave = F(op, Q(coefficient(c), base)),
    bound = M(k, P(base, n)),
    product = M(k, P(base, n), wave);
  const source = [added > 0 ? A(added, product) : A(product, added)],
    limit: Place = { point, form: "one" };
  const at = numberInWords(point),
    name = FUNCTION_NAMES[op],
    boundInWords = `${k === 1 ? "" : k}${raisedInWords(base, n)}`;
  const last: Step = added
    ? {
        text: `So the product goes to 0 too, and only ${numberInWords(added)} is left.`,
        math: `${limitPrompt(source, limit)}=${added > 0 ? `${added}+0` : `0${added}`}=${added}`,
      }
    : {
        text: "The function is between them, so it goes to 0 too.",
        math: `${limitPrompt(source, limit)}=0`,
      };
  return limitBuilt({
    source,
    limit,
    key: added,
    hint: {
      text: `Substituting gives no value for the ${name}: near ${at} it oscillates between −1 and 1. But ${boundInWords} goes to 0.`,
      math: `-1\\le ${latex(wave)}\\le 1,\\quad ${goes(bound, "0")}`,
    },
    steps: [
      {
        text: `The ${name} is always between −1 and 1.`,
        math: `-1\\le ${latex(wave)}\\le 1`,
      },
      {
        text: `Multiply by ${boundInWords}, which is never negative.`,
        math: `${latex(N(bound))}\\le ${latex(product)}\\le ${latex(bound)}`,
      },
      {
        text: "Both bounds go to 0.",
        math: `${limTex(point)} ${grouped(N(bound))}=0,\\quad ${limTex(point)} ${latex(bound)}=0`,
      },
      last,
    ],
  });
}
// A bound of f, with its value at the point worked out.
interface Bound {
  e: Expr;
  worked: string;
}
function boundsBuilt(
  point: Expr,
  lower: Bound,
  upper: Bound,
  key: number,
): Built {
  const source = [lower.e, upper.e],
    limit: Place = { point, form: "bounds" };
  const at = pointInWords(point);
  return limitBuilt({
    source,
    limit,
    key,
    // Its second sentence is about a product.
    rule: `${skillById("lim.squeeze").rule.split(". ")[0]}.`,
    hint: {
      text: `f is between two bounds for x near ${at}. Substituting x = ${at} gives ${numberInWords(key)} in each bound.`,
      math: `${arrow(point)}:\\quad ${goes(lower.e, String(key))},\\quad ${goes(upper.e, String(key))}`,
    },
    steps: [
      { text: `Substitute x = ${at} in the lower bound.`, math: lower.worked },
      { text: `Substitute x = ${at} in the upper bound.`, math: upper.worked },
      {
        text: `Both bounds go to ${numberInWords(key)}. f is between them, so f(x) goes to ${numberInWords(key)} too.`,
        math: `${limitPrompt(source, limit)}=${key}`,
      },
    ],
  });
}
// x²+bx+c and its tangent line at the point, or the same with -x² and the line above
function lineBoundBuilt(c: Ctx): Built {
  const { point, curve, line, up } = until(() => {
    const point = either(c) * whole(c, 1, 4),
      up = c.r() < 0.5 ? 1 : -1,
      b = c.r() < 0.4 ? 0 : plusMinus(c),
      d = whole(c, -9, 9);
    const slope = b + 2 * up * point,
      start = d - up * point * point;
    const curve = polynomial(up, b, d),
      line = polynomial(slope, start);
    return slope !== 0 && Math.abs(slope) <= 9 && Math.abs(start) <= 9
      ? { point, curve, line, up }
      : undefined;
  });
  const bound = (p: Polynomial): Bound => ({
    e: p.e,
    worked: workedOut(p, point),
  });
  const [lower, upper] = up > 0 ? [line, curve] : [curve, line];
  return boundsBuilt(point, bound(lower), bound(upper), curve.at(point));
}
// k·cos x+b, which is at most k+b, and a parabola that touches it at the top;
// or the same with the sine at π/2
function trigBoundBuilt(c: Ctx): Built {
  const atZero = c.r() < 0.7;
  const point = atZero ? 0 : angle(1, 2),
    shift = atZero ? "x" : A("x", N(point)),
    wave = F(atZero ? "Cos" : "Sin", "x");
  const { k, b } = until(() => {
    const k = whole(c, 1, 5),
      b = whole(c, -9, 8);
    return Math.abs(k + b) <= 9 ? { k, b } : undefined;
  });
  const key = k + b,
    above = c.r() < 0.5;
  // 1-cos x is at most x²/2, so the parabola below needs at least k/2.
  const m = above ? whole(c, 1, 3) : Math.ceil(k / 2) + whole(c, 0, 2);
  const square = M(m, P(shift, 2));
  const trigBound = A(M(k, wave), b);
  const parabola = above
    ? A(square, key)
    : key > 0
      ? A(key, N(square))
      : A(N(square), key);
  const trig: Bound = {
    e: trigBound,
    worked: chain(putInTex(trigBound, point), latex(A(k, b)), String(key)),
  };
  const curve: Bound = {
    e: parabola,
    worked: chain(putInTex(parabola, point), String(key)),
  };
  return above
    ? boundsBuilt(point, trig, curve, key)
    : boundsBuilt(point, curve, trig, key);
}
// k·sin(m/(x-a)): no factor goes to 0. The numbers n = 1, 2, 3, … give points where
// the wave is 1, and points where it is -1.
function freeWaveBuilt(c: Ctx): Built {
  const point = c.r() < 0.5 ? 0 : c.pick(NONZERO),
    k = c.r() < 0.5 ? 1 : coefficient(c),
    m = coefficient(c),
    op = c.pick(["Sin", "Cos"]),
    base = minus(point);
  const inside = Q(m, base),
    wave = F(op, inside);
  const source = [M(k, wave)],
    limit: Place = { point, form: "one" };
  const at = numberInWords(point),
    name = FUNCTION_NAMES[op],
    insideInWords = `${m} over ${inWords(base)}`;
  const [high, low] =
    op === "Sin"
      ? ["\\pi/2+2\\pi n", "3\\pi/2+2\\pi n"]
      : ["2\\pi n", "\\pi+2\\pi n"];
  // 6 sin(8/x)
  const waveInWords = `${k} ${op.toLowerCase()}(${m}/${base === "x" ? "x" : `(${inWords(base)})`})`;
  const points = (under: string, value: number): Step => ({
    text: `${value > 0 ? "Take n = 1, 2, 3 and so on. " : ""}When n grows, these points go to ${at}. At each of them the ${name} is ${numberInWords(value)}${k === 1 ? "" : `, so the value is ${numberInWords(k * value)}`}.`,
    math: `x=${point ? `${point}+` : ""}\\frac{${m}}{${under}}:\\quad ${latex(source[0])}=${k * value}`,
  });
  const range = `${-k}\\le ${latex(source[0])}\\le ${k}`;
  return limitBuilt({
    source,
    limit,
    key: "DNE",
    rule: "A sine or a cosine oscillates when its inside has no bound. A factor that goes to 0 can hold it down. Look for such a factor.",
    hint: {
      text: `Substituting gives no value: ${insideInWords} has no bound near ${at}. So the ${name} oscillates, and no factor goes to 0.`,
      math: range,
    },
    steps: [
      {
        text: `${k === 1 ? `The ${name}` : waveInWords} goes up and down between ${numberInWords(-k)} and ${k} again and again. Nothing holds it down.`,
        math: range,
      },
      points(high, 1),
      points(low, -1),
      {
        text: `Near ${at} the values come back to ${k} and to ${numberInWords(-k)}, so no single number is left. The limit does not exist (DNE).`,
        math: `${limitPrompt(source, limit)}\\text{ does not exist}`,
      },
    ],
  });
}

// A constant question. One piece of f, with its limit at the point; k can stand in both.
interface ConstantPiece {
  e: Expr;
  worked: string;
  value: Expr;
}
// What continuity asks for: left limit = right limit = f(a).
const continuousAt = (point: number): string =>
  `${limTex(point, "left")}f(x)=${limTex(point, "right")}f(x)=f(${point})`;
function constantBuilt(
  c: Ctx,
  point: number,
  pieces: [ConstantPiece, ConstantPiece],
  key: Expr,
  solution: Step[],
): Built {
  const [left, right] = c.r() < 0.5 ? pieces : [pieces[1], pieces[0]];
  const closed = anySide(c),
    source = [left.e, right.e],
    limit: Place = { point, form: "pieces", closed };
  const at = numberInWords(point);
  return limitBuilt({
    answerKind: "constant",
    source,
    limit,
    key,
    hint: {
      text: `On the left of ${at} the first formula holds, and on the right the second one. Substitute x = ${at} into each formula and keep k.`,
      math: `${holdsBeside("left", point, left.e)},\\quad ${holdsBeside("right", point, right.e)}`,
    },
    steps: [
      {
        text: "On the left, use the first formula.",
        math: `${limTex(point, "left")}f(x)=${left.worked}`,
      },
      {
        text: "On the right, use the second formula.",
        math: `${limTex(point, "right")}f(x)=${right.worked}`,
      },
      {
        text: `f is continuous when both one-sided limits are equal to f(${at}).`,
        math: continuousAt(point),
      },
      {
        text: `The ${closed === "left" ? "first" : "second"} formula also gives f(${at}). So the two sides must be equal.`,
        math: `${latex(left.value)}=${latex(right.value)}`,
      },
      ...solution,
    ],
  });
}
const numberPiece = (p: Polynomial, point: number): ConstantPiece => ({
  e: p.e,
  value: p.at(point),
  worked: workedOut(p, point),
});
const withK = (e: Expr, value: Expr, point: number): ConstantPiece => ({
  e,
  value,
  worked: chain(besideK(putInTex(e, point)), latex(value)),
});
// ak+b is the value v of the other piece
function solved(a: number, b: number, v: number): { key: Expr; solution: Step[] } {
  const key = fractionOf(v - b, a);
  const answer = `k=${latex(key)}`;
  return {
    key,
    solution: [
      {
        text: "Solve for k.",
        math:
          b === 0
            ? `k=${chain(latex(Q(v, a)), latex(key))}`
            : a === 1
              ? answer
              : `${latex(M(a, "k"))}=${v - b},\\quad ${answer}`,
      },
    ],
  };
}
// kx+b beside a polynomial
function constantPiecesBuilt(c: Ctx): Built {
  const { point, b, p, v } = until(() => {
    const point = either(c) * whole(c, 1, 4),
      b = plusMinus(c),
      p = drawPolynomial(c),
      v = p.at(point);
    return isSmall(p, point) && v !== b && Math.abs(v - b) <= 30
      ? { point, b, p, v }
      : undefined;
  });
  const { key, solution } = solved(point, b, v);
  return constantBuilt(
    c,
    point,
    [
      withK(A(M("k", "x"), b), A(M(point, "k"), b), point),
      numberPiece(p, point),
    ],
    key,
    solution,
  );
}
// k√(x+b) beside a line
function constantRootBuilt(c: Ctx): Built {
  const { point, root, inside, p, v } = until(() => {
    const drawn = drawRoot(c, NONZERO),
      p = polynomial(plusMinus(c), plusMinus(c)),
      v = p.at(drawn.point);
    return drawn.root > 1 && v !== 0 && Math.abs(v) <= 40
      ? { ...drawn, p, v }
      : undefined;
  });
  const { key, solution } = solved(root, 0, v);
  return constantBuilt(
    c,
    point,
    [
      withK(M("k", F("Sqrt", inside)), M(root, "k"), point),
      numberPiece(p, point),
    ],
    key,
    solution,
  );
}
// k² plus a formula with the value s² beside kx+nk with the value 2sk: k = s only
function constantBothBuilt(c: Ctx): Built {
  const s = either(c) * whole(c, 1, 6);
  const { point, p, n } = until(() => {
    const point = either(c) * whole(c, 1, 4),
      square = c.r() < 0.5,
      slope = plusMinus(c);
    const d = s * s - (square ? point * point : slope * point),
      n = 2 * s - point;
    return Math.abs(d) <= 9 && Math.abs(n) <= 9
      ? { point, n, p: square ? polynomial(1, 0, d) : polynomial(slope, d) }
      : undefined;
  });
  const perfect = A(P("k", 2), piece(-2 * s, 1, "k"), s * s);
  return constantBuilt(
    c,
    point,
    [
      withK(A(P("k", 2), p.e), A(P("k", 2), s * s), point),
      withK(A(M("k", "x"), piece(n, 1, "k")), piece(2 * s, 1, "k"), point),
    ],
    s,
    [
      {
        text: "Bring everything to one side. It is a perfect square.",
        math: `${latex(perfect)}=${latex(P(A("k", -s), 2))}=0`,
      },
      {
        text: "A square is 0 only when its inside is 0. So there is one k.",
        math: `k=${s}`,
      },
    ],
  );
}
// One formula near the point, and k at the point: k is the limit.
const holeSteps = (point: number, key: Expr): Step[] => {
  const at = numberInWords(point);
  return [
    {
      text: `The left limit and the right limit are both this number. f is continuous when they are equal to f(${at}).`,
      math: continuousAt(point),
    },
    {
      text: `f(${at}) is k. So k is this number too.`,
      math: `k=${latex(key)}`,
    },
  ];
};
function constantHoleBuilt(c: Ctx): Built {
  const a = c.pick(NONZERO),
    b = otherZero(c, a),
    factor = minus(a),
    split = [factor, minus(b)];
  const shared: Shared =
    c.r() < 0.7
      ? { top: split, bottom: [factor], factor }
      : { top: [factor], bottom: split, factor };
  const [top, bottom] = [shared.top, shared.bottom].map((factors) =>
    factors === split ? quadratic(a, b) : factor,
  );
  const source = [Q(top, bottom)],
    limit: Place = { point: a, form: "one", value: "k" };
  const { key, steps } = factorSteps(source, limit, shared);
  return limitBuilt({
    answerKind: "constant",
    source,
    limit,
    key,
    hint: {
      text: `Substituting x = ${numberInWords(a)} in the first formula gives 0 over 0. Its top and its bottom are polynomials, so both have the factor ${inWords(factor)}.`,
      math: bothToZero(limit, top, bottom),
    },
    steps: [...steps, ...holeSteps(a, key)],
  });
}
function constantSineBuilt(c: Ctx): Built {
  const [a, b] = drawMultiples(c);
  const source = sineSource(a, b, false),
    limit: Place = { point: 0, form: "one", value: "k" };
  const { key, hint, steps } = sineSteps(source, limit, a, b, false);
  return limitBuilt({
    answerKind: "constant",
    source,
    limit,
    key,
    hint: {
      ...hint,
      text: hint.text.replace(
        ZERO_OVER_ZERO,
        "Substituting x = 0 in the first formula gives 0 over 0.",
      ),
    },
    steps: [...steps, ...holeSteps(0, key)],
  });
}

// Level 5. x goes to ∞ or to −∞; `end` is the sign.
type End = 1 | -1;
const atEnd = (end: End): Place => ({ point: infinite(end), form: "one" });
const powerInWords = (n: number): string => `x${RAISED[n]}`;
// Where the parts go: x → −∞: 3x+2 → −∞, x → −∞. The sentence names both parts, so a part
// that is x alone stands there too.
const goalsOf = (limit: Place, ...parts: [Expr, Expr][]): string =>
  `${arrow(limit.point)}:\\quad ${parts
    .map(([e, to]) => goes(e, keyTex(to)))
    .join(",\\quad ")}`;
// ∞ is no number, so nothing is substituted here.
const partsGo = (top: number, bottom: number): string =>
  top === bottom
    ? `The top and the bottom both go to ${infinityName(top)}.`
    : `The top goes to ${infinityName(top)}, and the bottom goes to ${infinityName(bottom)}.`;
const EACH_TO_ZERO = "Each number over a power of x goes to 0.";
const fractionTex = (top: string, bottom: string): string =>
  bottom === "1" ? top : `\\frac{${top}}{${bottom}}`;
// 4+0-0: the numbers that stay, and 0 for each part that goes to 0.
const withZeros = (...parts: [k: number, stays: boolean][]): string =>
  parts
    .map(([k, stays], i) => {
      const size = stays ? String(Math.abs(k)) : "0";
      if (k < 0 && (i || stays)) return `-${size}`;
      return i ? `+${size}` : size;
    })
    .join("");

// A polynomial as its coefficients, from the highest power down.
type Coefficients = number[];
const formulaOf = (p: Coefficients): Expr => polynomial(...p).e;
// lead·xⁿ and one or two terms of a degree less than `below`
function drawTerms(c: Ctx, lead: number, n: number, below = n): Coefficients {
  const all = [lead, ...Array<number>(n).fill(0)];
  const add = () => {
    all[n - whole(c, 0, below - 1)] = plusMinus(c);
  };
  add();
  if (below > 1 && c.r() < 0.3) add();
  return all;
}
const areProportional = (p: Coefficients, q: Coefficients): boolean =>
  p.length === q.length && p.every((k, i) => k * q[0] === q[i] * p[0]);
// The sign of the infinity that the polynomial goes to.
const endOf = (p: Coefficients, end: End): number =>
  Math.sign(p[0]) * end ** (p.length - 1);
// Each term over xᵐ
const overPower = (p: Coefficients, m: number): Expr =>
  A(
    ...p.map((k, i) => {
      const n = p.length - 1 - i - m;
      if (k === 0) return 0;
      return n >= 0
        ? piece(k, 1, P("x", n))
        : signed(k, Q(Math.abs(k), P("x", -n)));
    }),
  );
// The same when x is far out; no term has a power above xᵐ.
const farOut = (p: Coefficients, m: number): string =>
  withZeros(
    ...p.flatMap((k, i): [number, boolean][] =>
      k === 0 ? [] : [[k, p.length - 1 - i === m]],
    ),
  );
const oddPowerNote = (end: End, ...degrees: number[]): string =>
  end < 0 && degrees.some((n) => n % 2 && n > 1)
    ? " An odd power of x goes to −∞ here."
    : "";
function polynomialsHint(
  limit: Place,
  end: End,
  top: Coefficients,
  bottom: Coefficients,
): Step {
  const [p, q] = [endOf(top, end), endOf(bottom, end)],
    m = bottom.length - 1;
  return {
    text: `${partsGo(p, q)}${oddPowerNote(end, top.length - 1, m)} The highest power of x in the bottom is ${powerInWords(m)}.`,
    math: goalsOf(
      limit,
      [formulaOf(top), infinite(p)],
      [formulaOf(bottom), infinite(q)],
    ),
  };
}
const dividedByPower = (
  source: Expr[],
  limit: Place,
  m: number,
  e: Expr,
): Step => ({
  text: `Divide the top and the bottom by ${powerInWords(m)}, the highest power of x in the bottom.`,
  math: rewritten(source, limit, e),
});
function polynomialsBuilt(c: Ctx, larger: "none" | "bottom" | "top"): Built {
  const end = either(c),
    limit = atEnd(end);
  const { top, bottom } = until(() => {
    const m = larger === "bottom" ? whole(c, 2, 4) : whole(c, 1, 3);
    const n =
      larger === "none"
        ? m
        : larger === "bottom"
          ? whole(c, 1, m - 1)
          : whole(c, m + 1, m + 3);
    const top = drawTerms(c, plusMinus(c), n, Math.min(n, m)),
      bottom = drawTerms(c, coefficient(c), m);
    return areProportional(top, bottom) ? undefined : { top, bottom };
  });
  const m = bottom.length - 1,
    over = top.length - 1 - m,
    [p, q] = [top[0], bottom[0]];
  const source = [Q(formulaOf(top), formulaOf(bottom))];
  const ask = limitPrompt(source, limit),
    hint = polynomialsHint(limit, end, top, bottom),
    divided = dividedByPower(
      source,
      limit,
      m,
      Q(overPower(top, m), overPower(bottom, m)),
    );
  if (over <= 0) {
    const key = over < 0 ? 0 : fractionOf(p, q);
    return limitBuilt({
      source,
      limit,
      key,
      hint,
      steps: [
        divided,
        {
          text: EACH_TO_ZERO,
          math: chain(
            ask,
            fractionTex(farOut(top, m), farOut(bottom, m)),
            ...(over < 0 ? [] : [latex(Q(p, q))]),
            latex(key),
          ),
        },
      ],
    });
  }
  const sign = Math.sign(p) * end ** over,
    name = powerInWords(over);
  const powerSentence =
    end > 0 || over === 1
      ? `${name} goes to ${infinityName(end)}.`
      : `${name} is an ${over % 2 ? "odd" : "even"} power, so it goes to ${infinityName(end ** over)} when x goes to −∞.`;
  return limitBuilt({
    source,
    limit,
    key: infinite(sign),
    hint,
    steps: [
      divided,
      {
        text: `${EACH_TO_ZERO} Only the power of x in the top is left.`,
        math: rewritten(source, limit, Q(piece(p, 1, P("x", over)), q)),
      },
      {
        text: `${powerSentence} Its coefficient is ${signName(p)}, so the sign ${p < 0 ? "changes" : "stays the same"}.`,
        math: `${ask}=${keyTex(infinite(sign))}`,
      },
    ],
  });
}
// (ax+b)(cx+d) over a quadratic, or upside down
function productAtEndBuilt(c: Ctx): Built {
  const end = either(c),
    limit = atEnd(end),
    onTop = c.r() < 0.7;
  const factors = until(() => {
    const drawn = [0, 1].map(() => [whole(c, 1, 6), plusMinus(c)]);
    // One order only, so that a question does not come back with its factors changed.
    drawn.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return areProportional(drawn[0], drawn[1]) ? undefined : drawn;
  });
  const other = drawTerms(c, coefficient(c), 2);
  const product = M(...factors.map(formulaOf)),
    productOver = M(...factors.map((p) => overPower(p, 1)));
  const productTex = factors
    .map((p) => `\\left(${farOut(p, 1)}\\right)`)
    .join("\\cdot ");
  const lead = factors[0][0] * factors[1][0];
  const [p, q] = onTop ? [lead, other[0]] : [other[0], lead];
  const pair = <T>(ofProduct: T, ofOther: T): [T, T] =>
    onTop ? [ofProduct, ofOther] : [ofOther, ofProduct];
  const [top, bottom] = pair(product, formulaOf(other));
  const source = [Q(top, bottom)],
    key = fractionOf(p, q);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(1, 1)} Each factor of the product has x once, so the highest power of x in the product is x².`,
      math: goalsOf(limit, [top, "Infinity"], [bottom, "Infinity"]),
    },
    steps: [
      {
        text: `Divide the top and the bottom by x². In the product, x² is x times x: divide each factor by x.`,
        math: rewritten(
          source,
          limit,
          Q(...pair(productOver, overPower(other, 2))),
        ),
      },
      {
        text: EACH_TO_ZERO,
        math: chain(
          limitPrompt(source, limit),
          fractionTex(...pair(productTex, farOut(other, 2))),
          latex(Q(p, q)),
          latex(key),
        ),
      },
    ],
  });
}
const OUTER_NAMES: Record<string, string> = {
  Sin: "sin u",
  Cos: "cos u",
  Exp: "eᵘ",
  Ln: "ln u",
};
// cos, sin, e or ln of a quotient that goes to a number
function insideAtEndBuilt(c: Ctx): Built {
  const end = either(c),
    limit = atEnd(end),
    op = c.pick(["Cos", "Sin", "Exp", "Ln"]);
  const { top, bottom } = until(() => {
    const top = [coefficient(c), plusMinus(c)],
      bottom = [whole(c, 1, 5), c.r() < 0.6 ? 0 : plusMinus(c)];
    return top[0] === bottom[0] ||
      areProportional(top, bottom) ||
      (op === "Exp" && top[0] > 4 * bottom[0])
      ? undefined
      : { top, bottom };
  });
  const [p, q] = [top[0], bottom[0]],
    inside = Q(formulaOf(top), formulaOf(bottom)),
    value = ratio(p, q);
  const source = [F(op, inside)],
    key = F(op, value),
    at = pointInWords(value),
    name = OUTER_NAMES[op];
  return limitBuilt({
    source,
    limit,
    key,
    rule: "First see where the inside goes. When it goes to a number and the outer function is continuous there, put that number in.",
    hint: {
      text: `Look at the inside first. Its top and its bottom both go to ${infinityName(end)}. The highest power of x in its bottom is x.`,
      math: goalsOf(
        limit,
        [formulaOf(top), limit.point],
        [formulaOf(bottom), limit.point],
      ),
    },
    steps: [
      {
        text: "Look at the inside first. Divide its top and its bottom by x.",
        math: `${latex(inside)}=${latex(Q(overPower(top, 1), overPower(bottom, 1)))}`,
      },
      {
        text: `${EACH_TO_ZERO} So the inside goes to ${at}.`,
        math: chain(
          `${limTex(limit.point)} ${latex(inside)}`,
          fractionTex(farOut(top, 1), farOut(bottom, 1)),
          latex(value),
        ),
      },
      {
        text: `${name} is continuous at u = ${at}. So put ${at} in the place of the inside.`,
        math: `${limitPrompt(source, limit)}=${latex(key)}`,
      },
    ],
  });
}
// (axⁿ+k·cos x) over a polynomial of the same degree, or upside down
function boundedBuilt(c: Ctx): Built {
  const end = either(c),
    limit = atEnd(end),
    onTop = c.r() < 0.7,
    op = c.pick(["Cos", "Sin"]),
    n = whole(c, 1, 3);
  const lead = coefficient(c),
    k = c.r() < 0.5 ? either(c) : plusMinus(c),
    other = drawTerms(c, coefficient(c), n);
  const wave = F(op, "x"),
    power = P("x", n),
    name = FUNCTION_NAMES[op],
    sign = end ** n;
  const pair = <T>(ofWave: T, ofOther: T): [T, T] =>
    onTop ? [ofWave, ofOther] : [ofOther, ofWave];
  const [top, bottom] = pair(
    A(M(lead, power), piece(k, 1, wave)),
    formulaOf(other),
  );
  const small = Q(M(Math.abs(k), wave), power);
  const [p, q] = pair(lead, other[0]);
  const source = [Q(top, bottom)],
    key = fractionOf(p, q);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(sign, sign)}${oddPowerNote(end, n)} The ${name} stays between −1 and 1, and the highest power of x is ${powerInWords(n)}.`,
      math: goalsOf(limit, [top, infinite(sign)], [bottom, infinite(sign)]),
    },
    steps: [
      dividedByPower(
        source,
        limit,
        n,
        Q(...pair(A(lead, signed(k, small)), overPower(other, n))),
      ),
      {
        text: `The ${name} stays between −1 and 1. So divided by a power of x it goes to 0.`,
        math: `-1\\le ${latex(wave)}\\le 1,\\quad ${limTex(limit.point)} ${latex(small)}=0`,
      },
      {
        text: EACH_TO_ZERO,
        math: chain(
          limitPrompt(source, limit),
          fractionTex(
            ...pair(withZeros([lead, true], [k, false]), farOut(other, n)),
          ),
          latex(Q(p, q)),
          latex(key),
        ),
      },
    ],
  });
}

// √(r²xⁿ+…), so that its leading coefficient has a whole root
const drawUnderRoot = (c: Ctx, n: number) => {
  const r = whole(c, 1, 3),
    inside = drawTerms(c, r * r, n);
  return {
    r,
    inside,
    root: F("Sqrt", formulaOf(inside)),
    // What is left under the root when xⁿ is out, also far out
    rest: F("Sqrt", overPower(inside, n)),
    restTex: `\\sqrt{${farOut(inside, n)}}`,
  };
};
const takenOut = (root: Expr, n: number, rest: Expr): string =>
  `${latex(root)}=${latex(M(F("Sqrt", P("x", n)), rest))}`;
const rootOfSquare = (end: End): Step => ({
  text: `√(x²) is |x|. x goes to ${infinityName(end)}, so x is ${signName(end)} and |x| is ${end > 0 ? "x" : "−x"}.`,
  math: `x${end > 0 ? ">" : "<"}0:\\quad ${latex(F("Sqrt", P("x", 2)))}=${latex(F("Abs", "x"))}=${latex(signed(end, "x"))}`,
});
// √(r²x²+…) over a line, or a line over the root
function rootAtEndBuilt(c: Ctx, end: End, onTop: boolean): Built {
  const limit = atEnd(end),
    { r, root, rest, restTex } = drawUnderRoot(c, 2);
  const line = onTop
    ? [coefficient(c), c.r() < 0.5 ? 0 : plusMinus(c)]
    : [plusMinus(c), plusMinus(c)];
  const pair = <T>(ofRoot: T, ofLine: T): [T, T] =>
    onTop ? [ofRoot, ofLine] : [ofLine, ofRoot];
  const [top, bottom] = pair(root, formulaOf(line)),
    [topEnd, bottomEnd] = pair(1, endOf(line, end)),
    [p, q] = pair(end * r, line[0]);
  const source = [Q(top, bottom)],
    key = fractionOf(p, q);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(topEnd, bottomEnd)} Under the root the highest power is x², and x is ${signName(end)} here.`,
      math: goalsOf(
        limit,
        [top, infinite(topEnd)],
        [bottom, infinite(bottomEnd)],
      ),
    },
    steps: [
      {
        text: "Take x² out of the square root.",
        math: takenOut(root, 2, rest),
      },
      rootOfSquare(end),
      // For x → ∞ with the root in the top there is no sign to follow.
      ...(onTop && end > 0
        ? []
        : [
            {
              text: `So put ${end > 0 ? "x" : "−x"} in the place of √(x²).`,
              math: `${latex(root)}=${latex(signed(end, "x"))}\\cdot ${latex(rest)}`,
            },
          ]),
      {
        text: "Now divide the top and the bottom by x.",
        math: rewritten(
          source,
          limit,
          Q(...pair(M(end, rest), overPower(line, 1))),
        ),
      },
      {
        text: EACH_TO_ZERO,
        math: chain(
          limitPrompt(source, limit),
          fractionTex(
            ...pair(`${end < 0 ? "-" : ""}${restTex}`, farOut(line, 1)),
          ),
          latex(Q(p, q)),
          latex(key),
        ),
      },
    ],
  });
}
function twoRootsBuilt(c: Ctx): Built {
  const end = either(c),
    limit = atEnd(end),
    n = c.pick([2, 4]),
    k = c.r() < 0.4 ? 1 : whole(c, 2, 5);
  const { up, down } = until(() => {
    const up = drawUnderRoot(c, n),
      down = drawUnderRoot(c, n);
    return areProportional(up.inside, down.inside) ? undefined : { up, down };
  });
  const top = M(k, up.root),
    source = [Q(top, down.root)],
    p = k * up.r,
    key = fractionOf(p, down.r),
    name = powerInWords(n);
  return limitBuilt({
    source,
    limit,
    key,
    rule: "Take the highest power of x out of each square root.",
    hint: {
      text: `${partsGo(1, 1)} Under each root the highest power is ${name}.`,
      math: goalsOf(limit, [top, "Infinity"], [down.root, "Infinity"]),
    },
    steps: [
      {
        text: `Take ${name} out of the square root in the top.`,
        math: takenOut(up.root, n, up.rest),
      },
      {
        text: "Do the same in the bottom.",
        math: takenOut(down.root, n, down.rest),
      },
      n === 2
        ? rootOfSquare(end)
        : {
            text: "√(x⁴) is |x²|, and this is x², because x² is never negative.",
            math: `${latex(F("Sqrt", P("x", 4)))}=${latex(F("Abs", P("x", 2)))}=${latex(P("x", 2))}`,
          },
      {
        text: "The top and the bottom have the same factor, and it is not 0. So cancel it.",
        math: rewritten(source, limit, Q(M(k, up.rest), down.rest)),
      },
      {
        text: EACH_TO_ZERO,
        math: chain(
          limitPrompt(source, limit),
          fractionTex(`${k === 1 ? "" : k}${up.restTex}`, down.restTex),
          latex(Q(p, down.r)),
          latex(key),
        ),
      },
    ],
  });
}

// k·e^(mx)
function exponentialBuilt(c: Ctx): Built {
  const end = either(c),
    limit = atEnd(end),
    m = either(c) * whole(c, 2, 9),
    k = c.r() < 0.5 ? 1 : coefficient(c);
  const exponent = M(m, "x"),
    goal = m * end,
    key: Expr = goal > 0 ? "Infinity" : 0;
  const source = [M(k, F("Exp", exponent))],
    name = `${numberInWords(m)}x`;
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `Look at the exponent first. When x goes to ${infinityName(end)}, ${name} goes to ${infinityName(goal)}.`,
      math: goalsOf(limit, [exponent, infinite(goal)]),
    },
    steps: [
      {
        text: `Look at the exponent first. x goes to ${infinityName(end)}, and ${numberInWords(m)} is ${signName(m)}. So ${name} goes to ${infinityName(goal)}.`,
        math: `${limTex(limit.point)} ${grouped(exponent)}=${keyTex(infinite(goal))}`,
      },
      {
        text: `eᵘ goes to ${goal > 0 ? "∞" : "0"} when u goes to ${infinityName(goal)}.${k === 1 ? "" : goal > 0 ? ` ${timesInfinity(k, 1)}` : ` ${k} times 0 is 0.`}`,
        math: `${limitPrompt(source, limit)}=${keyTex(key)}`,
      },
    ],
  });
}
const GROWTH_ORDER =
  "From slowest to fastest: ln x, then powers of x, then exponentials.";
const EXPONENTIAL_WINS = "An exponential grows faster than any power of x.";
// Two parts that go to ∞ when x does; `fast` grows faster.
function growthBuilt(c: Ctx, slow: Expr, fast: Expr, reason: string): Built {
  const limit = atEnd(1),
    fastOnTop = c.r() < 0.5,
    [top, bottom] = fastOnTop ? [fast, slow] : [slow, fast];
  const source = [Q(top, bottom)],
    key: Expr = fastOnTop ? "Infinity" : 0;
  const goals = goalsOf(limit, [top, "Infinity"], [bottom, "Infinity"]);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(1, 1)} Which part grows faster?`,
      math: goals,
    },
    steps: [
      {
        text: `${partsGo(1, 1)} So compare how fast the two parts grow. ${GROWTH_ORDER}`,
        math: goals,
      },
      {
        text: `${reason} The ${fastOnTop ? "top" : "bottom"} grows faster, so the quotient goes to ${fastOnTop ? "∞" : "0"}.`,
        math: `${limitPrompt(source, limit)}=${keyTex(key)}`,
      },
    ],
  });
}
type Base = 2 | 3 | 5 | "ExponentialE";
const BASES: readonly Base[] = [2, 3, 5, "ExponentialE"];
const toTheX = (base: Base): Expr =>
  base === "ExponentialE" ? F("Exp", "x") : P(base, "x");
const baseInWords = (base: Base): string =>
  base === "ExponentialE" ? "e" : String(base);
const toTheXInWords = (base: Base): string => `${baseInWords(base)}ˣ`;
// 5·5ˣ is no natural product.
const besideBase = (c: Ctx, base: Base): number =>
  c.r() < 0.4 ? 1 : coefficient(c, base === "ExponentialE" ? undefined : base);
const powerOverExponentialBuilt = (c: Ctx): Built =>
  growthBuilt(
    c,
    M(c.r() < 0.5 ? 1 : coefficient(c), P("x", whole(c, 1, 6))),
    c.r() < 0.3
      ? F("Exp", M(whole(c, 2, 4), "x"))
      : toTheX(c.pick(BASES)),
    EXPONENTIAL_WINS,
  );
function logOverPowerBuilt(c: Ctx): Built {
  // √x, x, x², x³ or x⁴, and a number in front of each part, without a common factor
  const n = whole(c, 0, 4),
    root = n === 0;
  const [k, m] = until(() => {
    const [k, m] = [0, 1].map(() => (c.r() < 0.4 ? 1 : coefficient(c)));
    return gcd(k, m) === 1 ? [k, m] : undefined;
  });
  return growthBuilt(
    c,
    M(k, F("Ln", "x")),
    M(m, root ? F("Sqrt", "x") : P("x", n)),
    root
      ? "√x is a positive power of x too, and any positive power of x grows faster than ln x."
      : "Any positive power of x grows faster than ln x.",
  );
}
// A number and k·bˣ, with a positive part first
interface Mixed {
  number: number;
  k: number;
  power: Expr;
}
const inOrder = <T>(m: Mixed, ofNumber: T, ofPower: T): [T, T] =>
  m.number > 0 ? [ofNumber, ofPower] : [ofPower, ofNumber];
const mixedFormula = (m: Mixed): Expr =>
  A(...inOrder<Expr>(m, m.number, piece(m.k, 1, m.power)));
// (a+p·bˣ)/(c+q·bˣ) for x → ∞
function exponentialQuotientBuilt(c: Ctx): Built {
  const limit = atEnd(1),
    base = c.pick(BASES),
    power = toTheX(base),
    name = toTheXInWords(base);
  const { up, down } = until(() => {
    const [up, down] = [0, 1].map(
      (): Mixed => ({ number: plusMinus(c), k: besideBase(c, base), power }),
    );
    return up.number * down.k === down.number * up.k ? undefined : { up, down };
  });
  const [top, bottom] = [mixedFormula(up), mixedFormula(down)],
    source = [Q(top, bottom)],
    key = fractionOf(up.k, down.k);
  const divided = (m: Mixed): Expr =>
    A(...inOrder<Expr>(m, signed(m.number, Q(Math.abs(m.number), power)), m.k));
  const left = (m: Mixed): string =>
    withZeros(...inOrder<[number, boolean]>(m, [m.number, false], [m.k, true]));
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(1, 1)} In the top and in the bottom, ${name} grows fastest.`,
      math: goalsOf(limit, [top, "Infinity"], [bottom, "Infinity"]),
    },
    steps: [
      {
        text: `Divide the top and the bottom by ${name}, the part that grows fastest.`,
        math: rewritten(source, limit, Q(divided(up), divided(down))),
      },
      {
        text: `${name} goes to ∞. So each number over ${name} goes to 0.`,
        math: chain(
          limitPrompt(source, limit),
          fractionTex(left(up), left(down)),
          latex(Q(up.k, down.k)),
          latex(key),
        ),
      },
    ],
  });
}
// The same form for x → −∞, where the exponentials go to 0
function exponentialsVanishBuilt(c: Ctx): Built {
  const limit = atEnd(-1);
  const { up, down, bases } = until(() => {
    const bases = [c.pick(BASES), c.pick(BASES)];
    const [up, down] = bases.map((base): Mixed => {
      const number = plusMinus(c);
      // With a negative number the power stands first, and it is positive.
      const sign = number < 0 ? 1 : either(c);
      return { number, k: sign * besideBase(c, base), power: toTheX(base) };
    });
    return bases[0] === bases[1] && up.number * down.k === down.number * up.k
      ? undefined
      : { up, down, bases };
  });
  const source = [Q(mixedFormula(up), mixedFormula(down))],
    key = fractionOf(up.number, down.number);
  const powers = [...new Set(bases)],
    names = powers.map(toTheXInWords).join(" and "),
    goals = goalsOf(
      limit,
      ...powers.map((base): [Expr, Expr] => [toTheX(base), 0]),
    );
  const left = (m: Mixed): string =>
    withZeros(...inOrder<[number, boolean]>(m, [m.number, true], [m.k, false]));
  const vanish = `When x goes to −∞, ${names} ${powers.length > 1 ? "go" : "goes"} to 0.`;
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: vanish,
      math: goals,
    },
    steps: [
      { text: vanish, math: goals },
      {
        text: `The bottom goes to ${numberInWords(down.number)}, not to 0. So put 0 in the place of each exponential.`,
        math: chain(
          limitPrompt(source, limit),
          fractionTex(left(up), left(down)),
          latex(Q(up.number, down.number)),
          latex(key),
        ),
      },
    ],
  });
}
const BASE_PAIRS: readonly (readonly [Base, Base])[] = [
  [2, 3],
  [2, 5],
  [3, 5],
  [2, "ExponentialE"],
  ["ExponentialE", 3],
  ["ExponentialE", 5],
];
// (2ˣ+kxⁿ)/3ˣ, or upside down
function twoBasesBuilt(c: Ctx): Built {
  const limit = atEnd(1),
    [small, great] = c.pick(BASE_PAIRS),
    n = whole(c, 1, 6),
    upsideDown = c.r() < 0.4;
  const slow = toTheX(small),
    fast = toTheX(great),
    power = M(c.r() < 0.5 ? 1 : coefficient(c), P("x", n)),
    sum = A(slow, power);
  const [top, bottom] = upsideDown ? [fast, sum] : [sum, fast],
    source = [Q(top, bottom)],
    key: Expr = upsideDown ? "Infinity" : 0;
  const ask = limitPrompt(source, limit),
    lim = limTex(limit.point),
    name = toTheXInWords(great),
    [low, high] = [baseInWords(small), baseInWords(great)];
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(1, 1)} The exponential with the greatest base grows fastest. Here it is ${name}.`,
      math: goalsOf(limit, [top, "Infinity"], [bottom, "Infinity"]),
    },
    steps: [
      {
        text: `${upsideDown ? "The sum is in the bottom, so look at the reciprocal first. " : ""}Put each part of the sum over ${name}.`,
        math: `${latex(Q(sum, fast))}=${latex(A(Q(slow, fast), Q(power, fast)))}`,
      },
      {
        text: `${high} is greater than ${low}, so ${low}/${high} is less than 1. Its powers go to 0.`,
        math: `${lim} ${latex(Q(slow, fast))}=${lim} ${latex(P(Q(small, great), "x"))}=0`,
      },
      {
        text: `${EXPONENTIAL_WINS} So the second part goes to 0 too.`,
        math: `${lim} ${latex(Q(power, fast))}=0`,
      },
      upsideDown
        ? {
            text: "The reciprocal is positive and goes to 0. So the fraction itself goes to ∞.",
            math: `${ask}=\\infty`,
          }
        : { text: "So the sum goes to 0.", math: `${ask}=0+0=0` },
    ],
  });
}

// Level 6. The two skills that name derivatives.
const opposite = (e: Expr): Expr => {
  if (e === 0) return 0;
  return Array.isArray(e) && e[0] === "Negate" ? e[1] : N(e);
};
const applied = (f: string, inside: string): string =>
  inside.includes("\\frac") ? `${f}\\left(${inside}\\right)` : `${f}(${inside})`;
interface DerivativeLimit {
  f: Expr;
  // f in a sentence: x³
  name: string;
  a: Expr;
  // f(a) and f′(x)
  value: Expr;
  slope: Expr;
  key: Expr;
  // f(a+h); without it the question is the form with x → a.
  shifted?: Expr;
  // [k, m]: the question is k/m times the limit.
  front?: [number, number];
  // The exact value that the last line needs
  exact?: Step;
}
function derivativeBuilt(parts: DerivativeLimit): Built {
  const { f, name, a, value, slope, key, shifted, front, exact } = parts;
  const [k, m] = front ?? [1, 1],
    variable = shifted === undefined ? "x" : "h",
    under = shifted === undefined ? A("x", opposite(a)) : "h",
    changed = shifted ?? f;
  const plain = Q(A(changed, opposite(value)), under);
  const source = [
    front && typeof value === "number"
      ? Q(A(M(k, changed), -k * value), M(m, "h"))
      : plain,
  ];
  const limit: Place = { point: shifted === undefined ? a : 0, form: "one" };
  const ask = limitPrompt(source, limit, variable),
    lim = limTex(limit.point, undefined, variable),
    at = pointInWords(a),
    aTex = latex(a);
  const atA = applied("f", aTex),
    slopeAtA = applied("f'", aTex),
    moved =
      variable === "x"
        ? "f(x)"
        : applied("f", a === 0 ? "h" : `${aTex}+h`);
  const valueLine = chain(atA, putInTex(f, a), latex(value));
  const number = ratio(k, m),
    inFront = front ? `${latex(number)}\\cdot ` : "";
  const isSlope = `is f′(${at}) for f(x) = ${name}.`;
  const takeOut = `Take the constant factor ${pointInWords(number)} out first.`;
  const isNegative =
    typeof value === "number"
      ? value < 0
      : Array.isArray(value) && value[0] === "Negate";
  return limitBuilt({
    source,
    limit,
    key,
    variable,
    rule: front
      ? "Take the constant factor out first. The rest is a difference quotient, and its limit is f′(a)."
      : undefined,
    hint: {
      text: `${ZERO_OVER_ZERO} ${front ? `${takeOut} The rest` : "This"} ${isSlope}`,
      math: `a=${aTex},\\quad f(x)=${latex(f)}`,
    },
    steps: [
      ...(front
        ? [{ text: takeOut, math: `${ask}=${inFront}${lim} ${latex(plain)}` }]
        : []),
      {
        text: `${front ? "The rest" : "This"} ${isSlope}`,
        math: `${slopeAtA}=${lim} \\frac{${moved}-${atA}}{${latex(under)}}`,
      },
      {
        text: `Check the top: f(${at}) is the number that is subtracted.${isNegative ? ` f(${at}) is negative, so subtracting it gives a plus sign.` : ""}`,
        math:
          shifted === undefined
            ? valueLine
            : `${moved}=${latex(shifted)},\\quad ${valueLine}`,
      },
      { text: "Differentiate f.", math: `f'(x)=${latex(slope)}` },
      ...(exact ? [exact] : []),
      {
        text: `Put ${at} in the place of x.`,
        math: chain(
          ask,
          `${inFront}${slopeAtA}`,
          `${inFront}${putInTex(slope, a)}`,
          latex(key),
        ),
      },
    ],
  });
}
// xⁿ at a whole number a
function powerRuleParts(n: number, a: number) {
  return {
    f: P("x", n),
    name: powerInWords(n),
    a,
    value: a ** n,
    slope: M(n, P("x", n - 1)),
    shifted: P(A(a, "h"), n),
  };
}
function derivativePowerBuilt(c: Ctx): Built {
  const { n, a, key } = until(() => {
    const n = c.pick([2, 3, 3, 4, 5, 6]),
      a = c.pick(NONZERO),
      key = n * a ** (n - 1);
    return Math.abs(a ** n) <= 99 && Math.abs(key) <= 99
      ? { n, a, key }
      : undefined;
  });
  return derivativeBuilt({ ...powerRuleParts(n, a), key });
}
function derivativeConstantBuilt(c: Ctx): Built {
  const { n, a, k, m, slope } = until(() => {
    const n = whole(c, 2, 5),
      a = either(c) * whole(c, 1, 4),
      k = coefficient(c),
      m = c.r() < 0.3 ? 1 : coefficient(c),
      slope = k * n * a ** (n - 1);
    return k !== m &&
      gcd(k, m) === 1 &&
      Math.abs(k * a ** n) <= 99 &&
      Math.abs(slope) <= 99
      ? { n, a, k, m, slope }
      : undefined;
  });
  return derivativeBuilt({
    ...powerRuleParts(n, a),
    front: [k, m],
    key: fractionOf(slope, m),
  });
}
// A coefficient in a sentence: 3eˣ, 2 ln x
const timesName = (k: number, name: string, gap = " "): string =>
  k === 1 ? name : `${k}${gap}${name}`;
const smallNumber = (c: Ctx): number => (c.r() < 0.5 ? 1 : whole(c, 2, 5));
function derivativeExpBuilt(c: Ctx): Built {
  const a = whole(c, -4, 4),
    k = smallNumber(c);
  const power: Expr =
    a === 0 ? 1 : a === 1 ? "ExponentialE" : F("Exp", a);
  const f = M(k, F("Exp", "x")),
    value = M(k, power);
  return derivativeBuilt({
    f,
    name: timesName(k, "eˣ", ""),
    a,
    value,
    slope: f,
    key: value,
    shifted: M(k, F("Exp", A(a, "h"))),
  });
}
function derivativeLnBuilt(c: Ctx): Built {
  const a = c.pick<number | "ExponentialE">([
      "ExponentialE",
      "ExponentialE",
      ...SIZES,
    ]),
    k = smallNumber(c);
  const value: Expr =
    a === "ExponentialE" ? k : a === 1 ? 0 : M(k, F("Ln", a));
  return derivativeBuilt({
    f: M(k, F("Ln", "x")),
    name: timesName(k, "ln x"),
    a,
    value,
    slope: Q(k, "x"),
    key: a === "ExponentialE" ? Q(k, a) : fractionOf(k, a),
    shifted: M(k, F("Ln", A(a, "h"))),
  });
}
const HALF = Q(1, 2);
const ROOT_TWO_HALVES = Q(F("Sqrt", 2), 2);
const ROOT_THREE_HALVES = Q(F("Sqrt", 3), 2);
// nπ/d with its sine and its cosine
const EXACT_VALUES: readonly (readonly [number, number, Expr, Expr])[] = [
  [1, 6, HALF, ROOT_THREE_HALVES],
  [1, 4, ROOT_TWO_HALVES, ROOT_TWO_HALVES],
  [1, 3, ROOT_THREE_HALVES, HALF],
  [1, 2, 1, 0],
  [2, 3, ROOT_THREE_HALVES, N(HALF)],
  [3, 4, ROOT_TWO_HALVES, N(ROOT_TWO_HALVES)],
  [5, 6, HALF, N(ROOT_THREE_HALVES)],
  [1, 1, 0, -1],
  [2, 1, 0, 1],
  [-1, 6, N(HALF), ROOT_THREE_HALVES],
  [-1, 4, N(ROOT_TWO_HALVES), ROOT_TWO_HALVES],
  [-1, 3, N(ROOT_THREE_HALVES), HALF],
  [-1, 2, -1, 0],
];
function derivativeTrigBuilt(c: Ctx): Built {
  const [n, d, sine, cosine] = c.pick(EXACT_VALUES),
    isSine = c.r() < 0.5;
  return derivativeBuilt({
    f: F(isSine ? "Sin" : "Cos", "x"),
    name: isSine ? "sin x" : "cos x",
    a: angle(n, d),
    value: isSine ? sine : cosine,
    slope: isSine ? F("Cos", "x") : N(F("Sin", "x")),
    key: isSine ? cosine : opposite(sine),
  });
}
// nπ/d with the signs of its tangent and of its cosine
const TANGENT_POINTS = [
  [1, 4, 1, 1],
  [-1, 4, -1, 1],
  [3, 4, -1, -1],
  [5, 4, 1, -1],
  [1, 3, 1, 1],
  [-1, 3, -1, 1],
  [2, 3, -1, -1],
  [4, 3, 1, -1],
  [1, 6, 1, 1],
  [-1, 6, -1, 1],
  [5, 6, -1, -1],
  [7, 6, 1, -1],
] as const;
function derivativeTanBuilt(c: Ctx): Built {
  const [n, d, tangentSign, cosineSign] = c.pick(TANGENT_POINTS),
    k = c.pick([1, 1, 2, 4, 5]),
    a = angle(n, d);
  const size: Expr =
    d === 4
      ? k
      : d === 3
        ? M(k, F("Sqrt", 3))
        : Q(M(k, F("Sqrt", 3)), 3);
  const cosine =
    d === 4 ? ROOT_TWO_HALVES : d === 3 ? HALF : ROOT_THREE_HALVES;
  // sec² of the point is p/q.
  const [p, q] = d === 4 ? [2, 1] : d === 3 ? [4, 1] : [4, 3];
  const secant = P(F("Sec", a), 2);
  return derivativeBuilt({
    f: M(k, F("Tan", "x")),
    name: timesName(k, "tan x"),
    a,
    value: signed(tangentSign, size),
    slope: M(k, P(F("Sec", "x"), 2)),
    key: ratio(k * p, q),
    shifted: M(k, F("Tan", A(a, "h"))),
    exact: {
      text: "The secant is one over the cosine. Use the exact value of the cosine.",
      math: `${latex(F("Cos", a))}=${latex(signed(cosineSign, cosine))},\\quad ${latex(secant)}=${latex(ratio(p, q))}`,
    },
  });
}

const DIFFERENTIATE = "Differentiate the top and the bottom separately.";
const DIFFERENTIATE_AGAIN = "Differentiate the top and the bottom again.";
// The check before each use of the rule; `far` is for x → ∞.
const checkedFirst = (far = false): string =>
  `Check first: ${far ? "the top and the bottom both go to ∞" : "substituting gives 0 over 0"}. So L'Hôpital's rule applies.`;
const checkedAgain = (far = false): string =>
  `${far ? "The top and the bottom both go to ∞" : "Substituting gives 0 over 0"} again. So use the rule a second time.`;
// The top and the bottom of the question, then of each new quotient; `values` are the
// numbers of the last one.
function lhopitalBuilt(
  point: number,
  stages: [Expr, Expr][],
  values: [number, number],
  upsideDown: boolean,
): Built {
  const turned = stages.map(([top, bottom]): [Expr, Expr] =>
    upsideDown ? [bottom, top] : [top, bottom],
  );
  const [p, q] = upsideDown ? [values[1], values[0]] : values;
  const quotients = turned.map(([top, bottom]) => Q(top, bottom)),
    source = [quotients[0]],
    limit: Place = { point, form: "one" },
    key = fractionOf(p, q),
    twice = stages.length > 2;
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${ZERO_OVER_ZERO} No factor cancels, so differentiate the top and the bottom separately.${twice ? " Then check again what substituting gives." : ""}`,
      math: bothToZero(limit, ...turned[0]),
    },
    steps: [
      ...quotients.slice(1).flatMap((quotient, i): Step[] => [
        {
          text: i ? checkedAgain() : checkedFirst(),
          math: bothToZero(limit, ...turned[i]),
        },
        {
          text: i ? DIFFERENTIATE_AGAIN : DIFFERENTIATE,
          math: rewritten(source, limit, quotient),
        },
      ]),
      substituted(source, limit, quotients[quotients.length - 1], Q(p, q), key),
    ],
  });
}
// (e^(ax)-1)/sin bx, or upside down
function expOverSineBuilt(c: Ctx): Built {
  // Not -1: with 0 in the place of x the exponent would be -0.
  const a = c.r() < 0.3 ? -whole(c, 2, 9) : coefficient(c),
    b = coefficient(c);
  const power = F("Exp", M(a, "x")),
    u = multiple(b);
  return lhopitalBuilt(
    0,
    [
      [A(power, -1), F("Sin", u)],
      [M(a, power), M(b, F("Cos", u))],
    ],
    [a, b],
    c.r() < 0.4,
  );
}
// k·ln x over (x-1)(x-b), or upside down
function lnOverQuadraticBuilt(c: Ctx): Built {
  const k = c.r() < 0.5 ? 1 : coefficient(c),
    b = c.pick([-9, -8, -7, -6, -5, -4, -3, -2, -1, -1, 2, 3, 4, 5, 6, 7, 8]);
  return lhopitalBuilt(
    1,
    [
      [M(k, F("Ln", "x")), quadratic(1, b)],
      [Q(k, "x"), polynomial(2, -(1 + b)).e],
    ],
    [k, 1 - b],
    c.r() < 0.4,
  );
}
// (e^(ax)-1-ax)/(kx²)
function expTwiceBuilt(c: Ctx): Built {
  const a = c.pick([1, 2, 3, 4, 5, -2, -3]),
    k = c.r() < 0.4 ? 1 : coefficient(c),
    power = F("Exp", M(a, "x"));
  return lhopitalBuilt(
    0,
    [
      [A(power, -1, M(-a, "x")), M(k, P("x", 2))],
      [A(M(a, power), -a), M(2 * k, "x")],
      [M(a * a, power), 2 * k],
    ],
    [a * a, 2 * k],
    false,
  );
}
// (1-cos ax)/(kx²), or upside down
function cosTwiceBuilt(c: Ctx): Built {
  const a = coefficient(c),
    k = c.r() < 0.4 ? 1 : coefficient(c),
    u = multiple(a);
  return lhopitalBuilt(
    0,
    [
      [A(1, N(F("Cos", u))), M(k, P("x", 2))],
      [M(a, F("Sin", u)), M(2 * k, "x")],
      [M(a * a, F("Cos", u)), 2 * k],
    ],
    [a * a, 2 * k],
    c.r() < 0.3,
  );
}
// k(ln x)² over xᵐ, or upside down
function lnSquaredBuilt(c: Ctx): Built {
  const m = c.pick([1, 3]),
    k = c.pick(SIZES.filter((n) => gcd(n, m) === 1)),
    upsideDown = c.r() < 0.4,
    limit = atEnd(1),
    ln = F("Ln", "x");
  const turned = (top: Expr, bottom: Expr): [Expr, Expr] =>
    upsideDown ? [bottom, top] : [top, bottom];
  const question = turned(M(k, P(ln, 2)), P("x", m)),
    second = turned(M(2 * k, ln), M(m, P("x", m)));
  const source = [Q(...question)],
    key: Expr = upsideDown ? "Infinity" : 0;
  const goals = ([top, bottom]: [Expr, Expr]): string =>
    goalsOf(limit, [top, "Infinity"], [bottom, "Infinity"]);
  // The new quotient, then the same without a fraction inside it
  const differentiated = (
    text: string,
    quotient: [Expr, Expr],
    simple: [Expr, Expr],
  ): Step[] => {
    const [first, then] = [quotient, simple].map((parts) =>
      rewritten(source, limit, Q(...parts)),
    );
    return [
      { text, math: first },
      ...(first === then ? [] : [{ text: "Simplify the fraction.", math: then }]),
    ];
  };
  const below = P("x", m - 1);
  return limitBuilt({
    source,
    limit,
    key,
    hint: {
      text: `${partsGo(1, 1)} Differentiate the top and the bottom separately. Then check again where they go.`,
      math: goals(question),
    },
    steps: [
      { text: checkedFirst(true), math: goals(question) },
      ...differentiated(
        DIFFERENTIATE,
        turned(M(2 * k, ln, Q(1, "x")), M(m, below)),
        second,
      ),
      { text: checkedAgain(true), math: goals(second) },
      ...differentiated(
        DIFFERENTIATE_AGAIN,
        turned(Q(2 * k, "x"), M(m * m, below)),
        turned(2 * k, M(m * m, P("x", m))),
      ),
      {
        text: upsideDown
          ? "Now the top goes to ∞ and the bottom is a positive number, so the quotient goes to ∞."
          : "Now the top is a number and the bottom goes to ∞, so the quotient goes to 0.",
        math: `${limitPrompt(source, limit)}=${keyTex(key)}`,
      },
    ],
  });
}

export const LIMIT_TEMPLATES: Record<string, readonly Template[]> = {
  "lim.sub": [
    { key: "lim.sub.basic.poly", role: "basic", build: polynomialBuilt },
    { key: "lim.sub.basic.quotient", role: "basic", build: quotientBuilt },
    { key: "lim.sub.basic.function", role: "basic", build: functionBuilt },
    { key: "lim.sub.mix.zero_top", role: "mix", build: zeroTopBuilt },
    { key: "lim.sub.mix.exp_trig", role: "mix", build: expTrigBuilt },
    { key: "lim.sub.mix.root_inside", role: "mix", build: rootInsideBuilt },
  ],
  "lim.piece": [
    {
      key: "lim.piece.basic.one_side",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => {
        const { point, pieces } = differentPieces(c);
        return pieceBuilt(c, point, ...pieces, anySide(c));
      },
    },
    {
      key: "lim.piece.basic.agree",
      role: "basic",
      requires: ["lim.sub"],
      build: agreeBuilt,
    },
    {
      key: "lim.piece.basic.differ",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => {
        const { point, pieces } = differentPieces(c);
        return pieceBuilt(c, point, ...pieces);
      },
    },
    {
      key: "lim.piece.mix.dot",
      role: "mix",
      requires: ["lim.sub"],
      build: dotBuilt,
    },
    {
      key: "lim.piece.mix.functions",
      role: "mix",
      requires: ["lim.sub"],
      build: functionPiecesBuilt,
    },
  ],
  "lim.pole": [
    {
      key: "lim.pole.basic.one_side",
      role: "basic",
      requires: ["lim.sub"],
      build: oneSideBuilt,
    },
    {
      key: "lim.pole.basic.even",
      role: "basic",
      requires: ["lim.sub"],
      build: evenBuilt,
    },
    {
      key: "lim.pole.basic.odd",
      role: "basic",
      requires: ["lim.sub"],
      build: oddBuilt,
    },
    {
      key: "lim.pole.mix.top_sign",
      role: "mix",
      requires: ["lim.sub"],
      build: topSignBuilt,
    },
    {
      key: "lim.pole.mix.trig",
      role: "mix",
      requires: ["lim.sub"],
      build: trigPoleBuilt,
    },
    {
      key: "lim.pole.mix.exp_bottom",
      role: "mix",
      requires: ["lim.sub"],
      build: expBottomBuilt,
    },
  ],
  "lim.pole-fn": [
    {
      key: "lim.pole-fn.basic.ln",
      role: "basic",
      requires: ["lim.sub"],
      build: lnBuilt,
    },
    {
      key: "lim.pole-fn.basic.exp",
      role: "basic",
      requires: ["lim.pole"],
      build: expPoleBuilt,
    },
    {
      key: "lim.pole-fn.mix.ln_square",
      role: "mix",
      requires: ["lim.pole"],
      build: lnSquareBuilt,
    },
    {
      key: "lim.pole-fn.mix.exp_both",
      role: "mix",
      requires: ["lim.piece", "lim.pole"],
      build: expBothBuilt,
    },
    {
      key: "lim.pole-fn.mix.ln_factor",
      role: "mix",
      requires: ["lim.sub"],
      build: lnFactorBuilt,
    },
  ],
  "lim.factor": [
    {
      key: "lim.factor.basic.difference",
      role: "basic",
      requires: ["lim.sub"],
      build: differenceBuilt,
    },
    {
      key: "lim.factor.basic.trinomial",
      role: "basic",
      requires: ["lim.sub"],
      build: trinomialBuilt,
    },
    {
      key: "lim.factor.mix.cubic",
      role: "mix",
      requires: ["lim.sub"],
      build: cubicBuilt,
    },
    {
      key: "lim.factor.mix.still_zero",
      role: "mix",
      requires: ["lim.pole"],
      build: stillZeroBuilt,
    },
    {
      key: "lim.factor.mix.trig",
      role: "mix",
      requires: ["lim.sub"],
      build: trigFactorBuilt,
    },
  ],
  "lim.frac": [
    {
      key: "lim.frac.basic.at_a",
      role: "basic",
      requires: ["lim.factor"],
      build: (c) => fractionBuilt(c, false),
    },
    {
      key: "lim.frac.basic.at_zero",
      role: "basic",
      requires: ["lim.factor"],
      build: (c) => fractionBuilt(c, true),
    },
    {
      key: "lim.frac.mix.square",
      role: "mix",
      requires: ["lim.factor"],
      build: squareFractionBuilt,
    },
    {
      key: "lim.frac.mix.upside_down",
      role: "mix",
      requires: ["lim.factor"],
      build: (c) => fractionBuilt(c, c.r() < 0.5, true),
    },
  ],
  "lim.conj": [
    {
      key: "lim.conj.basic.bottom",
      role: "basic",
      requires: ["lim.factor"],
      build: conjugateBottomBuilt,
    },
    {
      key: "lim.conj.basic.top",
      role: "basic",
      requires: ["lim.factor"],
      build: conjugateTopBuilt,
    },
    {
      key: "lim.conj.mix.factor",
      role: "mix",
      requires: ["lim.factor"],
      build: conjugateFactorBuilt,
    },
    {
      key: "lim.conj.mix.surd",
      role: "mix",
      requires: ["lim.factor"],
      build: surdBuilt,
    },
  ],
  "lim.abs": [
    {
      key: "lim.abs.basic.one_side",
      role: "basic",
      requires: ["lim.piece", "lim.factor"],
      build: barsOneSideBuilt,
    },
    {
      key: "lim.abs.basic.both",
      role: "basic",
      requires: ["lim.piece", "lim.factor"],
      build: barsBothBuilt,
    },
    {
      key: "lim.abs.mix.factor",
      role: "mix",
      requires: ["lim.piece", "lim.factor"],
      build: barsFactorBuilt,
    },
    {
      key: "lim.abs.mix.vanishes",
      role: "mix",
      requires: ["lim.piece", "lim.factor"],
      build: barsVanishBuilt,
    },
    {
      key: "lim.abs.mix.with_ln",
      role: "mix",
      requires: ["lim.piece", "lim.factor"],
      build: barsLnBuilt,
    },
  ],
  "lim.sin": [
    {
      key: "lim.sin.basic.sin",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => sineBuilt(c, false),
    },
    {
      key: "lim.sin.basic.bottom",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => sineBuilt(c, true),
    },
    {
      key: "lim.sin.mix.two",
      role: "mix",
      requires: ["lim.sub"],
      build: twoSinesBuilt,
    },
    {
      key: "lim.sin.mix.tan",
      role: "mix",
      requires: ["lim.sub"],
      build: tangentBuilt,
    },
    {
      key: "lim.sin.mix.shifted",
      role: "mix",
      requires: ["lim.factor"],
      build: shiftedSineBuilt,
    },
    {
      key: "lim.sin.mix.one_minus_cos",
      role: "mix",
      requires: ["lim.conj"],
      build: oneMinusCosBuilt,
    },
  ],
  "lim.squeeze": [
    {
      key: "lim.squeeze.basic.product",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => squeezeBuilt(c, 0),
    },
    {
      key: "lim.squeeze.basic.bounds",
      role: "basic",
      requires: ["lim.sub"],
      build: lineBoundBuilt,
    },
    {
      key: "lim.squeeze.mix.sum",
      role: "mix",
      requires: ["lim.sub"],
      build: (c) => squeezeBuilt(c, plusMinus(c)),
    },
    {
      key: "lim.squeeze.mix.bounds_trig",
      role: "mix",
      requires: ["lim.sub"],
      build: trigBoundBuilt,
    },
    {
      key: "lim.squeeze.mix.free",
      role: "mix",
      requires: ["lim.sub"],
      build: freeWaveBuilt,
    },
  ],
  "lim.cont": [
    {
      key: "lim.cont.basic.pieces",
      role: "basic",
      requires: ["lim.piece"],
      build: constantPiecesBuilt,
    },
    {
      key: "lim.cont.basic.hole",
      role: "basic",
      requires: ["lim.factor"],
      build: constantHoleBuilt,
    },
    {
      key: "lim.cont.mix.sin",
      role: "mix",
      requires: ["lim.sin"],
      build: constantSineBuilt,
    },
    {
      key: "lim.cont.mix.both",
      role: "mix",
      requires: ["lim.piece"],
      build: constantBothBuilt,
    },
    {
      key: "lim.cont.mix.root",
      role: "mix",
      requires: ["lim.piece"],
      build: constantRootBuilt,
    },
  ],
  "lim.inf": [
    {
      key: "lim.inf.basic.equal",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => polynomialsBuilt(c, "none"),
    },
    {
      key: "lim.inf.basic.bottom",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => polynomialsBuilt(c, "bottom"),
    },
    {
      key: "lim.inf.basic.top",
      role: "basic",
      requires: ["lim.sub"],
      build: (c) => polynomialsBuilt(c, "top"),
    },
    {
      key: "lim.inf.mix.product",
      role: "mix",
      requires: ["lim.sub"],
      build: productAtEndBuilt,
    },
    {
      key: "lim.inf.mix.inside",
      role: "mix",
      requires: ["lim.sub"],
      build: insideAtEndBuilt,
    },
    {
      key: "lim.inf.mix.bounded",
      role: "mix",
      requires: ["lim.squeeze"],
      build: boundedBuilt,
    },
  ],
  "lim.inf-root": [
    {
      key: "lim.inf-root.basic.plus",
      role: "basic",
      requires: ["lim.inf"],
      build: (c) => rootAtEndBuilt(c, 1, true),
    },
    {
      key: "lim.inf-root.basic.minus",
      role: "basic",
      requires: ["lim.inf"],
      build: (c) => rootAtEndBuilt(c, -1, true),
    },
    {
      key: "lim.inf-root.mix.two_roots",
      role: "mix",
      requires: ["lim.inf"],
      build: twoRootsBuilt,
    },
    {
      key: "lim.inf-root.mix.bottom",
      role: "mix",
      requires: ["lim.inf"],
      build: (c) => rootAtEndBuilt(c, either(c), false),
    },
  ],
  "lim.inf-exp": [
    {
      key: "lim.inf-exp.basic.one",
      role: "basic",
      requires: ["lim.sub"],
      build: exponentialBuilt,
    },
    {
      key: "lim.inf-exp.basic.power_exp",
      role: "basic",
      requires: ["lim.inf"],
      build: powerOverExponentialBuilt,
    },
    {
      key: "lim.inf-exp.basic.ln_power",
      role: "basic",
      requires: ["lim.inf"],
      build: logOverPowerBuilt,
    },
    {
      key: "lim.inf-exp.mix.exp_quotient",
      role: "mix",
      requires: ["lim.inf"],
      build: exponentialQuotientBuilt,
    },
    {
      key: "lim.inf-exp.mix.minus",
      role: "mix",
      requires: ["lim.sub"],
      build: exponentialsVanishBuilt,
    },
    {
      key: "lim.inf-exp.mix.two_bases",
      role: "mix",
      requires: ["lim.inf"],
      build: twoBasesBuilt,
    },
  ],
  "lim.diff": [
    {
      key: "lim.diff.basic.power",
      role: "basic",
      requires: ["lim.sub"],
      build: derivativePowerBuilt,
    },
    {
      key: "lim.diff.basic.exp",
      role: "basic",
      requires: ["lim.sub"],
      build: derivativeExpBuilt,
    },
    {
      key: "lim.diff.basic.at_a",
      role: "basic",
      requires: ["lim.sub"],
      build: derivativeTrigBuilt,
    },
    {
      key: "lim.diff.mix.ln",
      role: "mix",
      requires: ["lim.sub"],
      build: derivativeLnBuilt,
    },
    {
      key: "lim.diff.mix.tan",
      role: "mix",
      requires: ["lim.sub"],
      build: derivativeTanBuilt,
    },
    {
      key: "lim.diff.mix.constant",
      role: "mix",
      requires: ["lim.sub"],
      build: derivativeConstantBuilt,
    },
  ],
  "lim.lhop": [
    {
      key: "lim.lhop.basic.exp_sin",
      role: "basic",
      requires: ["lim.sub"],
      build: expOverSineBuilt,
    },
    {
      key: "lim.lhop.basic.ln",
      role: "basic",
      requires: ["lim.sub"],
      build: lnOverQuadraticBuilt,
    },
    {
      key: "lim.lhop.mix.twice",
      role: "mix",
      requires: ["lim.sub"],
      build: expTwiceBuilt,
    },
    {
      key: "lim.lhop.mix.cos_twice",
      role: "mix",
      requires: ["lim.sub"],
      build: cosTwiceBuilt,
    },
    {
      key: "lim.lhop.mix.infinity",
      role: "mix",
      requires: ["lim.inf"],
      build: lnSquaredBuilt,
    },
  ],
};
