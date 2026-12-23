import { convertLatexToMarkup } from 'mathlive/ssr';
import { describe, expect, it } from 'vitest';
import { skillById, skillsOf } from '../src/catalog';
import { grade, parseAnswer, sampleValues } from '../src/grading';
import { integralTex } from '../src/integral-templates';
import { div, evaluator, fn, latex, mul, neg, pow } from '../src/math';
import { generateQuestion } from '../src/questions';
import { TEMPLATES, type Template } from '../src/templates';
import type { Expr, Question } from '../src/types';

const SEEDS = 50;
// Grading costs up to 0.1 s, so the suite grades fewer seeds than it builds.
// INTEGRAL_SEEDS=50 grades them all.
const GRADED = Number(process.env.INTEGRAL_SEEDS ?? 4);
const KEYS = skillsOf('integrals').flatMap((skill) =>
  TEMPLATES[skill.id].map((template) => [template.key, skill.id, template] as const),
);
// The signature ends with the limits of a definite integral.
const limitsOf = (q: Question): [Expr, Expr] => JSON.parse(q.signature)[3];
const questions = (id: string, template: Template, seeds = SEEDS): Question[] =>
  Array.from({ length: seeds }, (_, seed) =>
    generateQuestion(id, `integral:${template.key}:${seed}`, { key: template.key, ok: () => true }),
  );
const isImproper = (key: string) => key.startsWith('int.imp-');
const isDefinite = (key: string) => key.startsWith('int.def') || key.endsWith('.mix.definite');
const INDEFINITE = KEYS.filter(([key]) => !isDefinite(key) && !isImproper(key));
const DEFINITE = KEYS.filter(([key]) => isDefinite(key));
const IMPROPER = KEYS.filter(([key]) => isImproper(key));
const diverges = (q: Question) => q.answers[0] === 'Diverges';

// -u, without a second minus sign in front of a negative coefficient.
const minus = (u: Expr): Expr =>
  Array.isArray(u) && u[0] === 'Multiply' && typeof u[1] === 'number'
    ? mul(-u[1], ...(u.slice(2) as Expr[]))
    : neg(u);

// The same function in another form that a student can write.
function otherForm(e: Expr): Expr {
  if (!Array.isArray(e)) return e;
  const [op, u, v] = e;
  switch (op) {
    case 'Ln':
      // ln|u| = ½ ln(u²)
      return mul(div(1, 2), fn('Ln', pow(Array.isArray(u) && u[0] === 'Abs' ? u[1] : u, 2)));
    case 'Exp':
      return div(1, fn('Exp', minus(u)));
    case 'Sqrt':
      return pow(u, div(1, 2));
    case 'Sin':
      return neg(fn('Sin', minus(u)));
    case 'Cos':
      return fn('Cos', minus(u));
    case 'Tan':
      return div(fn('Sin', u), fn('Cos', u));
    case 'Cot':
      return div(fn('Cos', u), fn('Sin', u));
    case 'Sec':
      return div(1, fn('Cos', u));
    case 'Csc':
      return div(1, fn('Sin', u));
    case 'Arcsin':
    case 'Arctan':
      return neg(fn(op, minus(u)));
    case 'Power':
      if (typeof u === 'number') return fn('Exp', mul(v, fn('Ln', u)));
      if (typeof v === 'number') return mul(u, pow(u, v - 1));
      if (Array.isArray(v) && v[0] === 'Divide')
        return pow(v[2] === 2 ? fn('Sqrt', u) : pow(u, div(1, v[2])), v[1]);
      return e;
    case 'Divide':
      return typeof v === 'number' || !JSON.stringify(v).includes('"x"')
        ? div(otherForm(u), v)
        : mul(otherForm(u), pow(v, -1));
    default:
      return [op, ...(e.slice(1) as Expr[]).map(otherForm)];
  }
}

const allFormulas = (q: Question) => [q.prompt, q.hintMath, ...q.steps.map((step) => step.math)];

describe('the frame of Integrals questions', () => {
  it('writes an integral with its limits and an upright d', () => {
    expect(integralTex(pow('x', 2))).toBe('\\int x^{2}\\,\\mathrm{d}x');
    expect(integralTex(['Add', 'x', 1])).toBe('\\int \\left(x+1\\right)\\,\\mathrm{d}x');
    expect(integralTex(1)).toBe('\\int \\mathrm{d}x');
    expect(integralTex('t', 't', [0, 3])).toBe('\\int_{0}^{3} t\\,\\mathrm{d}t');
    expect(integralTex('x', 'x', [['Negate', 'Infinity'], 1])).toBe(
      '\\int_{-\\infty}^{1} x\\,\\mathrm{d}x',
    );
  });

  const complete: Template = {
    key: 'int.power.basic.test',
    role: 'basic',
    build: () => ({
      answerKind: 'value',
      source: ['x'],
      answers: [2],
      limits: [0, 2],
      intervals: [[0, 2]],
      hint: { text: 'Parts', math: 'n=1' },
      steps: [{ text: 'Solve', math: '2' }],
    }),
  };
  const withTemplate = <T>(template: Template, run: () => T): T => {
    const original = TEMPLATES['int.power'];
    try {
      TEMPLATES['int.power'] = [template];
      return run();
    } finally {
      TEMPLATES['int.power'] = original;
    }
  };
  const generate = (template: Template) =>
    withTemplate(template, () => generateQuestion('int.power', 'frame', 0));

  it('builds an exact-value question', () => {
    const q = generate(complete);
    expect(q).toMatchObject({
      answerKind: 'value',
      title: 'Evaluate the integral',
      labels: ['Value'],
      prompt: '\\int_{0}^{2} x\\,\\mathrm{d}x',
      requiredSkills: [],
    });
    // The same integrand with other limits is another question.
    const other = generate({
      ...complete,
      build: (c) => ({ ...complete.build(c), limits: [0, 3] }),
    });
    expect(other.signature).not.toBe(q.signature);
  });

  it.each(['answers', 'hint', 'steps', 'intervals', 'source'])(
    'refuses a template without %s',
    (field) => {
      expect(() =>
        generate({ ...complete, build: (c) => ({ ...complete.build(c), [field]: undefined }) }),
      ).toThrow(/needs an integrand/);
    },
  );

  it('refuses missing limits, a Derivatives skill and a skill outside the pools', () => {
    expect(() =>
      generate({ ...complete, build: (c) => ({ ...complete.build(c), limits: undefined }) }),
    ).toThrow(/limits/);
    expect(() => generate({ ...complete, requires: ['power'] })).toThrow(/another strand/);
    expect(() =>
      generate({ ...complete, build: (c) => ({ ...complete.build(c), uses: ['int.exp'] }) }),
    ).toThrow(/pools/);
  });
});

describe('Integrals templates', () => {
  it.each(skillsOf('integrals').map((skill) => skill.id))('%s has two Basic and two Mixed templates', (id) => {
    for (const role of ['basic', 'mix'])
      expect(TEMPLATES[id].filter((t) => t.role === role).length, role).toBeGreaterThanOrEqual(2);
    for (const { key, role } of TEMPLATES[id]) expect(key.startsWith(`${id}.${role}.`)).toBe(true);
  });

  it.each(DEFINITE)('%s: takes the exact value and no rounded decimal', (_key, id, template) => {
    const { calc } = evaluator(50);
    for (const q of questions(id, template)) {
      const key = latex(q.answers[0]);
      const label = `${q.prompt} = ${key}`;
      expect(grade(q, [key]), label).toMatchObject({ status: 'correct' });
      // F(x) in brackets with the limits, then the numbers. By parts and with
      // partial fractions F is long, so F(b) and F(a) have their own lines.
      const apart = !id.startsWith('int.def');
      const [bracketStep, ...valueSteps] = q.steps.slice(apart ? -4 : -2);
      const valueStep = valueSteps.at(-1)!;
      const [question, bracket, ...more] = bracketStep.math.split('=');
      expect(more).toEqual([]);
      expect(question).toBe(q.prompt);
      const [a, b] = limitsOf(q).map(latex);
      expect(bracket.startsWith('\\left[')).toBe(true);
      expect(bracket.endsWith(`\\right]_{${a}}^{${b}}`), bracket).toBe(true);
      expect(bracketStep.text).not.toContain('F(b)');
      const difference = `F\\left(${b}\\right)-F\\left(${a}\\right)`;
      let [name, numbers, ...rest] = valueStep.math.split('=');
      expect(name).toBe(difference);
      if (apart) {
        expect(valueStep).toEqual({ text: 'Work out F(b) − F(a).', math: `${difference}=${key}` });
        const [atB, atA] = valueSteps.map(({ math }) => math.split('='));
        expect([atB[0], atA[0]]).toEqual([`F\\left(${b}\\right)`, `F\\left(${a}\\right)`]);
        numbers = `${atB[1]}-\\left(${atA[1]}\\right)`;
      } else {
        expect(valueStep.text).toBe('Put in the limits and work out F(b) − F(a).');
        // The key stands there once, also when the numbers need no more work.
        expect(rest, valueStep.math).toEqual(numbers === key ? [] : [key]);
      }
      // F(b) − F(a) before it is worked out is another correct form.
      expect(grade(q, [numbers]), `${label}, as ${numbers}`).toMatchObject({ status: 'correct' });
      const value = calc(q.answers[0], {});
      const rounded = value.toDecimalPlaces(3);
      expect(grade(q, [rounded.toFixed()]).status, `${label}, as ${rounded}`).toBe(
        value.minus(rounded).abs().lt('1e-30') ? 'correct' : 'incorrect',
      );
      expect(grade(q, [`${key}+C`]), label).toMatchObject({ status: 'invalid' });
    }
  }, 120_000);

  it.each(DEFINITE)('%s: the key is the area under the integrand', (_key, id, template) => {
    const { calc, D } = evaluator(20);
    for (const q of questions(id, template, 8)) {
      const [a, b] = limitsOf(q).map((limit) => calc(limit, {}));
      expect(a.lt(b), q.prompt).toBe(true);
      // Simpson's rule; calc() throws where the integrand is not defined.
      const parts = 100;
      const width = b.minus(a);
      let sum = new D(0);
      for (let i = 0; i <= parts; i++) {
        const x = i === parts ? b : a.plus(width.times(i).div(parts));
        const weight = i === 0 || i === parts ? 1 : i % 2 ? 4 : 2;
        sum = sum.plus(calc(q.source[0], { x }).times(weight));
      }
      const area = sum.times(width).div(3 * parts).toNumber();
      const key = calc(q.answers[0], {}).toNumber();
      expect(Math.abs(area - key), `${q.prompt} = ${key}`).toBeLessThan(0.005 * (1 + Math.abs(key)));
    }
  }, 120_000);

  it.each(INDEFINITE)(
    '%s: the key and another form are correct, and C is needed',
    (_key, id, template) => {
      for (const q of questions(id, template, GRADED)) {
        const key = latex(q.answers[0]);
        const label = `${q.id}: ${q.prompt} = ${key}`;
        expect(grade(q, [`${key}+C`]), label).toMatchObject({ status: 'correct' });
        expect(grade(q, [key]), label).toEqual({ status: 'incorrect', feedbackCode: 'constant' });
        const other = latex(otherForm(q.answers[0]));
        expect(other, label).not.toBe(key);
        expect(grade(q, [`${other}+C`]), `${label}, as ${other}`).toMatchObject({
          status: 'correct',
        });
      }
    },
    300_000,
  );

  it.each(IMPROPER)('%s: a divergent key is a word, a convergent key is a number', (_key, id, template) => {
    for (const q of questions(id, template)) {
      const right = diverges(q) ? 'diverges' : latex(q.answers[0]);
      const wrong = diverges(q) ? ['0', '1', '-2'] : ['diverges'];
      expect(grade(q, [right]), `${q.prompt} = ${right}`).toMatchObject({ status: 'correct' });
      for (const answer of wrong)
        expect(grade(q, [answer]), `${q.prompt} = ${answer}`).toMatchObject({ status: 'incorrect' });
      expect(grade(q, ['\\infty']).status).toBe('invalid');
    }
  });

  it.each(['int.imp-inf', 'int.imp-point'])('%s: a third to two thirds of the seeds diverge', (id) => {
    for (const role of ['basic', 'mix'] as const) {
      const list = Array.from({ length: 600 }, (_, seed) =>
        generateQuestion(id, `share:${role}:${seed}`, { role, ok: () => true }),
      );
      const share = list.filter(diverges).length / list.length;
      expect(share, role).toBeGreaterThan(1 / 3);
      expect(share, role).toBeLessThan(2 / 3);
    }
  });

  it('does not show before the solution whether an improper integral converges', () => {
    for (const [key, id, template] of IMPROPER) {
      const list = questions(id, template, 200);
      for (const q of list) expect(q.title).toBe('Evaluate the integral');
      // An arctan always has a limit.
      if (key === 'int.imp-inf.basic.arctan') continue;
      const rules = (some: Question[]) => [...new Set(some.map((q) => q.hints[0]))].sort();
      expect(rules(list.filter(diverges)), key).toEqual(rules(list.filter((q) => !diverges(q))));
    }
  });

  it('works out an improper integral with a limit in b', () => {
    const last = 'The limit is not finite, so the integral diverges.';
    for (const [key, id, template] of IMPROPER)
      for (const q of questions(id, template)) {
        const split = /inside_|both/.test(key) || q.prompt.startsWith('\\int_{-\\infty}^{\\infty}');
        expect(q.steps[0].math.includes('\\lim'), q.prompt).toBe(!split);
        expect(q.hintMath.startsWith(`${q.prompt}=`)).toBe(true);
        expect(q.steps.some(({ math }) => /=\\left\[.*b/.test(math)), q.prompt).toBe(true);
        const end = q.steps.at(-1)!;
        expect(end.text.endsWith(last), q.prompt).toBe(diverges(q));
        if (diverges(q)) expect(end.math).toMatch(/^\\lim_.*=-?\\infty$/);
        else expect(end.math.endsWith(`=${latex(q.answers[0])}`), end.math).toBe(true);
      }
  });

  it.each(KEYS)('%s: names only Integrals skills that it declares', (key, id, template) => {
    const pooled: string[] = Object.values(template.pools ?? {}).flat();
    for (const q of questions(id, template)) {
      expect(q).toMatchObject(
        isDefinite(key) || isImproper(key)
          ? {
              answerKind: isDefinite(key) ? 'value' : 'improper',
              title: 'Evaluate the integral',
              labels: ['Value'],
            }
          : { answerKind: 'antiderivative', title: 'Integrate', labels: ['Antiderivative'] },
      );
      const used = q.requiredSkills!;
      expect(used.every((skill) => skill.startsWith('int.'))).toBe(true);
      expect(used).toEqual(expect.arrayContaining([...(template.requires ?? [])]));
      expect(used.every((skill) => template.requires?.includes(skill) || pooled.includes(skill))).toBe(true);
    }
    // With one member of a pool, the question uses that member.
    for (const only of pooled) {
      const q = generateQuestion(id, `only:${only}`, {
        key: template.key,
        ok: (skill) => skill === only || !!template.requires?.includes(skill),
      });
      expect(q.requiredSkills).toContain(only);
      expect(q.requiredSkills!.filter((skill) => pooled.includes(skill))).toEqual([only]);
    }
  });

  it.each(KEYS)('%s: has three hint steps that render and end with the key', (key, id, template) => {
    const { D, calc } = evaluator(50);
    for (const q of questions(id, template)) {
      expect(q.hints[0]).toBeTruthy();
      expect(q.hints[1]).toBeTruthy();
      expect(q.hintMath).toBeTruthy();
      for (const tex of allFormulas(q)) {
        expect(convertLatexToMarkup(tex), tex).not.toContain('ML__error');
        expect(tex).not.toMatch(/undefined|NaN|'|--|\+-|\\frac\{\\mathrm\{d\}/);
      }
      const last = q.steps.at(-1)!.math;
      if (isDefinite(key)) expect(last.endsWith(`=${latex(q.answers[0])}`)).toBe(true);
      // The end of an improper integral has its own test.
      else if (!isImproper(key)) expect(last).toBe(`${q.prompt}=${latex(q.answers[0])}+C`);
      // Only an extra x gives the inside a name; every other solution uses d( ).
      const named = id === 'int.sub-back';
      expect(q.steps.some((step) => step.math.includes('\\mathrm{d}\\left(')), 'd( ) form').toBe(!named);
      // F(b) − F(a), the letters A and B of partial fractions, the integral I
      // that comes back and a limit have their own tests.
      const lines = q.steps
        .map((step) => step.math)
        .filter((math) => !/\\int|\\lim|[ABFI]/.test(math));
      // A rewrite step says that two expressions are equal.
      for (const math of lines.filter((line) => !line.includes('\\mathrm{d}'))) {
        const [from, to] = math.split('=').map((side) => parseAnswer(side, [named ? 'u' : 'x']));
        for (const [lo, hi] of q.domain.intervals) {
          const values: Record<string, InstanceType<typeof D>> = named ? { u: new D(2.3) } : { x: new D((lo + hi) / 2 + 0.0123) };
          expect(calc(from, values).minus(calc(to, values)).abs().lt('1e-30'), math).toBe(true);
        }
      }
      // g(x) dx = k d(u) says that g is k times the derivative of u.
      for (const math of named ? [] : lines.filter((line) => line.includes('\\mathrm{d}'))) {
        const [, factor = '1', front, inside] =
          /^(?:(.+)\\,)?\\mathrm\{d\}x=(.*?)(?:\\,)?\\mathrm\{d\}\\left\((.+)\\right\)$/.exec(math)!;
        const number = front === '' ? 1 : front === '-' ? -1 : parseAnswer(front, []);
        const [lo, hi] = q.domain.intervals[0];
        const x = new D((lo + hi) / 2 + 0.0123);
        const step = new D('1e-15');
        const u = parseAnswer(inside, ['x']);
        const slope = calc(u, { x: x.plus(step) }).minus(calc(u, { x: x.minus(step) })).div(step.times(2));
        const expected = calc(parseAnswer(factor, ['x']), { x });
        expect(slope.times(calc(number, {})).minus(expected).abs().lt('1e-12'), math).toBe(true);
      }
    }
  }, 60_000);

  it('names u and du in hint step 2 of a substitution, and keeps the limits in x', () => {
    for (const [, id, template] of KEYS.filter(([, name]) => /^int\.(sub|def-sub)/.test(name)))
      for (const q of questions(id, template, 20)) {
        expect(q.hintMath).toMatch(/^u=.+\\mathrm\{d\}u=/);
        if (!isDefinite(template.key)) continue;
        const [a, b] = limitsOf(q).map(latex);
        for (const { math } of q.steps)
          expect(math.split('\\int').length, math).toBe(math.split(`\\int_{${a}}^{${b}}`).length);
      }
  });

  it.each(KEYS)('%s: hint step 1 fits the question', (key, id, template) => {
    const moves = {
      split: 'Integrate each term separately.',
      expand: 'There is no product rule for integrals. Expand the product first.',
      divide: 'The bottom is one term. Divide each term of the top by it first.',
    };
    for (const q of questions(id, template)) {
      const [rule] = q.hints;
      if (skillById(id).level > 4) {
        const start =
          id.startsWith('int.parts')
            ? /^Use ∫u dv = uv − ∫v du\. /
            : id === 'int.divide'
              ? /divide first\.$/
              : id === 'int.square'
                ? /arctan|arcsin/
                : id === 'int.partial'
                  ? /one simple fraction for each factor/
                  : id === 'int.imp-inf'
                    ? /^Put b in the place of −?∞|^Both limits are infinite/
                    : /^Find the point where the integrand has no bound\./;
        expect(rule).toMatch(start);
        if (id === 'int.square') expect(rule.includes('arcsin')).toBe(q.prompt.includes('\\sqrt') || rule === skillById(id).rule);
        if (isDefinite(key)) expect(rule).toMatch(/ Then work out F\(b\) − F\(a\)\.$/);
        continue;
      }
      if (id === 'int.sum') {
        const move = key.includes('.expand_') ? 'expand' : key.includes('.divide_') ? 'divide' : 'split';
        expect(rule).toBe(moves[move]);
        continue;
      }
      if (id === 'int.sub-fn') {
        // The rule names the pair of this question only.
        const pairs: [string, RegExp][] = [
          ['cos x is the derivative of sin x', /^u=\\sin/],
          ['−sin x is the derivative of cos x', /^u=\\cos/],
          ['sec² x is the derivative of tan x', /^u=\\tan/],
          ['1/x is the derivative of ln x', /^u=\\ln/],
          ['1/(2√x) is the derivative of √x', /^u=\\sqrt/],
          ['eˣ is its own derivative', /^u=e/],
        ];
        const [note] = pairs.find(([, inside]) => inside.test(q.hintMath))!;
        expect(rule).toBe(`Look for a function and its derivative: ${note}.`);
        continue;
      }
      if (key === 'int.sub-log.basic.tangent') {
        expect(rule).toMatch(
          q.prompt.includes('\\tan') ? /^Write tan x as sin x\/cos x\./ : /^Write cot x as cos x\/sin x\./,
        );
        continue;
      }
      if (key === 'int.def.mix.divide' || key === 'int.def.mix.root') {
        const move = q.prompt.includes('\\frac') ? 'divide' : 'expand';
        expect(rule).toBe(`${moves[move]} Then work out F(b) − F(a).`);
        continue;
      }
      if (skillById(id).level > 2 || id === 'int.linear' || template.role === 'basic') {
        expect(rule).toBe(skillById(id).rule);
        continue;
      }
      // Two table terms: one short rule for each kind that the question holds.
      const source = JSON.stringify(q.source[0]);
      const answer = JSON.stringify(q.answers[0]);
      const kinds: [string, boolean][] = [
        [
          'For xⁿ, add one to the exponent, then divide by the new exponent.',
          id === 'int.power' || !!template.requires?.includes('int.power'),
        ],
        ['The integral of 1/x is ln|x|.', answer.includes('"Abs"')],
        ['The integral of eˣ is eˣ.', source.includes('"Exp"')],
        ['The integral of aˣ is aˣ/ln a.', /\["Power",\d/.test(source)],
        [
          'For a trig term, read the derivative table backwards.',
          /"(Sin|Cos|Sec|Csc)"/.test(source),
        ],
        ['1/(1+x²) is the derivative of arctan x.', answer.includes('"Arctan"')],
        ['1/√(1−x²) is the derivative of arcsin x.', answer.includes('"Arcsin"')],
      ];
      const expected = kinds.filter(([, present]) => present).map(([text]) => text);
      expect(expected, q.prompt).toHaveLength(2);
      expect([
        `${moves.split} ${expected.join(' ')}`,
        `${moves.split} ${[...expected].reverse().join(' ')}`,
      ]).toContain(rule);
    }
  });

  const ofKey = (key: string, seeds = 200): Question[] => {
    const [, id, template] = KEYS.find(([name]) => name === key)!;
    return questions(id, template, seeds);
  };

  it('shows how a power with a negative exponent comes out', () => {
    const maths = (key: string) => ofKey(key).flatMap((q) => q.steps.map((step) => step.math));
    const line = '\\frac{x^{-2}}{-2}=-\\frac{1}{2x^{2}}';
    expect(maths('int.power.basic.negative')).toContain(line);
    expect(maths('int.power.mix.negative_and_log')).toContain(line);
    expect(maths('int.sum.mix.table_terms')).toContain(line);
    expect(maths('int.power.basic.fractional')).toContain(
      '\\frac{x^{\\frac{1}{2}}}{\\frac{1}{2}}=2\\sqrt{x}',
    );
    for (const q of ofKey('int.linear.mix.reciprocal_power')) {
      expect(q.hintMath).toMatch(
        /^\\frac\{1\}\{\\left\((.+?)\\right\)\^\{(\d)\}\}=\\left\(\1\\right\)\^\{-\2\},\\quad /,
      );
      // The line stands just before the result.
      expect(q.steps.at(-2)!.math).toMatch(/^\\frac\{\\left\(.+\\right\)\^\{-\d\}\}\{-\d\}=/);
    }
  });

  it('gives a question with a root sign its result with a root sign', () => {
    const half = '^{\\frac{1}{2}}';
    for (const [key, id, template] of KEYS)
      for (const q of questions(id, template)) {
        if (!q.prompt.includes('\\sqrt')) continue;
        expect(latex(q.answers[0]), `${key}: ${q.prompt}`).not.toContain(half);
        for (const { math } of q.steps.slice(isDefinite(key) ? -2 : -1))
          expect(math, key).not.toContain(half);
      }
    // 1/√u gives √u in each of these templates.
    for (const key of [
      'int.power.basic.fractional',
      'int.sum.basic.divide_root',
      'int.sub.mix.root',
      'int.sub-back.mix.under_root',
      'int.def.mix.root',
      'int.def-sub.mix.root',
    ])
      expect(
        ofKey(key).some((q) =>
          q.steps.slice(-2).some(({ math }) => math.slice(q.prompt.length).includes('\\sqrt')),
        ),
        key,
      ).toBe(true);
  }, 60_000);

  it('never says the same thing on both sides of an equals sign', () => {
    for (const [, id, template] of KEYS)
      for (const q of questions(id, template))
        for (const math of allFormulas(q)) {
          const sides = math.split('=');
          for (let i = 1; i < sides.length; i++) expect(sides[i], math).not.toBe(sides[i - 1]);
        }
  }, 60_000);

  it('puts the whole factor into d( ) when it is the derivative, up to its sign', () => {
    for (const [key, id, template] of KEYS) {
      if (!/^int\.(sub|def-sub)/.test(id) || id === 'int.sub-back') continue;
      for (const q of questions(id, template, 200))
        for (const { math } of q.steps) {
          // x dx = ½ d(…) is wrong beside 2x, and x² dx = ⅓ d(…) beside 3x².
          const part = /^(x(?:\^\{2\})?)\\,\\mathrm\{d\}x=-?\\frac\{1\}\{(\d)\}/.exec(math);
          if (part) expect(q.prompt, `${key}: ${math}`).not.toContain(`${part[2]}${part[1]}`);
        }
    }
    for (const key of ['basic.power', 'basic.exponential', 'mix.root', 'mix.log'].map((name) => `int.def-sub.${name}`)) {
      const list = ofKey(key).filter((q) =>
        q.steps.some(({ math }) => /^(2x|3x\^\{2\})\\,\\mathrm\{d\}x=-?\\mathrm\{d\}/.test(math)),
      );
      expect(list.length, key).toBeGreaterThan(0);
      for (const q of list) expect(q.hintMath).not.toMatch(/\\frac\{1\}\{\d\}\\,\\mathrm\{d\}u/);
    }
    const log = ofKey('int.def-sub.mix.log').find((q) => /\\frac\{2x\}/.test(q.prompt))!;
    const [, bottom] = /\\frac\{2x\}\{(x\^\{2\}\+\d)\}/.exec(log.prompt)!;
    expect(log.steps[0]).toEqual({
      text: 'The top is the derivative of the bottom. Write this part with d( ).',
      math: `2x\\,\\mathrm{d}x=\\mathrm{d}\\left(${bottom}\\right)`,
    });
    expect(log.hintMath).toBe(`u=${bottom},\\quad \\mathrm{d}u=2x\\,\\mathrm{d}x`);
  }, 60_000);

  it('says that the integrand has the derivative, or that the top is the derivative', () => {
    for (const [key, id, template] of KEYS) {
      if (!/^int\.(sub|def-sub)/.test(id) || id === 'int.sub-back') continue;
      const log = id === 'int.sub-log' || key === 'int.def-sub.mix.log';
      const start = log
        ? /^The top is the derivative of the bottom(, up to a constant)?\. Write/
        : /^The integrand has the derivative of the inside(, up to a constant)?\. Write/;
      for (const q of questions(id, template)) {
        const texts = [...q.hints, ...q.steps.map((step) => step.text)];
        for (const text of texts) expect(text).not.toMatch(/\bholds?\b/);
        expect(texts.filter((text) => start.test(text)), `${key}: ${q.prompt}`).toHaveLength(1);
      }
    }
    // 3eˣ is not the derivative of eˣ+2, but three times it.
    for (const q of ofKey('int.sub-log.mix.exponential'))
      expect(q.steps[0].text.includes('up to a constant'), q.prompt).toBe(/\\frac\{\de/.test(q.prompt));
  }, 60_000);

  it('writes each term with its own inside in hint step 2', () => {
    const hints = ofKey('int.linear.mix.exponential_and_trig').map((q) => q.hintMath);
    for (const hint of hints) {
      const parts = hint.split(',\\quad ');
      expect(parts).toHaveLength(2);
      for (const part of parts) expect(part).toMatch(/^(.+)\\,\\mathrm\{d\}x=-?\\frac\{1\}\{\d\}\1\\,\\mathrm\{d\}\\left\(/);
    }
    expect(
      hints.some((hint) =>
        hint.startsWith(
          'e^{-2x}\\,\\mathrm{d}x=-\\frac{1}{2}e^{-2x}\\,\\mathrm{d}\\left(-2x\\right),',
        ),
      ),
    ).toBe(true);
  });

  it('keeps ax + b without a common factor, and a bottom can have a = 1', () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    for (const [key, id] of KEYS) {
      if (id !== 'int.linear') continue;
      for (const { prompt } of ofKey(key))
        for (const [, up, plus, down, slope] of prompt.matchAll(
          /(\d+)x[+-](\d+)|(\d+)-(\d+)x/g,
        ))
          expect(gcd(Number(up ?? down), Number(plus ?? slope)), prompt).toBe(1);
    }
    for (const key of ['int.linear.mix.log', 'int.linear.mix.reciprocal_power'])
      expect(
        ofKey(key).some((q) => /(^|\\quad )\\mathrm\{d\}x=\\mathrm\{d\}\\left\(x[+-]\d\\right\)$/.test(q.hintMath)),
        key,
      ).toBe(true);
  });

  it('never gives an exponential its own base as the coefficient', () => {
    for (const [, id, template] of KEYS)
      for (const { prompt } of questions(id, template, 200))
        expect(prompt).not.toMatch(/(?<!\d)(\d+)\\cdot \1\^/);
  }, 60_000);

  it('mentions a constant factor only when the question has one', () => {
    for (const q of ofKey('int.exp.basic.natural'))
      expect(q.steps.some((step) => step.text.includes('constant factor')), q.prompt).toBe(
        latex(q.source[0]) !== 'e^{x}',
      );
  });

  it('has a term to rewrite in a sum of table terms, and takes ln x when √x needs x > 0', () => {
    const list = ofKey('int.sum.mix.table_terms');
    for (const { prompt } of list) expect(prompt).toMatch(/\\sqrt\{x\}|\{x\^\{[234]\}\}/);
    const root = list.find(({ prompt }) => prompt.includes('\\sqrt{x}'))!;
    const bare = latex(root.answers[0]).replace('\\left|x\\right|', '\\left(x\\right)');
    const verdict = grade(root, [`${bare}+C`]);
    expect(verdict, `${root.prompt}: ${bare}`).toMatchObject({ status: 'correct' });
    expect(verdict).not.toHaveProperty('note');
  });

  it('has no two questions that differ only by the order of terms or factors', () => {
    const ordered = (e: Expr): Expr => {
      if (!Array.isArray(e)) return e;
      const args = (e.slice(1) as Expr[]).map(ordered);
      if (e[0] === 'Add' || e[0] === 'Multiply')
        args.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
      return [e[0], ...args];
    };
    for (const [key, id, template] of KEYS) {
      const prompts = new Map<string, string>();
      for (const q of questions(id, template, 400)) {
        const same = JSON.stringify([ordered(q.source[0]), limitsOf(q)]);
        expect(prompts.get(same) ?? q.prompt).toBe(q.prompt);
        prompts.set(same, q.prompt);
      }
      expect(prompts.size, key).toBeGreaterThanOrEqual(15);
    }
  }, 120_000);

  it('names u, dv, du and v in hint step 2 by parts', () => {
    for (const [, id, template] of KEYS.filter(([key]) => key.startsWith('int.parts')))
      for (const q of questions(id, template, 20)) {
        expect(q.hintMath).toMatch(
          /^u=.+,\\quad \\mathrm\{d\}v=.*\\mathrm\{d\}x,\\quad \\mathrm\{d\}u=.*\\mathrm\{d\}x,\\quad v=/,
        );
        expect(q.steps.some((step) => step.text === 'Use ∫u dv = uv − ∫v du.')).toBe(true);
      }
  });

  it('solves for the integral that comes back', () => {
    const { calc, D } = evaluator(50);
    const x = new D('0.7');
    for (const q of ofKey('int.parts.mix.comes_back', 50)) {
      // 2I and the key say the same, up to the number in front.
      const twice = q.steps.map(({ math }) => math).find((math) => math.startsWith('2I='))!;
      const [, front = '1'] = /^\\int (\d)e/.exec(q.prompt) ?? [];
      const expected = calc(parseAnswer(twice.slice(3), ['x']), { x }).times(Number(front)).div(2);
      expect(calc(q.answers[0], { x }).minus(expected).abs().lt('1e-30'), q.prompt).toBe(true);
    }
  });

  it('gives partial fractions one logarithm with bars for each factor', () => {
    const { calc, D } = evaluator(50);
    const x = new D('0.37');
    for (const [key, id, template] of KEYS.filter(([, name]) => name === 'int.partial'))
      for (const q of questions(id, template)) {
        const maths = q.steps.map(({ math }) => math);
        const value = (letter: string) => {
          const line = maths.find((math) => /^x=[^:A-Z]+:/.test(math) && math.includes(letter))!;
          // "5=5A, A=1", or only "5=A".
          const parts = line.split('=');
          const known = line.includes(`,\\quad ${letter}=`) ? parts.at(-1)! : parts[1].split('\\quad ')[1];
          return calc(parseAnswer(known, []), {});
        };
        const split = maths.find((math) => /\\frac\{A\}.*\\frac\{B\}/.test(math))!;
        const [, first, second] = /\\frac\{A\}\{(.+)\}\+\\frac\{B\}\{(.+)\}$/.exec(split)!;
        const at = (tex: string) => calc(parseAnswer(tex, ['x']), { x });
        const sum = value('A').div(at(first)).plus(value('B').div(at(second)));
        expect(sum.minus(calc(q.source[0], { x })).abs().lt('1e-30'), `${q.prompt}: ${split}`).toBe(true);
        if (!isDefinite(key))
          expect(JSON.stringify(q.answers[0]).match(/\["Ln",\["Abs"/g), q.prompt).toHaveLength(2);
      }
  });

  it('uses bars only where the inside can be negative', () => {
    for (const q of [...ofKey('int.sub-log.basic.exact'), ...ofKey('int.sub-log.mix.missing_constant')]) {
      const always = /\{x\^\{2\}\+\d\}|\{x\^\{2\}[+-]\d?x\+\d\}/.test(q.prompt);
      expect(JSON.stringify(q.answers[0]).includes('"Abs"'), q.prompt).toBe(!always);
    }
    for (const q of ofKey('int.sub-log.basic.tangent'))
      expect(JSON.stringify(q.answers[0])).toContain('"Abs"');
  });

  it('samples both signs where a logarithm needs bars, so the reminder can appear', () => {
    for (const [, id, template] of KEYS)
      for (const q of questions(id, template, GRADED)) {
        if (!JSON.stringify(q.answers[0]).includes('"Abs"')) continue;
        // √x beside 1/x leaves only x > 0, where no bars are needed.
        if (q.prompt.includes('\\sqrt{x}')) continue;
        const bare = latex(q.answers[0]).replace(
          /\\left\|(.*?)\\right\|/g,
          '\\left($1\\right)',
        );
        expect(grade(q, [`${bare}+C`]), `${q.prompt}: ${bare}`).toMatchObject({
          status: 'correct',
          note: { code: 'bars' },
        });
      }
  }, 120_000);

  it('compares answers on every interval of each question', () => {
    const { calc } = evaluator(50);
    for (const [, id, template] of INDEFINITE)
      for (const q of questions(id, template, 5)) {
        expect(q.domain.intervals.length).toBeGreaterThan(1);
        for (const [lo, hi] of q.domain.intervals) expect(lo).toBeLessThan(hi);
        // Samples 0 to 6 are fixed points; the later ones come from the intervals.
        for (let i = 7; i < 27; i++) {
          const values = sampleValues(q, i);
          expect(() => calc(q.source[0], values), `${q.prompt} at ${values.x}`).not.toThrow();
          expect(() => calc(q.answers[0], values), `${q.prompt} at ${values.x}`).not.toThrow();
        }
      }
  });
});
