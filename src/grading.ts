import { checkExtraDomains } from "./domains";
import { ComputeEngine } from "@cortex-js/compute-engine";
import type { Expr, Question, Verdict } from "./types";
import {
  evaluator,
  random,
  latex,
  rationalExponent,
  MathDomainError,
  NumericalUncertainty,
  type Values,
} from "./math";
const ce = new ComputeEngine();
// Abstract-function questions need f and g declared so the engine reads f(x)
// as an application instead of the product f·x. A separate engine keeps every
// other question's parse exactly as it was.
let abstractCe: ComputeEngine | undefined;
function engineFor(functions: string[]): ComputeEngine {
  if (functions.length === 0) return ce;
  if (!abstractCe) {
    abstractCe = new ComputeEngine();
    abstractCe.declare("f", "function");
    abstractCe.declare("g", "function");
  }
  return abstractCe;
}
const arities: Record<string, [number, number]> = {
  Add: [2, 200],
  Multiply: [2, 200],
  Divide: [2, 2],
  Power: [2, 2],
  Negate: [1, 1],
  Subtract: [2, 2],
  Sqrt: [1, 1],
  Sin: [1, 1],
  Cos: [1, 1],
  Tan: [1, 1],
  Cot: [1, 1],
  Sec: [1, 1],
  Csc: [1, 1],
  Arcsin: [1, 1],
  Arccos: [1, 1],
  Arctan: [1, 1],
  Ln: [1, 1],
  Log: [1, 2],
  Exp: [1, 1],
  Abs: [1, 1],
};
// The letters that an answer without variables must not hold, and the message
// that names them.
interface NumberRule {
  letters: string[];
  message: string;
}
const EXACT_NUMBER: NumberRule = {
  letters: ["x", "t", "theta", "C"],
  message: "The answer is a number: leave out x and C.",
};
export function parseAnswer(
  raw: string,
  variables: string[],
  functions: string[] = [],
  numberRule: NumberRule = EXACT_NUMBER,
): Expr {
  if (!raw.trim()) throw Error("Enter an answer first.");
  if (raw.length > 2000) throw Error("Your expression is too long.");
  const abstract = functions.length > 0;
  let count = 0;
  const walk = (e: unknown, depth = 0): Expr => {
    if (++count > 200 || depth > 20)
      throw Error("Please use a shorter expression.");
    if (typeof e === "number") {
      if (!Number.isFinite(e) || Math.abs(e) > 1e12)
        throw Error("This number is outside the supported range.");
      return e;
    }
    if (typeof e === "string") {
      if (abstract && (e === "f" || e === "g"))
        throw Error(`Write ${e}(...) with its argument.`);
      if ([...variables, "e", "ExponentialE", "Pi"].includes(e)) return e;
      if (variables.length === 0)
        throw Error("Use an evaluated expression with supported functions.");
      throw Error(`Use only ${variables.join(", ")} and supported functions.`);
    }
    if (e && typeof e === "object" && !Array.isArray(e) && "num" in e) {
      const n = String((e as { num: unknown }).num);
      if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(n) || n.length > 40)
        throw Error("Use a smaller exact number.");
      return walk(Number(n), depth);
    }
    if (!Array.isArray(e) || typeof e[0] !== "string")
      throw Error("Check the expression and its brackets.");
    let op = e[0];
    if (op === "Delimiter") {
      if (e.length !== 2) throw Error("Enter a single expression.");
      return walk(e[1], depth + 1);
    }
    if (op === "Root" && e.length === 3)
      return walk(["Power", e[1], ["Divide", 1, e[2]]], depth + 1);
    if (abstract) {
      const allowed = functions.join(" and ");
      if (op === "Apply") {
        const target = e[1];
        if (Array.isArray(target) && target[0] === "Derivative") {
          const name = target[1];
          if (
            (name !== "f" && name !== "g") ||
            !functions.includes(name)
          )
            throw Error(`Use only ${allowed} in this answer.`);
          if (e.length !== 3)
            throw Error(`Write ${name}(...) with its argument.`);
          const order = target[2];
          if (order !== 1 && order !== 2)
            throw Error(
              `Use ${name}, ${name}' or ${name}'' in this answer.`,
            );
          return ["Fn", name, order, walk(e[2], depth + 1)];
        }
        throw Error("Use an evaluated expression with supported functions.");
      }
      if (op === "Derivative" && (e[1] === "f" || e[1] === "g"))
        throw Error(`Write ${e[1]}(...) with its argument.`);
      if (op === "f" || op === "g") {
        if (!functions.includes(op))
          throw Error(`Use only ${allowed} in this answer.`);
        if (e.length !== 2)
          throw Error(`Write ${op}(...) with its argument.`);
        return ["Fn", op, 0, walk(e[1], depth + 1)];
      }
    }
    if (op === "InvisibleOperator") op = "Multiply";
    if (op === "Rational") op = "Divide";
    const arity = arities[op];
    if (!arity || e.length - 1 < arity[0] || e.length - 1 > arity[1])
      throw Error("Use an evaluated expression with supported functions.");
    const args = e
      .slice(1)
      .filter((x) => !(Array.isArray(x) && x[0] === "HorizontalSpacing"))
      .map((x) => walk(x, depth + 1));
    if (args.length < arity[0] || args.length > arity[1])
      throw Error("Check the expression spacing.");
    if (op === "Power") {
      const z = args[1];
      if (typeof z === "number" && Math.abs(z) > 100)
        throw Error("The exponent is too large.");
    }
    return [op, ...args];
  };
  // Raw form preserves holes in the student's domain before any simplification.
  // The engine reads 7e-7 as scientific notation. Here e after a number is
  // always Euler's number, so 7e-7 is 7e − 7.
  const readable = raw.replace(/(\d)\s*e(?=\s*[+-]?\s*\d)/g, "$1\\exponentialE ");
  const tree: unknown = engineFor(functions).parse(readable, { form: "raw" }).json;
  // No variables: the answer has to be a number. Looked for first, so that no
  // other message hides this one.
  if (variables.length === 0 && hasLetter(tree, numberRule.letters))
    throw Error(numberRule.message);
  return walk(tree);
}
function hasLetter(tree: unknown, letters: string[]): boolean {
  return Array.isArray(tree)
    ? tree.slice(1).some((x) => hasLetter(x, letters))
    : typeof tree === "string" && letters.includes(tree);
}
export function sampleValues(q: Question, i: number, precision = 50): Values {
  const { D, calc } = evaluator(precision);
  const rng = random(`${q.seed}:grade:${i}`);
  const [lo, hi] = q.domain.intervals[i % q.domain.intervals.length];
  const unit = i < 6 ? [0.05, 0.25, 0.5, 0.75, 0.95, 0.125][i] : rng();
  let point = new D(lo).plus(new D(hi).minus(lo).times(unit));
  if (q.domain.curve) {
    const c = q.domain.curve;
    // Checked first, since "graph" is the only member of the Curve union
    // whose object shape TypeScript can narrow to by itself; circle and
    // hyperbola share one shape (a type: "circle" | "hyperbola" field) and
    // are told apart below without relying on excluding "graph" by then.
    if (c.type === "graph") {
      // Generic graph curve (SPEC-G4): the other variable is whichever
      // branch this sample's turn lands on, evaluated at the free-variable
      // point. Cycling the branch every `intervals.length` steps (while the
      // interval itself alternates every step) spreads samples over every
      // branch x interval combination instead of favoring one branch.
      const other = c.free === "x" ? "y" : "x";
      const k = Math.floor(i / q.domain.intervals.length) % c.branches.length;
      return {
        [c.free]: point,
        [other]: calc(c.branches[k], { [c.free]: point }),
      };
    }
    if (c.type === "circle")
      return {
        x: new D(c.parameter).times(point.cos()),
        y: new D(c.parameter).times(point.sin()),
      };
    const x = point;
    return {
      x,
      y: calc(["Sqrt", ["Add", ["Power", "x", 2], c.parameter]], { x }).times(
        i % 2 ? 1 : -1,
      ),
    };
  }
  if (i < 7) point = new D([0, 1, -1, 2, -2, 0.5, -0.5][i]);
  return { [q.domain.variable]: point };
}
export type AbstractChoice = Record<"f" | "g", [Expr, Expr, Expr]>;
// Each list is [F, F′, F″] in u. Every function is positive for every real u,
// so √f, ln f, ln g and 1/f, 1/g stay inside the real domain.
export const ABSTRACT_CHOICES: AbstractChoice[] = [
  {
    f: [["Add", ["Power", "u", 2], "u", 3], ["Add", ["Multiply", 2, "u"], 1], 2],
    g: [["Exp", "u"], ["Exp", "u"], ["Exp", "u"]],
  },
  {
    f: [
      ["Add", ["Sin", "u"], 2],
      ["Cos", "u"],
      ["Negate", ["Sin", "u"]],
    ],
    g: [["Add", ["Power", "u", 2], 2], ["Multiply", 2, "u"], 2],
  },
  {
    f: [
      ["Add", ["Exp", ["Divide", "u", 2]], 1],
      ["Divide", ["Exp", ["Divide", "u", 2]], 2],
      ["Divide", ["Exp", ["Divide", "u", 2]], 4],
    ],
    g: [
      ["Add", ["Cos", "u"], 3],
      ["Negate", ["Sin", "u"]],
      ["Negate", ["Cos", "u"]],
    ],
  },
];
function substitute(e: Expr, variable: string, value: Expr): Expr {
  if (typeof e === "string") return e === variable ? value : e;
  if (typeof e === "number") return e;
  if (e[0] === "Fn")
    return ["Fn", e[1], e[2], substitute(e[3], variable, value)];
  return [e[0], ...e.slice(1).map((x) => substitute(x, variable, value))];
}
export function instantiate(e: Expr, choice: AbstractChoice): Expr {
  if (typeof e !== "object") return e;
  if (e[0] === "Fn") {
    const name = e[1];
    const order = e[2];
    if (
      (name !== "f" && name !== "g") ||
      typeof order !== "number" ||
      !Number.isInteger(order) ||
      order < 0 ||
      order > 2
    )
      throw Error("Malformed abstract function.");
    return substitute(choice[name][order], "u", instantiate(e[3], choice));
  }
  return [e[0], ...e.slice(1).map((x) => instantiate(x, choice))];
}
const UNVERIFIED: Verdict = {
  status: "inconclusive",
  message:
    "We could not verify this form reliably. Try an equivalent expression.",
};
type Evaluator = ReturnType<typeof evaluator>;
type Side = (ev: Evaluator, values: Values) => ReturnType<Evaluator["calc"]>;
const valueOf =
  (e: Expr): Side =>
  ({ calc }, values) =>
    calc(e, values);
// The numeric sampling loop, shared by normal, instantiated and antiderivative
// questions. By default it compares the answers with the keys.
function numericMismatch(
  q: Question,
  answers: Expr[],
  expectedSides: Side[] = q.answers.map(valueOf),
  actualSides: Side[] = answers.map(valueOf),
): Verdict | undefined {
  let valid = 0;
  const counts = q.domain.intervals.map(() => 0);
  const ev = evaluator(50);
  const { calc, D } = ev;
  for (let i = 0; i < 200 && valid < 24; i++) {
    const values = sampleValues(q, i);
    let expected;
    try {
      q.source.forEach((x) => calc(x, values));
      q.domain.guards.forEach((x) => calc(x, values));
      expected = expectedSides.map((side) => side(ev, values));
    } catch {
      continue;
    }
    let actual;
    try {
      actual = actualSides.map((side) => side(ev, values));
    } catch (error) {
      if (!(error instanceof MathDomainError)) continue;
      // Recheck at higher precision before classifying an undefined answer.
      try {
        const hi = evaluator(80),
          p = sampleValues(q, i, 80);
        expectedSides.forEach((side) => side(hi, p));
        actualSides.forEach((side) => side(hi, p));
      } catch (error) {
        if (!(error instanceof MathDomainError)) continue;
        return { status: "incorrect", feedbackCode: "domain" };
      }
      continue;
    }
    for (let j = 0; j < expected.length; j++) {
      const diff = expected[j].minus(actual[j]).abs();
      const tolerance = new D("1e-12").plus(
        D.max(expected[j].abs(), actual[j].abs()).times("1e-10"),
      );
      if (diff.gt(tolerance)) {
        try {
          const hi = evaluator(80),
            p = sampleValues(q, i, 80),
            a = actualSides[j](hi, p),
            b = expectedSides[j](hi, p);
          if (
            a
              .minus(b)
              .abs()
              .gt(
                new hi.D("1e-12").plus(
                  hi.D.max(a.abs(), b.abs()).times("1e-10"),
                ),
              )
          )
            return { status: "incorrect", feedbackCode: "different" };
        } catch {
          return UNVERIFIED;
        }
      }
    }
    valid++;
    counts[i % counts.length]++;
  }
  if (valid < 24 || counts.some((x) => x < 4))
    return {
      status: "inconclusive",
      message:
        "Not enough valid comparison points. Try another equivalent form or skip this question.",
    };
  return undefined;
}
function finish(q: Question, answers: Expr[], functions: string[]): Verdict {
  // Put trusted ASTs through the same raw LaTeX grammar as student input,
  // so harmless serializer forms do not look like new domain restrictions.
  const variables = q.domain.curve ? ["x", "y"] : [q.domain.variable];
  const normalize = (e: Expr) => parseAnswer(latex(e), variables, functions);
  let domainCheck: ReturnType<typeof checkExtraDomains>;
  try {
    domainCheck = checkExtraDomains(
      {
        ...q,
        source: q.source.map(normalize),
        answers: q.answers.map(normalize),
        domain: { ...q.domain, guards: q.domain.guards.map(normalize) },
      },
      answers,
    );
  } catch {
    domainCheck = "unknown";
  }
  if (domainCheck === "invalid")
    return { status: "incorrect", feedbackCode: "domain" };
  if (domainCheck === "unknown")
    return {
      status: "inconclusive",
      message:
        "This form may add a domain restriction. Try a form without extra denominators, roots, or logarithms.",
    };
  const identical = answers.every(
    (a, i) => JSON.stringify(a) === JSON.stringify(q.answers[i]),
  );
  return { status: "correct", evidence: identical ? "symbolic" : "numeric" };
}
// Values for the constant C, of both signs and several sizes: some answers exist
// only for some C (ln C, √(−C)), and two values can agree by accident.
const C_VALUES = [0.7390851, -1.6180339, 0, 1, -1, 3, -3, 100, -100];
const withC = (e: Expr, c: number) => substitute(e, "C", c);
const contains = (e: Expr, name: string): boolean =>
  Array.isArray(e) ? e.slice(1).some((x) => contains(x, name)) : e === name;
// The numeric derivative of an antiderivative, which must also exist at the
// point itself. The step shrinks until two estimates agree, which copes with
// steep parts and with x^(5/3) at 0; at the end of the domain it looks to one
// side only.
const slope =
  (antiderivative: Expr, variable: string): Side =>
  ({ calc, D }, values) => {
    const x = values[variable];
    const at = (point: Values[string]) =>
      calc(antiderivative, { ...values, [variable]: point });
    const near = (point: Values[string]) => {
      try {
        return at(point);
      } catch (error) {
        if (error instanceof MathDomainError) return undefined;
        throw error;
      }
    };
    const center = at(x);
    // At a random point one small step is enough: both sides give one slope. At
    // 0, ±1/2, ±1 and ±2 a power such as x^(5/3) is steep but symmetric, so equal
    // slopes prove nothing there.
    const step = new D("1e-16");
    const random = !x.times(2).isInteger();
    const before = random ? near(x.minus(step)) : undefined;
    const after = before && near(x.plus(step));
    if (before && after) {
      const left = center.minus(before).div(step);
      const right = after.minus(center).div(step);
      const tolerance = new D("1e-14").plus(right.abs().times("1e-12"));
      if (
        left.minus(right).abs().lte(tolerance) &&
        center.abs().times(new D(10).pow(-D.precision)).div(step).lte(tolerance)
      )
        return left.plus(right).div(2);
    }
    let previous: { estimate: Values[string]; side: number } | undefined;
    let h = new D("1e-12");
    for (let i = 0; i < 28; i++, h = h.div(10)) {
      const left = near(x.minus(h));
      const right = near(x.plus(h));
      let estimate;
      let side = 0;
      if (left && right) estimate = right.minus(left).div(h.times(2));
      else if (left || right) {
        side = right ? 1 : -1;
        const step = h.times(side);
        const far = near(x.plus(step.times(2)));
        if (!far) continue;
        estimate = (left ?? right)!
          .minus(center)
          .times(4)
          .minus(far.minus(center))
          .div(step.times(2));
      } else continue;
      if (previous?.side === side) {
        const tolerance = new D("1e-14").plus(estimate.abs().times("1e-12"));
        // Values too large for this step leave only rounding errors.
        if (center.abs().times(new D(10).pow(-D.precision)).div(h).gt(tolerance))
          break;
        if (estimate.minus(previous.estimate).abs().lte(tolerance))
          return estimate;
      }
      previous = { estimate, side };
    }
    throw new NumericalUncertainty("The numeric derivative did not settle");
  };
// The integrand, at points where the key exists too.
const integrandSide =
  (q: Question): Side =>
  ({ calc }, values) => {
    calc(q.answers[0], values);
    return calc(q.source[0], values);
  };
function comparisonPoints(q: Question, side: Side): Values[] {
  const ev = evaluator(50);
  const points: Values[] = [];
  for (let i = 0; i < 200 && points.length < 24; i++) {
    const values = sampleValues(q, i);
    try {
      q.domain.guards.forEach((x) => ev.calc(x, values));
      side(ev, values);
      points.push(values);
    } catch {
      continue;
    }
  }
  return points;
}
// Puts bars into each logarithm that has none and that `needs` picks. It gets
// the student's own argument, and the same argument with its inner bars.
function withBars(
  e: Expr,
  needs: (own: Expr, argument: Expr) => boolean,
): Expr {
  if (!Array.isArray(e)) return e;
  const args = e.slice(1).map((x) => withBars(x, needs));
  if (e[0] === "Ln" || e[0] === "Log") {
    const argument = barsInRoots(e[1], args[0], needs);
    args[0] =
      !(Array.isArray(argument) && argument[0] === "Abs") &&
      needs(e[1], argument)
        ? ["Abs", argument]
        : argument;
  }
  return [e[0], ...args];
}
// √u exists only where u is not negative, so the bars of ln √u go under the root.
function barsInRoots(
  own: Expr,
  argument: Expr,
  needs: (own: Expr, argument: Expr) => boolean,
): Expr {
  if (!Array.isArray(own) || !Array.isArray(argument)) return argument;
  const [op, u, ...rest] = argument;
  if (op === "Multiply" || op === "Divide")
    return [
      op,
      ...argument.slice(1).map((x, i) => barsInRoots(own[i + 1], x, needs)),
    ];
  const evenRoot =
    op === "Sqrt" ||
    (op === "Power" && (rationalExponent(rest[0])?.[1] ?? 1) % 2 === 0);
  return evenRoot && needs(own[1], u) ? [op, ["Abs", u], ...rest] : argument;
}
// Whether the answer exists at the points for this C. Points that cannot be
// evaluated reliably do not count.
function existsFor(e: Expr, c: number, points: Values[]): boolean {
  const { calc } = evaluator(50);
  const expression = withC(e, c);
  let evaluated = false;
  for (const values of points) {
    try {
      calc(expression, values);
      evaluated = true;
    } catch (error) {
      if (error instanceof MathDomainError) return false;
    }
  }
  return evaluated;
}
// The terms of a sum that contain C, each with its sign.
function constantTerms(e: Expr): Expr[] {
  if (!contains(e, "C")) return [];
  if (!Array.isArray(e)) return [e];
  if (e[0] === "Add") return e.slice(1).flatMap((x) => constantTerms(x));
  if (e[0] === "Negate")
    return constantTerms(e[1]).map((x): Expr => ["Negate", x]);
  if (e[0] === "Subtract")
    return [
      ...constantTerms(e[1]),
      ...constantTerms(e[2]).map((x): Expr => ["Negate", x]),
    ];
  return [e];
}
// A constant term changes the answer by the same amount at every point, and by
// a non-zero amount for some C. Only the terms with C are looked at: a small one
// such as C/10^22 is not lost beside a large x term, and the rest of the answer
// is not worked out again for every C. Three values of C that the terms exist
// for are enough.
function constantMismatch(
  answer: Expr,
  points: Values[],
  reference: number,
): Verdict | undefined {
  const terms = constantTerms(answer);
  if (!terms.length) return { status: "incorrect", feedbackCode: "constant" };
  const { calc, D } = evaluator(50);
  const base = terms.map((x) => withC(x, reference));
  let compared = 0;
  let changes = false;
  for (const c of C_VALUES) {
    if (c === reference || compared === 3) continue;
    const other = terms.map((x) => withC(x, c));
    const found: { change: Values[string]; error: Values[string] }[] = [];
    let exists = true;
    for (const values of points) {
      let change = new D(0);
      let size = new D(0);
      try {
        for (let i = 0; i < terms.length; i++) {
          const a = calc(base[i], values);
          const b = calc(other[i], values);
          change = change.plus(a).minus(b);
          size = size.plus(a.abs()).plus(b.abs());
        }
      } catch (error) {
        if (!(error instanceof MathDomainError)) continue;
        exists = false;
        break;
      }
      found.push({ change, error: size.times("1e-40") });
    }
    if (!exists || !found.length) continue;
    compared += 1;
    const [first] = found;
    for (const { change, error } of found) {
      if (change.minus(first.change).abs().gt(error.plus(first.error)))
        return { status: "incorrect", feedbackCode: "different" };
      if (change.abs().gt(error)) changes = true;
    }
  }
  if (!compared) return UNVERIFIED;
  return changes
    ? undefined
    : { status: "incorrect", feedbackCode: "constant" };
}
function gradeAntiderivative(q: Question, raw: string): Verdict {
  const variable = q.domain.variable;
  let answer: Expr;
  try {
    answer = parseAnswer(raw, [variable, "C"]);
  } catch (e) {
    return { status: "invalid", message: (e as Error).message };
  }
  const integrand = integrandSide(q);
  const points = comparisonPoints(q, integrand);
  const everywhere = withBars(answer, () => true);
  const reference =
    C_VALUES.find((c) => existsFor(answer, c, points)) ??
    C_VALUES.find((c) => existsFor(everywhere, c, points)) ??
    C_VALUES[0];
  const compare = (e: Expr) =>
    numericMismatch(
      q,
      [e],
      [integrand],
      [slope(withC(e, reference), variable)],
    );
  let graded = answer;
  const barred: Expr[] = [];
  let mismatch = compare(answer);
  if (mismatch?.status === "incorrect" && mismatch.feedbackCode === "domain") {
    // Only a logarithm whose argument is negative somewhere needs bars, so
    // ln(x^2+1) gets none and the note names the right argument.
    const { calc } = evaluator(50);
    graded = withBars(answer, (own, argument) => {
      const negative = points.some((values) => {
        try {
          return calc(withC(argument, reference), values).lt(0);
        } catch {
          return false;
        }
      });
      if (negative) barred.push(own);
      return negative;
    });
    if (barred.length) mismatch = compare(graded);
  }
  mismatch ??= constantMismatch(graded, points, reference);
  if (mismatch) return mismatch;
  const verdict = finish(q, [withC(graded, reference)], []);
  const argument = barred.find((x) => contains(x, variable)) ?? barred[0];
  return verdict.status === "correct" && argument !== undefined
    ? { ...verdict, note: { code: "bars", argument: latex(argument) } }
    : verdict;
}
// An answer as one word: without text commands and spaces, in small letters.
const compact = (raw: string) =>
  raw
    .replace(/\\(?:text|mathrm|operatorname)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\[ ,:;!]|~|\s/g, "")
    .toLowerCase();
function gradeNumber(q: Question, raw: string): Verdict {
  // parseAnswer() has the same limit, but it does not see the word "diverges".
  if (raw.length > 2000)
    return { status: "invalid", message: "Your expression is too long." };
  const key = q.answers[0];
  if (q.answerKind === "improper") {
    // Read before the parser, which would take the word for a product of letters.
    const word = compact(raw);
    if (word === "diverges")
      return key === "Diverges"
        ? { status: "correct", evidence: "symbolic" }
        : { status: "incorrect", feedbackCode: "different" };
    // "DNE" is a common way to write it; the same message helps.
    if (/diverg|\\infty|∞|^dne$|^doesnotexist$/.test(word))
      return {
        status: "invalid",
        message: "Write diverges when the integral has no finite value.",
      };
  }
  let answer: Expr;
  try {
    answer = parseAnswer(raw, []);
  } catch (e) {
    return { status: "invalid", message: (e as Error).message };
  }
  if (key === "Diverges")
    return { status: "incorrect", feedbackCode: "different" };
  return compareNumbers(raw, answer, key);
}
// The exact-number rules that Integrals and Limits share.
function compareNumbers(raw: string, answer: Expr, key: Expr): Verdict {
  const { calc } = evaluator(50);
  let difference;
  try {
    difference = calc(answer, {}).minus(calc(key, {})).abs();
  } catch (error) {
    return error instanceof MathDomainError
      ? { status: "incorrect", feedbackCode: "domain" }
      : UNVERIFIED;
  }
  if (difference.lt("1e-30"))
    return {
      status: "correct",
      evidence:
        JSON.stringify(answer) === JSON.stringify(key) ? "symbolic" : "numeric",
    };
  const decimal = /\d\.|\.\d/.test(raw);
  return {
    status: "incorrect",
    feedbackCode: decimal && difference.lt("0.001") ? "exact" : "different",
  };
}
const MINUS_INFINITY: Expr = ["Negate", "Infinity"];
const isInfinite = (e: Expr) =>
  e === "Infinity" || JSON.stringify(e) === JSON.stringify(MINUS_INFINITY);
const LIMIT_NUMBER: NumberRule = {
  letters: ["x", "h", "t", "theta", "C"],
  message: "The answer is a number, ∞, −∞ or DNE: leave out x.",
};
const CONSTANT_NUMBER: NumberRule = {
  letters: [...LIMIT_NUMBER.letters, "k"],
  message: "k is a number.",
};
// The words of a limit answer, read before the parser, which would take them
// for products of letters. "mixed": one of the words, or ±, with something else.
// "undefined": another way to say that the limit does not exist. No result: the
// answer holds no such word.
function limitWord(
  raw: string,
): { value: Expr } | "mixed" | "undefined" | undefined {
  // The answer field also turns "not" into \neg.
  const text = compact(
    raw
      .replace(/\\(?:left|right)(?![A-Za-z])/g, "")
      .replace(/\\neg(?![A-Za-z])/g, "not"),
  );
  if (/\\pm|±/.test(text)) return "mixed";
  // The answer field turns "in" into \in, and "lim" into \lim with empty places,
  // also inside "infinity", "undefined" and "no limit".
  let word = text.replace(/\\/g, "").replace(/\{/g, "(").replace(/\}/g, ")");
  if (/^(?:dne|d\.n\.e|doesnotexist)\.?$/.test(word)) return { value: "DNE" };
  const other = /infty|infinity|∞|oo|dne|d\.n\.e|doesnotexist/;
  if (/^(?:undefined|none|nolim.*)$/.test(word) && !other.test(word))
    return "undefined";
  while (/^\(.*\)$/.test(word)) word = word.slice(1, -1);
  const infinity = /^([+\-−]?)(\(*)(?:infty|infinity|∞|oo)(\)*)$/.exec(word);
  if (infinity && infinity[2].length === infinity[3].length)
    return {
      value: ["-", "−"].includes(infinity[1]) ? MINUS_INFINITY : "Infinity",
    };
  return other.test(word) ? "mixed" : undefined;
}
function gradeLimit(q: Question, raw: string): Verdict {
  // parseAnswer() has the same limit, but it does not see the words.
  if (raw.length > 2000)
    return { status: "invalid", message: "Your expression is too long." };
  const key = q.answers[0];
  const constant = q.answerKind === "constant";
  const word = limitWord(raw);
  if (word !== undefined && constant)
    return { status: "invalid", message: CONSTANT_NUMBER.message };
  if (word === "mixed")
    return {
      status: "invalid",
      message: "Write one answer: a number, ∞, −∞ or DNE.",
    };
  if (word === "undefined")
    return {
      status: "invalid",
      message: "Write DNE when the limit does not exist.",
    };
  if (word) {
    if (JSON.stringify(word.value) === JSON.stringify(key))
      return { status: "correct", evidence: "symbolic" };
    return {
      status: "incorrect",
      feedbackCode:
        word.value === "DNE" && isInfinite(key) ? "unbounded" : "different",
    };
  }
  if (constant && /^k=|=k$/.test(compact(raw)))
    return { status: "invalid", message: "Give the value of k only." };
  let answer: Expr;
  try {
    answer = parseAnswer(raw, [], [], constant ? CONSTANT_NUMBER : LIMIT_NUMBER);
  } catch (e) {
    return { status: "invalid", message: (e as Error).message };
  }
  if (key === "DNE" || isInfinite(key))
    return { status: "incorrect", feedbackCode: "different" };
  return compareNumbers(raw, answer, key);
}
// sin x · 2x is read as sin(x · 2x). A function without brackets, whose argument ends at
// the first variable or its exponent, with more factors after it. A number alone is the
// argument only before a written product: ln 5 · 5ˣ, but not sin 2x.
const NAME_WITHOUT_BRACKETS =
  /\\(arcsin|arccos|arctan|sin|cos|tan|sec|csc|cot|ln)(?![A-Za-z])((?:\^(?:\{[^{}]*\}|\d))?)\s*((?:\d+\s*)?(?:[a-zA-Z]|\\theta(?![A-Za-z]))(?:\^(?:\{[^{}]*\}|\d))?(?=\s*(?:\\(?!right|div|le(?!ft)|ge)|[*(\da-zA-Z]))|(?:\d+|\\pi)(?=\s*(?:\\cdot|\\left|\*)))/;
/** The function whose brackets are missing, when the product after it changes the reading. */
export function missingBrackets(
  raw: string,
  variables: string[],
  functions: string[] = [],
): string | undefined {
  const found = NAME_WITHOUT_BRACKETS.exec(raw);
  if (!found) return undefined;
  const [whole, name, power, argument] = found;
  const closed = `${raw.slice(0, found.index)}\\${name}${power}\\left(${argument}\\right)${raw.slice(found.index + whole.length)}`;
  try {
    const read = (x: string) => JSON.stringify(parseAnswer(x, variables, functions));
    return read(raw) === read(closed)
      ? missingBrackets(closed, variables, functions)
      : name;
  } catch {
    return undefined;
  }
}
export function grade(q: Question, raw: string[]): Verdict {
  const verdict = gradeAsRead(q, raw);
  if (verdict.status !== "incorrect") return verdict;
  const variable = q.domain.variable;
  const variables = q.domain.curve ? ["x", "y"] : q.answerKind ? [variable, "C"] : [variable];
  for (const answer of raw) {
    const name = missingBrackets(answer, variables, q.domain.functions);
    if (name)
      return {
        status: "invalid",
        message: `Put brackets after ${name}, for example ${name}(${variable === "theta" ? "θ" : variable})·2${variable === "theta" ? "θ" : variable}.`,
      };
  }
  return verdict;
}
function gradeAsRead(q: Question, raw: string[]): Verdict {
  if (raw.length !== q.answers.length)
    return { status: "invalid", message: "Complete every answer field." };
  if (q.answerKind === "antiderivative") return gradeAntiderivative(q, raw[0]);
  if (q.answerKind === "limit" || q.answerKind === "constant")
    return gradeLimit(q, raw[0]);
  if (q.answerKind) return gradeNumber(q, raw[0]);
  const functions = q.domain.functions ?? [];
  let answers: Expr[];
  try {
    answers = raw.map((x) =>
      parseAnswer(
        x,
        q.domain.curve ? ["x", "y"] : [q.domain.variable],
        functions,
      ),
    );
  } catch (e) {
    return { status: "invalid", message: (e as Error).message };
  }
  if (functions.length === 0) {
    const mismatch = numericMismatch(q, answers);
    return mismatch ?? finish(q, answers, functions);
  }
  // Abstract trees are always instantiated before evaluation; every choice
  // must agree, so a rule that only fits one hidden function is rejected.
  for (const choice of ABSTRACT_CHOICES) {
    const instantiated: Question = {
      ...q,
      source: q.source.map((x) => instantiate(x, choice)),
      answers: q.answers.map((x) => instantiate(x, choice)),
      domain: {
        ...q.domain,
        guards: q.domain.guards.map((x) => instantiate(x, choice)),
      },
    };
    const mismatch = numericMismatch(
      instantiated,
      answers.map((x) => instantiate(x, choice)),
    );
    if (mismatch) return mismatch;
  }
  return finish(q, answers, functions);
}
