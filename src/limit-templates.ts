import type { Expr, Question } from "./types";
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
import {
  SIZES,
  chain,
  coefficient,
  either,
  inWords,
  numberInWords,
  piece,
  plusMinus,
  putInTex,
  ratio,
  reduced,
  signed,
  whole,
} from "./template-tools";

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
const grouped = (e: Expr): string =>
  Array.isArray(e) && ["Add", "Subtract", "Negate"].includes(e[0])
    ? `\\left(${latex(e)}\\right)`
    : latex(e);
const isNamed = ({ form, value }: Place): boolean =>
  form !== "one" || value !== undefined;
// What stands behind the limit sign: the formula itself, or f(x) when it is given above.
const bodyTex = (source: Expr[], limit: Place, variable: string): string =>
  isNamed(limit) ? `f(${variable})` : ` ${grouped(source[0])}`;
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
  const [first, second] = source.map(latex);
  const f = `f(${variable})`;
  if (limit.form === "bounds") return `${first}\\le ${f}\\le ${second}`;
  const at = latex(limit.point);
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
const DISTANCES = [1e-5, 3e-6, 1e-6, 4e-7, 1e-7];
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
/** Throws when the key is not what the values close to the point say. */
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
  if (!Number.isFinite(point)) throw Error(`${name}: the point is not a number.`);
  const [first, second = first] = source;
  const near = (e: Expr, from: Side, k: number): number[] => {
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
  const sides: Side[] = side ? [side] : ["left", "right"];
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
}
function limitBuilt({ source, limit, key, hint, steps, rule }: Parts): Built {
  const at = numberAt(limit.point);
  return {
    answerKind: "limit",
    source,
    limit,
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
      math: `${goes(top.e, latex(p))},\\quad ${goes(bottom.e, latex(q))}`,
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
        math: `${goes(M(k, f), latex(top))},\\quad ${goes("x", latex(point))}`,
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
      math: `${goes(top.e, "0")},\\quad ${goes(bottom.e, latex(q))}`,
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
    `${isBeside(from, point)}:\\quad f(x)=${latex(from === "left" ? left.e : right.e)}`;
  if (side) {
    const used = side === "left" ? left : right,
      name = side === "left" ? "first" : "second";
    return limitBuilt({
      source,
      limit,
      key: used.value,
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
const RAISED: Record<number, string> = { 1: "", 2: "²", 3: "³", 4: "⁴" };
const raisedInWords = (base: Expr, n: number): string =>
  n === 1
    ? inWords(base)
    : `${base === "x" ? "x" : `(${inWords(base)})`}${RAISED[n]}`;
const quotientSign = (top: number, bottom: number): string => {
  const sign = top * bottom;
  const name = signName(top);
  return `${name[0].toUpperCase()}${name.slice(1)} over ${signName(bottom)} is ${signName(sign)}, so the values go to ${infinityName(sign)}.`;
};
const noBound = (point: Expr, top: number, goal: string): Step => ({
  text: `The top goes to ${numberInWords(top)}, and the bottom goes to 0. So the values have no bound.`,
  math: `${arrow(point)}:\\quad ${goal}`,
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
function poleBuilt({ top, value, base, n, point, side, sign }: Pole): Built {
  const bottom = P(base, n);
  const source = [Q(top, bottom)],
    limit: Place = { point, side, form: "one" };
  const even = n % 2 === 0;
  const bottomSign = even ? 1 : sign;
  const at = numberInWords(point),
    where = `on the ${side} of ${at}`;
  const signIs = `${raisedInWords(base, even ? n : 1)} is ${signName(bottomSign)} ${where}`;
  return limitBuilt({
    source,
    limit,
    key: infinite(value * bottomSign),
    hint: {
      text: `Substituting gives ${numberInWords(value)} over 0, and ${signIs}.`,
      // A top that is a number goes nowhere; the sentence names it.
      math: `${arrow(point, side)}:\\quad ${typeof top === "number" ? "" : `${goes(top, latex(value))},\\quad `}${goes(bottom, zeroFrom(bottomSign))}`,
    },
    steps: [
      noBound(point, value, goes(bottom, "0")),
      {
        text: even
          ? "An even power is never negative."
          : `${n === 1 ? "Find the sign of the bottom" : "An odd power keeps the sign"}: ${signIs}.`,
        math: `${isBeside(side, point)}:\\quad ${latex(bottom)}${bottomSign > 0 ? ">" : "<"}0`,
      },
      {
        text: quotientSign(value, bottomSign),
        math: `${limitPrompt(source, limit)}=${keyTex(infinite(value * bottomSign))}`,
      },
    ],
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
    steps: [
      noBound(point, value, goes(bottom, "0")),
      {
        text: `An even power is positive on both sides of ${at}.`,
        math: `x\\ne ${point}:\\quad ${latex(bottom)}>0`,
      },
      {
        text: quotientSign(value, 1),
        math: `${limitPrompt(source, limit)}=${keyTex(infinite(value))}`,
      },
    ],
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
      noBound(point, value, goes(bottom, "0")),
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
  const signIs = `${bottomName} is ${signName(sign)} on the ${side} of ${pointInWords(point)}`;
  return limitBuilt({
    source,
    limit,
    key: infinite(value * sign),
    rule: "Write the function as a fraction with sine and cosine. A nonzero number over something that goes to 0 has no bound. The sign of the top and the sign of the bottom decide between ∞ and −∞.",
    hint: {
      text: `${name} is ${topName} over ${bottomName}. Substituting gives ${numberInWords(value)} over 0, and ${signIs}.`,
      // The top of sec and csc is a number; the sentence names it.
      math: `${arrow(point, side)}:\\quad ${up ? `${goes(top, latex(value))},\\quad ` : ""}${goes(bottom, zeroFrom(sign))}`,
    },
    steps: [
      {
        text: `Write ${name} as a fraction.`,
        math: `${latex(source[0])}=${latex(Q(top, bottom))}`,
      },
      noBound(
        point,
        value,
        `${goes(top, latex(value))},\\quad ${goes(bottom, "0")}`,
      ),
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
      noBound(point, value, goes(bottom, "0")),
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
              text: `Multiply by ${numberInWords(k)}. The sign ${k < 0 ? "changes" : "stays the same"}.`,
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
        text: `Look at the exponent first. ${quotientSign(k, sign)}`,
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
          ? `Look at the inside first. ${quotientSign(1, 1)}`
          : "So the inside goes to 0 from the right.",
        math: over
          ? `${limTex(point)} ${latex(inside)}=\\infty`
          : `u=${latex(inside)},\\quad u\\to ${zeroFrom(1)}`,
      },
      {
        text: over ? "ln u goes to ∞ when u goes to ∞." : LN_AT_ZERO,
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
        text: `So the sign ${value < 0 ? "changes" : "stays the same"}.`,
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
};
