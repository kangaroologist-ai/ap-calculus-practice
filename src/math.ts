import Decimal from "decimal.js";
import type { Expr } from "./types";
export const add = (...xs: Expr[]): Expr => {
  const a = xs.filter((x) => x !== 0);
  return a.length === 0 ? 0 : a.length === 1 ? a[0] : ["Add", ...a];
};
export const mul = (...xs: Expr[]): Expr => {
  if (xs.includes(0)) return 0;
  const a = xs.filter((x) => x !== 1);
  return a.length === 0 ? 1 : a.length === 1 ? a[0] : ["Multiply", ...a];
};
export const neg = (x: Expr): Expr =>
  typeof x === "number" ? -x : ["Negate", x];
export const div = (a: Expr, b: Expr): Expr =>
  a === 0 ? 0 : b === 1 ? a : ["Divide", a, b];
export const pow = (a: Expr, b: Expr): Expr =>
  b === 0 ? 1 : b === 1 ? a : ["Power", a, b];
export const fn = (op: string, x: Expr): Expr => [op, x];
export function derivative(e: Expr, v = "x"): Expr {
  if (typeof e === "number") return 0;
  if (typeof e === "string") return e === v ? 1 : 0;
  const [op, ...a] = e;
  const u = a[0],
    z = a[1],
    d = derivative(u, v);
  switch (op) {
    case "Add":
      return add(...a.map((x) => derivative(x, v)));
    case "Negate":
      return neg(d);
    case "Multiply":
      return add(
        ...a.map((_, i) =>
          mul(...a.map((x, j) => (i === j ? derivative(x, v) : x))),
        ),
      );
    case "Divide":
      return div(add(mul(d, z), neg(mul(u, derivative(z, v)))), pow(z, 2));
    case "Power":
      if (typeof z === "number") return mul(z, pow(u, z - 1), d);
      if (
        Array.isArray(z) &&
        z[0] === "Divide" &&
        typeof z[1] === "number" &&
        typeof z[2] === "number"
      )
        return mul(z, pow(u, div(z[1] - z[2], z[2])), d);
      return mul(e, add(mul(derivative(z, v), fn("Ln", u)), div(mul(z, d), u)));
    case "Exp":
      return mul(fn("Exp", u), d);
    case "Ln":
      return div(d, u);
    case "Sin":
      return mul(fn("Cos", u), d);
    case "Cos":
      return neg(mul(fn("Sin", u), d));
    case "Tan":
      return mul(pow(fn("Sec", u), 2), d);
    case "Cot":
      return neg(mul(pow(fn("Csc", u), 2), d));
    case "Sec":
      return mul(fn("Sec", u), fn("Tan", u), d);
    case "Csc":
      return neg(mul(fn("Csc", u), fn("Cot", u), d));
    case "Arcsin":
      return div(d, fn("Sqrt", add(1, neg(pow(u, 2)))));
    case "Arccos":
      return neg(div(d, fn("Sqrt", add(1, neg(pow(u, 2))))));
    case "Arctan":
      return div(d, add(1, pow(u, 2)));
    case "Sqrt":
      return div(d, mul(2, fn("Sqrt", u)));
    case "Fn": {
      const name = a[0] as string;
      const order = a[1] as number;
      const arg = a[2];
      if (order + 1 > 3)
        throw Error(`Unsupported derivative order for ${name}.`);
      return mul(["Fn", name, order + 1, arg], derivative(arg, v));
    }
    default:
      throw Error(`Unsupported derivative: ${op}`);
  }
}
export function latex(e: Expr): string {
  if (typeof e === "number") return String(e);
  if (typeof e === "string")
    return e === "theta"
      ? "\\theta"
      : e === "Pi"
        ? "\\pi"
        : e === "ExponentialE"
          ? "e"
          : e;
  const [op, ...a] = e,
    u = a[0],
    v = a[1];
  const wrap = (x: Expr) => `\\left(${latex(x)}\\right)`;
  const factor = (x: Expr) =>
    (Array.isArray(x) && ["Add", "Subtract", "Negate"].includes(x[0])) ||
    (typeof x === "number" && x < 0)
      ? wrap(x)
      : latex(x);
  // Implicit multiplication is safe before a letter, a power, or an
  // identifier-like command, but not before a fraction (2\frac{1}{3} is the
  // mixed number 7/3) or another digit.
  const implicitFactor = (text: string) => {
    const command = /^\\([A-Za-z]+)/.exec(text)?.[1];
    return (
      /^[A-Za-z]/.test(text) ||
      (command !== undefined && !["frac", "dfrac", "tfrac"].includes(command))
    );
  };
  switch (op) {
    case "Add":
      return a.map(latex).join("+").replace(/\+\-/g, "-");
    case "Multiply": {
      // A negative leading coefficient becomes a leading minus sign; an
      // absolute value of 1 disappears from the product. Later negative
      // factors keep their parentheses.
      const lead = a[0];
      const negativeLead = typeof lead === "number" && lead < 0;
      const factors: Expr[] = negativeLead ? [-lead, ...a.slice(1)] : a;
      if (negativeLead && factors[0] === 1) factors.shift();
      const body = factors
        .map(factor)
        .map((text, i) => {
          const previous = factors[i - 1];
          const implicit =
            i > 0 &&
            typeof previous === "number" &&
            previous >= 0 &&
            implicitFactor(text);
          return i === 0 || implicit ? text : `\\cdot ${text}`;
        })
        .join("");
      return negativeLead ? `-${body}` : body;
    }
    case "Subtract": {
      const right = latex(v);
      const grouped =
        right.startsWith("-") ||
        (Array.isArray(v) && ["Add", "Subtract"].includes(v[0]));
      return `${latex(u)}-${grouped ? wrap(v) : right}`;
    }
    case "Abs":
      return `\\left|${latex(u)}\\right|`;
    case "Negate":
      return (Array.isArray(u) &&
        ["Add", "Subtract", "Negate"].includes(u[0])) ||
        (typeof u === "number" && u < 0)
        ? `-${wrap(u)}`
        : `-${latex(u)}`;
    case "Divide":
      return `\\frac{${latex(u)}}{${latex(v)}}`;
    case "Power":
      return `${typeof u === "string" || (typeof u === "number" && u >= 0) ? latex(u) : wrap(u)}^{${latex(v)}}`;
    case "Sqrt":
      return `\\sqrt{${latex(u)}}`;
    case "Exp":
      return `e^{${latex(u)}}`;
    case "Ln":
      // The bars already group the argument: ln|u|, not ln(|u|).
      return `\\ln${Array.isArray(u) && u[0] === "Abs" ? latex(u) : wrap(u)}`;
    case "Log":
      return `\\log${v === undefined ? "" : `_{${latex(v)}}`}${wrap(u)}`;
    case "Arcsin":
    case "Arccos":
    case "Arctan":
      return `\\${op.toLowerCase()}${wrap(u)}`;
    case "Fn": {
      const name = a[0] as string;
      const order = a[1] as number;
      const arg = a[2];
      return `${name}${"'".repeat(order)}(${latex(arg)})`;
    }
    default:
      return `\\${op.toLowerCase()}${wrap(u)}`;
  }
}
export function complexity(e: Expr): number {
  if (!Array.isArray(e)) return 1;
  if (e[0] === "Fn") return 1 + complexity(e[3]);
  return 1 + e.slice(1).reduce<number>((s, x) => s + complexity(x), 0);
}
export function rationalExponent(e: Expr): [number, number] | undefined {
  const reduce = (p: number, q: number): [number, number] | undefined => {
    if (!Number.isSafeInteger(p) || !Number.isSafeInteger(q) || !q) return;
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    const g = gcd(Math.abs(p), Math.abs(q));
    return [(p / g) * Math.sign(q), Math.abs(q) / g];
  };
  if (typeof e === "number") {
    if (Number.isInteger(e)) return reduce(e, 1);
    const digits = String(e).split(".")[1]?.length;
    return digits && digits <= 12
      ? reduce(e * 10 ** digits, 10 ** digits)
      : undefined;
  }
  if (!Array.isArray(e)) return;
  const [op, ...args] = e,
    values = args.map(rationalExponent);
  if (values.some((x) => !x)) return;
  const a = values[0]!,
    b = values[1];
  if (op === "Negate") return [-a[0], a[1]];
  if (op === "Divide" && b) return reduce(a[0] * b[1], a[1] * b[0]);
  if (op === "Subtract" && b)
    return reduce(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
  if (op === "Add" || op === "Multiply") {
    let result: [number, number] | undefined = op === "Add" ? [0, 1] : [1, 1];
    for (const v of values) {
      if (!result || !v) return;
      result =
        op === "Add"
          ? reduce(result[0] * v[1] + v[0] * result[1], result[1] * v[1])
          : reduce(result[0] * v[0], result[1] * v[1]);
    }
    return result;
  }
}
export class NumericalUncertainty extends Error {}
export class MathDomainError extends Error {}
export type Values = Record<string, Decimal>;
// Values of the slow functions (up to 1 ms each at 50 digits). Grading works out
// the same ones many times: the key, the answer and each check share points.
const known = new Map<string, Decimal>();
function remember(key: string, work: () => Decimal): Decimal {
  let value = known.get(key);
  if (!value) {
    if (known.size >= 4000) known.clear();
    known.set(key, (value = work()));
  }
  return value;
}
export function evaluator(precision = 50) {
  const D = Decimal.clone({ precision });
  const slow = (op: string, x: Decimal, work: () => Decimal) =>
    remember(`${precision} ${op} ${x}`, work);
  const calc = (e: Expr, values: Values): Decimal => {
    if (typeof e === "number") return new D(e);
    if (typeof e === "string") {
      if (e === "e" || e === "ExponentialE")
        return remember(`${precision} e`, () => new D(1).exp());
      if (e === "Pi") return remember(`${precision} pi`, () => D.acos(-1));
      if (values[e] !== undefined) return new D(values[e]);
      throw Error("Unknown variable");
    }
    const [op, ...args] = e;
    if (op === "Fn")
      throw Error("Substitute f and g with concrete functions before evaluating.");
    const a = args.map((x) => calc(x, values)),
      u = a[0],
      v = a[1];
    let r: Decimal;
    const cancellationBoundary = (expr: Expr) => {
      if (Array.isArray(expr))
        throw new NumericalUncertainty("Cancellation at a domain boundary");
    };
    const negativeBoundary = (value: Decimal) => {
      if (value.abs().lt(new D(10).pow(-precision + 8)))
        throw new NumericalUncertainty("Rounding at a domain boundary");
    };
    const reciprocal = (x: Decimal) => {
      if (x.isZero()) {
        cancellationBoundary(args[0]);
        throw new MathDomainError("Singularity");
      }
      if (x.abs().lt("1e-30"))
        throw new NumericalUncertainty("Near singularity");
      return new D(1).div(x);
    };
    switch (op) {
      case "Add":
        r = a.reduce((s, x) => s.plus(x), new D(0));
        break;
      case "Multiply":
        r = a.reduce((s, x) => s.times(x), new D(1));
        break;
      case "Negate":
        r = u.neg();
        break;
      case "Subtract":
        r = u.minus(v);
        break;
      case "Divide":
        if (v.isZero()) {
          cancellationBoundary(args[1]);
          throw new MathDomainError("Singularity");
        }
        if (v.abs().lt("1e-30"))
          throw new NumericalUncertainty("Near singularity");
        r = u.div(v);
        break;
      case "Power": {
        const rational = rationalExponent(args[1]);
        if (
          u.isNegative() &&
          !v.isInteger() &&
          rational &&
          rational[1] % 2 === 1
        ) {
          r = slow(`^${v}`, u.abs(), () => u.abs().pow(v)).times(
            Math.abs(rational[0]) % 2 === 1 ? -1 : 1,
          );
          break;
        }
        if (u.isNegative() && !v.isInteger()) {
          negativeBoundary(u);
          throw new MathDomainError("Outside the real domain");
        }
        if (u.isZero() && v.isNegative()) {
          cancellationBoundary(args[0]);
          throw new MathDomainError("Outside the real domain");
        }
        r = v.isInteger() ? u.pow(v) : slow(`^${v}`, u, () => u.pow(v));
        break;
      }
      case "Sqrt":
        if (u.isNegative()) {
          negativeBoundary(u);
          throw new MathDomainError("Outside the real domain");
        }
        r = u.sqrt();
        break;
      case "Exp":
        r = slow("exp", u, () => u.exp());
        break;
      case "Ln":
        if (u.lte(0)) {
          if (u.isZero()) cancellationBoundary(args[0]);
          else negativeBoundary(u);
          throw new MathDomainError("Outside the real domain");
        }
        r = slow("ln", u, () => u.ln());
        break;
      case "Log":
        if (u.lte(0)) {
          if (u.isZero()) cancellationBoundary(args[0]);
          else negativeBoundary(u);
          throw new MathDomainError("Outside the real domain");
        }
        if (v && (v.lte(0) || v.eq(1))) {
          if (v.isZero() || v.eq(1)) cancellationBoundary(args[1]);
          else negativeBoundary(v);
          throw new MathDomainError("Outside the real domain");
        }
        r = args.length === 1 ? u.log(10) : u.log(v);
        break;
      case "Sin":
        r = u.sin();
        break;
      case "Cos":
        r = u.cos();
        break;
      case "Tan":
        r = u.sin().times(reciprocal(u.cos()));
        break;
      case "Cot":
        r = u.cos().times(reciprocal(u.sin()));
        break;
      case "Sec":
        r = reciprocal(u.cos());
        break;
      case "Csc":
        r = reciprocal(u.sin());
        break;
      case "Arcsin":
        if (u.abs().gt(1)) throw new MathDomainError("Outside the real domain");
        r = slow("asin", u, () => u.asin());
        break;
      case "Arccos":
        if (u.abs().gt(1)) throw new MathDomainError("Outside the real domain");
        r = slow("acos", u, () => u.acos());
        break;
      case "Arctan":
        r = slow("atan", u, () => u.atan());
        break;
      case "Abs":
        r = u.abs();
        break;
      default:
        throw Error(`Unsupported expression ${op}`);
    }
    if (!r.isFinite() || r.abs().gt("1e100"))
      throw new NumericalUncertainty("Outside numerical range");
    return r;
  };
  return { calc, D };
}
export function random(seed: string) {
  let a = 2166136261;
  for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
