import Decimal from "decimal.js";
import type { Expr, Question } from "./types";
import { evaluator, rationalExponent } from "./math";
type Condition = { kind: "nonzero" | "positive" | "nonnegative"; expr: Expr };
const D = Decimal.clone({ precision: 80 });
type Polynomial = Map<string, Decimal>;
// Exact decimal arithmetic for the small polynomial factors admitted by the input grammar.
function polynomial(e: Expr): Polynomial | undefined {
  if (typeof e === "number") return new Map([["", new D(e)]]);
  if (typeof e === "string")
    return ["x", "y", "t", "theta"].includes(e)
      ? new Map([[e, new D(1)]])
      : undefined;
  const [op, ...args] = e;
  if (op === "Subtract")
    return polynomial(["Add", args[0], ["Negate", args[1]]]);
  if (op === "Negate") {
    const p = polynomial(args[0]);
    return p && new Map([...p].map(([k, v]) => [k, v.neg()]));
  }
  if (
    op === "Power" &&
    typeof args[1] === "number" &&
    Number.isInteger(args[1]) &&
    args[1] >= 0 &&
    args[1] <= 8
  )
    return polynomial([
      "Multiply",
      ...Array.from({ length: args[1] }, () => args[0]),
    ]);
  if (op === "Add" || op === "Multiply") {
    let result: Polynomial = new Map(op === "Multiply" ? [["", new D(1)]] : []);
    for (const arg of args) {
      const p = polynomial(arg);
      if (!p) return;
      if (op === "Add") {
        for (const [k, v] of p)
          result.set(k, (result.get(k) ?? new D(0)).plus(v));
      } else {
        const product: Polynomial = new Map();
        for (const [a, x] of result)
          for (const [b, y] of p) {
            const k = [a, b]
              .filter(Boolean)
              .join("*")
              .split("*")
              .sort()
              .join("*");
            product.set(k, (product.get(k) ?? new D(0)).plus(x.times(y)));
            if (product.size > 64) return;
          }
        result = product;
      }
    }
    return new Map([...result].filter(([, v]) => !v.isZero()));
  }
  if (op === "Divide" && typeof args[1] === "number" && args[1] !== 0) {
    const p = polynomial(args[0]);
    return p && new Map([...p].map(([k, v]) => [k, v.div(args[1] as number)]));
  }
  // sin u, eᵘ and the like stand for one letter, so 9 + 4 sin θ is 4 sin θ + 9.
  if (args.length === 1)
    return new Map([[`${op}(${key(args[0]).replaceAll("*", "·")})`, new D(1)]]);
}
// Two expressions with one key are equal, or, with `upTo`, a non-zero ("nonzero")
// or a positive ("positive") number times each other.
function key(e: Expr, upTo?: "nonzero" | "positive"): string {
  // Pythagorean complements have exactly the same zeros as the other trig factor.
  if (upTo === "nonzero" && Array.isArray(e)) {
    if (e[0] === "Power" && typeof e[2] === "number" && e[2] !== 0)
      return key(e[1], "nonzero");
    let square: Expr | undefined;
    if (e[0] === "Subtract" && e[1] === 1) square = e[2];
    if (
      e[0] === "Add" &&
      e[1] === 1 &&
      Array.isArray(e[2]) &&
      e[2][0] === "Negate"
    )
      square = e[2][1];
    if (
      Array.isArray(square) &&
      square[0] === "Power" &&
      square[2] === 2 &&
      Array.isArray(square[1])
    ) {
      const f = square[1];
      if (f[0] === "Sin" || f[0] === "Cos")
        return key([f[0] === "Sin" ? "Cos" : "Sin", f[1]], "nonzero");
    }
  }
  const p = polynomial(e);
  if (p) {
    const terms = [...p].sort(([a], [b]) => a.localeCompare(b));
    const first = upTo && terms.length ? terms[0][1] : new D(1);
    const scale = upTo === "positive" ? first.abs() : first;
    return JSON.stringify(terms.map(([k, v]) => [k, v.div(scale).toString()]));
  }
  return JSON.stringify(e);
}
// The factors whose being non-zero is all that a positive `e` asks for, when `e`
// is built from |u|, even powers of u, any power of these, and positive numbers;
// undefined otherwise.
function nonzeroFactors(e: Expr): Expr[] | undefined {
  if (typeof e === "number") return e > 0 ? [] : undefined;
  if (!Array.isArray(e)) return;
  const [op, u, v] = e;
  if (op === "Abs") return [u];
  if (op === "Power") {
    const r = rationalExponent(v);
    if (!r || r[0] === 0) return;
    return r[0] % 2 === 0 ? [u] : nonzeroFactors(u);
  }
  if (op === "Multiply" || op === "Divide") {
    const result: Expr[] = [];
    for (const arg of e.slice(1)) {
      const factors = nonzeroFactors(arg);
      if (!factors) return;
      result.push(...factors);
    }
    return result;
  }
}
function conditions(expressions: Expr[]): Condition[] {
  const result: Condition[] = [];
  function add(kind: Condition["kind"], expr: Expr) {
    if (kind === "positive") {
      // √u is positive exactly where u is.
      if (Array.isArray(expr) && expr[0] === "Sqrt") {
        add(kind, expr[1]);
        return;
      }
      const factors = nonzeroFactors(expr);
      // A bare number keeps its own check in checkExtraDomains().
      if (factors && typeof expr !== "number") {
        factors.forEach((x) => add("nonzero", x));
        return;
      }
    }
    if (kind !== "nonzero" && Array.isArray(expr)) {
      const [op, u, v] = expr;
      // An odd power has the sign of its base; a negative one also needs u ≠ 0.
      const r = op === "Power" ? rationalExponent(v) : undefined;
      if (r && r[0] % 2 !== 0) {
        add(r[0] < 0 ? "positive" : kind, u);
        return;
      }
      // A positive factor changes no sign.
      if (op === "Multiply" || (op === "Divide" && sign(v) === 2)) {
        const factors = op === "Divide" ? [u] : expr.slice(1);
        const others = factors.filter((x) => sign(x) !== 2);
        if (others.length === 1 && (op === "Divide" || factors.length > 1)) {
          add(kind, others[0]);
          return;
        }
      }
    }
    if (kind === "nonzero" && Array.isArray(expr)) {
      // 1/cos and 1/sin are never zero; visit() asks for their denominators.
      if (expr[0] === "Sec" || expr[0] === "Csc") return;
      // The evaluator takes u^0 as 1 wherever u exists.
      if (expr[0] === "Power" && rationalExponent(expr[2])?.[0] === 0) return;
      if (expr[0] === "Multiply" || expr[0] === "Divide") {
        expr.slice(1).forEach((x) => add(kind, x));
        return;
      }
      // |u| is zero exactly where u is, as in ln(|u|/|v|).
      if (["Negate", "Power", "Abs"].includes(expr[0])) {
        add(kind, expr[1]);
        return;
      }
      if (expr[0] === "Sqrt") {
        add("positive", expr[1]);
        return;
      }
    }
    result.push({ kind, expr });
  }
  function visit(e: Expr) {
    if (!Array.isArray(e)) return;
    e.slice(1).forEach(visit);
    const [op, u, v] = e;
    if (op === "Divide") add("nonzero", v);
    if (op === "Sqrt") add("nonnegative", u);
    if (op === "Ln" || op === "Log") add("positive", u);
    if (op === "Log" && v !== undefined) {
      add("positive", v);
      add("nonzero", ["Add", v, -1]);
    }
    if (op === "Tan" || op === "Sec") add("nonzero", ["Cos", u]);
    if (op === "Cot" || op === "Csc") add("nonzero", ["Sin", u]);
    if (op === "Arcsin" || op === "Arccos")
      add("nonnegative", ["Add", 1, ["Negate", ["Power", u, 2]]]);
    if (op === "Power") {
      const r = rationalExponent(v);
      if (!r) add("positive", u);
      else {
        if (r[1] % 2 === 0) add(r[0] < 0 ? "positive" : "nonnegative", u);
        else if (r[0] < 0) add("nonzero", u);
      }
    }
  }
  expressions.forEach(visit);
  return result;
}
// A number that the expression never goes below; undefined when none is known.
// It proves that a sum such as 2 + sin x is positive.
function lowerBound(e: Expr): number | undefined {
  if (typeof e === "number") return e;
  if (!Array.isArray(e)) return;
  const [op, u, v] = e;
  if (op === "Sin" || op === "Cos") return -1;
  const wave = (x: Expr) => Array.isArray(x) && (x[0] === "Sin" || x[0] === "Cos");
  if (op === "Negate" && wave(u)) return -1;
  if (op === "Multiply" && e.length === 3) {
    if (typeof u === "number" && wave(v)) return -Math.abs(u);
    if (typeof v === "number" && wave(u)) return -Math.abs(v);
  }
  if (op === "Add" || op === "Subtract") {
    let sum = 0;
    for (const [i, term] of e.slice(1).entries()) {
      const least = lowerBound(op === "Subtract" && i === 1 ? ["Negate", term] : term);
      if (least === undefined) return;
      sum += least;
    }
    return sum;
  }
  return sign(e) > 0 ? 0 : undefined;
}
// 2 means strictly positive, 1 nonnegative, 0 unknown.
function sign(e: Expr): number {
  if (typeof e === "number") return e > 0 ? 2 : e === 0 ? 1 : 0;
  if (typeof e === "string")
    return ["ExponentialE", "e", "Pi"].includes(e) ? 2 : 0;
  const [op, u, v] = e;
  if (op === "Exp" || (op === "Power" && sign(u) === 2)) return 2;
  if (op === "Abs" || op === "Sqrt") return 1;
  if (op === "Power" && typeof v === "number" && v > 0 && v % 2 === 0) return 1;
  if (op === "Add") {
    if (
      e.length === 3 &&
      Array.isArray(u) &&
      Array.isArray(v) &&
      u[0] === "Power" &&
      v[0] === "Power" &&
      u[2] === 2 &&
      v[2] === 2 &&
      Array.isArray(u[1]) &&
      Array.isArray(v[1]) &&
      new Set([u[1][0], v[1][0]]).size === 2 &&
      [u[1][0], v[1][0]].every((op) => op === "Sin" || op === "Cos") &&
      key(u[1][1]) === key(v[1][1])
    )
      return 2;
    const signs = e.slice(1).map(sign);
    if (signs.every(Boolean)) return signs.some((x) => x === 2) ? 2 : 1;
    return (lowerBound(e) ?? 0) > 0 ? 2 : 0;
  }
  if (op === "Subtract") return (lowerBound(e) ?? 0) > 0 ? 2 : 0;
  if (op === "Divide") return sign(v) === 2 ? sign(u) : 0;
  if (op === "Multiply") {
    const signs = e.slice(1).map(sign);
    return signs.every((x) => x === 2) ? 2 : signs.every(Boolean) ? 1 : 0;
  }
  return 0;
}
export function checkExtraDomains(
  q: Question,
  answers: Expr[],
): "safe" | "invalid" | "unknown" {
  const known = conditions([...q.source, ...q.answers, ...q.domain.guards]);
  const actual = conditions(answers);
  let unknown = false;
  for (const condition of actual) {
    const { expr, kind } = condition;
    const hasVariable = (e: Expr): boolean =>
      Array.isArray(e)
        ? e.slice(1).some(hasVariable)
        : typeof e === "string" && ["x", "y", "t", "theta"].includes(e);
    if (!hasVariable(expr)) {
      try {
        const value = evaluator(80).calc(expr, {});
        if (
          (kind === "nonzero" && !value.isZero()) ||
          (kind === "positive" && value.gt(0)) ||
          (kind === "nonnegative" && value.gte(0))
        )
          continue;
      } catch {
        /* Unresolved constants are not treated as domain proofs. */
      }
    }
    const s = sign(expr);
    if (s === 2 || (kind === "nonnegative" && s === 1)) continue;
    if (typeof expr === "number" && kind === "nonzero" && expr !== 0) continue;
    const matches = known.some((k) => {
      if (!(
        k.kind === kind ||
        (k.kind === "positive" &&
          (kind === "nonnegative" || kind === "nonzero"))
      ))
        return false;
      const upTo = kind === "nonzero" ? "nonzero" : "positive";
      return key(k.expr, upTo) === key(expr, upTo);
    });
    if (matches) continue;
    // A new linear denominator has an exact root: check the original derivative there.
    const p = polynomial(expr),
      variable = q.domain.variable;
    if (
      kind === "nonzero" &&
      !q.domain.curve &&
      p &&
      [...p.keys()].every((k) => k === "" || k === variable) &&
      p.get(variable)?.isZero() === false
    ) {
      const root = (p.get("") ?? new D(0)).neg().div(p.get(variable)!);
      const ev = evaluator(80),
        values = { [variable]: new ev.D(root.toString()) };
      try {
        [...q.source, ...q.domain.guards, ...q.answers].forEach((e) =>
          ev.calc(e, values),
        );
        return "invalid";
      } catch {
        // The root lies outside the domain of the integrand, as in
        // ln|x-2|+ln|x+2| for 2x/(x^2-4): the factor adds no restriction.
        if (q.answerKind === "antiderivative") continue;
      }
    }
    unknown = true;
  }
  return unknown ? "unknown" : "safe";
}
