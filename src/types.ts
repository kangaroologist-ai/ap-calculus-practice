export type Expr = number | string | [string, ...Expr[]];
// A strand is one topic with its own skills, levels and sessions. Its name is
// part of saved progress: never rename one.
export type Strand = "derivatives" | "integrals" | "limits";
export interface Skill {
  id: string;
  strand: Strand;
  label: string;
  level: number;
  rule: string;
  prerequisites: string[];
}
// Metadata a template attaches to the questions it produces. Numeric template
// indices used to carry this meaning implicitly (template 1 = third
// derivative, template 1 = odd root, ...); readers should prefer these
// explicit fields and fall back to the old index-based meaning only for
// questions saved by generator <= 1.1.0, which lack `meta`.
export type Role = "basic" | "mix";
export interface QuestionMeta {
  derivativeOrder?: number;
  oddRoot?: boolean;
}
export interface StrandConfig {
  initialUnlockedLevel: number;
  disabledSkills: string[];
}
export interface Config {
  schemaVersion: 1;
  revision: string;
  // These two fields are for Derivatives; `strands` holds the later strands.
  // Without an entry, a strand starts at level 1 with every skill on.
  initialUnlockedLevel: number;
  disabledFamilies: string[];
  sessionLength: number;
  strands?: Partial<Record<Exclude<Strand, "derivatives">, StrandConfig>>;
}
// A curve constrains a two-variable implicit question's sample points.
// `circle`/`hyperbola` are the original single-parameter shapes (kept forever
// so questions saved by generator <= 1.1.0 keep grading); `graph` is the
// general form (SPEC-G4): the non-free variable equals one of `branches`,
// evaluated at the free variable, so any implicit curve solvable for y (or x)
// can be sampled the same way.
export type Curve =
  | { type: "circle" | "hyperbola"; parameter: number }
  | { type: "graph"; free: "x" | "y"; branches: Expr[] };
export interface Domain {
  variable: "x" | "t" | "theta" | "h";
  intervals: [number, number][];
  curve?: Curve;
  guards: Expr[];
  // Non-empty only on abstract-function questions; the answer may use these
  // function names, and grading replaces them with concrete functions.
  functions?: ("f" | "g")[];
}
// What an Integrals question asks for. "antiderivative": source[0] is the
// integrand and answers[0] the key without C. "value" and "improper": answers[0]
// is an exact number, or "Diverges" for a divergent improper integral.
// What a Limits question asks for. "limit": answers[0] is an exact number,
// "Infinity", ["Negate", "Infinity"] or "DNE". "constant": answers[0] is the
// number k that makes f continuous.
export type AnswerKind =
  | "antiderivative"
  | "value"
  | "improper"
  | "limit"
  | "constant";
// A question answered with tiles. The shape is one line of an answer with its bars and
// brackets in place: "E" is a blank for an expression, "o" a blank for + or -. Two
// expressions side by side are a product. A fill has one entry for each blank, in
// reading order: the place of a tile in `bank`, a sign, or null.
export type TileSign = "+" | "-";
export type TilePart =
  | "E"
  | "o"
  | "("
  | ")"
  | { top: TilePart[]; bottom: TilePart[] };
export type TileFill = (number | TileSign | null)[];
export interface TileSheet {
  shape: TilePart[];
  bank: Expr[];
  key: TileFill;
  // Known mistakes, each with the sentence that points at it.
  slips: { fill: TileFill; text: string }[];
}
export interface Question {
  // Present on a question that is answered with tiles; `answers` is still the key.
  tiles?: TileSheet;
  // Absent means a derivative question.
  answerKind?: AnswerKind;
  // Where a "limit" question takes its limit; "Infinity" and
  // ["Negate", "Infinity"] stand for an infinite point. No side means both.
  // `form` says what `source` holds: one formula, the piece left and the piece
  // right of the point, or the lower and the upper bound. `closed` names the
  // piece that holds at the point; `value` is a separate value there (a dot).
  limit?: {
    point: Expr;
    side?: "left" | "right";
    form?: "one" | "pieces" | "bounds";
    closed?: "left" | "right";
    value?: Expr;
  };
  // A formula above the question: the pieces or the bounds of f.
  given?: string;
  // The lower and upper limit of a "value" or "improper" question; "Infinity"
  // and ["Negate", "Infinity"] stand for an infinite one.
  limits?: [Expr, Expr];
  id: string;
  seed: string;
  generatorVersion: string;
  template: number;
  templateKey: string;
  // Absent on questions saved before Phase 2; treat those as "basic".
  role?: Role;
  meta?: QuestionMeta;
  family: string;
  level: number;
  primarySkill: string;
  supportingSkills: string[];
  // The skills this specific question actually exercises, inferred from its
  // expression tree (SPEC-G3). Optional because questions saved by generator
  // <= 1.1.0 predate this field; readers should use
  // `q.requiredSkills ?? q.supportingSkills`.
  requiredSkills?: string[];
  title: string;
  prompt: string;
  source: Expr[];
  answers: Expr[];
  labels: string[];
  domain: Domain;
  domainText: string;
  hints: string[];
  hintMath: string;
  steps: { text: string; math: string }[];
  signature: string;
}
export type Verdict =
  | {
      status: "correct";
      evidence: "symbolic" | "numeric";
      // A correct antiderivative without the bars it needs; `argument` is the
      // LaTeX of the student's own logarithm argument.
      note?: { code: "bars"; argument: string };
    }
  | { status: "incorrect"; feedbackCode: string }
  | { status: "invalid" | "inconclusive"; message: string };
