// How many taps the reference answer takes on the math keyboard: with the keys that add
// brackets, the second functions, + C, and the parts copied from the question. A typed
// question may take at most MOST_TAPS; the generator draws its numbers again otherwise.
import { copyPieces, isSum } from "./copy-pieces";
import type { Expr, Question } from "./types";

export const MOST_TAPS = 20;

const NAMES: Record<string, string> = {
  Sin: "sin", Cos: "cos", Tan: "tan", Sec: "sec", Csc: "csc", Cot: "cot",
  Ln: "ln", Arcsin: "arcsin", Arccos: "arccos", Arctan: "arctan",
};
// Their second function is the square with brackets.
const SQUARED = new Set(["Sec", "Csc", "Cot"]);
const has = (e: Expr, ...ops: string[]): e is [string, ...Expr[]] =>
  Array.isArray(e) && ops.includes(e[0]);

/** The answer as a student writes it: 3·2x is 6x, and 2 + 3 is 5. */
export function tidy(e: Expr): Expr {
  if (!Array.isArray(e)) return e;
  const [op, ...rest] = e;
  if (op === "Fn") return [op, rest[0], rest[1], tidy(rest[2])];
  const a = rest.map(tidy);
  if (op === "Multiply") {
    let k = 1;
    const others: Expr[] = [];
    const put = (x: Expr): void => {
      if (typeof x === "number") k *= x;
      else if (has(x, "Multiply")) x.slice(1).forEach((y) => put(y));
      else if (has(x, "Negate")) {
        k = -k;
        put(x[1]);
      } else others.push(x);
    };
    a.forEach(put);
    if (k === 0) return 0;
    if (!Number.isInteger(k)) return [op, ...a];
    const size = Math.abs(k),
      factors = size === 1 && others.length ? others : [size, ...others],
      body: Expr = factors.length === 1 ? factors[0] : [op, ...factors];
    return k > 0 ? body : typeof body === "number" ? -body : ["Negate", body];
  }
  if (op === "Add") {
    let k = 0;
    const others: Expr[] = [];
    for (const x of a.flatMap((x) => (has(x, "Add") ? (x.slice(1) as Expr[]) : [x])))
      if (typeof x === "number") k += x;
      else others.push(x);
    if (k) others.push(k);
    return others.length === 0 ? 0 : others.length === 1 ? others[0] : [op, ...others];
  }
  if (op === "Negate") {
    if (typeof a[0] === "number") return -a[0];
    if (has(a[0], "Negate")) return a[0][1];
  }
  if (op === "Power" && a[1] === 1) return a[0];
  return [op, ...a];
}

const isDigit = (key: string) => /^\d/.test(key);
const OUT = "→";

/** The keys for a tidy expression, one string for each tap. `copied` holds the JSON of the parts to copy. */
export function keysFor(e: Expr, copied: ReadonlySet<string> = new Set()): string[] {
  const keys = (x: Expr) => keysFor(x, copied);
  const grouped = (x: Expr) => ["(", ...keys(x), ")"];
  // A copied sum brings its own brackets.
  const inBrackets = (x: Expr) => (copied.has(JSON.stringify(x)) ? keys(x) : grouped(x));
  if (Array.isArray(e) && copied.has(JSON.stringify(e))) return [`copy ${JSON.stringify(e)}`];
  if (typeof e === "number") return String(e).split("");
  if (typeof e === "string") return [e];
  const [op, ...a] = e;
  switch (op) {
    case "Add":
      return a.flatMap((x, i) => {
        const own = keys(x);
        return i && own[0] !== "-" ? ["+", ...own] : own;
      });
    case "Subtract":
      return [...keys(a[0]), "-", ...(isSum(a[1]) ? inBrackets(a[1]) : keys(a[1]))];
    case "Negate":
      return ["-", ...(isSum(a[0]) ? inBrackets(a[0]) : keys(a[0]))];
    case "Multiply":
      return a.flatMap((x, i) => {
        const own = isSum(x) || (typeof x === "number" && x < 0 && i) ? inBrackets(x) : keys(x);
        const dot = i > 0 && (isDigit(own[0]) || (has(x, "Divide") && typeof a[i - 1] === "number"));
        return dot ? ["·", ...own] : own;
      });
    case "Divide":
      // The fraction key takes one number or letter before it as the top.
      return (typeof a[0] === "number" && a[0] >= 0) || typeof a[0] === "string"
        ? [...keys(a[0]), "/", ...keys(a[1]), OUT]
        : ["/", ...keys(a[0]), OUT, ...keys(a[1]), OUT];
    case "Power": {
      const [base, exponent] = a;
      if (exponent === 2 && Array.isArray(base) && SQUARED.has(base[0]))
        return [`${NAMES[base[0]]}²(`, ...keys(base[1]), OUT];
      const first = Array.isArray(base) ? inBrackets(base) : keys(base);
      if (exponent === 2) return [...first, "²"];
      const own = keys(exponent);
      // One digit leaves the exponent by itself; a second one has to go back in.
      if (own.length === 1 && isDigit(own[0])) return [...first, "^", ...own];
      return isDigit(own[0])
        ? [...first, "^", own[0], "←", ...own.slice(1), OUT]
        : [...first, "^", ...own, OUT];
    }
    case "Exp":
      return ["e^", ...keys(a[0]), OUT];
    case "Sqrt":
      return ["√", ...keys(a[0]), OUT];
    case "Abs":
      return ["|", ...keys(a[0]), OUT];
    case "Fn":
      return [`${a[0]}${"'".repeat(Number(a[1]))}(`, ...keys(a[2]), OUT];
    case "Ln":
      return has(a[0], "Abs") ? ["ln|", ...keys(a[0][1]), OUT] : ["ln(", ...keys(a[0]), OUT];
    default:
      return [`${NAMES[op] ?? op}(`, ...keys(a[0]), OUT];
  }
}

const withoutLastMoves = (keys: string[]): string[] => {
  let end = keys.length;
  while (end > 0 && keys[end - 1] === OUT) end--;
  return keys.slice(0, end);
};

/** The keys of each answer field. */
export function answerKeys(q: Question): string[][] {
  const copied = new Set(copyPieces(q).map(({ e }) => JSON.stringify(tidy(e))));
  return q.answers.map((answer) => [
    ...withoutLastMoves(keysFor(tidy(answer), copied)),
    ...(q.answerKind === "antiderivative" ? ["+C"] : []),
  ]);
}
export const tapsFor = (q: Question): number =>
  answerKeys(q).reduce((sum, keys) => sum + keys.length, 0);
