// A formula in words, for the names of the parts that a student taps.
import type { Expr } from "./types";

const FUNCTIONS: Record<string, string> = {
  Sin: "sine", Cos: "cosine", Tan: "tangent", Sec: "secant", Csc: "cosecant", Cot: "cotangent",
  Arcsin: "arcsine", Arccos: "arccosine", Arctan: "arctangent",
  Ln: "natural log", Sqrt: "square root", Abs: "absolute value",
};
const isLong = (e: Expr): boolean =>
  Array.isArray(e) && ["Add", "Subtract", "Negate", "Divide", "Multiply"].includes(e[0]);

/** sin(x² + 1) gives "sine of x squared plus 1". */
export function say(e: Expr): string {
  if (typeof e === "number") return e < 0 ? `minus ${-e}` : String(e);
  if (typeof e === "string") return e === "Pi" ? "pi" : e === "ExponentialE" ? "e" : e;
  const [op, ...rest] = e as [string, ...Expr[]];
  const group = (x: Expr): string => (isLong(x) ? `the quantity ${say(x)}, end quantity,` : say(x));
  switch (op) {
    case "Add":
      return rest
        .map((x, i) => {
          if (!i) return say(x);
          const text = say(x);
          return text.startsWith("minus ") ? text : `plus ${text}`;
        })
        .join(" ");
    case "Subtract":
      return `${say(rest[0])} minus ${group(rest[1])}`;
    case "Negate":
      return `minus ${say(rest[0])}`;
    case "Multiply":
      return rest
        .map((x) => (Array.isArray(x) && ["Add", "Subtract"].includes(x[0]) ? group(x) : say(x)))
        // 3x is "3 x"; other products name the sign.
        .reduce((text, x, i) => {
          const one = rest[i],
            simple = typeof one === "string" || (Array.isArray(one) && one[0] === "Power" && typeof one[1] === "string");
          return `${text}${typeof rest[i - 1] === "number" && simple ? " " : " times "}${x}`;
        });
    case "Divide":
      return `${group(rest[0])} over ${group(rest[1])}`;
    case "Exp":
      return `e to the ${say(rest[0])}`;
    case "Log":
      return `log base ${say(rest[1] ?? 10)} of ${say(rest[0])}`;
    case "Fn":
      return `${String(rest[0])}${rest[1] === 1 ? " prime" : rest[1] === 2 ? " double prime" : ""} of ${say(rest[2])}`;
    case "Power": {
      const [base, exponent] = rest;
      const of = Array.isArray(base) && FUNCTIONS[base[0]] ? `the quantity ${say(base)}, end quantity,` : group(base);
      return exponent === 2 ? `${of} squared` : exponent === 3 ? `${of} cubed` : `${of} to the ${say(exponent)}`;
    }
    default:
      return `${FUNCTIONS[op] ?? op} of ${say(rest[0])}`;
  }
}
