import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { convertLatexToMarkup } from 'mathlive/ssr';
import { describe, expect, it } from 'vitest';
import { skillById, skillsOf } from '../src/catalog';
import { grade } from '../src/grading';
import { checkLimit, givenTex, keyTex, limitPrompt } from '../src/limit-templates';
import { generateQuestion } from '../src/questions';
import { putInTex } from '../src/template-tools';
import { TEMPLATES, type Built, type Template } from '../src/templates';
import type { Expr, Question } from '../src/types';

// LIMIT_SEEDS=50 runs every seed of the Spec.
const SEEDS = Number(process.env.LIMIT_SEEDS ?? 8);
const KEYS = skillsOf('limits').flatMap(({ id }) =>
  TEMPLATES[id].map((template) => [template.key, id, template] as const),
);
const questions = (id: string, template: Template, seeds = SEEDS): Question[] =>
  Array.from({ length: seeds }, (_, seed) =>
    generateQuestion(id, `limit:${template.key}:${seed}`, { key: template.key, ok: () => true }),
  );
const ofKey = (key: string, seeds = 200): Question[] => {
  const [, id, template] = KEYS.find(([name]) => name === key)!;
  return questions(id, template, seeds);
};
const MINUS: Expr = ['Negate', 'Infinity'];
const isInfinite = (e: Expr) => JSON.stringify(e).includes('Infinity');
const formulas = (q: Question) => [q.prompt, ...(q.given ? [q.given] : []), q.hintMath, ...q.steps.map(({ math }) => math)];
const texts = (q: Question) => [...q.hints, ...q.steps.map(({ text }) => text)];

describe('the frame of Limits questions', () => {
  const complete: Built = {
    answerKind: 'limit',
    source: [['Divide', 3, ['Add', 'x', -2]]],
    limit: { point: 2, side: 'left', form: 'one' },
    answers: [MINUS],
    intervals: [[1.5, 1.9]],
    hint: { text: 'Look', math: 'x-2\\to 0^{-}' },
    steps: [{ text: 'Solve', math: '-\\infty' }],
  };
  const generate = (change: Partial<Built> = {}, requires?: string[]): Question => {
    const original = TEMPLATES['lim.pole'];
    try {
      TEMPLATES['lim.pole'] = [
        { key: 'lim.pole.basic.test', role: 'basic', requires, build: () => ({ ...complete, ...change }) },
      ];
      return generateQuestion('lim.pole', 'frame', 0);
    } finally {
      TEMPLATES['lim.pole'] = original;
    }
  };

  it('builds a limit question', () => {
    const q = generate();
    expect(q).toMatchObject({
      answerKind: 'limit',
      title: 'Find the limit',
      labels: ['Limit'],
      prompt: '\\lim_{x\\to 2^{-}} \\frac{3}{x-2}',
      domainText: 'Give the exact value, ∞, −∞ or DNE.',
      limit: complete.limit,
      requiredSkills: [],
    });
    expect(q).not.toHaveProperty('given');
    // The same formula from the other side is another question.
    const other = generate({ limit: { point: 2, side: 'right', form: 'one' }, answers: ['Infinity'] });
    expect(other.signature).not.toBe(q.signature);
  });

  it('builds a question about the constant k', () => {
    const constant: Partial<Built> = {
      answerKind: 'constant',
      source: [['Add', ['Multiply', 'k', 'x'], 1], ['Add', ['Power', 'x', 2], 3]],
      limit: { point: 2, form: 'pieces', closed: 'right' },
      answers: [3],
    };
    expect(generate(constant)).toMatchObject({
      title: 'Find k',
      labels: ['k'],
      domainText: 'Give the exact value of k.',
      given: 'f(x)=\\begin{cases}kx+1 & x<2\\\\ x^{2}+3 & x\\ge 2\\end{cases}',
    });
    expect(() => generate({ ...constant, answers: [4] })).toThrow(/only k/);
  });

  it.each(['source', 'limit', 'answers', 'intervals', 'hint', 'steps'] as const)('refuses a template without %s', (field) => {
    expect(() => generate({ [field]: undefined })).toThrow(/needs a point/);
  });

  it('refuses a missing form, a wrong number of formulas and a skill of another strand', () => {
    expect(() => generate({ limit: { point: 2, side: 'left' } })).toThrow(/needs a point/);
    expect(() => generate({ limit: { point: 2, side: 'left', form: 'pieces' } })).toThrow(/needs a point/);
    expect(() => generate({}, ['int.power'])).toThrow(/another strand/);
  });

  it.each<[string, Expr[], NonNullable<Question['limit']>, Expr, RegExp | undefined]>([
    ['1/x at 0', [['Divide', 1, 'x']], { point: 0, form: 'one' }, 'DNE', undefined],
    ['1/x at 0 as ∞', [['Divide', 1, 'x']], { point: 0, form: 'one' }, 'Infinity', /numbers say DNE/],
    ['1/x² at 0', [['Divide', 1, ['Power', 'x', 2]]], { point: 0, form: 'one' }, 'Infinity', undefined],
    ['1/x² at 0 as −∞', [['Divide', 1, ['Power', 'x', 2]]], { point: 0, form: 'one' }, MINUS, /numbers say/],
    ['1/x² at 0 as DNE', [['Divide', 1, ['Power', 'x', 2]]], { point: 0, form: 'one' }, 'DNE', /numbers say/],
    ['ln x at 0 from the right', [['Ln', 'x']], { point: 0, side: 'right', form: 'one' }, MINUS, undefined],
    ['ln x at 0', [['Ln', 'x']], { point: 0, form: 'one' }, MINUS, /no value on the left/],
    ['√x at 0', [['Sqrt', 'x']], { point: 0, form: 'one' }, 0, /no value on the left/],
    ['sin(1/x) at 0', [['Sin', ['Divide', 1, 'x']]], { point: 0, form: 'one' }, 'DNE', undefined],
    ['x+1 at 2 as 4', [['Add', 'x', 1]], { point: 2, form: 'one' }, 4, /numbers say/],
    ['two pieces', ['x', ['Power', 'x', 2]], { point: 1, form: 'pieces' }, 1, undefined],
    ['two bounds', [['Add', ['Multiply', 4, 'x'], -4], ['Power', 'x', 2]], { point: 2, form: 'bounds' }, 4, undefined],
    ['1/x far out', [['Divide', 1, 'x']], { point: 'Infinity', form: 'one' }, 0, undefined],
    ['x³ at −∞', [['Power', 'x', 3]], { point: MINUS, form: 'one' }, MINUS, undefined],
    ['x³ at −∞ as ∞', [['Power', 'x', 3]], { point: MINUS, form: 'one' }, 'Infinity', /numbers say/],
    ['x⁶/eˣ at ∞', [['Divide', ['Power', 'x', 6], ['Exp', 'x']]], { point: 'Infinity', form: 'one' }, 0, undefined],
    ['x⁶/eˣ at ∞ as ∞', [['Divide', ['Power', 'x', 6], ['Exp', 'x']]], { point: 'Infinity', form: 'one' }, 'Infinity', /numbers say/],
    ['3ˣ/2ˣ at ∞', [['Divide', ['Power', 3, 'x'], ['Power', 2, 'x']]], { point: 'Infinity', form: 'one' }, 'Infinity', undefined],
    ['√x/ln x at ∞', [['Divide', ['Sqrt', 'x'], ['Ln', 'x']]], { point: 'Infinity', form: 'one' }, 'Infinity', undefined],
    ['sin x at ∞', [['Sin', 'x']], { point: 'Infinity', form: 'one' }, 'DNE', undefined],
    ['ln x at −∞', [['Ln', 'x']], { point: MINUS, form: 'one' }, 'Infinity', /no value far out/],
    ['a side at ∞', ['x'], { point: 'Infinity', side: 'left', form: 'one' }, 'Infinity', /no side/],
    ['bounds in the wrong order',[['Power', 'x', 2], ['Add', ['Multiply', 4, 'x'], -4]], { point: 1, form: 'bounds' }, 1, /bounds/],
  ])('checks the key with numbers: %s', (_name, source, limit, key, error) => {
    const run = () => checkLimit('test', false, source, limit, key);
    if (error) expect(run).toThrow(error);
    else expect(run).not.toThrow();
  });

  it('writes the point, the side and the formula above the question', () => {
    const half: Expr = ['Divide', 'Pi', 2];
    expect(limitPrompt([['Sin', 'x']], { point: half, side: 'left', form: 'one' })).toBe(
      '\\lim_{x\\to \\left(\\frac{\\pi}{2}\\right)^{-}} \\sin\\left(x\\right)',
    );
    expect(limitPrompt([['Add', 'h', 1]], { point: 0, form: 'one' }, 'h')).toBe('\\lim_{h\\to 0} \\left(h+1\\right)');
    expect(limitPrompt(['x', 2], { point: 2, form: 'pieces' })).toBe('\\lim_{x\\to 2}f(x)');
    expect(givenTex(['x'], { point: 2, form: 'one', value: 9 })).toBe(
      'f(x)=\\begin{cases}x & x\\ne 2\\\\ 9 & x=2\\end{cases}',
    );
    expect(givenTex(['x', 5], { point: 2, form: 'pieces', closed: 'left' })).toBe(
      'f(x)=\\begin{cases}x & x\\le 2\\\\ 5 & x>2\\end{cases}',
    );
    expect(givenTex(['x', 5], { point: 2, form: 'bounds' })).toBe('x\\le f(x)\\le 5,\\quad x\\text{ near }2');
  });

  it('puts a positive number in without parentheses, and a negative one with them', () => {
    const square: Expr = ['Power', 'x', 2];
    expect(putInTex(['Negate', square], 3, 'x', false)).toBe('-3^{2}');
    expect(putInTex(['Add', 7, ['Negate', square]], 0, 'x', false)).toBe('7-0^{2}');
    expect(putInTex(['Negate', square], -3, 'x', false)).toBe('-\\left(-3\\right)^{2}');
    // Integrals keep their form.
    expect(putInTex(['Negate', square], 3)).toBe('-\\left(3\\right)^{2}');
  });
});

describe('Limits templates', () => {
  it('has the keys of the question forms, levels 1 and 2', () => {
    expect(KEYS.filter(([, id]) => skillById(id).level <= 2).map(([key]) => key)).toEqual([
      ...['basic.poly', 'basic.quotient', 'basic.function', 'mix.zero_top', 'mix.exp_trig', 'mix.root_inside'].map((name) => `lim.sub.${name}`),
      ...['basic.one_side', 'basic.agree', 'basic.differ', 'mix.dot', 'mix.functions'].map((name) => `lim.piece.${name}`),
      ...['basic.one_side', 'basic.even', 'basic.odd', 'mix.top_sign', 'mix.trig', 'mix.exp_bottom'].map((name) => `lim.pole.${name}`),
      ...['basic.ln', 'basic.exp', 'mix.ln_square', 'mix.exp_both', 'mix.ln_factor'].map((name) => `lim.pole-fn.${name}`),
    ]);
  });

  it('has the keys of the question forms, levels 3 and 4', () => {
    const level = (id: string) => skillById(id).level;
    expect(KEYS.filter(([, id]) => level(id) === 3 || level(id) === 4).map(([key]) => key)).toEqual([
      ...['basic.difference', 'basic.trinomial', 'mix.cubic', 'mix.still_zero', 'mix.trig'].map((name) => `lim.factor.${name}`),
      ...['basic.at_a', 'basic.at_zero', 'mix.square', 'mix.upside_down'].map((name) => `lim.frac.${name}`),
      ...['basic.bottom', 'basic.top', 'mix.factor', 'mix.surd'].map((name) => `lim.conj.${name}`),
      ...['basic.one_side', 'basic.both', 'mix.factor', 'mix.vanishes', 'mix.with_ln'].map((name) => `lim.abs.${name}`),
      ...['basic.sin', 'basic.bottom', 'mix.two', 'mix.tan', 'mix.shifted', 'mix.one_minus_cos'].map((name) => `lim.sin.${name}`),
      ...['basic.product', 'basic.bounds', 'mix.sum', 'mix.bounds_trig', 'mix.free'].map((name) => `lim.squeeze.${name}`),
      ...['basic.pieces', 'basic.hole', 'mix.sin', 'mix.both', 'mix.root'].map((name) => `lim.cont.${name}`),
    ]);
  });

  it('has exactly the 83 keys of forms.md, with at least 2 Basic and 2 Mixed templates for each skill', () => {
    const forms = readFileSync('docs/reviews/2026-12-24-limits-strand/forms.md', 'utf8');
    const planned = [...forms.matchAll(/^\| `(lim\.[^`]+)` \|/gm)].map(([, key]) => key);
    expect(planned).toHaveLength(83);
    expect(KEYS.map(([key]) => key)).toEqual(planned);
    for (const { id } of skillsOf('limits'))
      for (const role of ['basic', 'mix'] as const) {
        const list = TEMPLATES[id].filter((template) => template.role === role);
        expect(list.length, `${id} ${role}`).toBeGreaterThanOrEqual(2);
        expect(list.every(({ key }) => key.startsWith(`${id}.${role}.`))).toBe(true);
      }
  });

  it.each(KEYS)('%s: the key is correct, and the other kinds of answer are wrong', (_key, id, template) => {
    for (const q of questions(id, template)) {
      const [key] = q.answers;
      const right = isInfinite(key) || key === 'DNE' ? [keyTex(key), key === 'DNE' ? 'DNE' : keyTex(key).replace('\\infty', '∞')] : [keyTex(key)];
      const all = ['\\infty', '-\\infty', 'DNE'];
      for (const answer of right) expect(grade(q, [answer]), `${q.prompt} = ${answer}`).toMatchObject({ status: 'correct' });
      // k is a number, so a word is not graded there.
      const wrong = q.answerKind === 'constant' ? 'invalid' : 'incorrect';
      for (const answer of all.filter((word) => !right.includes(word)))
        expect(grade(q, [answer]), `${q.prompt} = ${answer}`).toMatchObject({ status: wrong });
      if (q.answerKind === 'constant')
        expect(grade(q, [`${keyTex(key)}+1`]), `${q.given}, k + 1`).toMatchObject({ status: 'incorrect' });
    }
  });

  it.each(KEYS)('%s: carries the point, the form and only Limits skills', (_key, id, template) => {
    const constant = id === 'lim.cont';
    for (const q of questions(id, template)) {
      expect(q).toMatchObject(
        constant
          ? { answerKind: 'constant', title: 'Find k', labels: ['k'], domainText: 'Give the exact value of k.' }
          : {
              answerKind: 'limit',
              title: 'Find the limit',
              labels: ['Limit'],
              domainText: 'Give the exact value, ∞, −∞ or DNE.',
            },
      );
      expect(q.source).toHaveLength(q.limit!.form === 'one' ? 1 : 2);
      expect(q.prompt).toBe(
        constant ? `f\\text{ is continuous at }x=${keyTex(q.limit!.point)}` : limitPrompt(q.source, q.limit!, q.domain.variable),
      );
      expect(!!q.given).toBe(constant || q.prompt.endsWith('f(x)'));
      // A constant question says which formula holds at the point.
      if (constant) expect(q.limit!.closed ?? q.limit!.value).toBeDefined();
      expect(q.requiredSkills).toEqual(template.requires ?? []);
      expect(q.requiredSkills!.every((skill) => skill.startsWith('lim.'))).toBe(true);
    }
  });

  it.each(KEYS)('%s: has three hint steps that render and end with the answer', (_key, id, template) => {
    for (const q of questions(id, template)) {
      const label = `${q.given ?? ''} ${q.prompt}`;
      const key = keyTex(q.answers[0]);
      expect(q.hints).toHaveLength(2);
      for (const text of texts(q)) {
        expect(text, label).toMatch(/[.?]$/);
        expect(text).not.toMatch(/undefined|NaN|\\|--|−−/i);
        // Only level 6 names derivatives, and only lim.lhop names the rule.
        if (id !== 'lim.lhop') expect(text).not.toMatch(/L['’]H|H[oô]pital/i);
        if (skillById(id).level < 6) expect(text).not.toMatch(/derivative|differentiate|′/i);
      }
      for (const tex of formulas(q)) {
        expect(convertLatexToMarkup(tex), tex).not.toContain('ML__error');
        expect(tex).not.toMatch(/undefined|NaN|Infinity|--|\+-|\}\{0\}/);
        // After lim a minus sign stands in parentheses; a positive number has none.
        expect(tex).not.toMatch(/\\lim_\{(?:[^{}]|\{[^{}]*\})*\}\s*-/);
        expect(tex).not.toMatch(/\\left\(\d+\\right\)\^/);
        const sides = tex.split('=');
        for (let i = 1; i < sides.length; i++) expect(sides[i], tex).not.toBe(sides[i - 1]);
      }
      // Step 2 says where the parts go, never where the whole formula goes.
      expect(q.hints[1]).not.toMatch(/limit is|does not exist|DNE/);
      expect(q.hintMath).not.toContain('\\lim');
      expect(q.hintMath.endsWith(`=${key}`), q.hintMath).toBe(false);
      if (q.source.length === 1) expect(q.hintMath).not.toContain(`${q.prompt.replace(/^\\lim_\{.*?\}\}? /, '')}\\to `);
      const last = q.steps.at(-1)!.math;
      if (q.answers[0] !== 'DNE') {
        expect(last.endsWith(`=${key}`), `${label}: ${last}`).toBe(true);
        continue;
      }
      expect(last).toBe(`${q.prompt}\\text{ does not exist}`);
      if (q.templateKey === 'lim.squeeze.mix.free') continue;
      const both = q.steps.at(-2)!.math.split(',\\quad ');
      expect(both).toHaveLength(2);
      const [left, right] = both.map((side) => side.split('=').at(-1));
      expect(both[0]).toContain('^{-}}');
      expect(both[1]).toContain('^{+}}');
      expect(left, label).not.toBe(right);
    }
  });

  const INFINITE = [
    'lim.pole.basic.one_side', 'lim.pole.basic.even', 'lim.pole.mix.top_sign', 'lim.pole.mix.trig',
    'lim.pole.mix.exp_bottom', 'lim.pole-fn.basic.ln', 'lim.pole-fn.mix.ln_square', 'lim.pole-fn.mix.ln_factor',
    'lim.factor.mix.still_zero', 'lim.inf.basic.top',
  ];
  const share = (list: Question[], is: (q: Question) => boolean) => list.filter(is).length / list.length;
  const aboutHalf = (value: number, label: string) => {
    expect(value, label).toBeGreaterThan(0.35);
    expect(value, label).toBeLessThan(0.65);
  };
  it.each(INFINITE)('%s: both signs come up equally often', (key) => {
    const list = ofKey(key, 300);
    expect(list.every((q) => isInfinite(q.answers[0]))).toBe(true);
    aboutHalf(share(list, (q) => q.answers[0] === 'Infinity'), key);
  });
  it.each(KEYS)('%s: takes the left side in about half of the one-sided questions', (key, id, template) => {
    const list = questions(id, template, 300).filter((q) => q.limit!.side);
    if (list.length) aboutHalf(share(list, (q) => q.limit!.side === 'left'), key);
  });
  it('gives e to a pole the limits 0 and ∞ equally often', () => {
    aboutHalf(share(ofKey('lim.pole-fn.basic.exp', 300), (q) => q.answers[0] === 0), 'exp');
  });

  it.each(KEYS)('%s: no two questions differ only by the order of terms or factors', (key, id, template) => {
    const ordered = (e: Expr): Expr => {
      if (!Array.isArray(e)) return e;
      const args = (e.slice(1) as Expr[]).map(ordered);
      if (e[0] === 'Add' || e[0] === 'Multiply')
        args.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
      return [e[0], ...args];
    };
    const shown = new Map<string, string>();
    for (const q of questions(id, template, 200)) {
      const same = JSON.stringify([q.source.map(ordered), q.limit]);
      const prompt = `${q.given ?? ''} ${q.prompt}`;
      expect(shown.get(same) ?? prompt).toBe(prompt);
      shown.set(same, prompt);
    }
    expect(shown.size, key).toBeGreaterThanOrEqual(15);
  });

  it('gives the sign of the bottom in hint step 2, as the Spec writes it', () => {
    const list = ofKey('lim.pole.basic.one_side', 400);
    for (const q of list) {
      expect(q.hints[1]).toMatch(/^Substituting gives −?\d over 0, and .+ is (positive|negative) on the (left|right) of −?\d\.$/);
      expect(q.hintMath).toMatch(/^x\\to -?\d\^\{[+-]\}:\\quad [^,]+\\to 0\^\{[+-]\}$/);
    }
  });

  it.each(['lim.pole.basic.even', 'lim.pole.mix.exp_bottom'])('leaves a number on top out of the formula of hint step 2: %s', (key) => {
    for (const q of ofKey(key, 100)) {
      expect(q.hints[1]).toMatch(/^Substituting gives −?\d over 0/);
      expect(q.hintMath).toMatch(/^x\\to -?\d(\^\{[+-]\})?:\\quad [^,]+\\to 0\^\{[+-]\}$/);
    }
  });

  it('shows the top in hint step 2 for tan and cot, and leaves it out for sec and csc', () => {
    const seen = new Set<string>();
    for (const q of ofKey('lim.pole.mix.trig', 100)) {
      const name = /\\(tan|cot|sec|csc)/.exec(q.prompt)![1];
      seen.add(name);
      expect(q.hints[1]).toMatch(/Substituting gives −?\d over 0/);
      const parts = q.hintMath.split(':\\quad ')[1].split(',\\quad ');
      expect(parts, q.hintMath).toHaveLength(name === 'tan' || name === 'cot' ? 2 : 1);
      expect(parts.at(-1)).toMatch(/^\\(sin|cos).*\\to 0\^\{[+-]\}$/);
    }
    expect(seen.size).toBe(4);
  });

  // The other forms of level 5 are about one end only.
  it.each([
    'lim.inf.basic.equal', 'lim.inf.basic.bottom', 'lim.inf.basic.top', 'lim.inf.mix.product', 'lim.inf.mix.inside',
    'lim.inf.mix.bounded', 'lim.inf-root.mix.two_roots', 'lim.inf-root.mix.bottom', 'lim.inf-exp.basic.one',
  ])('%s: x goes to ∞ and to −∞ equally often', (key) => {
    const list = ofKey(key, 300);
    expect(list.every((q) => isInfinite(q.limit!.point))).toBe(true);
    aboutHalf(share(list, (q) => q.limit!.point === 'Infinity'), key);
  });
  it.each(['lim.inf-exp.basic.one', 'lim.inf-exp.basic.power_exp', 'lim.inf-exp.basic.ln_power'])('%s: the keys are 0 and ∞, equally often', (key) => {
    const list = ofKey(key, 300);
    expect(list.every((q) => q.answers[0] === 0 || q.answers[0] === 'Infinity')).toBe(true);
    aboutHalf(share(list, (q) => q.answers[0] === 0), key);
  });
  it('takes the end that the form names', () => {
    const ends: Record<string, Expr> = {
      'lim.inf-root.basic.plus': 'Infinity',
      'lim.inf-root.basic.minus': MINUS,
      'lim.inf-exp.mix.exp_quotient': 'Infinity',
      'lim.inf-exp.mix.minus': MINUS,
      'lim.inf-exp.mix.two_bases': 'Infinity',
      'lim.lhop.mix.infinity': 'Infinity',
    };
    for (const [key, point] of Object.entries(ends))
      for (const q of ofKey(key, 50)) expect(q.limit!.point, key).toEqual(point);
  });

  it('says in hint step 2 where the exponent goes', () => {
    for (const q of ofKey('lim.inf-exp.basic.one', 100)) {
      const end = q.limit!.point === 'Infinity' ? '∞' : '−∞';
      const goal = q.answers[0] === 0 ? '−∞' : '∞';
      expect(q.hints[1]).toMatch(/^Look at the exponent first\. When x goes to −?∞, −?\dx goes to −?∞\.$/);
      expect(q.hints[1]).toContain(`When x goes to ${end}, `);
      expect(q.hints[1].endsWith(`x goes to ${goal}.`), q.prompt).toBe(true);
    }
  });
  it.each(['lim.inf-exp.basic.power_exp', 'lim.inf-exp.basic.ln_power'])('%s: hint step 2 asks which part grows faster, and the solution says it', (key) => {
    for (const q of ofKey(key, 100)) {
      const faster = q.answers[0] === 0 ? 'bottom' : 'top';
      expect(q.hints[1], q.prompt).toBe('The top and the bottom both go to ∞. Which part grows faster?');
      expect(q.hintMath.match(/\\to \\infty/g), q.hintMath).toHaveLength(3);
      expect(q.steps[0].text).toContain('From slowest to fastest: ln x, then powers of x, then exponentials.');
      expect(q.steps[1].text).toContain(`The ${faster} grows faster`);
      // x⁻¹ does not grow faster than ln x.
      if (key.endsWith('ln_power')) expect(q.steps[1].text).toContain('ny positive power of x grows faster than ln x.');
    }
  });
  it('says in hint step 2 only that the exponentials go to 0', () => {
    for (const q of ofKey('lim.inf-exp.mix.minus', 100))
      expect(q.hints[1], q.prompt).toMatch(/^When x goes to −∞, [^.]+ (go|goes) to 0\.$/);
  });
  it('takes √x and the powers up to 4 against ln x', () => {
    const shown = ofKey('lim.inf-exp.basic.ln_power').map((q) => q.prompt);
    for (const part of ['\\sqrt{x}', 'x^{2}', 'x^{3}', 'x^{4}'])
      expect(shown.some((prompt) => prompt.includes(part)), part).toBe(true);
    expect(shown.some((prompt) => /x\^\{[56]\}/.test(prompt))).toBe(false);
  });
  it.each(KEYS.filter(([key, id]) => skillById(id).level === 5 || key === 'lim.lhop.mix.infinity'))('%s: substitutes nothing at ±∞', (key, id, template) => {
    for (const q of questions(id, template))
      // Hint step 1 of lim.lhop is the rule of the skill, for both forms.
      for (const text of texts(q).slice(key.startsWith('lim.lhop') ? 1 : 0)) expect(text).not.toMatch(/substitut|∞ over/i);
  });

  it('names the sign of an odd power at −∞', () => {
    for (const q of ofKey('lim.inf.basic.top', 100)) {
      if (q.limit!.point === 'Infinity') continue;
      expect(q.steps.at(-1)!.text).toMatch(/^(x goes to −∞|x[³⁵] is an odd power, so it goes to −∞ when x goes to −∞|x[²⁴] is an even power, so it goes to ∞ when x goes to −∞)\. /);
    }
  });

  it.each(['basic.plus', 'basic.minus', 'mix.bottom', 'mix.two_roots'])('lim.inf-root.%s: writes the root of the power of x with bars', (name) => {
    for (const q of ofKey(`lim.inf-root.${name}`, 50)) {
      const line = q.limit!.point === 'Infinity'
        ? 'x>0:\\quad \\sqrt{x^{2}}=\\left|x\\right|=x'
        : 'x<0:\\quad \\sqrt{x^{2}}=\\left|x\\right|=-x';
      const maths = q.steps.map(({ math }) => math);
      // Under a root with x⁴, x² comes out, which is never negative.
      const fourth = '\\sqrt{x^{4}}=\\left|x^{2}\\right|=x^{2}';
      expect(maths, q.prompt).toContain(name === 'mix.two_roots' && q.prompt.includes('x^{4}') ? fourth : line);
    }
  });

  it.each(['basic.minus', 'mix.bottom'])('lim.inf-root.%s: writes the root with x in front before the division', (name) => {
    for (const q of ofKey(`lim.inf-root.${name}`, 50)) {
      const sign = q.limit!.point === 'Infinity' ? '' : '-';
      const at = q.steps.findIndex(({ math }) => /^\\sqrt\{.+\}=-?x\\cdot \\sqrt\{/.test(math));
      const division = q.steps.findIndex(({ text }) => text === 'Now divide the top and the bottom by x.');
      expect(at, q.prompt).toBe(division - 1);
      const [root, out] = q.steps[at].math.split('=');
      expect(q.prompt).toContain(root);
      expect(out.startsWith(`${sign}x\\cdot \\sqrt{`), q.steps[at].math).toBe(true);
    }
  });

  it.each(['basic.power', 'basic.at_a', 'mix.tan', 'mix.constant'])('lim.diff.%s: explains the plus sign when f(a) is negative', (name) => {
    const list = ofKey(`lim.diff.${name}`);
    const negative = list.filter((q) => {
      const check = q.steps.find(({ text }) => text.startsWith('Check the top: '))!;
      const isNegative = check.math.split('=').at(-1)!.startsWith('-');
      expect(/ f\([^)]+\) is negative, so subtracting it gives a plus sign\.$/.test(check.text), check.math).toBe(isNegative);
      return isNegative;
    });
    expect(negative.length).toBeGreaterThan(0);
    expect(negative.length).toBeLessThan(list.length);
  });

  it.each(['basic.bounds', 'mix.bounds_trig'])('lim.squeeze.%s: says where the bounds hold', (name) => {
    for (const q of ofKey(`lim.squeeze.${name}`, 50))
      expect(q.given!.endsWith(`,\\quad x\\text{ near }${keyTex(q.limit!.point)}`), q.given).toBe(true);
  });

  it.each(KEYS.filter(([, id]) => id === 'lim.diff'))('%s: names f and a, and uses f′(a)', (_key, id, template) => {
    for (const q of questions(id, template, 50)) {
      expect(q.hints[1]).toMatch(/^Substituting gives 0 over 0\. .*f′\(.+\) for f\(x\) = .+\.$/);
      expect(q.hintMath).toMatch(/^a=.+,\\quad f\(x\)=/);
      const maths = q.steps.map(({ math }) => math);
      expect(maths.some((math) => math.startsWith("f'(x)=")), q.prompt).toBe(true);
      expect(maths.at(-1), q.prompt).toContain("f'");
      expect(q.domain.variable).toBe(q.templateKey === 'lim.diff.basic.at_a' ? 'x' : 'h');
      if (q.templateKey === 'lim.diff.mix.constant') {
        // The whole limit is not f′(a) here, so hint step 1 names the factor too.
        expect(q.hints[0]).toBe('Take the constant factor out first. The rest is a difference quotient, and its limit is f′(a).');
        expect(q.steps[0].text).toMatch(/^Take the constant factor .+ out first\.$/);
      } else expect(q.hints[0]).toBe(skillById(id).rule);
    }
  });

  // A quotient of polynomials has quick algebra.
  const holdsFunction = (e: Expr): boolean =>
    Array.isArray(e) && (['Exp', 'Ln', 'Sin', 'Cos'].includes(e[0]) || (e.slice(1) as Expr[]).some(holdsFunction));
  it.each(KEYS.filter(([, id]) => id === 'lim.lhop'))('%s: checks the form before each use of the rule', (key, id, template) => {
    const far = key === 'lim.lhop.mix.infinity';
    const form = far ? 'The top and the bottom both go to ∞' : 'Substituting gives 0 over 0';
    const uses = key.includes('.basic.') ? 1 : 2;
    for (const q of questions(id, template, 50)) {
      expect(holdsFunction(q.source[0]), q.prompt).toBe(true);
      expect(q.hints[1].startsWith(`${form}. `), q.hints[1]).toBe(true);
      const steps = q.steps.map(({ text }) => text);
      expect(steps[0]).toMatch(/^(This is 0 over 0|The top and the bottom both go to ∞), so L'Hôpital's rule applies\.$/);
      expect(steps[1]).toBe('Differentiate the top and the bottom separately.');
      const again = steps.indexOf(`${form} again. So use the rule a second time.`);
      expect(again > 1, q.prompt).toBe(uses === 2);
      if (uses === 2) expect(steps[again + 1]).toBe('Differentiate the top and the bottom again.');
      expect(steps.at(-1)).toMatch(far ? /^Now the top .+ so the quotient goes to (0|∞)\.$/ : /^Substitute again\./);
    }
  });

  // These forms have one key, or only ∞, −∞ and 0.
  const FEW_KEYS = [
    'lim.factor.mix.still_zero', 'lim.abs.basic.both', 'lim.abs.mix.vanishes', 'lim.abs.mix.with_ln',
    'lim.sin.mix.one_minus_cos', 'lim.squeeze.basic.product', 'lim.squeeze.mix.free',
    'lim.inf.basic.bottom', 'lim.inf.basic.top', 'lim.inf-exp.basic.one', 'lim.inf-exp.basic.power_exp',
    'lim.inf-exp.basic.ln_power', 'lim.inf-exp.mix.two_bases', 'lim.lhop.mix.infinity',
  ];
  const LATER = KEYS.filter(([, id]) => [3, 4].includes(skillById(id).level));
  it.each(KEYS.filter(([key, id]) => skillById(id).level > 2 && !FEW_KEYS.includes(key)))('%s: has at least 8 different keys in 50 questions', (_key, id, template) => {
    const keys = new Set(questions(id, template, 50).map((q) => keyTex(q.answers[0])));
    expect(keys.size, [...keys].join(' ')).toBeGreaterThanOrEqual(8);
  });
  it.each(['lim.abs.basic.both', 'lim.abs.mix.with_ln', 'lim.squeeze.mix.free'])('%s: the limit never exists', (key) => {
    expect(ofKey(key, 50).every((q) => q.answers[0] === 'DNE')).toBe(true);
  });
  it.each(['lim.abs.mix.vanishes', 'lim.sin.mix.one_minus_cos', 'lim.squeeze.basic.product', 'lim.inf.basic.bottom'])('%s: the limit is 0', (key) => {
    expect(ofKey(key, 50).every((q) => q.answers[0] === 0)).toBe(true);
  });

  it.each(LATER.filter(([, id]) => id !== 'lim.squeeze' && id !== 'lim.cont'))('%s: hint step 2 starts with 0 over 0', (_key, id, template) => {
    for (const q of questions(id, template)) {
      expect(q.hints[1]).toMatch(/^Substituting gives 0 over 0( in the fraction)?\. ./);
      if (id !== 'lim.abs') expect(q.hintMath.match(/\\to 0(?![\d:^])/g), q.hintMath).toHaveLength(2);
    }
  });

  it('gives the side of a pole that is left after the cancelling, unless its power is even', () => {
    for (const q of ofKey('lim.factor.mix.still_zero')) {
      const once = q.prompt.endsWith('^{2}}');
      expect(!!q.limit!.side, q.prompt).toBe(once);
    }
  });

  it('shows two sequences of points with different values when nothing holds the sine down', () => {
    for (const q of ofKey('lim.squeeze.mix.free', 50)) {
      const [high, low] = q.steps.slice(1, 3).map(({ math }) => math);
      for (const math of [high, low]) expect(math).toMatch(/^x=.*2\\pi n\}:\\quad /);
      expect(high.split('=').at(-1)).toBe(low.split('=').at(-1)!.replace('-', ''));
      // The points of the solution have these values.
      const [, start, m, under] = /^x=(-?\d+\+)?\\frac\{(\d)\}\{(.*?)\+?2\\pi n\}/.exec(high)!;
      const angles: Record<string, number> = { '': 0, '\\pi/2': Math.PI / 2 };
      const x = parseInt(start ?? '0', 10) + Number(m) / (angles[under] + 6 * Math.PI);
      const inside = Number(m) / (x - Number(q.limit!.point));
      const wave = q.prompt.includes('\\sin') ? Math.sin(inside) : Math.cos(inside);
      expect(wave, q.prompt).toBeCloseTo(1, 6);
    }
  });

  it.each(['lim.squeeze.basic.bounds', 'lim.squeeze.mix.bounds_trig'])('%s: hint step 2 says what each bound gives', (key) => {
    for (const q of ofKey(key, 50)) {
      const value = keyTex(q.answers[0]);
      expect(q.hints[1]).toContain(`gives ${value.replace('-', '−')} in each bound.`);
      expect(q.hintMath.split(':\\quad ')[1].split(',\\quad '), q.hintMath).toEqual(
        q.source.map((bound) => `${keyTex(bound)}\\to ${value}`),
      );
    }
  });

  it.each(KEYS.filter(([, id]) => id === 'lim.cont'))('%s: writes left limit = right limit = f(a) before k is found', (_key, id, template) => {
    for (const q of questions(id, template, 50)) {
      const a = keyTex(q.limit!.point);
      const line = `\\lim_{x\\to ${a}^{-}}f(x)=\\lim_{x\\to ${a}^{+}}f(x)=f(${a})`;
      const at = q.steps.findIndex(({ math }) => math === line);
      expect(at, q.given).toBeGreaterThan(0);
      expect(at).toBeLessThan(q.steps.length - 1);
    }
  });

  it('writes a dot after k only before a number', () => {
    const shown: Record<string, string> = {
      'lim.cont.basic.pieces': 'kx',
      'lim.cont.mix.both': 'kx',
      'lim.cont.mix.root': 'k\\sqrt{',
    };
    for (const [key, product] of Object.entries(shown))
      for (const q of ofKey(key, 50)) {
        expect(q.given).toContain(product);
        expect(q.hintMath).toContain(product);
        for (const tex of formulas(q)) expect(tex).not.toMatch(/k\\cdot (?!\d|\\left\(-\d)/);
        // The number in the place of x keeps its dot.
        if (product === 'kx')
          expect(q.steps.slice(0, 2).some(({ math }) => /k\\cdot (\d|\\left\(-\d)/.test(math)), q.given).toBe(true);
      }
  });

  it('asks for exactly one k, also where k is squared', () => {
    for (const q of ofKey('lim.cont.mix.both', 50)) {
      const k = q.answers[0] as number;
      expect(q.steps.at(-2)!.math.endsWith('^{2}=0'), q.steps.at(-2)!.math).toBe(true);
      expect(grade(q, [String(-k)])).toMatchObject({ status: 'incorrect' });
    }
  });
});

// A helper that Integrals and Limits share must not change an Integrals question.
// The hash was taken over three seeds of each template (id, prompt, answers).
describe('Integrals questions stay as they were', () => {
  const FROZEN = '929e4e548ec0ea53ef92ac3028189009eac4d64ec283fd1e89ee76f8f259e42d';
  it('gives the frozen sample', () => {
    const sample = skillsOf('integrals').flatMap(({ id }) =>
      TEMPLATES[id].flatMap(({ key }) =>
        [0, 1, 2].map((seed) => {
          const q = generateQuestion(id, `frozen:${key}:${seed}`, { key, ok: () => true });
          return [q.id, q.prompt, q.answers];
        }),
      ),
    );
    expect(createHash('sha256').update(JSON.stringify(sample)).digest('hex')).toBe(FROZEN);
  });
});
