import type { Expr, Question, Domain, Role, Skill } from "./types";
import { derivative as d, latex as L, random, complexity } from "./math";
import { SKILLS, skillById } from "./catalog";
import { ddx } from "./notation";
import {
  TEMPLATES,
  makeCtx,
  open,
  type Built,
  type Template,
} from "./templates";
import { integralTex } from "./integral-templates";
import { checkLimit, givenTex, limitPrompt } from "./limit-templates";
import { inferSkills } from "./skill-inference";
import { MOST_TAPS, tapsFor } from "./key-count";
import { isTyped, tilesFor } from "./tiles";
export const GENERATOR_VERSION = "3.0.0";
export interface QuestionOptions {
  role?: Role;
  key?: string;
  // Which skills the student may combine now; closed templates are skipped.
  ok?: (skill: string) => boolean;
  // The question is answered with tiles; `key` is one of TILE_KEYS.
  tiles?: boolean;
}
// Their answers are long by nature and have no tiles. Their skills are off on the live site.
export const LONG_TEMPLATES = new Set([
  "parametric.basic.power_second",
  "polar.basic.cosine_radius",
  "polar.basic.sine_radius",
  "polar.mix.cosine_frequency",
  "polar.mix.sine_frequency",
]);
// A typed answer has a limit for its taps. A template that comes only as tiles has none,
// and Limits keep their numbers.
const shortEnough = (q: Question): boolean =>
  !isTyped(q.templateKey) ||
  LONG_TEMPLATES.has(q.templateKey) ||
  skillById(q.primarySkill).strand === "limits" ||
  tapsFor(q) <= MOST_TAPS;
// A number picks a template by index (scripts and golden fixtures); options
// pick at random among the matching open templates.
export function generateQuestion(
  id: string,
  seed: string,
  opts: number | QuestionOptions = {},
): Question {
  const withTiles = typeof opts === "object" && !!opts.tiles;
  for (let attempt = 0; attempt < 20; attempt++) {
    const q = instantiate(id, attempt ? `${seed}:${attempt}` : seed, opts);
    if (
      !q.source.every((e) => complexity(e) <= 40) ||
      !q.answers.every((e) => complexity(e) <= 180)
    )
      continue;
    if (!withTiles) {
      if (shortEnough(q)) return q;
      continue;
    }
    const tiles = tilesFor(q);
    if (tiles) return { ...q, tiles };
  }
  if (withTiles) throw Error(`No tiles for ${id} with the seed ${seed}.`);
  const plain = typeof opts === "object" && !opts.role && !opts.key && !opts.ok;
  return instantiate(id, "verified-fallback", plain ? 0 : opts);
}
function instantiate(
  id: string,
  seed: string,
  opts: number | QuestionOptions,
): Question {
  const skill = skillById(id),
    list = TEMPLATES[id],
    r = random(seed);
  let v: number;
  if (typeof opts === "number") v = opts;
  else {
    const candidates = list.flatMap((t, i) =>
      (!opts.role || t.role === opts.role) &&
      (!opts.key || t.key === opts.key) &&
      (!opts.ok || open(t, opts.ok))
        ? [i]
        : [],
    );
    if (!candidates.length)
      throw Error(`No open ${opts.role ?? ""} template for ${id}.`);
    v = candidates[Math.floor(r() * candidates.length)];
  }
  const a = 1 + Math.floor(r() * 5),
    b = 1 + Math.floor(r() * 5),
    n = 2 + Math.floor(r() * 4);
  const template = list[v];
  const ok = typeof opts === "number" ? undefined : opts.ok;
  return finalize(
    skill,
    template,
    v,
    seed,
    template.build(makeCtx(r, a, b, n, template.pools, ok)),
  );
}
function finalize(
  skill: Skill,
  template: Template,
  v: number,
  seed: string,
  built: Built,
): Question {
  if (built.answerKind === "limit" || built.answerKind === "constant")
    return finalizeLimit(skill, template, v, seed, built);
  if (built.answerKind) return finalizeIntegral(skill, template, v, seed, built);
  const variable: Domain["variable"] = built.variable ?? "x";
  // Source and answers can each be given independently (root.sqrt shows a
  // radical `e` but derives its answer from a rewritten fractional power), so
  // filling in one must never silently discard an explicitly given other.
  const source = built.source ?? [built.e ?? 0];
  const answers = built.answers ?? source.map((e) => d(e, variable));
  const prompt = built.prompt ?? `f(x)=${L(source[0])}`;
  const labels = built.labels ?? ["f'(x)"];
  const title = built.title ?? "Find the derivative";
  const domainText =
    built.domainText ??
    "Use radians. Give an expression valid wherever the derivative exists.";
  const intervals: [number, number][] = built.intervals ?? [
    [-2.5, -0.2],
    [0.2, 2.5],
  ];
  const steps =
    built.steps && built.steps.length
      ? built.steps
      : [
          ...(built.prefixSteps ?? []),
          { text: skill.rule, math: ruleFormula(skill.id) },
          ...derivationSteps(built.derivationBasis ?? source[0], variable),
          {
            text: "Apply the rule to this function. Equivalent unsimplified answers are accepted.",
            math: `${labels[0]}=${L(answers[0])}`,
          },
        ];
  const hintMath = structureHint(skill.id, source, variable);
  // What this specific question actually uses, not the catalog's static
  // prerequisite list (SPEC-G3): every source expression's inferred skills,
  // plus whatever the template declares as type-inherent (e.g. implicit
  // differentiation always needs the chain rule for dy/dx), minus the skill
  // itself, in catalog order. An implicit question infers over both x and y.
  const inferenceVars = built.curve ? ["x", "y"] : [variable];
  const inferred = new Set<string>();
  for (const expr of source) inferSkills(expr, inferenceVars, inferred);
  for (const req of template.requires ?? []) inferred.add(req);
  inferred.delete(skill.id);
  const requiredSkills = SKILLS.filter((s) => inferred.has(s.id)).map(
    (s) => s.id,
  );
  return {
    id: `${skill.id}:${v}:${seed}`,
    seed,
    generatorVersion: GENERATOR_VERSION,
    template: v,
    templateKey: template.key,
    role: template.role,
    meta: template.meta,
    family: skill.id,
    level: skill.level,
    primarySkill: skill.id,
    supportingSkills: requiredSkills,
    requiredSkills,
    title,
    prompt,
    source,
    answers,
    labels,
    domain: {
      variable,
      intervals,
      curve: built.curve,
      guards: built.guards ?? [],
      ...(built.functions ? { functions: built.functions } : {}),
    },
    domainText,
    hints: [
      skill.rule,
      "Identify the parts below, then apply the rule to each part.",
    ],
    hintMath,
    steps,
    signature: JSON.stringify([skill.id, template.key, source]),
  };
}
// The skills of a question outside Derivatives: only what its template declares.
function declaredSkills(
  skill: Skill,
  template: Template,
  built: Built,
): string[] {
  const pooled = Object.values(template.pools ?? {}).flat();
  const declared = new Set([...(template.requires ?? []), ...(built.uses ?? [])]);
  for (const id of declared)
    if (skillById(id).strand !== skill.strand)
      throw Error(`${template.key} names a skill of another strand: ${id}.`);
  if (built.uses?.some((id) => !pooled.includes(id)))
    throw Error(`${template.key} uses a skill that is in none of its pools.`);
  declared.delete(skill.id);
  return SKILLS.filter((s) => declared.has(s.id)).map((s) => s.id);
}
// A Limits question takes everything from its template too, and its key must be
// what the numbers close to the point say.
function finalizeLimit(
  skill: Skill,
  template: Template,
  v: number,
  seed: string,
  built: Built,
): Question {
  const { answerKind, answers, hint, intervals, limit, source, steps } = built;
  const variable: Domain["variable"] = built.variable ?? "x";
  if (
    !answerKind ||
    !limit?.form ||
    source?.length !== (limit.form === "one" ? 1 : 2) ||
    answers?.length !== 1 ||
    !hint?.text ||
    !hint.math ||
    !steps?.length ||
    !intervals?.length
  )
    throw Error(
      `${template.key} needs a point, a form with its formulas, one answer, a hint with a formula, steps and intervals.`,
    );
  if (variable !== "x" && variable !== "h")
    throw Error(`${template.key}: the variable of a limit is x or h.`);
  const constant = answerKind === "constant";
  checkLimit(template.key, constant, source, limit, answers[0], variable);
  const requiredSkills = declaredSkills(skill, template, built);
  const given = givenTex(source, limit, variable);
  return {
    answerKind,
    limit,
    ...(given ? { given } : {}),
    id: `${skill.id}:${v}:${seed}`,
    seed,
    generatorVersion: GENERATOR_VERSION,
    template: v,
    templateKey: template.key,
    role: template.role,
    meta: template.meta,
    family: skill.id,
    level: skill.level,
    primarySkill: skill.id,
    supportingSkills: requiredSkills,
    requiredSkills,
    title: constant ? "Find k" : "Find the limit",
    prompt: constant
      ? `f\\text{ is continuous at }${variable}=${L(limit.point)}`
      : limitPrompt(source, limit, variable),
    source,
    answers,
    labels: [constant ? "k" : "Limit"],
    domain: { variable, intervals, guards: built.guards ?? [] },
    domainText: constant
      ? "Give the exact value of k."
      : "Give the exact value, ∞, −∞ or DNE.",
    hints: [built.rule ?? skill.rule, hint.text],
    hintMath: hint.math,
    steps,
    signature: JSON.stringify([skill.id, template.key, source, limit]),
  };
}
// An Integrals question takes everything from its template: a missing part is an
// error, because every default of finalize() is about derivatives.
function finalizeIntegral(
  skill: Skill,
  template: Template,
  v: number,
  seed: string,
  built: Built,
): Question {
  const { answerKind, answers, hint, intervals, limits, source, steps } = built;
  const variable: Domain["variable"] = built.variable ?? "x";
  if (
    !answerKind ||
    !source?.length ||
    !answers?.length ||
    !hint?.math ||
    !steps?.length ||
    !intervals?.length
  )
    throw Error(
      `${template.key} needs an integrand, an answer, a hint formula, steps and intervals.`,
    );
  if ((answerKind === "antiderivative") === !!limits)
    throw Error(`${template.key}: only a definite integral has limits.`);
  const requiredSkills = declaredSkills(skill, template, built);
  const indefinite = answerKind === "antiderivative";
  return {
    answerKind,
    ...(limits ? { limits } : {}),
    id: `${skill.id}:${v}:${seed}`,
    seed,
    generatorVersion: GENERATOR_VERSION,
    template: v,
    templateKey: template.key,
    role: template.role,
    meta: template.meta,
    family: skill.id,
    level: skill.level,
    primarySkill: skill.id,
    supportingSkills: requiredSkills,
    requiredSkills,
    title: indefinite ? "Integrate" : "Evaluate the integral",
    prompt: integralTex(source[0], variable, limits),
    source,
    answers,
    // The spoken name of the answer field; the screen shows only "=".
    labels: [indefinite ? "Antiderivative" : "Value"],
    domain: { variable, intervals, guards: built.guards ?? [] },
    domainText: indefinite
      ? "Use radians. Give the general antiderivative, with + C."
      : "Use radians. Give the exact value.",
    hints: [built.rule ?? skill.rule, hint.text],
    hintMath: hint.math,
    steps,
    signature: JSON.stringify([
      skill.id,
      template.key,
      source,
      ...(limits ? [limits] : []),
    ]),
  };
}
export function ruleFormula(id: string): string {
  const rules: Record<string, string> = {
    constant: `${ddx()}c=0`,
    power: `${ddx()}x^n=nx^{n-1}`,
    sum: "(au+bv)'=au'+bv'",
    root: "\\sqrt{x}=x^{1/2}",
    product: "(uv)'=u'v+uv'",
    quotient: "\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2}",
    combine: "(uv)'=u'v+uv',\\quad \\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2}",
    chain: "[f(g(x))]'=f'(g(x))g'(x)",
    abstract: "[f(g(x))]'=f'(g(x))\\,g'(x)",
    mixed: "(uv)'=u'v+uv',\\quad [f(g(x))]'=f'(g(x))\\,g'(x)",
    nested: "\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2},\\quad [f(g(h(x)))]'=f'(g(h(x)))\\,g'(h(x))\\,h'(x)",
    exp: "(e^u)'=e^u u',\\quad (a^u)'=a^u\\ln(a)u'",
    log: "(\\ln u)'=\\frac{u'}{u}",
    sin: "(\\sin u)'=\\cos(u)u'",
    cos: "(\\cos u)'=-\\sin(u)u'",
    tan: "(\\tan u)'=\\sec^2(u)u'",
    cot: "(\\cot u)'=-\\csc^2(u)u'",
    sec: "(\\sec u)'=\\sec(u)\\tan(u)u'",
    csc: "(\\csc u)'=-\\csc(u)\\cot(u)u'",
    asin: "(\\arcsin u)'=\\frac{u'}{\\sqrt{1-u^2}}",
    acos: "(\\arccos u)'=-\\frac{u'}{\\sqrt{1-u^2}}",
    atan: "(\\arctan u)'=\\frac{u'}{1+u^2}",
  };
  return rules[id] ?? "[f(g(x))]'=f'(g(x))g'(x)";
}
function structureHint(id: string, source: Expr[], variable: string): string {
  let e = source[0];
  if (
    ["product", "combine", "mixed", "nested", "quotient"].includes(id) &&
    Array.isArray(e) &&
    (e[0] === "Divide" || (e[0] === "Multiply" && e.length === 3))
  )
    return `u=${L(e[1])},\\quad v=${L(e[2])}`;
  if (Array.isArray(e) && e[0] === "Multiply" && typeof e[1] === "number")
    e = e[2];
  if (Array.isArray(e)) {
    if (e[0] === "Power") {
      if (typeof e[1] === "number") return `a=${L(e[1])},\\quad u=${L(e[2])}`;
      return `u=${L(e[1])},\\quad n=${L(e[2])}`;
    }
    if (
      [
        "Sin",
        "Cos",
        "Tan",
        "Cot",
        "Sec",
        "Csc",
        "Exp",
        "Ln",
        "Arcsin",
        "Arccos",
        "Arctan",
      ].includes(e[0])
    )
      return `u=${L(e[1])}`;
  }
  return `${variable === "theta" ? "\\theta" : variable}\\text{ is the differentiation variable.}\\quad ${source.map(L).join(",\\;")}`;
}
function derivationSteps(
  e: Expr,
  variable: string,
): { text: string; math: string }[] {
  const steps: { text: string; math: string }[] = [];
  const seen = new Set<string>();
  function visit(node: Expr, top = false) {
    if (!Array.isArray(node)) return;
    for (const child of node.slice(1)) visit(child);
    const key = JSON.stringify(node);
    if (
      (top && node[0] !== "Fn") ||
      seen.has(key) ||
      !key.includes(`"${variable}"`)
    )
      return;
    seen.add(key);
    const rule: Record<string, string> = {
      Add: "Differentiate each term.",
      Multiply: "Apply the constant multiple or product rule.",
      Divide: "Apply the quotient rule.",
      Power: "Apply the power rule and multiply by the inner derivative.",
      Sin: "Differentiate sine and multiply by the inner derivative.",
      Cos: "Differentiate cosine and multiply by the inner derivative.",
      Exp: "Differentiate the exponential and multiply by the inner derivative.",
    };
    steps.push({
      text:
        node[0] === "Fn"
          ? `Differentiate ${node[1]} at the inside and multiply by the derivative of the inside.`
          : rule[node[0]] ?? "Differentiate this inner function.",
      math: `${ddx(variable)}\\left[${L(node)}\\right]=${L(d(node, variable))}`,
    });
  }
  visit(e, true);
  return steps.slice(0, 10);
}
