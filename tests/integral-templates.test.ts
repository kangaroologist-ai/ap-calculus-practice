import { convertLatexToMarkup } from 'mathlive/ssr';
import { describe, expect, it } from 'vitest';
import { skillById, skillsOf } from '../src/catalog';
import { grade, parseAnswer, sampleValues } from '../src/grading';
import { integralTex } from '../src/integral-templates';
import { div, evaluator, fn, latex, mul, neg, pow } from '../src/math';
import { generateQuestion } from '../src/questions';
import { TEMPLATES, type Template } from '../src/templates';
import type { Expr, Question } from '../src/types';
import { PENDING_SKILLS } from './helpers/pending-skills';

const SEEDS = 50;
// Grading costs up to 0.1 s, so the suite grades fewer seeds than it builds.
// INTEGRAL_SEEDS=50 grades them all.
const GRADED = Number(process.env.INTEGRAL_SEEDS ?? 4);
const WRITTEN = skillsOf('integrals').filter((skill) => !PENDING_SKILLS.includes(skill.id));
const KEYS = WRITTEN.flatMap((skill) =>
  TEMPLATES[skill.id].map((template) => [template.key, skill.id, template] as const),
);
const questions = (id: string, template: Template, seeds = SEEDS): Question[] =>
  Array.from({ length: seeds }, (_, seed) =>
    generateQuestion(id, `integral:${template.key}:${seed}`, { key: template.key, ok: () => true }),
  );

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
      return Array.isArray(u) && u[0] === 'Abs' ? mul(div(1, 2), fn('Ln', pow(u[1], 2))) : e;
    case 'Exp':
      return div(1, fn('Exp', minus(u)));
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
  it.each(WRITTEN.map((skill) => skill.id))('%s has two Basic and two Mixed templates', (id) => {
    for (const role of ['basic', 'mix'])
      expect(TEMPLATES[id].filter((t) => t.role === role).length, role).toBeGreaterThanOrEqual(2);
    for (const { key, role } of TEMPLATES[id]) expect(key.startsWith(`${id}.${role}.`)).toBe(true);
  });

  it.each(KEYS)(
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

  it.each(KEYS)('%s: names only Integrals skills that it declares', (_key, id, template) => {
    const pooled: string[] = Object.values(template.pools ?? {}).flat();
    for (const q of questions(id, template)) {
      expect(q).toMatchObject({ answerKind: 'antiderivative', title: 'Integrate', labels: ['Antiderivative'] });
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

  it.each(KEYS)('%s: has three hint steps that render and end with the key', (_key, id, template) => {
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
      expect(last).toBe(`${q.prompt}=${latex(q.answers[0])}+C`);
      expect(q.steps.some((step) => step.math.includes('\\mathrm{d}\\left(')), 'd( ) form').toBe(true);
      // A rewrite step says that two integrands are equal.
      for (const { math } of q.steps.filter((step) => !step.math.includes('\\int'))) {
        const [from, to] = math.split('=').map((side) => parseAnswer(side, ['x']));
        for (const [lo, hi] of q.domain.intervals) {
          const x = new D((lo + hi) / 2 + 0.0123);
          expect(calc(from, { x }).minus(calc(to, { x })).abs().lt('1e-30'), math).toBe(true);
        }
      }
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
      if (id === 'int.sum') {
        const move = key.includes('.expand_') ? 'expand' : key.includes('.divide_') ? 'divide' : 'split';
        expect(rule).toBe(moves[move]);
        continue;
      }
      if (id === 'int.linear' || template.role === 'basic') {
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
      '\\frac{x^{\\frac{1}{2}}}{\\frac{1}{2}}=2x^{\\frac{1}{2}}',
    );
    for (const q of ofKey('int.linear.mix.reciprocal_power')) {
      expect(q.hintMath).toMatch(
        /^\\frac\{1\}\{\\left\((.+?)\\right\)\^\{(\d)\}\}=\\left\(\1\\right\)\^\{-\2\},\\quad /,
      );
      // The line stands just before the result.
      expect(q.steps.at(-2)!.math).toMatch(/^\\frac\{\\left\(.+\\right\)\^\{-\d\}\}\{-\d\}=/);
    }
  });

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
  });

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
    for (const [, id, template] of KEYS) {
      const prompts = new Map<string, string>();
      for (const q of questions(id, template, 400)) {
        const same = JSON.stringify(ordered(q.source[0]));
        expect(prompts.get(same) ?? q.prompt).toBe(q.prompt);
        prompts.set(same, q.prompt);
      }
    }
  }, 60_000);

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
    for (const [, id, template] of KEYS)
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
