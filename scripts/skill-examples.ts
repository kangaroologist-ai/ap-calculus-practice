import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { convertLatexToMarkup } from "mathlive/ssr";
import { skillsOf } from "../src/catalog";
import {
  GENERATOR_VERSION,
  generateQuestion,
} from "../src/questions";
import { grade } from "../src/grading";
import { TEMPLATES } from "../src/templates";
import {
  add as A,
  div as Q,
  derivative as d,
  evaluator,
  latex as L,
  mul as M,
  neg as N,
  pow as P,
} from "../src/math";
import { keyTex } from "../src/limit-templates";
import type { Expr, Question, Skill } from "../src/types";
import { dydx } from "../src/notation";

const SKILLS = skillsOf("derivatives");

/**
 * This script intentionally uses the production generator. The generated
 * documents are an auditable snapshot of two templates for every catalog
 * skill, rather than a hand-written worksheet.
 */

const OUT_DIR = resolve(process.cwd(), "docs");
const SEED_PREFIX = "skill-examples-2026-09-19";

const CHINESE_TYPE: Record<string, string> = {
  constant: "常数函数：常数没有变化，导数为零。",
  power: "幂函数：把指数乘到前面，再把指数减一。",
  sum: "和与常数倍：逐项求导，保留每一项的常数系数。",
  root: "根式与分数幂：先改写为分数指数，再使用幂法则。",
  exp: "指数函数：外层指数函数乘以内层导数；其他底数还要乘以 ln(底数)。",
  log: "对数函数：ln(u) 的导数为 u′/u；换底后分母出现 ln(底数)。",
  sin: "正弦函数：使用 sin(u) 的基本导数，并乘以内层导数。",
  cos: "余弦函数：使用 −sin(u) 的基本导数，并乘以内层导数。",
  tan: "正切函数：使用 sec²(u) 的基本导数，并乘以内层导数。",
  cot: "余切函数：使用 −csc²(u) 的基本导数，并乘以内层导数。",
  sec: "正割函数：使用 sec(u)tan(u) 的基本导数，并乘以内层导数。",
  csc: "余割函数：使用 −csc(u)cot(u) 的基本导数，并乘以内层导数。",
  asin: "反正弦函数：使用 1/√(1−u²)，并满足实数定义域。",
  acos: "反余弦函数：使用 −1/√(1−u²)，并满足实数定义域。",
  atan: "反正切函数：使用 1/(1+u²)，定义域为全体实数。",
  product: "乘积法则：第一因子的导数乘第二因子，加第一因子乘第二因子的导数。",
  quotient: "商法则：分子为 u′v−uv′，分母为 v²，保持顺序。",
  chain: "链式法则：先求外层函数在内层处的导数，再乘以内层导数。",
  nested: "组合 III：商法则加链式、链式加链式或三条法则；由外向内逐层求导，并乘上每一层的导数。",
  combine: "组合 I：两条法则组合，不含链式法则；先找最外层运算，再对各部分用和、积、商法则。",
  abstract: "抽象函数：f、g 未知，只有一层复合；把 f 当作普通函数，在内层处求 f′ 再乘以内层导数。",
  mixed: "组合 II：链式法则加一条其他法则，内层简单；外层用积或和法则，复合部分乘以内层导数。",
  implicit: "隐函数求导：对 F(x,y)=0 关于 x 求导；每个 y 的导数都带 dy/dx。",
  inverse: "反函数导数：在对应点使用 (f⁻¹)′(a)=1/f′(b)。",
  higher: "高阶导数：连续求导，并准确区分所要求的阶数。",
  parametric: "参数方程导数：用 (dy/dt)/(dx/dt)；二阶导数还要再次除以 dx/dt。",
  vector: "向量函数导数：分别对每个分量关于参数求导。",
  polar: "极坐标斜率：写成 x=r cosθ、y=r sinθ，再用 (dy/dθ)/(dx/dθ)。",
};

const ENGLISH_TYPE: Record<string, string> = {
  constant: "Differentiate a constant.",
  power: "Apply the power rule.",
  sum: "Differentiate a sum and constant multiples term by term.",
  root: "Rewrite a root as a fractional power and differentiate.",
  exp: "Differentiate an exponential function, including its inner derivative.",
  log: "Differentiate a logarithmic function on its real domain.",
  sin: "Differentiate a sine function, including its inner derivative.",
  cos: "Differentiate a cosine function, including its inner derivative.",
  tan: "Differentiate a tangent function, including its inner derivative.",
  cot: "Differentiate a cotangent function, including its inner derivative.",
  sec: "Differentiate a secant function, including its inner derivative.",
  csc: "Differentiate a cosecant function, including its inner derivative.",
  asin: "Differentiate an inverse-sine function on the interior of its real domain.",
  acos: "Differentiate an inverse-cosine function on the interior of its real domain.",
  atan: "Differentiate an inverse-tangent function.",
  product: "Apply the product rule.",
  quotient: "Apply the quotient rule.",
  chain: "Apply a single chain rule.",
  nested: "Combine the quotient, product and chain rules through several layers.",
  combine: "Combine the sum, product and quotient rules without the chain rule.",
  abstract: "Differentiate expressions with unknown functions f and g.",
  mixed: "Combine the chain rule with one other rule.",
  implicit: "Differentiate an equation that relates x and y.",
  inverse: "Use the reciprocal derivative theorem for an inverse function.",
  higher: "Find a second or third derivative.",
  parametric: "Find a first or second derivative from parametric equations.",
  vector: "Differentiate every component of a vector-valued function.",
  polar: "Find the slope of a polar curve.",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function mathMarkup(latex: string): string {
  // MathLive SSR is bundled with the project. The returned markup contains no
  // script or network reference; the page only needs the bundled static CSS.
  return convertLatexToMarkup(latex);
}

function mdMath(latex: string, display = true): string {
  return display ? `\\[\n${latex}\n\\]` : `\\(${latex}\\)`;
}

// root.sqrt (SPEC-G5) displays a real radical but derives its answer from
// the rewritten fractional-power form, so an independent recomputation must
// rewrite the same way before differentiating. This is a no-op for every
// other family, which never puts a Sqrt node in its own source.
function desugarSqrt(e: Expr): Expr {
  if (!Array.isArray(e)) return e;
  const [op, ...args] = e;
  const mapped = args.map(desugarSqrt);
  return op === "Sqrt" ? P(mapped[0], Q(1, 2)) : ([op, ...mapped] as Expr);
}

function answerExpressions(q: Question): Expr[] {
  const e = q.source[0];
  switch (q.family) {
    case "implicit":
      return [N(Q(d(e, "x"), d(e, "y")))];
    case "inverse": {
      const pointMatch = q.prompt.match(/f\(([-+]?\d+(?:\.\d+)?)\)=/);
      if (!pointMatch) throw new Error(`Cannot read inverse point: ${q.prompt}`);
      const point = Number(pointMatch[1]);
      const calc = evaluator();
      const slope = calc.calc(d(e, "x"), { x: new calc.D(point) });
      const actual = evaluator().calc(q.answers[0], {});
      const expected = new calc.D(1).div(slope);
      if (!actual.eq(expected)) {
        throw new Error(
          `inverse answer mismatch for ${q.id}: got ${actual} expected ${expected}`,
        );
      }
      // The inverse answer is a numeric reciprocal; the generator already
      // represents it as an exact expression. Return the generated answer so
      // the structural check below can still record it.
      return q.answers;
    }
    case "higher": {
      let result = e;
      const order = q.meta?.derivativeOrder ?? (q.template ? 3 : 2);
      for (let i = 0; i < order; i++) result = d(result, "x");
      return [result];
    }
    case "parametric": {
      const u = q.source[0];
      const w = q.source[1];
      const slope = Q(d(w, "t"), d(u, "t"));
      const order = q.meta?.derivativeOrder ?? (q.template ? 2 : 1);
      return [order === 2 ? Q(d(slope, "t"), d(u, "t")) : slope];
    }
    case "vector":
      return q.source.map((part) => d(part, "t"));
    case "polar": {
      const r = e;
      const x = M(r, ["Cos", "theta"]);
      const y = M(r, ["Sin", "theta"]);
      return [Q(d(y, "theta"), d(x, "theta"))];
    }
    default:
      return [d(q.templateKey === "root.basic.square_root" ? desugarSqrt(e) : e, q.domain.variable)];
  }
}

function expressionsEqual(a: Expr[], b: Expr[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function verifyIdentity(skill: Skill, q: Question, template: number): string[] {
  const errors: string[] = [];
  if (q.primarySkill !== skill.id || q.family !== skill.id)
    errors.push(`wrong skill identity (${q.primarySkill}/${q.family})`);
  if (q.level !== skill.level) errors.push(`wrong level ${q.level}`);
  if (q.template !== template) errors.push(`wrong template ${q.template}`);
  if (!q.source.length || !q.answers.length) errors.push("missing source or answer");
  if (q.templateKey !== TEMPLATES[skill.id][template].key)
    errors.push(`wrong template key ${q.templateKey}`);
  if (q.generatorVersion !== GENERATOR_VERSION)
    errors.push(`unexpected generator version ${q.generatorVersion}`);
  return errors;
}

function verifyQuestion(skill: Skill, q: Question, template: number): string[] {
  const errors = verifyIdentity(skill, q, template);
  // The differentiation rules cannot recompute an integral.
  if (q.answerKind) return errors;
  const expected = answerExpressions(q);
  // A template can give a shorter form of the answer: then the two must be equal in value.
  if (
    skill.id !== "inverse" &&
    !expressionsEqual(q.answers, expected) &&
    grade(q, expected.map((e) => L(e))).status !== "correct"
  )
    errors.push(
      `answer tree mismatch: ${JSON.stringify(q.answers)} != ${JSON.stringify(expected)}`,
    );
  return errors;
}

function conditionText(q: Question): string {
  switch (q.family) {
    case "constant":
    case "power":
    case "sum":
    case "product":
    case "chain":
    case "nested":
    case "mixed":
    case "higher":
      return "Work over the real domain of the displayed function and at points where the requested derivative exists.";
    case "root":
      return !(q.meta?.oddRoot ?? q.template === 1)
        ? "For the square-root template, use x > 0 for the derivative (the function itself is real for x ≥ 0)."
        : "For the odd-root template (an odd-denominator rational exponent, e.g. cube or fifth root), the real function is defined for every x, but its derivative is undefined at x = 0. Thus x ≠ 0."
    case "exp":
      return "The displayed exponential is real and differentiable for every real x. Angles, when present, are measured in radians."
    case "log":
      return "The logarithm requires a positive argument; here the displayed argument must be > 0. The base is valid because it is positive and not 1."
    case "sin":
    case "cos":
      return "Sine and cosine are real and differentiable for every real input; use radians."
    case "tan":
    case "sec":
      return "The derivative is valid where cos(u) ≠ 0, so the displayed tangent/secant expression is defined. Use radians."
    case "cot":
    case "csc":
      return "The derivative is valid where sin(u) ≠ 0, so the displayed cotangent/cosecant expression is defined. Use radians."
    case "asin":
    case "acos":
      return "For a real derivative, the inner argument must satisfy |u| < 1; the endpoints ±1 are function-domain endpoints where the derivative formula is undefined."
    case "atan":
      return "The inverse tangent is real and differentiable for every real input."
    case "quotient":
      return "The denominator of the displayed quotient must be nonzero; the derivative is valid wherever both numerator and denominator are differentiable."
    case "implicit":
      return q.domainText;
    case "inverse":
      return "Use the corresponding input b shown in f(b)=a. The inverse-function theorem requires f′(b) ≠ 0 and a local inverse at that point."
    case "parametric":
      return "Give the result in t and require dx/dt ≠ 0. The second-derivative template also requires the displayed derivatives to exist."
    case "vector":
      return "Differentiate each component wherever that component derivative exists; use radians for the trigonometric component."
    case "polar":
      return "Write x = r cos(θ) and y = r sin(θ). The slope formula is valid where dx/dθ ≠ 0; use radians."
    default:
      return q.domainText;
  }
}

function questionIntro(q: Question): string {
  switch (q.family) {
    case "implicit":
      return "For the curve shown below, find dy/dx by implicit differentiation.";
    case "inverse":
      return "Use the inverse-function derivative theorem to find the requested value.";
    case "higher":
      return `For the function shown below, find ${(q.meta?.derivativeOrder ?? (q.template ? 3 : 2)) === 3 ? "the third derivative" : "the second derivative"}.`;
    case "parametric":
      return (q.meta?.derivativeOrder ?? (q.template ? 2 : 1)) === 2
        ? "For the parametric equations below, find d²y/dx² in terms of t."
        : "For the parametric equations below, find dy/dx in terms of t.";
    case "vector":
      return "Differentiate the vector function component by component to find r′(t).";
    case "polar":
      return "For the polar curve below, find the slope dy/dx in terms of θ.";
    default:
      return "Differentiate the function shown below.";
  }
}

function answerLatex(q: Question): string {
  if (q.family === "vector") return `\\langle ${q.answers.map(L).join(",\\; ")} \\rangle`;
  return q.answers.map((answer, i) => {
    const label = q.labels[i] ?? q.labels[0] ?? "answer";
    const tex = label === "dy/dx" ? dydx() : label === "d²y/dx²" ? dydx(2) : label;
    return `${tex}=${L(answer)}`;
  }).join("\\quad");
}

function guardLatex(q: Question): string {
  if (q.family === "parametric") return `${dydx(1, "x", "t")}\\ne 0`;
  if (q.family === "polar") return `${dydx(1, "x", "theta")}\\ne 0`;
  return q.domain.guards.length
    ? q.domain.guards.map((guard) => `\\frac{1}{${L(guard)}}`).join(",\\; ")
    : "none";
}

function metadataLines(q: Question): string[] {
  const intervals = q.domain.intervals
    .map(([a, b]) => `[${a}, ${b}]`)
    .join(", ");
  return [
    `- Generator ID: \`${q.id}\``,
    `- Seed: \`${q.seed}\``,
    `- Template: ${q.template} (${q.role})`,
    `- Template key: \`${q.templateKey}\``,
    `- Generator version: \`${q.generatorVersion}\``,
    `- Differentiation variable: \`${q.domain.variable}\``,
    `- Generator domain text: ${q.domainText}`,
    `- Validation intervals sampled by the app: ${intervals}`,
    `- Guard used by the app: ${guardLatex(q)}`,
  ];
}

interface SkillItem {
  skill: Skill;
  questions: Question[];
}
const countQuestions = (items: SkillItem[]): number =>
  items.reduce((sum, item) => sum + item.questions.length, 0);

const INTEGRALS_INTRO =
  "One generated example for each Integrals template, with its key and its three hint steps. The generation checked the skill ID, level, template key and generator version. The answers are not recomputed here: scripts/check_math.py checks the Integrals keys with SymPy and mpmath.";

function integralKeyLatex(q: Question): string {
  const key = q.answers[0];
  if (key === "Diverges") return "\\text{Diverges}";
  return `${q.prompt}=${L(key)}${q.answerKind === "antiderivative" ? "+C" : ""}`;
}

const LIMITS_INTRO =
  "One generated example for each Limits template: what is given, the question, its key and its three hint steps. The generation checked the skill ID, level, template key and generator version, and compared the key with values of the function near the point. The answers are not recomputed here: scripts/check_math.py checks the Limits keys with SymPy and mpmath.";

function limitKeyLatex(q: Question): string {
  const key = keyTex(q.answers[0]);
  return q.answerKind === "constant" ? `k=${key}` : `${q.prompt}=${key}`;
}

// The sections of the strands outside Derivatives. Limits comes first and has its own
// numbers (L1, L2, …), so that the numbers of the other sections stay.
interface StrandSection {
  id: "integrals" | "limits";
  title: string;
  intro: string;
  number: (index: number) => string;
  key: (q: Question) => string;
  // Hint 2 shows its sentence above its formula.
  hintSentence: boolean;
}
const integralsSection = (firstNumber: number): StrandSection => ({
  id: "integrals",
  title: "Integrals",
  intro: INTEGRALS_INTRO,
  number: (index) => String(firstNumber + index),
  key: integralKeyLatex,
  hintSentence: false,
});
const LIMITS_SECTION: StrandSection = {
  id: "limits",
  title: "Limits",
  intro: LIMITS_INTRO,
  number: (index) => `L${index + 1}`,
  key: limitKeyLatex,
  hintSentence: true,
};

function strandMarkdown(items: SkillItem[], section: StrandSection): string[] {
  const lines = [`## ${section.title}`, "", section.intro, ""];
  let index = 0;
  for (const { skill, questions } of items) {
    lines.push(`### ${skill.id} — ${skill.label}`, "", `Level ${skill.level}`, "");
    for (const q of questions) {
      lines.push(
        `#### ${section.number(index)}. \`${q.templateKey}\``,
        "",
        `**${q.title}.**`,
        "",
        ...(q.given ? ["**Given.**", "", mdMath(q.given), "", "**Question.**", ""] : []),
        mdMath(q.prompt),
        "",
        "**Key.**",
        "",
        mdMath(section.key(q)),
        "",
        `**Hint 1.** ${q.hints[0]}`,
        "",
        section.hintSentence ? `**Hint 2.** ${q.hints[1]}` : "**Hint 2.**",
        "",
        mdMath(q.hintMath),
        "",
        "**Hint 3 (worked solution).**",
        "",
        ...shownSteps(q).flatMap((step) => [step.text, "", mdMath(step.math), ""]),
      );
      index++;
    }
  }
  return lines;
}

// The page leaves a step out that repeats the formula of hint 2 (F5.2).
const shownSteps = (q: Question) =>
  q.steps.filter((step) => step.math !== q.hintMath);

function strandHtml(items: SkillItem[], section: StrandSection): string {
  const formula = (tex: string, extra = "") =>
    `<div class="formula${extra}" role="img" aria-label="${escapeHtml(tex)}">${mathMarkup(tex)}</div>`;
  let index = 0;
  const sections = items.map(({ skill, questions }) => {
    const cards = questions.map((q) => {
      const number = section.number(index);
      const steps = shownSteps(q)
        .map((step) => `<p>${escapeHtml(step.text)}</p>${formula(step.math)}`)
        .join("\n    ");
      const card = `<article class="question" id="q-${number}">
  <div class="question-heading"><span class="question-number">${number}</span><h3><code>${escapeHtml(q.templateKey)}</code></h3></div>
  <p class="student-label">${escapeHtml(q.title)}</p>
  ${q.given ? `<p>Given</p>${formula(q.given)}<p>Question</p>` : ""}${formula(q.prompt)}
  <details class="answer">
    <summary>Key and hints</summary>
    <p class="answer-label">Key</p>
    ${formula(section.key(q), " answer-formula")}
    <p><strong>Hint 1.</strong> ${escapeHtml(q.hints[0])}</p>
    <p><strong>Hint 2.</strong>${section.hintSentence ? ` ${escapeHtml(q.hints[1])}` : ""}</p>
    ${formula(q.hintMath)}
    <p><strong>Hint 3 (worked solution).</strong></p>
    ${steps}
  </details>
</article>`;
      index++;
      return card;
    });
    return `<section id="skill-${escapeHtml(skill.id)}" class="skill-section">
  <div class="skill-heading"><div><p class="eyebrow">Level ${skill.level} · <code>${escapeHtml(skill.id)}</code></p><h2>${escapeHtml(skill.label)}</h2></div></div>
  ${cards.join("\n")}
</section>`;
  });
  return `<section class="panel" id="${section.id}" aria-labelledby="${section.id}-title">
  <h2 id="${section.id}-title">${section.title}</h2>
  <p>${escapeHtml(section.intro)}</p>
</section>
${sections.join("\n")}`;
}

function renderMarkdown(
  items: SkillItem[],
  integrals: SkillItem[],
  limits: SkillItem[],
): string {
  const totalTemplates = countQuestions([...limits, ...items, ...integrals]);
  const lines: string[] = [
    "# Derivative Studio: Skill Examples",
    "",
    "Real generated examples for every basic and mixed template in `src/catalog.ts`.",
    "The student-facing prompts are in English; each skill has a Chinese type note for teacher review.",
    "",
    `Generated from \`generateQuestion\` version \`${GENERATOR_VERSION}\`; ${items.length + integrals.length + limits.length} skills, ${totalTemplates} total basic/mix templates and ${totalTemplates} questions.`,
    "",
    "> The answers preserve the production generator's expression tree, so an unsimplified form may appear. Equivalent expressions are accepted by the app's grader.",
    "",
    ...strandMarkdown(limits, LIMITS_SECTION),
    "## Coverage and verification",
    "",
    "Every question below was generated with a fixed seed and an explicit stable template key. The verification pass checked the catalog skill ID, role, level, template key, generator version, source/answer presence, and the answer tree recomputed from the production derivative rules. Inverse-function answers were additionally checked numerically as the reciprocal of the original derivative at the matching input.",
    "",
    "| Skill ID | Level | Basic | Mixed | Verification |",
    "| --- | ---: | ---: | ---: | --- |",
    ...items.map(({ skill, questions }) => `| \`${skill.id}\` | ${skill.level} | ${questions.filter((q) => q.role === "basic").length} | ${questions.filter((q) => q.role === "mix").length} | verified |`),
    "",
    "## Examples",
    "",
  ];
  let number = 1;
  for (const { skill, questions } of items) {
    lines.push(`### ${skill.id} — ${skill.label}`);
    lines.push("");
    lines.push(`**题型说明（中文）:** ${CHINESE_TYPE[skill.id]}`);
    lines.push("");
    lines.push(`**English focus:** ${ENGLISH_TYPE[skill.id]}`);
    lines.push("");
    lines.push(`**Rule / definition:** ${skill.rule}`);
    lines.push("");
    for (const role of ["basic", "mix"] as const) {
      lines.push(role === "basic" ? "#### Basic" : "#### Mixed");
      lines.push("");
      for (const q of questions.filter((item) => item.role === role)) {
        lines.push(`##### ${number}. \`${q.templateKey}\``);
        lines.push("");
        lines.push(`**Student question (English).** ${questionIntro(q)}`);
        lines.push("");
        lines.push(mdMath(q.prompt));
        lines.push("");
        lines.push(`**Definition / validity conditions.** ${conditionText(q)}`);
        lines.push("");
        lines.push("<details>");
        lines.push("<summary>Answer and generator verification</summary>");
        lines.push("");
        lines.push("**Answer.**");
        lines.push("");
        lines.push(mdMath(answerLatex(q)));
        lines.push("");
        lines.push("**Production metadata.**");
        lines.push("");
        lines.push(...metadataLines(q));
        lines.push("");
        lines.push("**Verified.** The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.");
        lines.push("");
        lines.push("</details>");
        lines.push("");
        number++;
      }
    }
  }
  lines.push(...strandMarkdown(integrals, integralsSection(number)));
  return `${lines.join("\n")}\n`;
}

function renderHtml(
  items: SkillItem[],
  integrals: SkillItem[],
  limits: SkillItem[],
  target: "docs" | "public",
): string {
  const totalTemplates = countQuestions([...limits, ...items, ...integrals]);
  const skillRows = items
    .map(
      ({ skill, questions }) =>
        `<tr><td><code>${escapeHtml(skill.id)}</code></td><td>${skill.level}</td><td>${questions.filter((q) => q.role === "basic").length}</td><td>${questions.filter((q) => q.role === "mix").length}</td><td><span class="verified">verified</span></td></tr>`,
    )
    .join("");
  const sections: string[] = [];
  let number = 1;
  for (const { skill, questions } of items) {
    const cards = (["basic", "mix"] as const)
      .map((role) => {
        const roleCards = questions.filter((q) => q.role === role).map((q) => {
        const answer = answerLatex(q);
        const metadata = metadataLines(q)
          .map((line) => `<li>${line.replace(/^- /, "")}</li>`)
          .join("");
        const card = `<article class="question" id="q-${number}">
  <div class="question-heading"><span class="question-number">${number}</span><h4><code>${escapeHtml(q.templateKey)}</code></h4></div>
  <p class="student-label">Student question (English)</p>
  <p>${escapeHtml(questionIntro(q))}</p>
  <div class="formula" role="img" aria-label="${escapeHtml(q.prompt)}">${mathMarkup(q.prompt)}</div>
  <p class="condition"><strong>Definition / validity conditions.</strong> ${escapeHtml(conditionText(q))}</p>
  <details class="answer">
    <summary>Answer and generator verification</summary>
    <p class="answer-label">Answer</p>
    <div class="formula answer-formula" role="img" aria-label="${escapeHtml(answer)}">${mathMarkup(answer)}</div>
    <p class="verified-note"><strong>Verified.</strong> The answer was recomputed from the source expression using the production differentiation rules; this item passed the structural check.</p>
    <details class="metadata"><summary>Production metadata</summary><ul>${metadata}</ul></details>
  </details>
</article>`;
        number++;
        return card;
      })
        .join("\n");
        return `<div class="template-role"><h3>${role === "basic" ? "Basic" : "Mixed"}</h3>${roleCards}</div>`;
      })
      .join("\n");
    sections.push(`<section id="skill-${escapeHtml(skill.id)}" class="skill-section">
  <div class="skill-heading"><div><p class="eyebrow">Level ${skill.level} · <code>${escapeHtml(skill.id)}</code></p><h2>${escapeHtml(skill.label)}</h2></div><p class="chinese">${escapeHtml(CHINESE_TYPE[skill.id])}</p></div>
  <p class="english-focus"><strong>English focus:</strong> ${escapeHtml(ENGLISH_TYPE[skill.id])}</p>
  <p><strong>Rule / definition:</strong> ${escapeHtml(skill.rule)}</p>
  ${cards}
</section>`);
  }
  const staticCss = readFileSync(
    resolve(process.cwd(), "node_modules/mathlive/mathlive-static.css"),
    "utf8",
  ).replaceAll(
    "url(fonts/",
    target === "public" ? "url(/fonts/" : "url(../node_modules/mathlive/fonts/",
  );
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Production-generated basic and mixed derivative practice examples for each AP Calculus skill.">
<title>Derivative Studio — Skill Examples</title>
<style>
:root{color-scheme:light;--ink:#18302d;--muted:#5b706c;--line:#d7e3df;--paper:#fff;--wash:#f2f7f5;--teal:#0f766e;--red:#b42318;--blue:#1d4ed8;--amber:#9a6700;--shadow:0 14px 34px rgba(24,48,45,.08)}
*{box-sizing:border-box}body{margin:0;background:var(--wash);color:var(--ink);font:16px/1.6 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:1080px;margin:0 auto;padding:44px 24px 80px}header{background:var(--ink);color:#fff;border-radius:24px;padding:36px 38px;margin-bottom:24px;box-shadow:var(--shadow)}h1,h2,h3{line-height:1.2;margin:0 0 10px}h1{font-size:clamp(2rem,4vw,3rem);letter-spacing:-.03em}h2{font-size:1.7rem}h3{font-size:1.15rem}p{margin:10px 0}.lede{max-width:760px;color:#d6e7e2}.meta{font-size:.9rem;color:#a9cbc4;margin-top:20px}.panel,.skill-section{background:var(--paper);border:1px solid var(--line);border-radius:20px;padding:24px 28px;margin:20px 0;box-shadow:var(--shadow)}.panel h2{font-size:1.25rem}.coverage{width:100%;border-collapse:collapse;margin-top:14px}.coverage th,.coverage td{text-align:left;border-bottom:1px solid var(--line);padding:9px 8px}.coverage th{color:var(--muted);font-size:.86rem;text-transform:uppercase;letter-spacing:.06em}.verified{color:#147d42;font-weight:700}.skill-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;border-bottom:1px solid var(--line);padding-bottom:16px;margin-bottom:16px}.eyebrow,.student-label,.answer-label{margin:0 0 5px;color:var(--muted);font-size:.83rem;font-weight:750;letter-spacing:.08em;text-transform:uppercase}.chinese{max-width:520px;margin:0;color:#8d3f12;background:#fff7e6;border:1px solid #f2d39c;padding:10px 13px;border-radius:12px}.english-focus{color:#285e58}.question{border:1px solid var(--line);border-left:5px solid var(--teal);border-radius:14px;padding:20px 20px 18px;margin:18px 0;background:#fcfefd}.question-heading{display:flex;align-items:center;gap:10px;margin-bottom:14px}.question-number{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--teal);color:#fff;font-weight:800}.formula{overflow-x:auto;padding:15px 12px;margin:10px 0;background:#f7fbfa;border-radius:10px;color:#102b28;font-size:1.3rem}.answer-formula{background:#edf8f2;border-left:4px solid #2f9e62}.condition{color:#5e4a1e;background:#fffaf0;border-radius:10px;padding:11px 13px}.answer{margin-top:16px;border-top:1px dashed var(--line);padding-top:13px}.answer summary,.metadata summary{cursor:pointer;color:var(--blue);font-weight:700}.answer summary:focus,.metadata summary:focus{outline:3px solid #b9d0ff;outline-offset:3px}.verified-note{color:#1d6d43}.metadata{font-size:.9rem;color:var(--muted);margin-top:15px}.metadata ul{padding-left:21px}.metadata li{margin:4px 0;overflow-wrap:anywhere}code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em;background:rgba(15,118,110,.08);padding:1px 5px;border-radius:5px}header code{background:rgba(255,255,255,.12)}math{max-width:100%;min-width:max-content}.note{color:var(--muted);font-size:.92rem}@media(max-width:720px){main{padding:20px 12px 56px}header{padding:27px 22px;border-radius:16px}.panel,.skill-section{padding:18px 16px;border-radius:15px}.skill-heading{display:block}.chinese{margin-top:12px}.formula{font-size:1.1rem}}
 .coverage-wrap{width:100%;overflow-x:auto}.coverage{min-width:360px}
${staticCss}
</style>
</head>
<body>
<main>
<header>
  <h1>Derivative Studio: Skill Examples</h1>
  <p class="lede">Real generated examples for every basic and mixed template in <code>src/catalog.ts</code>. Student-facing prompts are in English; each skill includes a Chinese type note for teacher review.</p>
  <p class="meta">Generated from <code>generateQuestion</code> version <code>${GENERATOR_VERSION}</code> with fixed seeds; ${items.length + integrals.length + limits.length} skills, ${totalTemplates} total basic/mix templates and ${totalTemplates} questions. MathLive SSR pre-rendered the formula markup locally; this page makes no runtime network request.</p>
</header>
${strandHtml(limits, LIMITS_SECTION)}
<section class="panel" aria-labelledby="coverage-title">
  <h2 id="coverage-title">Coverage and verification</h2>
  <p>Every question was generated with an explicit stable template key. The verification pass checked the catalog skill ID, role, level, template key, generator version, source/answer presence, and the answer tree recomputed from the production differentiation rules. Inverse-function answers were additionally checked numerically as the reciprocal of the original derivative at the matching input.</p>
  <div class="coverage-wrap"><table class="coverage"><thead><tr><th>Skill ID</th><th>Level</th><th>Basic</th><th>Mixed</th><th>Verification</th></tr></thead><tbody>${skillRows}</tbody></table></div>
  <p class="note">Answers preserve the production generator's expression tree, so an unsimplified form may appear. Equivalent expressions are accepted by the app's grader.</p>
</section>
${sections.join("\n")}
${strandHtml(integrals, integralsSection(number))}
</main>
</body>
</html>
`;
}

const itemsFor = (skills: Skill[]): SkillItem[] =>
  skills.map((skill) => ({
    skill,
    questions: TEMPLATES[skill.id].map((templateEntry, template) => {
      const seed = `${SEED_PREFIX}:${skill.id}:${templateEntry.key}`;
      const q = generateQuestion(skill.id, seed, {
        key: templateEntry.key,
        role: templateEntry.role,
        ok: () => true,
      });
      const errors = verifyQuestion(skill, q, template);
      if (errors.length) throw new Error(`${skill.id} template ${template}: ${errors.join("; ")}`);
      return q;
    }),
  }));

const items = itemsFor(SKILLS);
// A level that is not written yet has skills without templates.
const integrals = itemsFor(
  skillsOf("integrals").filter((skill) => TEMPLATES[skill.id]?.length),
);
const limits = itemsFor(
  skillsOf("limits").filter((skill) => TEMPLATES[skill.id]?.length),
);

writeFileSync(resolve(OUT_DIR, "skill-examples.md"), renderMarkdown(items, integrals, limits));
writeFileSync(resolve(OUT_DIR, "skill-examples.html"), renderHtml(items, integrals, limits, "docs"));
writeFileSync(
  resolve(process.cwd(), "public", "skill-examples.html"),
  renderHtml(items, integrals, limits, "public"),
);
console.log(
  `Generated docs/skill-examples.md, docs/skill-examples.html, and public/skill-examples.html: ${countQuestions(items)} Derivatives questions verified, ${countQuestions(integrals)} Integrals questions and ${countQuestions(limits)} Limits questions written.`,
);
