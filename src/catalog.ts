import type { Config, Skill, Strand } from "./types";
export const CURRICULUM_VERSION = "ap-calculus-1";
/** The strands in the order of saved progress; a later strand goes to the end. */
export const STRANDS: readonly Strand[] = ["derivatives", "integrals"];
export const STRAND_NAMES: Readonly<Record<Strand, string>> = {
  derivatives: "Derivatives",
  integrals: "Integrals",
};
/** Level names, level 1 first. */
export const LEVEL_NAMES: Readonly<Record<Strand, readonly string[]>> = {
  derivatives: [
    "The foundations",
    "Essential functions",
    "Products & quotients",
    "The chain rule",
    "Beyond the basics",
    "Curves & coordinates",
  ],
  integrals: [
    "The table",
    "Rewrite first",
    "Substitution",
    "Definite integrals",
    "By parts",
    "Polynomial fractions",
    "Improper integrals",
  ],
};
export const lastLevel = (strand: Strand): number => LEVEL_NAMES[strand].length;
const s = (
  id: string,
  label: string,
  level: number,
  rule: string,
  prerequisites: string[] = [],
): Skill => ({
  id,
  strand: id.startsWith("int.") ? "integrals" : "derivatives",
  label,
  level,
  rule,
  prerequisites,
});
const functionLabels: Record<string, string> = {
  sin: "Sine",
  cos: "Cosine",
  tan: "Tangent",
  cot: "Cotangent",
  sec: "Secant",
  csc: "Cosecant",
  asin: "Arcsine",
  acos: "Arccosine",
  atan: "Arctangent",
};
/**
 * Every skill of every strand. Saved progress counts this list and the compact
 * code uses its order: add a skill only at the end.
 */
export const SKILLS: Skill[] = [
  s("constant", "Constants", 1, "The derivative of a constant is zero."),
  s(
    "power",
    "Power rule",
    1,
    "Multiply by the exponent, then subtract one from the exponent.",
  ),
  s(
    "sum",
    "Sums & constant multiples",
    1,
    "Differentiate each term separately and keep constant coefficients.",
    ["power", "constant"],
  ),
  s(
    "root",
    "Roots & fractional powers",
    1,
    "Rewrite a root as a fractional power, then apply the power rule.",
    ["power"],
  ),
  s(
    "exp",
    "Exponential functions",
    2,
    "For e to a function, multiply by the inner derivative; for another base, also multiply by its natural logarithm.",
    ["power"],
  ),
  s(
    "log",
    "Logarithmic functions",
    2,
    "The derivative of ln(u) is u′/u; a different base adds a logarithm in the denominator.",
    ["power"],
  ),
  ...["sin", "cos"].map((id) =>
    s(
      id,
      functionLabels[id],
      2,
      "Use the basic trigonometric derivative and include any inner derivative.",
      ["power"],
    ),
  ),
  s(
    "product",
    "Product rule",
    3,
    "Differentiate the first factor times the second, plus the first times the derivative of the second.",
    ["sum", "power", "sin", "cos", "exp"],
  ),
  s(
    "quotient",
    "Quotient rule",
    3,
    "Use (u′v − uv′)/v². Keep the order in the numerator.",
    ["sum", "power"],
  ),
  ...["tan", "cot", "sec", "csc"].map((id) =>
    s(
      id,
      functionLabels[id],
      3,
      "Use the basic trigonometric derivative and include any inner derivative.",
      ["quotient"],
    ),
  ),
  s(
    "combine",
    "Combinations I",
    3,
    "Find the outermost operation first, then use the sum, product and quotient rules on its parts.",
    ["product", "quotient"],
  ),
  s(
    "chain",
    "Chain rule",
    4,
    "Differentiate the outer function at the inner function, then multiply by the inner derivative.",
    ["power", "sin", "cos", "exp"],
  ),
  s(
    "mixed",
    "Combinations II",
    4,
    "Use the product or sum rule outside and the chain rule inside: multiply each composite part by the derivative of its inside.",
    ["product", "chain"],
  ),
  s(
    "implicit",
    "Implicit differentiation",
    5,
    "Differentiate F(x,y)=0 with respect to x; every derivative of y introduces dy/dx.",
    ["chain", "quotient"],
  ),
  s(
    "inverse",
    "Inverse-function derivatives",
    5,
    "Use (f⁻¹)′(a)=1/f′(b), where f(b)=a and f′(b) is nonzero.",
    ["power"],
  ),
  ...["asin", "acos", "atan"].map((id) =>
    s(
      id,
      functionLabels[id],
      5,
      "Use the inverse-trigonometric derivative, with its real-domain restriction.",
      id === "atan" ? ["inverse"] : ["inverse", "root"],
    ),
  ),
  s(
    "higher",
    "Higher derivatives",
    5,
    "Differentiate successively; keep track of which derivative is requested.",
    ["product", "chain"],
  ),
  s(
    "nested",
    "Combinations III",
    5,
    "Work from the outside in: apply the quotient, product and chain rules in turn, and multiply by the derivative of every inner layer.",
    ["mixed", "quotient"],
  ),
  s(
    "abstract",
    "Abstract functions",
    5,
    "Treat f and g like any other function: differentiate the outer function at the inside, then multiply by the derivative of the inside. Write f′ for the derivative of f.",
    ["chain", "product"],
  ),
  s(
    "parametric",
    "Parametric derivatives",
    6,
    "Use dy/dx=(dy/dt)/(dx/dt). For the second derivative, differentiate the slope in t and divide by dx/dt again.",
    ["quotient", "higher"],
  ),
  s(
    "vector",
    "Vector derivatives",
    6,
    "Differentiate each component with respect to the parameter.",
    ["exp", "sin", "cos", "tan", "power"],
  ),
  s(
    "polar",
    "Polar slopes",
    6,
    "Write x=r cos(θ), y=r sin(θ), then use (dy/dθ)/(dx/dθ).",
    ["product", "parametric"],
  ),
  s(
    "int.power",
    "Powers of x",
    1,
    "Add one to the exponent, then divide by the new exponent. This works for every exponent except −1.",
  ),
  s(
    "int.exp",
    "Exponentials",
    1,
    "The integral of eˣ is eˣ. The integral of aˣ is aˣ/ln a.",
  ),
  s(
    "int.log",
    "1/x",
    1,
    "The integral of 1/x is ln|x|. The bars are needed because x can be negative.",
  ),
  s(
    "int.trig",
    "Trig pairs",
    1,
    "Read the derivative table backwards: which trig function has this derivative?",
  ),
  s(
    "int.arc",
    "arctan and arcsin forms",
    1,
    "1/(1+x²) is the derivative of arctan x, and 1/√(1−x²) is the derivative of arcsin x.",
  ),
  s(
    "int.sum",
    "Split, expand, divide",
    2,
    "Write the integrand as a sum of table terms: split it, expand it, or divide each term by the bottom. Then integrate term by term.",
    ["int.power", "int.log"],
  ),
  s(
    "int.linear",
    "Linear inside",
    2,
    "When ax+b stands in the place of x, use the table and divide by a.",
    ["int.power", "int.exp", "int.trig"],
  ),
  s(
    "int.sub",
    "Polynomial inside",
    3,
    "Let u be the inside function. The other factor is its derivative, or a constant times it.",
    ["int.linear"],
  ),
  s(
    "int.sub-fn",
    "eˣ, ln x, trig or √x inside",
    3,
    "Find a function whose derivative is also a factor: eˣ, ln x, a trig function or √x. Call it u.",
    ["int.sub", "int.exp", "int.trig"],
  ),
  s(
    "int.sub-log",
    "Results with ln",
    3,
    "When the top is the derivative of the bottom, or a constant times it, the integral is a multiple of ln|bottom|.",
    ["int.sub", "int.log"],
  ),
  s(
    "int.sub-back",
    "An extra x",
    3,
    "When an x is left after the substitution, write it with u. Then expand.",
    ["int.sub", "int.sum"],
  ),
  s(
    "int.def",
    "From the table",
    4,
    "Find an antiderivative F, then work out F(b) − F(a).",
    ["int.sum"],
  ),
  s(
    "int.def-sub",
    "With substitution",
    4,
    "Find the antiderivative by substitution and keep the limits in x. Then work out F(b) − F(a).",
    ["int.def", "int.sub"],
  ),
  s(
    "int.parts",
    "x times eˣ or trig",
    5,
    "Use ∫u dv = uv − ∫v du. Let u be the power of x, because its derivative is simpler.",
    ["int.linear"],
  ),
  s(
    "int.parts-ln",
    "With ln x",
    5,
    "Use ∫u dv = uv − ∫v du. Let u be ln x, because you cannot integrate it yet, but its derivative is simple.",
    ["int.parts", "int.power"],
  ),
  s(
    "int.divide",
    "Divide first",
    6,
    "When the degree of the top is not less than the degree of the bottom, divide first.",
    ["int.sum", "int.linear"],
  ),
  s(
    "int.square",
    "Complete the square",
    6,
    "When the bottom does not factor, complete the square. Then use arctan or arcsin.",
    ["int.arc", "int.linear"],
  ),
  s(
    "int.partial",
    "Partial fractions",
    6,
    "Factor the bottom and write one simple fraction for each factor. Then integrate each fraction.",
    ["int.log", "int.linear"],
  ),
  s(
    "int.imp-inf",
    "To infinity",
    7,
    "Put b in the place of ∞, integrate, then let b go to ∞. When there is no finite limit, the integral diverges.",
    ["int.def"],
  ),
  s(
    "int.imp-point",
    "Unbounded integrand",
    7,
    "Find the point where the integrand has no bound. Put b in the place of that limit, integrate, then let b go to the point from inside the interval. When there is no finite limit, the integral diverges.",
    ["int.def", "int.imp-inf"],
  ),
];
export const skillById = (id: string) => {
  const v = SKILLS.find((s) => s.id === id);
  if (!v) throw Error("Unknown skill");
  return v;
};
export const skillsOf = (strand: Strand): Skill[] =>
  SKILLS.filter((skill) => skill.strand === strand);
/** The skills that the teacher turned off, in every strand. */
export const disabledSkills = (config: Config): string[] =>
  STRANDS.flatMap((strand) =>
    strand === "derivatives"
      ? config.disabledFamilies
      : (config.strands?.[strand]?.disabledSkills ?? []),
  );
export const startLevel = (config: Config, strand: Strand): number =>
  strand === "derivatives"
    ? config.initialUnlockedLevel
    : (config.strands?.[strand]?.initialUnlockedLevel ?? 1);
const validStrand = (strand: Strand, level: unknown, disabled: unknown) =>
  Number.isInteger(level) &&
  (level as number) >= 1 &&
  (level as number) <= lastLevel(strand) &&
  Array.isArray(disabled) &&
  disabled.every((id) => skillsOf(strand).some((s) => s.id === id));
/** Accepts a strand that this page does not know: a newer page can need it. */
export function validateConfig(v: unknown): Config {
  const c = v as Config;
  const strands: unknown = c?.strands ?? {};
  if (
    !c ||
    c.schemaVersion !== 1 ||
    typeof c.revision !== "string" ||
    !validStrand("derivatives", c.initialUnlockedLevel, c.disabledFamilies) ||
    !Number.isInteger(c.sessionLength) ||
    c.sessionLength < 1 ||
    c.sessionLength > 100 ||
    typeof strands !== "object" ||
    Array.isArray(strands) ||
    Object.entries(strands as object).some(
      ([strand, s]) =>
        STRANDS.includes(strand as Strand) &&
        (strand === "derivatives" ||
          !validStrand(
            strand as Strand,
            s?.initialUnlockedLevel,
            s?.disabledSkills,
          )),
    )
  )
    throw Error("Invalid practice configuration. Please contact your teacher.");
  return c;
}
