// Numbers, draws and small pieces of text that the Integrals and the Limits
// templates share.
import type { Expr } from "./types";
import type { Ctx } from "./templates";
import { mul as M, div as Q, neg as N, latex } from "./math";

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
export const reduced = (n: number, d: number): [number, number] => {
  const g = gcd(n, d);
  return [n / g, d / g];
};
export const signed = (sign: number, e: Expr): Expr => (sign < 0 ? N(e) : e);
// p/q in lowest terms with the sign in front; q is positive.
export const ratio = (p: number, q: number): Expr =>
  signed(p, Q(...reduced(Math.abs(p), q)));

// n/d times an expression, for positive n and d without a common factor.
export type Scaled = (n: number, d: number) => Expr;
export const scale =
  (...factors: Expr[]): Scaled =>
  (n, d) =>
    Q(M(n, ...factors), d);
// The same with a sign, and in lowest terms; d is positive.
export const piece = (n: number, d: number, ...factors: Expr[]): Expr =>
  signed(n, scale(...factors)(...reduced(Math.abs(n), d)));

export const whole = (c: Ctx, min: number, max: number): number =>
  min + Math.floor(c.r() * (max - min + 1));
export const either = (c: Ctx): 1 | -1 => (c.r() < 0.5 ? 1 : -1);
export const SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// `base` keeps 5·5ˣ out: a coefficient is never the base of its exponential.
export const coefficient = (c: Ctx, base?: number): number =>
  c.pick(SIZES.filter((n) => n !== base));
export const plusMinus = (c: Ctx, base?: number): number =>
  either(c) * coefficient(c, base);

// The expression as a formula with a number in the place of the variable, and nothing
// worked out: 2·1·e^{1} with dots, and e^{-(1)^{3}} with parentheses.
// With `guarded` false a positive number after a minus sign has none: -3^{2}, as in Limits.
// No command that latex() writes for these functions holds an x or a u.
export function putInTex(
  e: Expr,
  value: Expr,
  name = "x",
  guarded = true,
): string {
  const number = latex(value);
  return latex(e).replace(
    new RegExp(`(.?)${name}(\\^?)`, "g"),
    (_match: string, before: string, power: string) => {
      const grouped = number.startsWith("-")
        ? power || (before && !"{(|".includes(before))
        : power &&
          (Array.isArray(value) ||
            (guarded && before === "-" && typeof value === "number"));
      const dot = /\d/.test(before) && value !== "ExponentialE" ? "\\cdot " : "";
      return `${before}${dot}${grouped ? `\\left(${number}\\right)` : number}${power}`;
    },
  );
}
// A formula in a sentence: 3x − 1.
export const inWords = (e: Expr): string =>
  latex(e).replace(/[+-]/g, (sign) => (sign === "+" ? " + " : " − "));
export const numberInWords = (n: number): string =>
  String(n).replace("-", "−");
// Equal formulas in one line; a part that repeats the one before is left out.
export const chain = (...parts: string[]): string =>
  parts.filter((part, i) => part !== parts[i - 1]).join("=");
