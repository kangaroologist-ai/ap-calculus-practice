import { describe, expect, it } from 'vitest';
import { grade, missingBrackets } from '../src/grading';
import { generateQuestion } from '../src/questions';
import type { Expr, Question } from '../src/types';

const asked = (answer: Expr, source: Expr, base = generateQuestion('product', 'brackets')): Question => ({
  ...base,
  source: [source],
  answers: [answer],
});

describe('a function without brackets before a product', () => {
  it.each([
    ['\\sin x\\cdot2x', 'sin'],
    ['\\cos x\\cdot e^x', 'cos'],
    ['2x\\ln x\\cdot x', 'ln'],
    ['\\sin^2x\\cdot3x', 'sin'],
    ['\\tan2x\\cdot5', 'tan'],
    ['1+\\arctan x\\cdot2x', 'arctan'],
    ['\\sin\\left(x\\right)\\cos x\\cdot2x', 'cos'],
    // sinx(2x), and the number of a base: ln5*5^x.
    ['\\sin x\\left(2x\\right)', 'sin'],
    ['\\ln5\\cdot5^{x}', 'ln'],
    ['\\ln5\\left(5^{x}\\right)', 'ln'],
  ])('%s: names %s', (raw, name) => {
    expect(missingBrackets(raw, ['x'])).toBe(name);
  });

  it.each([
    '\\sin\\left(x\\right)\\cdot2x',
    '2x\\sin x',
    '\\sin x+2x',
    '\\sin2x',
    '5^{x}\\ln5',
    '\\left|\\sin x\\right|',
    '\\sin x^2',
    '\\frac{\\sin x}{2x}',
    '\\left(\\sin x\\right)2x',
    '\\ln\\left|x\\right|\\cdot2x',
    '\\sin x-\\cos x',
    'x\\cdot\\sin x\\cdot',
  ])('%s: has nothing to change', (raw) => {
    expect(missingBrackets(raw, ['x'])).toBeUndefined();
  });

  it('is not judged wrong, and the message shows the brackets', () => {
    // d/dx of x² sin x, written with sin x · 2x first.
    const q = asked(
      ['Add', ['Multiply', 2, 'x', ['Sin', 'x']], ['Multiply', ['Power', 'x', 2], ['Cos', 'x']]],
      ['Multiply', ['Power', 'x', 2], ['Sin', 'x']],
    );
    expect(grade(q, ['\\sin x\\cdot2x+x^2\\cos x'])).toEqual({
      status: 'invalid',
      message: 'Put brackets after sin, for example sin(x)·2x.',
    });
    expect(grade(q, ['\\sin\\left(x\\right)\\cdot2x+x^2\\cos x']).status).toBe('correct');
    expect(grade(q, ['2x\\sin x-x^2\\cos x']).status).toBe('incorrect');
    expect(grade(q, ['\\sin x\\left(2x\\right)+x^2\\cos x']).status).toBe('invalid');
    const base = asked(['Multiply', ['Power', 5, 'x'], ['Ln', 5]], ['Power', 5, 'x']);
    expect(grade(base, ['\\ln5\\cdot5^{x}']).status).toBe('invalid');
    expect(grade(base, ['5^{x}\\ln5']).status).toBe('correct');
  });

  it('leaves a right answer alone', () => {
    // cos(x · 2) is a way to write cos 2x.
    const q = asked(['Multiply', 2, ['Cos', ['Multiply', 2, 'x']]], ['Sin', ['Multiply', 2, 'x']]);
    expect(grade(q, ['2\\cos x\\cdot2']).status).toBe('correct');
  });
});
