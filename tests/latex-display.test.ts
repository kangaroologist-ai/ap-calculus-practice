import { describe, expect, it } from 'vitest';
import {
  ABSTRACT_CHOICES,
  grade,
  instantiate,
  parseAnswer,
  sampleValues,
} from '../src/grading';
import { add, div, evaluator, fn, latex, mul, neg, pow } from '../src/math';
import { generateQuestion } from '../src/questions';
import { TEMPLATES } from '../src/templates';
import type { Expr, Question } from '../src/types';

const SEEDS = 20;
const SAMPLES = 3;

function questions(): Question[] {
  return Object.entries(TEMPLATES).flatMap(([skill, templates]) =>
    templates.flatMap((template) =>
      Array.from({ length: SEEDS }, (_, seedIndex) =>
        generateQuestion(skill, `latex-display:${template.key}:${seedIndex}`, {
          key: template.key,
          ok: () => true,
        }),
      ),
    ),
  );
}

describe('natural display of products and negative terms', () => {
  it('drops the multiplication dot before a letter, power or command', () => {
    expect(latex(mul(15, pow('x', 8)))).toBe('15x^{8}');
    expect(latex(mul(3, fn('Sin', 'x')))).toBe('3\\sin\\left(x\\right)');
    expect(latex(mul(2, fn('Exp', 'x')))).toBe('2e^{x}');
    expect(latex(mul(4, fn('Sqrt', 'x')))).toBe('4\\sqrt{x}');
    expect(latex(mul(2, add('x', 1)))).toBe('2\\left(x+1\\right)');
  });

  it('keeps the multiplication dot where removing it would change the expression', () => {
    expect(latex(mul(2, pow(5, 'x')))).toBe('2\\cdot 5^{x}');
    expect(latex(mul(2, div(1, 'x')))).toBe('2\\cdot \\frac{1}{x}');
    expect(latex(mul('x', fn('Exp', 'x')))).toBe('x\\cdot e^{x}');
  });

  it('writes a negative leading coefficient as a leading minus sign', () => {
    expect(latex(mul(-4, fn('Ln', 'x')))).toBe('-4\\ln\\left(x\\right)');
    expect(latex(mul(-4, 'x'))).toBe('-4x');
    expect(latex(mul(-1, 'x'))).toBe('-x');
    expect(latex(mul(-2, pow(5, 'x')))).toBe('-2\\cdot 5^{x}');
  });

  it('uses the leading minus sign inside sums and fractions', () => {
    expect(latex(add(mul(3, 'x'), mul(-4, fn('Ln', 'x'))))).toBe(
      '3x-4\\ln\\left(x\\right)',
    );
    expect(latex(div(mul(-4, fn('Ln', 'x')), fn('Ln', 2)))).toBe(
      '\\frac{-4\\ln\\left(x\\right)}{\\ln\\left(2\\right)}',
    );
  });

  it('keeps parentheses around a negative factor that is not first', () => {
    expect(latex(mul('x', -4))).toBe('x\\cdot \\left(-4\\right)');
  });

  it('writes a negated term as a subtraction without parentheses', () => {
    expect(latex(add(fn('Ln', 'x'), neg(mul(15, fn('Exp', 'x')))))).toBe(
      '\\ln\\left(x\\right)-15e^{x}',
    );
    expect(
      latex(add(mul(2, pow('y', 2)), neg(mul(5, pow('x', 2))), -60)),
    ).toBe('2y^{2}-5x^{2}-60');
  });

  it('keeps parentheses around a negated sum, a negated negation or a negative number', () => {
    expect(latex(neg(add('x', 1)))).toBe('-\\left(x+1\\right)');
    expect(latex(neg(neg('x')))).toBe('-\\left(-x\\right)');
    expect(latex(['Negate', -3] as Expr)).toBe('-\\left(-3\\right)');
  });

  it('writes absolute values, π and differences', () => {
    expect(latex(fn('Abs', 'x'))).toBe('\\left|x\\right|');
    expect(latex(div('Pi', 4))).toBe('\\frac{\\pi}{4}');
    expect(latex(mul(2, 'Pi'))).toBe('2\\pi');
    expect(latex(['Subtract', 'x', 1])).toBe('x-1');
    expect(latex(['Subtract', 'x', ['Subtract', 'x', 1]])).toBe(
      'x-\\left(x-1\\right)',
    );
    expect(latex(['Subtract', 'x', mul(-4, 'x')])).toBe(
      'x-\\left(-4x\\right)',
    );
    expect(latex(mul(2, ['Subtract', 'x', 1]))).toBe('2\\left(x-1\\right)');
    expect(latex(neg(['Subtract', 'x', 1]))).toBe('-\\left(x-1\\right)');
  });

  it('writes the logarithm of an absolute value without extra parentheses', () => {
    const e = fn('Ln', fn('Abs', 'x'));
    expect(latex(e)).toBe('\\ln\\left|x\\right|');
    expect(parseAnswer(latex(e), ['x'])).toEqual(e);
    expect(latex(mul(4, fn('Ln', fn('Abs', add(mul(5, 'x'), 1)))))).toBe(
      '4\\ln\\left|5x+1\\right|',
    );
    expect(latex(fn('Ln', add(fn('Abs', 'x'), 1)))).toBe(
      '\\ln\\left(\\left|x\\right|+1\\right)',
    );
  });

  it('reads absolute values, π and differences back as the same value', () => {
    const { calc } = evaluator(50);
    const expressions: Expr[] = [
      fn('Abs', 'x'),
      mul(2, fn('Abs', 'x')),
      fn('Ln', fn('Abs', add('x', -1))),
      mul(div(1, 3), fn('Ln', fn('Abs', div(add('x', -1), add('x', 2))))),
      div('Pi', 4),
      ['Log', fn('Abs', 'x'), 'Pi'],
      mul(2, 'Pi', 'x'),
      pow('Pi', 2),
      ['Subtract', 'x', ['Subtract', 3, 'x']],
    ];
    for (const e of expressions) {
      const parsed = parseAnswer(latex(e), ['x']);
      for (const x of [-1.3, 0.4, 2.7]) {
        const values = { x: new (evaluator(50).D)(x) };
        expect(
          calc(e, values).minus(calc(parsed, values)).abs().lt('1e-40'),
          latex(e),
        ).toBe(true);
      }
    }
  });

  it('writes abstract function applications without a gap', () => {
    expect(latex(['Fn', 'f', 0, ['Multiply', 5, 'x']] as Expr)).toBe('f(5x)');
    expect(latex(['Fn', 'f', 1, ['Power', 'x', 2]] as Expr)).toBe("f'(x^{2})");
    expect(latex(['Fn', 'g', 0, ['Fn', 'f', 0, 'x']] as Expr)).toBe('g(f(x))');
  });
});

describe('generated LaTeX round-trips through the grader parser', () => {
  it('parses every source and answer to an equivalent expression', () => {
    const { calc, D } = evaluator(50);
    let compared = 0;
    for (const q of questions()) {
      const variables = q.domain.curve
        ? ['x', 'y']
        : q.answerKind === 'constant'
          ? [q.domain.variable, 'k']
          : [q.domain.variable];
      const functions = q.domain.functions ?? [];
      const instantiateIfAbstract = (expr: Expr) =>
        functions.length ? instantiate(expr, ABSTRACT_CHOICES[0]) : expr;
      // "Diverges", DNE and ±∞ are not expressions; tests/integral-templates.test.ts and
      // tests/limit-templates.test.ts grade them.
      const isWord = (answer: Expr) => /Diverges|DNE|Infinity/.test(JSON.stringify(answer));
      for (const expr of [...q.source, ...q.answers.filter((answer) => !isWord(answer))]) {
        const tex = latex(expr);
        let parsed: Expr;
        try {
          parsed = parseAnswer(tex, variables, functions);
        } catch (error) {
          throw new Error(
            `${q.id} (${q.templateKey}) failed to parse ${tex}: ${(error as Error).message}`,
          );
        }
        for (let i = 0; i < SAMPLES; i++) {
          const point = sampleValues(q, i);
          let expected, actual;
          try {
            expected = calc(instantiateIfAbstract(expr), point);
            actual = calc(instantiateIfAbstract(parsed), point);
          } catch {
            continue;
          }
          const diff = expected.minus(actual).abs();
          const scale = D.max(expected.abs(), actual.abs(), new D(1));
          expect(
            diff.lte(scale.times('1e-9')),
            `${q.id} (${q.templateKey}) at sample ${i}: ${tex} gave ${actual} instead of ${expected}`,
          ).toBe(true);
          compared += 1;
        }
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 120_000);
});

describe('grading stays unchanged for canonical LaTeX', () => {
  // Four parts, so that each stays far below its time limit and they can run at the same time.
  it.each([0, 1, 2, 3])('grades the serialized answer of every generated question as correct, part %i', (part) => {
    const failures: string[] = [];
    // tests/integral-templates.test.ts grades the keys of the Integrals templates.
    const all = questions().filter((question) => !question.answerKind);
    expect(all.length).toBeGreaterThan(2000);
    for (const q of all.filter((_, i) => i % 4 === part)) {
      const verdict = grade(
        q,
        q.answers.map((answer) => latex(answer)),
      );
      if (verdict.status !== 'correct')
        failures.push(`${q.id} (${q.templateKey}): ${JSON.stringify(verdict)}`);
    }
    expect(failures).toEqual([]);
  }, 120_000);
});
