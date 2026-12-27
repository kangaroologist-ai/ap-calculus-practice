// Tiles for the long answers: the student fills the blanks of an answer from a bank of
// parts. A sheet comes from the formulas of a question that is already there. No DOM.
import { add as A, div as Q, evaluator, fn as F, latex, mul as M, neg as N, pow as P, random } from "./math";
import type { Expr, Question, TileFill, TilePart, TileSheet, TileSign } from "./types";

/** Their reference answer takes more than 20 taps: they come as tiles only. */
const ONLY = [
  "combine.basic.product_quotient",
  "combine.basic.sum_of_rules",
  "combine.mix.trig_product",
  "quotient.mix.product_linear",
  "nested.mix.quotient_power",
  "higher.mix.second_product",
  "int.sub-back.basic.power",
  "int.sub-back.basic.root",
  "int.sub-back.mix.linear_power",
  "int.sub-back.mix.linear_root",
  "int.sub-back.mix.under_root",
  "int.sum.basic.expand_root",
  "int.sum.mix.table_terms",
];
const ALSO = [
  "quotient.mix.function_quadratic",
  "mixed.basic.power_times_composite",
  "int.parts-ln.basic.power",
];
const only = new Set(ONLY),
  all = new Set([...ONLY, ...ALSO]);
export const TILE_KEYS: ReadonlySet<string> = all;
export const hasTiles = (key: string): boolean => all.has(key);
export const isTyped = (key: string): boolean => !only.has(key);

// The keys 1 to 9 pick a tile.
const MOST_TILES = 9,
  MOST_DECOYS = 3,
  FEWEST_DECOYS = 2;

type Node = [string, ...Expr[]];
const has = (e: Expr | undefined, ...ops: string[]): e is Node =>
  Array.isArray(e) && ops.includes(e[0]);
const args = (e: Expr): Expr[] => (Array.isArray(e) ? (e.slice(1) as Expr[]) : []);

// ---- Reading a sheet ----

/** The kinds of the blanks in reading order. */
export function blanksOf(shape: TilePart[]): ("E" | "o")[] {
  return shape.flatMap((part) =>
    typeof part === "object"
      ? [...blanksOf(part.top), ...blanksOf(part.bottom)]
      : part === "E" || part === "o"
        ? [part]
        : [],
  );
}
interface Reading {
  // How the factors of a product are put together.
  product: (factors: Expr[]) => Expr;
}
function read(sheet: Pick<TileSheet, "shape" | "bank">, fill: TileFill, { product }: Reading): Expr {
  let blank = 0;
  const line = (parts: TilePart[], at = 0): { value: Expr; end: number } => {
    let sum: Expr | undefined,
      sign: TileSign = "+",
      factors: Expr[] = [];
    const close = (): void => {
      if (!factors.length) return;
      const term = product(factors);
      sum = sum === undefined ? term : [sign === "+" ? "Add" : "Subtract", sum, term];
      factors = [];
    };
    for (; at < parts.length && parts[at] !== ")"; at++) {
      const part = parts[at];
      if (part === "o") {
        close();
        sign = fill[blank++] as TileSign;
      } else if (part === "E") factors.push(sheet.bank[fill[blank++] as number]);
      else if (part === "(") {
        const inner = line(parts, at + 1);
        factors.push(inner.value);
        at = inner.end;
      } else if (typeof part === "object")
        factors.push(["Divide", line(part.top).value, line(part.bottom).value]);
    }
    close();
    return { value: sum ?? 0, end: at };
  };
  return line(sheet.shape).value;
}
const answerOf = (sheet: Pick<TileSheet, "shape" | "bank">, fill: TileFill): Expr =>
  read(sheet, fill, {
    product: (factors) => (factors.length > 1 ? ["Multiply", ...factors] : factors[0]),
  });
export const isFilled = (fill: TileFill): boolean => fill.every((x) => x !== null);
/** The filled line for the grader, with every multiplication written. */
export const tileAnswer = (sheet: TileSheet, fill: TileFill): string => latex(answerOf(sheet, fill));

/** A formula without multiplication signs: 8·2ˣ is 8(2ˣ). */
export const withoutDots = (tex: string): string =>
  tex
    .replace(/\\cdot (\d+(?:\^\{[^{}]*\})?)/g, "\\left($1\\right)")
    .replace(/\\cdot (?=[a-zA-Z])/g, "")
    .replace(/\\cdot /g, "");
const startsWithNumber = (e: Expr): boolean => /^\d/.test(latex(e));
/** The answer as it is shown after a right one: no multiplication signs, 2x sin x and not sin x 2x. */
export const shownAnswer = (sheet: TileSheet, fill: TileFill): string =>
  withoutDots(
    latex(
      read(sheet, fill, {
        product: (factors) =>
          factors.length > 1
            ? [
                "Multiply",
                ...factors.filter(startsWithNumber),
                ...factors.filter((e) => !startsWithNumber(e)),
              ]
            : factors[0],
      }),
    ),
  );
const isSum = (e: Expr): boolean => has(e, "Add", "Subtract");
/** −cos x and −3: in brackets behind another expression and behind a sign. */
export const isNegative = (e: Expr): boolean => latex(e).startsWith("-");
/** The formula on a tile. A sum always has its brackets, because it is a factor or a whole bottom. */
export const tileTex = (e: Expr): string =>
  withoutDots(isSum(e) ? `\\left(${latex(e)}\\right)` : latex(e));

// ---- Filling ----

export interface TileState {
  fill: TileFill;
  /** The blank that takes the next tile; -1 when every blank is filled. */
  on: number;
}
const nextEmpty = (sheet: TileSheet, fill: TileFill, from: number, kind?: "E" | "o"): number => {
  const kinds = blanksOf(sheet.shape);
  for (let i = 0; i < kinds.length; i++) {
    const at = (from + i) % kinds.length;
    if (fill[at] === null && (!kind || kinds[at] === kind)) return at;
  }
  return -1;
};
export const emptyTiles = (sheet: TileSheet): TileState => ({
  fill: blanksOf(sheet.shape).map(() => null),
  on: 0,
});
/** Puts a tile (its place in the bank) or a sign into the chosen blank, or into the next empty one of its kind. */
export function putTile(sheet: TileSheet, state: TileState, what: number | TileSign): TileState {
  const kind = typeof what === "number" ? "E" : "o";
  if (typeof what === "number" && (state.fill.includes(what) || sheet.bank[what] === undefined)) return state;
  const kinds = blanksOf(sheet.shape);
  const at =
    kinds[state.on] === kind
      ? state.on
      : nextEmpty(sheet, state.fill, Math.max(state.on, 0), kind);
  if (at < 0) return state;
  const fill = state.fill.map((x, i) => (i === at ? what : x));
  return { fill, on: nextEmpty(sheet, fill, at) };
}
/** Takes a blank: its tile goes back to the bank. */
export const takeBlank = (state: TileState, at: number): TileState => ({
  fill: state.fill.map((x, i) => (i === at ? null : x)),
  on: at,
});
/** Moves to the blank left or right and keeps what is in it. */
export function moveBlank(state: TileState, by: 1 | -1): TileState {
  const n = state.fill.length;
  return { ...state, on: state.on < 0 ? (by > 0 ? 0 : n - 1) : (state.on + by + n) % n };
}
/** Backspace: empties the chosen blank, or else the filled one before it. */
export function dropTile(state: TileState): TileState {
  if (state.on >= 0 && state.fill[state.on] !== null) return takeBlank(state, state.on);
  for (let at = (state.on < 0 ? state.fill.length : state.on) - 1; at >= 0; at--)
    if (state.fill[at] !== null) return takeBlank(state, at);
  return state;
}
/** A saved filling is good only for the sheet that it was made on. */
export const fitsSheet = (sheet: TileSheet, state: TileState | undefined): state is TileState => {
  const kinds = blanksOf(sheet.shape);
  return (
    !!state &&
    Array.isArray(state.fill) &&
    state.fill.length === kinds.length &&
    Number.isInteger(state.on) &&
    state.on >= -1 &&
    state.on < kinds.length &&
    state.fill.every((x, i) =>
      x === null
        ? true
        : kinds[i] === "o"
          ? x === "+" || x === "-"
          : typeof x === "number" && sheet.bank[x] !== undefined && state.fill.indexOf(x) === i,
    )
  );
};

// ---- Comparing ----

const { calc, D } = evaluator(30);
/** The values of an expression at some points of the question, as text; undefined outside its domain. */
function valuesOf(e: Expr, q: Pick<Question, "domain">): string | undefined {
  const values: string[] = [];
  for (const [from, to] of q.domain.intervals)
    for (const part of [0.23, 0.61, 0.87]) {
      try {
        const x = new D(from + (to - from) * part);
        values.push(calc(e, { x, C: new D("0.7134") }).toPrecision(12));
      } catch {
        return undefined;
      }
    }
  return values.join();
}
/** The sentence for a wrong filling, when it is a mistake that the sheet knows. */
export function tileSlip(q: Question, fill: TileFill): string | undefined {
  const sheet = q.tiles;
  if (!sheet) return undefined;
  const own = valuesOf(answerOf(sheet, fill), q);
  if (own === undefined) return undefined;
  return sheet.slips.find((slip) => valuesOf(answerOf(sheet, slip.fill), q) === own)?.text;
}
export const UNKNOWN_SLIP = "Not quite. Change a tile and check again.";

// ---- Making a sheet ----

type Cell = Expr | { sign: TileSign };
const PLUS: Cell = { sign: "+" },
  MINUS: Cell = { sign: "-" };
const isSign = (cell: Cell): cell is { sign: TileSign } =>
  typeof cell === "object" && !Array.isArray(cell);
const signCell = (sign: 1 | -1): Cell => (sign < 0 ? MINUS : PLUS);
const other = (cell: Cell): Cell => (isSign(cell) && cell.sign === "+" ? MINUS : PLUS);
type Cells = Record<string, Cell>;
interface Plan {
  // The names of the cells with the printed parts: "[ a b s c d / e ]" is a fraction.
  line: string;
  cells: Cells;
  // The most useful decoys first.
  slips: [text: string, change: Cells][];
}
function shapeOf(line: string, cells: Cells): { shape: TilePart[]; names: string[] } {
  const names: string[] = [];
  const tokens = line.split(" ");
  let at = 0;
  const until = (...ends: string[]): TilePart[] => {
    const parts: TilePart[] = [];
    for (; at < tokens.length && !ends.includes(tokens[at]); at++) {
      const token = tokens[at];
      if (token === "(" || token === ")") parts.push(token);
      else if (token === "[") {
        at++;
        const top = until("/");
        at++;
        parts.push({ top, bottom: until("]") });
      } else {
        names.push(token);
        parts.push(isSign(cells[token]) ? "o" : "E");
      }
    }
    return parts;
  };
  return { shape: until(), names };
}
function sheetOf(plan: Plan, q: Question): TileSheet | undefined {
  const { shape, names } = shapeOf(plan.line, plan.cells);
  // Tiles of the same value are the same tile, whatever their form.
  const groups = new Map<string, { e: Expr; places: number[] }>();
  const bank: Expr[] = [];
  const fillOf = (cells: Cells): TileFill | undefined => {
    const used = new Map<string, number>();
    const added: [string, Expr][] = [];
    const fill = names.map((name): number | TileSign | null => {
      const cell = cells[name];
      if (isSign(cell)) return cell.sign;
      const id = valuesOf(cell, q);
      if (id === undefined) return null;
      const nth = used.get(id) ?? 0;
      used.set(id, nth + 1);
      const place = groups.get(id)?.places[nth];
      if (place !== undefined) return place;
      added.push([id, cell]);
      return bank.length + added.length - 1;
    });
    if (!isFilled(fill)) return undefined;
    const decoys = bank.length - tiles;
    if (tiles && added.length && (bank.length + added.length > MOST_TILES || decoys + added.length > MOST_DECOYS))
      return undefined;
    for (const [id, e] of added) {
      const group = groups.get(id) ?? { e, places: [] };
      group.places.push(bank.length);
      groups.set(id, group);
      bank.push(e);
    }
    return fill;
  };
  let tiles = 0;
  const key = fillOf(plan.cells);
  if (!key) return undefined;
  tiles = bank.length;
  const right = valuesOf(answerOf({ shape, bank }, key), q);
  const slips: TileSheet["slips"] = [];
  const seen = new Set([right]);
  for (const [text, change] of plan.slips) {
    const before = bank.length;
    const cells = { ...plan.cells, ...change };
    // With small numbers a mistake can give the right answer, or the same one as another.
    const probe: Expr[] = [];
    const value = valuesOf(
      answerOf(
        { shape, bank: probe },
        names.map((name) => {
          const cell = cells[name];
          return isSign(cell) ? cell.sign : probe.push(cell) - 1;
        }),
      ),
      q,
    );
    if (value === undefined || seen.has(value)) continue;
    const fill = fillOf(cells);
    if (!fill) {
      bank.length = before;
      continue;
    }
    seen.add(value);
    slips.push({ fill, text });
  }
  if (bank.length - tiles < FEWEST_DECOYS || bank.length > MOST_TILES) return undefined;
  // The same mixed order each time for the same question.
  const r = random(`tiles:${q.id}`),
    order = bank.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const moved = (fill: TileFill): TileFill =>
    fill.map((x) => (typeof x === "number" ? order.indexOf(x) : x));
  return {
    shape,
    bank: order.map((i) => bank[i]),
    key: moved(key),
    slips: slips.map(({ fill, text }) => ({ fill: moved(fill), text })),
  };
}

// a·xⁿ
const mono = (a: number, n: number): Expr => (n === 0 ? a : M(a, n === 1 ? "x" : P("x", n)));
const times = (...factors: Expr[]): Expr =>
  M(...factors.flatMap((e) => (has(e, "Multiply") ? args(e) : [e])));
interface Factor {
  a: number;
  n: number;
}
/** a·xⁿ·h(u) in its parts. */
function productParts(e: Expr): Factor & { h: Node } {
  const parts = has(e, "Multiply") ? args(e) : [e];
  const found: Factor & { h?: Node } = { a: 1, n: 0 };
  for (const part of parts)
    if (typeof part === "number") found.a *= part;
    else if (part === "x") found.n += 1;
    else if (has(part, "Power") && part[1] === "x" && typeof part[2] === "number") found.n += part[2];
    else if (Array.isArray(part)) found.h = part;
  if (!found.h) throw Error("A tile question needs a function in its product.");
  return { a: found.a, n: found.n, h: found.h };
}
interface Known {
  name: string;
  // The derivative is sign·slope; `confused` is the function that students mix it up with.
  sign: 1 | -1;
  slope: Expr;
  confused?: Expr;
}
function known([op, u]: Node): Known {
  const table: Record<string, Known> = {
    Sin: { name: "sine", sign: 1, slope: F("Cos", u) },
    Cos: { name: "cosine", sign: -1, slope: F("Sin", u) },
    Exp: { name: "the exponential", sign: 1, slope: F("Exp", u) },
    Ln: { name: "ln(x)", sign: 1, slope: Q(1, u) },
    Tan: { name: "tangent", sign: 1, slope: P(F("Sec", u), 2), confused: M(F("Sec", u), F("Tan", u)) },
    Sec: { name: "secant", sign: 1, slope: M(F("Sec", u), F("Tan", u)), confused: P(F("Sec", u), 2) },
    Cot: { name: "cotangent", sign: -1, slope: P(F("Csc", u), 2), confused: M(F("Csc", u), F("Cot", u)) },
    Csc: { name: "cosecant", sign: -1, slope: M(F("Csc", u), F("Cot", u)), confused: P(F("Csc", u), 2) },
  };
  return table[op];
}
const signed = (sign: 1 | -1, e: Expr): Expr => (sign < 0 ? N(e) : e);
const slopeQuestion = ({ name }: Known): string => `What is the derivative of ${name}?`;
const NUMERATOR_SIGN = "Check the sign in the numerator.",
  DENOMINATOR = "The numerator is right. Look at the denominator.",
  POWER_RULE = "Power rule: the exponent goes down by one.",
  CHAIN = "Chain rule: multiply by the derivative of the inside.";

/** The number in front of x inside h. */
const innerSlope = (u: Expr): number =>
  has(u, "Add") ? innerSlope(u[1]) : has(u, "Multiply") ? Number(u[1]) : 1;
/** The derivative of a·xⁿ·h: two products, each with its two parts and the mistakes in them. */
function productRule(e: Expr) {
  const { a, n, h } = productParts(e),
    fact = known(h),
    inner = innerSlope(h[1]);
  const first = mono(a * n, n - 1),
    front = mono(a * inner, n),
    log = h[0] === "Ln";
  return {
    a,
    n,
    h: h as Expr,
    fact,
    inner,
    log,
    first,
    front,
    slope: fact.slope,
    // x³·(1/x) is x².
    second: log ? mono(a, n - 1) : times(front, fact.slope),
    // The second product without its first factor, and without the inner derivative.
    alone: log ? fact.slope : times(inner, fact.slope),
    noChain: times(mono(a, n), fact.slope),
    tooHigh: mono(a * n, n),
  };
}
/** (a·xⁿ·h)/(xᵐ+b) */
function quotientPlan(e: Expr): Plan {
  const [top, bottom] = args(e);
  const r = productRule(top);
  const [power] = args(bottom);
  const m = power === "x" ? 1 : Number(args(power)[1]);
  const whole = times(mono(r.a * m, r.n + m - 1), r.h);
  const slips: Plan["slips"] = [
    [DENOMINATOR, { below: bottom }],
    [NUMERATOR_SIGN, { minus: PLUS }],
    ["Check the sign inside the brackets.", { inside: other(signCell(r.fact.sign)) }],
    ...(r.inner === 1 ? [] : [[CHAIN, { second: r.noChain }] as Plan["slips"][number]]),
    [`Product rule: what multiplies the derivative of ${r.fact.name}?`, { second: r.alone }],
    ...(m === 1
      ? []
      : [["What is the derivative of the denominator?", { whole: times(mono(r.a, r.n), r.h) }] as Plan["slips"][number]]),
    [POWER_RULE, { first: r.tooHigh }],
  ];
  return {
    line: "[ ( first h inside second ) under minus whole / below ]",
    cells: {
      first: r.first,
      h: r.h,
      inside: signCell(r.fact.sign),
      second: r.second,
      under: bottom,
      minus: MINUS,
      whole,
      below: P(bottom, 2),
    },
    slips,
  };
}
/** h(x)/(x²+b) */
function functionQuotientPlan(e: Expr): Plan {
  const [top, bottom] = args(e);
  const h = top as Node,
    fact = known(h);
  const slope = signed(fact.sign, fact.slope),
    under: Expr = "x";
  return {
    line: "[ slope under minus down h / below ]",
    cells: { slope, under: bottom, minus: MINUS, down: M(2, under), h, below: P(bottom, 2) },
    slips: [
      [DENOMINATOR, { below: bottom }],
      [NUMERATOR_SIGN, { minus: PLUS }],
      ["Which product comes first in the numerator?", { slope: M(2, under), under: h, down: slope, h: bottom }],
      ["What is the derivative of the denominator?", { down: P("x", 2) }],
      [slopeQuestion(fact), { slope: signed(-fact.sign as 1 | -1, fact.slope) }],
    ],
  };
}
/** a·xⁿ·h(x) + g(x)/xᵐ */
function productAndFractionPlan(e: Expr): Plan {
  const [product, fraction] = args(e);
  const r = productRule(product);
  const [g, bottom] = args(fraction),
    m = Number(args(bottom)[1]),
    fact = known(g as Node);
  const over: Expr = has(g, "Ln") ? mono(1, m - 1) : signed(fact.sign, times(bottom, fact.slope)),
    down = times(mono(m, m - 1), g);
  const pieces = r.log ? "second" : "front slope";
  return {
    line: `first h sign ${pieces} plus [ over minus down / below ]`,
    cells: {
      first: r.first,
      h: r.h,
      sign: signCell(r.fact.sign),
      ...(r.log ? { second: r.second } : { front: r.front, slope: r.slope }),
      plus: PLUS,
      over,
      minus: MINUS,
      down,
      below: P("x", 2 * m),
    },
    slips: [
      ["Check the denominator of the fraction.", { below: bottom }],
      [NUMERATOR_SIGN, { minus: PLUS }],
      [r.fact.sign < 0 ? slopeQuestion(r.fact) : "Product rule: add the two products.", { sign: other(signCell(r.fact.sign)) }],
      ["Check the sign in front of the fraction.", { plus: MINUS }],
      [POWER_RULE, { first: r.tooHigh }],
      [`Quotient rule: what multiplies the derivative of ${fact.name}?`, { over: signed(fact.sign, fact.slope) }],
    ],
  };
}
/** a·xⁿ·h(x) + b/(xᵐ+k) */
function productAndReciprocalPlan(e: Expr): Plan {
  const [product, fraction] = args(e);
  const r = productRule(product);
  const [b, bottom] = args(fraction),
    m = Number(args(args(bottom)[0])[1]);
  return {
    line: "first h sign front slope minus [ over / below ]",
    cells: {
      first: r.first,
      h: r.h,
      sign: signCell(r.fact.sign),
      front: r.front,
      slope: r.slope,
      minus: MINUS,
      over: mono(Number(b) * m, m - 1),
      below: P(bottom, 2),
    },
    slips: [
      ["Check the denominator of the fraction.", { below: bottom }],
      [slopeQuestion(r.fact), { slope: r.fact.confused ?? r.h }],
      [r.fact.sign < 0 ? slopeQuestion(r.fact) : "Product rule: add the two products.", { sign: other(signCell(r.fact.sign)) }],
      ["Check the sign in front of the fraction.", { minus: PLUS }],
      [POWER_RULE, { first: r.tooHigh }],
    ],
  };
}
/** The second derivative of xⁿ·h(x). */
function secondDerivativePlan(e: Expr): Plan {
  const r = productRule(e),
    again = known(r.fact.slope as Node),
    last = (r.fact.sign * again.sign) as 1 | -1,
    n = r.n;
  return {
    line: "first h sign middle slope end front second",
    cells: {
      first: mono(n * (n - 1), n - 2),
      h: r.h,
      sign: signCell(r.fact.sign),
      middle: mono(2 * n, n - 1),
      slope: r.slope,
      end: signCell(last),
      front: P("x", n),
      second: again.slope,
    },
    slips: [
      ["The middle product comes twice. Add both.", { middle: mono(n, n - 1) }],
      [r.fact.sign < 0 ? slopeQuestion(r.fact) : "Product rule: add the products.", { sign: other(signCell(r.fact.sign)) }],
      ["Differentiate twice, then check the last sign.", { end: other(signCell(last)) }],
      [POWER_RULE, { first: mono(n * (n - 1), n - 1) }],
      ["Differentiate the power twice in the first product.", { first: mono(n, n - 1) }],
      [POWER_RULE, { middle: mono(2 * n, n) }],
    ],
  };
}
/** a·xⁿ·h(kx+b) */
function compositePlan(e: Expr): Plan {
  const r = productRule(e);
  return {
    line: "first h sign front slope",
    cells: { first: r.first, h: r.h, sign: signCell(r.fact.sign), front: r.front, slope: r.slope },
    slips: [
      [CHAIN, { front: mono(r.a, r.n) }],
      [r.fact.sign < 0 ? slopeQuestion(r.fact) : "Product rule: add the two products.", { sign: other(signCell(r.fact.sign)) }],
      ["Chain rule: the inside stays as it is.", { slope: [(r.slope as Node)[0], r.inner] }],
      [POWER_RULE, { first: r.tooHigh }],
    ],
  };
}

// ---- Integrals ----

interface Term {
  sign: 1 | -1;
  top: Expr;
  bottom?: Expr;
}
const termsOf = (answer: Expr): Term[] =>
  (has(answer, "Add") ? args(answer) : [answer]).map((e) => {
    const down = has(e, "Negate"),
      body = down ? (e[1] as Expr) : e;
    return {
      sign: down ? -1 : 1,
      ...(has(body, "Divide") ? { top: body[1], bottom: body[2] } : { top: body }),
    };
  });
/** c·uᴱ, with the exponent as a pair. */
function powerOf(top: Expr): { c: number; u: Expr; p: number; q: number } | undefined {
  const parts = has(top, "Multiply") ? args(top) : [top],
    c = typeof parts[0] === "number" ? parts[0] : 1,
    [body, more] = typeof parts[0] === "number" ? parts.slice(1) : parts;
  if (more !== undefined || body === undefined) return undefined;
  if (has(body, "Sqrt")) return { c, u: body[1], p: 1, q: 2 };
  if (!has(body, "Power")) return undefined;
  const n = body[2];
  return typeof n === "number"
    ? { c, u: body[1], p: n, q: 1 }
    : has(n, "Divide")
      ? { c, u: body[1], p: Number(n[1]), q: Number(n[2]) }
      : undefined;
}
const powerTile = (c: number, u: Expr, p: number, q: number): Expr =>
  M(c, p === q ? u : p === 1 && q === 2 ? F("Sqrt", u) : P(u, q === 1 ? p : Q(p, q)));
/** A sum of terms with + C at its end. Each fraction has its bar in place. */
function sumPlan(terms: Term[], slips: Plan["slips"]): Plan {
  const cells: Cells = {};
  const words = terms.flatMap((term, i) => {
    // No sign blank at the start of the line: the top takes the minus sign.
    if (i) cells[`sign${i}`] = signCell(term.sign);
    cells[`top${i}`] = i ? term.top : signed(term.sign, term.top);
    if (term.bottom !== undefined) cells[`bottom${i}`] = term.bottom;
    return [
      ...(i ? [`sign${i}`] : []),
      ...(term.bottom === undefined ? [`top${i}`] : ["[", `top${i}`, "/", `bottom${i}`, "]"]),
    ];
  });
  cells.plus = PLUS;
  cells.C = "C";
  return { line: [...words, "plus", "C"].join(" "), cells, slips };
}
const NEW_EXPONENT = "Add one to the exponent, then divide by the new exponent.";
/** What goes wrong in the first term, a power of u. */
function powerSlips({ top, bottom, sign }: Term): Plan["slips"] {
  const power = powerOf(top);
  if (!power) return [];
  const { c, u, p, q } = power;
  const old = typeof bottom === "number" ? (bottom * (p - q)) / p : NaN;
  return [
    ...(old > 1 && Number.isInteger(old) ? [["Divide by the new exponent.", { bottom0: old }] as Plan["slips"][number]] : []),
    ["Add one to the exponent.", { top0: signed(sign, powerTile(c, u, p - q, q)) }],
  ];
}
/** x·(ax+b)ⁿ, x·√(ax+b) and x/√(ax+b) */
function backPlan(q: Question): Plan {
  const terms = termsOf(q.answers[0]);
  const [first, second] = terms;
  const u = powerOf(first.top)!.u,
    a = innerSlope(u),
    b = Math.abs(Number(args(u)[1])),
    next = powerOf(second.top);
  const slips: Plan["slips"] = [
    ["Write x with u again, then check the sign.", { sign1: other(signCell(second.sign)) }],
    ...(a !== 1 && typeof first.bottom === "number" && first.bottom % a === 0
      ? [[`Both x and dx bring a factor 1/${a}.`, { bottom0: first.bottom / a }] as Plan["slips"][number]]
      : []),
    ...powerSlips(first),
    ...(next && b > 1 && next.c % b === 0
      ? [
          [
            "Write x with u again. Its number belongs in the second term.",
            { top1: powerTile(next.c / b, next.u, next.p, next.q) },
          ] as Plan["slips"][number],
        ]
      : []),
  ];
  return sumPlan(terms, slips);
}
/** √x·(ax+b) */
function expandedPlan(q: Question): Plan {
  const terms = termsOf(q.answers[0]);
  const next = powerOf(terms[1].top);
  return sumPlan(terms, [
    ["Check the sign in the brackets of the question.", { sign1: other(signCell(terms[1].sign)) }],
    ...powerSlips(terms[0]),
    ...(next
      ? [["Add one to the exponent of the second term.", { top1: powerTile(next.c, next.u, next.p - next.q, next.q) }] as Plan["slips"][number]]
      : []),
  ]);
}
/** A power of x, a function and k/x */
function tablePlan(q: Question): Plan {
  const terms = termsOf(q.answers[0]);
  const [first, middle, last] = terms;
  const slips: Plan["slips"] = [
    ["Check the sign in front of the logarithm.", { sign2: other(signCell(last.sign)) }],
    ["Check the sign of the second term.", { sign1: other(signCell(middle.sign)) }],
  ];
  if (powerOf(first.top)) slips.push(...powerSlips(first));
  else {
    // k/xⁿ: the answer has a power of x below, and a minus sign.
    slips.push(["Check the sign of the first term.", { top0: first.top }]);
    const parts = has(first.bottom, "Multiply") ? args(first.bottom) : [1, first.bottom ?? "x"],
      power = parts[1],
      n = has(power, "Power") ? Number(power[2]) : 1;
    slips.push([NEW_EXPONENT, { bottom0: M(n + 2, P("x", n + 2)) }]);
  }
  if (middle.bottom !== undefined && has(middle.bottom, "Ln"))
    slips.push([`Divide by ln(${String(middle.bottom[1])}).`, { bottom1: middle.bottom[1] }]);
  const k = has(last.top, "Multiply") ? Number(last.top[1]) : 1;
  slips.push(["The integral of 1/x is ln|x|.", { top2: Q(k, P("x", 2)) }]);
  return sumPlan(terms, slips);
}
/** k·xⁿ·ln x, by parts */
function partsPlan(q: Question): Plan {
  const { a: k, n } = productParts(q.source[0]);
  const over = (top: number, below: number, power: number): Expr => {
    const g = gcd(top, below);
    return Q(mono(top / g, power), below / g);
  };
  return {
    line: "front log minus rest plus C",
    cells: {
      front: over(k, n + 1, n + 1),
      log: F("Ln", "x"),
      minus: MINUS,
      rest: over(k, (n + 1) ** 2, n + 1),
      plus: PLUS,
      C: "C",
    },
    slips: [
      ["Check the sign in front of the second integral.", { minus: PLUS }],
      ["The second integral is not done yet.", { rest: over(k, n + 1, n) }],
      ["In the first product, ln(x) stays as it is.", { log: Q(1, "x") }],
      ["Integrate the power first: divide by the new exponent.", { front: mono(k, n + 1) }],
    ],
  };
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

const PLANS: Record<string, (q: Question) => Plan> = {
  "combine.basic.product_quotient": (q) => quotientPlan(q.source[0]),
  "combine.basic.sum_of_rules": (q) => productAndFractionPlan(q.source[0]),
  "combine.mix.trig_product": (q) => productAndReciprocalPlan(q.source[0]),
  "quotient.mix.product_linear": (q) => quotientPlan(q.source[0]),
  "nested.mix.quotient_power": (q) => quotientPlan(q.source[0]),
  "higher.mix.second_product": (q) => secondDerivativePlan(q.source[0]),
  "quotient.mix.function_quadratic": (q) => functionQuotientPlan(q.source[0]),
  "mixed.basic.power_times_composite": (q) => compositePlan(q.source[0]),
  "int.sub-back.basic.power": backPlan,
  "int.sub-back.basic.root": backPlan,
  "int.sub-back.mix.linear_power": backPlan,
  "int.sub-back.mix.linear_root": backPlan,
  "int.sub-back.mix.under_root": backPlan,
  "int.sum.basic.expand_root": expandedPlan,
  "int.sum.mix.table_terms": tablePlan,
  "int.parts-ln.basic.power": partsPlan,
};
/** The tiles of a question; undefined when its numbers leave too few useful decoys. */
export const tilesFor = (q: Question): TileSheet | undefined => {
  const plan = PLANS[q.templateKey];
  return plan && sheetOf(plan(q), q);
};
