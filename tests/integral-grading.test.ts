import { describe, expect, it } from 'vitest';
import { grade, parseAnswer } from '../src/grading';
import type { AnswerKind, Question } from '../src/types';

type Intervals = [number, number][];
const BOTH_SIDES: Intervals = [
  [-2.5, -0.2],
  [0.2, 2.5],
];
const AROUND_POLES: Intervals = [
  [-4, -2.2],
  [-1.8, 0.8],
  [1.2, 3],
];
const AROUND_TWO: Intervals = [
  [-5, -2.3],
  [-1.7, 1.7],
  [2.3, 5],
];
const TAN_BRANCHES: Intervals = [
  [-1.4, 1.4],
  [1.8, 4.4],
];

function question(
  answerKind: AnswerKind,
  integrand: string,
  key: string,
  intervals: Intervals = BOTH_SIDES,
): Question {
  return {
    id: 'integral-grading:test',
    seed: 'integral-grading:test',
    generatorVersion: 'test',
    template: 0,
    templateKey: 'integral.test',
    answerKind,
    family: 'integral',
    level: 1,
    primarySkill: 'int.power',
    supportingSkills: [],
    title: 'Find the integral',
    prompt: '',
    source: [parseAnswer(integrand, ['x'])],
    answers: [key === 'Diverges' ? key : parseAnswer(key, ['x'])],
    labels: ['I'],
    domain: { variable: 'x', intervals, guards: [] },
    domainText: '',
    hints: [],
    hintMath: '',
    steps: [],
    signature: 'integral-grading:test',
  };
}
const wrong = (feedbackCode: string) => ({ status: 'incorrect', feedbackCode });
const CORRECT = { status: 'correct', evidence: 'numeric' };
const bars = (argument: string) => ({
  ...CORRECT,
  note: { code: 'bars', argument },
});

describe('antiderivative questions', () => {
  // Integrand, key, answer, expected verdict, intervals: the 17 prototype cases,
  // and the bare key of S8.
  const cases: [string, string, string, object, Intervals?][] = [
    ['x', '\\frac{x^2}{2}', '\\frac{x^2}{2}+C', CORRECT],
    ['x', '\\frac{x^2}{2}', '\\frac{x^2}{2}+1', wrong('constant')],
    ['x', '\\frac{x^2}{2}', '\\frac{x^2}{2}', wrong('constant')],
    ['x', '\\frac{x^2}{2}', '\\frac{x^2}{2}-C', CORRECT],
    ['x', '\\frac{x^2}{2}', '\\frac{x^2}{2}+Cx', wrong('different')],
    ['\\frac1x', '\\ln|x|', '\\ln x+C', bars('x')],
    ['\\frac1x', '\\ln|x|', '\\ln|x|+C', CORRECT],
    ['\\frac1x', '\\ln|x|', '\\ln|x|', wrong('constant')],
    ['\\frac1x', '\\ln|x|', '\\ln|Cx|', CORRECT],
    [
      '\\frac{1}{(x-1)(x+2)}',
      '\\frac13\\ln|x-1|-\\frac13\\ln|x+2|',
      '\\frac13\\ln\\left|\\frac{x-1}{x+2}\\right|+C',
      CORRECT,
      AROUND_POLES,
    ],
    [
      '\\frac{1}{(x-1)(x+2)}',
      '\\frac13\\ln|x-1|-\\frac13\\ln|x+2|',
      '\\frac13\\ln(x-1)-\\frac13\\ln(x+2)+C',
      bars('x-1'),
      AROUND_POLES,
    ],
    [
      '\\tan(x)',
      '-\\ln|\\cos(x)|',
      '-\\ln(\\cos(x))+C',
      bars('\\cos\\left(x\\right)'),
      TAN_BRANCHES,
    ],
    [
      '\\tan(x)',
      '-\\ln|\\cos(x)|',
      '\\ln|\\sec(x)|+C',
      CORRECT,
      TAN_BRANCHES,
    ],
    [
      '\\sin(x)\\cos(x)',
      '\\frac{\\sin(x)^2}{2}',
      '-\\frac{\\cos(2x)}{4}+C',
      CORRECT,
    ],
    ['\\frac{1}{x^2+6x+10}', '\\arctan(x+3)', '\\arctan(x+3)+C', CORRECT],
    [
      'x\\sqrt{x+1}',
      '\\frac25(x+1)^{5/2}-\\frac23(x+1)^{3/2}',
      '\\frac25(x+1)^{5/2}-\\frac23(x+1)^{3/2}+C',
      CORRECT,
      [
        [-0.8, 0],
        [0.2, 3],
      ],
    ],
    ['xe^x', '(x-1)e^x', '(x-1)e^x+C', CORRECT],
    [
      '2x(x^2+1)^4',
      '\\frac{(x^2+1)^5}{5}',
      '\\frac{(x^2+1)^4}{4}+C',
      wrong('different'),
    ],
  ];
  it.each(cases)('∫ %s dx, key %s: %s', (f, key, answer, verdict, intervals) => {
    expect(
      grade(question('antiderivative', f, key, intervals), [answer]),
    ).toEqual(verdict);
  });

  // Integrand, key without C, another correct form, intervals.
  const forms: [string, string, string, Intervals?][] = [
    ['x', '\\frac{x^2}{2}', '\\frac{x^2-1}{2}+C'],
    ['\\frac1x', '\\ln|x|', '\\frac12\\ln(x^2)+C'],
    [
      '\\frac{1}{(x-1)(x+2)}',
      '\\frac13\\ln|x-1|-\\frac13\\ln|x+2|',
      '\\frac13\\ln\\left|\\frac{x-1}{x+2}\\right|+C',
      AROUND_POLES,
    ],
    ['\\tan(x)', '-\\ln|\\cos(x)|', '\\ln|\\sec(x)|+C', TAN_BRANCHES],
    [
      '\\sin(x)\\cos(x)',
      '\\frac{\\sin(x)^2}{2}',
      '-\\frac{\\cos(2x)}{4}+C',
    ],
    ['\\frac{1}{x^2+6x+10}', '\\arctan(x+3)', '-\\arctan(-x-3)+C'],
    [
      'x\\sqrt{x+1}',
      '\\frac25(x+1)^{5/2}-\\frac23(x+1)^{3/2}',
      '\\frac{2}{15}(3x-2)(x+1)^{3/2}+C',
      [
        [-0.8, 0],
        [0.2, 3],
      ],
    ],
    ['xe^x', '(x-1)e^x', 'xe^x-e^x+C'],
    [
      '2x(x^2+1)^4',
      '\\frac{(x^2+1)^5}{5}',
      '\\frac{x^{10}}{5}+x^8+2x^6+2x^4+x^2+C',
    ],
    ['\\frac{x}{x^2+1}', '\\frac12\\ln(x^2+1)', '\\ln\\sqrt{x^2+1}+C'],
    ['\\frac1x', '\\ln|x|', '\\ln(\\sqrt{x^2})+C'],
    ['\\frac3x', '3\\ln|x|', '\\ln(|x|^3)+C'],
    ['\\sqrt{x}', '\\frac{2x^{3/2}}{3}', '\\frac23\\sqrt{x^3}+C', [[0.2, 3]]],
    ['\\sqrt{2x+1}', '\\frac{(2x+1)^{3/2}}{3}', '\\frac13\\sqrt{(2x+1)^3}+C', [[0.2, 3]]],
    ['\\ln(2x)', 'x\\ln(2x)-x', 'x\\ln x+x\\ln2-x+C', [[0.2, 3]]],
    [
      '\\frac{2x}{x^2+1}-\\frac{2x}{x^2+4}',
      '\\ln(x^2+1)-\\ln(x^2+4)',
      '\\ln(\\frac{x^2+1}{x^2+4})+C',
    ],
    ['\\frac{2x}{x^2-4}', '\\ln|x^2-4|', '\\ln|x-2|+\\ln|x+2|+C', AROUND_TWO],
    ['\\frac{2x}{x^2-4}', '\\ln|x^2-4|', '\\ln|(x-2)(x+2)|+C', AROUND_TWO],
    [
      '\\frac{\\cos(x)}{2+\\sin(x)}',
      '\\ln(2+\\sin(x))',
      '\\ln(\\sin(x)+2)+C',
    ],
  ];
  it.each(forms)(
    '∫ %s dx: accepts the key %s and the form %s',
    (f, key, other, intervals) => {
      const q = question('antiderivative', f, key, intervals);
      expect(grade(q, [`${key}+C`])).toEqual(CORRECT);
      expect(grade(q, [other])).toEqual(CORRECT);
    },
  );

  it.each([
    ['\\sqrt{-C}', CORRECT],
    ['\\ln(-C)', CORRECT],
    ['|C+0.4394744|', CORRECT],
    ['\\frac{C}{10^{22}}', CORRECT],
    ['C+(C-0.7390851)(C+1.6180339)x', wrong('different')],
    ['0C', wrong('constant')],
    ['C+7', CORRECT],
    ['\\frac{2C+7}{2}', CORRECT],
    ['C+\\ln|x^0|', CORRECT],
    ['\\ln(-C^2-1)', bars('-C^{2}-1')],
  ])('checks the constant in x²/2 + %s', (constant, verdict) => {
    const q = question('antiderivative', 'x', '\\frac{x^2}{2}');
    expect(grade(q, [`\\frac{x^2}{2}+${constant}`])).toEqual(verdict);
  });

  it.each([
    ['\\frac{1}{2x}', '\\frac12\\ln|x|', '\\ln\\sqrt{x}+C', 'x'],
    ['\\frac{1}{2x}', '\\frac12\\ln|x|', '\\ln(3x^{1/2})+C', 'x'],
    ['\\frac{x}{x^2-4}', '\\frac12\\ln|x^2-4|', '\\ln\\sqrt{x^2-4}+C', 'x^{2}-4'],
  ])('∫ %s dx: %s in the form %s lacks bars under the root', (f, key, answer, argument) => {
    expect(grade(question('antiderivative', f, key, AROUND_TWO), [answer])).toEqual(bars(argument));
  });

  it.each([
    // 2x − 1/2 is no positive multiple of 2x, and the points never come below 1/4.
    ['\\ln(2x)', 'x\\ln(2x)-x', 'x\\ln(2x)-x+\\sqrt{2x-\\frac12}-\\sqrt{2x-\\frac12}+C'],
    ['\\ln(2x)', 'x\\ln(2x)-x', 'x\\ln(2x)-x+\\sqrt{(2x-\\frac12)^3}-\\sqrt{(2x-\\frac12)^3}+C'],
  ])('∫ %s dx: %s in the form %s adds a restriction', (f, key, answer) => {
    expect(grade(question('antiderivative', f, key, [[0.5, 3]]), [answer]).status).not.toBe('correct');
  });

  it('accepts the logarithm of an even power of sec x', () => {
    const q = question(
      'antiderivative',
      '\\tan(x)',
      '-\\ln|\\cos(x)|',
      TAN_BRANCHES,
    );
    expect(grade(q, ['\\frac12\\ln(\\sec(x)^2)+C'])).toEqual(CORRECT);
  });

  it('grades points next to the end of the domain', () => {
    const q = question(
      'antiderivative',
      '\\sqrt{x}',
      '\\frac{2}{3}x^{\\frac{3}{2}}',
      [[0, 1e-13]],
    );
    expect(grade(q, ['\\frac{2}{3}x^{\\frac{3}{2}}+C'])).toEqual(CORRECT);
    expect(grade(q, ['x^{\\frac{3}{2}}+C'])).toEqual(wrong('different'));
  });

  it('gives the constant message when bars and C are both missing', () => {
    const q = question('antiderivative', '\\frac1x', '\\ln|x|');
    expect(grade(q, ['\\ln x'])).toEqual(wrong('constant'));
  });

  it('adds no reminder for an argument that is always positive', () => {
    const q = question(
      'antiderivative',
      '\\frac{2x}{x^2+1}',
      '\\ln(x^2+1)',
    );
    expect(grade(q, ['\\ln(x^2+1)+C'])).toEqual(CORRECT);
  });

  it('names the argument that can be negative, not the first logarithm', () => {
    const q = question(
      'antiderivative',
      '\\frac{2x}{x^2+1}+\\frac1x',
      '\\ln(x^2+1)+\\ln|x|',
    );
    expect(grade(q, ['\\ln(x^2+1)+\\ln(x)+C'])).toEqual(bars('x'));
  });

  it('puts bars only on the outer logarithm of ln(ln x)', () => {
    const q = question(
      'antiderivative',
      '\\frac{1}{x\\ln(x)}',
      '\\ln|\\ln(x)|',
      [
        [0.1, 0.8],
        [1.2, 3],
      ],
    );
    expect(grade(q, ['\\ln(\\ln(x))+C'])).toEqual(
      bars('\\ln\\left(x\\right)'),
    );
  });

  it('accepts a constant inside a logarithm', () => {
    const q = question('antiderivative', '\\frac1x', '\\ln|x|');
    expect(grade(q, ['\\ln|x|+\\ln(C)'])).toEqual(CORRECT);
  });

  it('accepts a fractional power that is not smooth at 0', () => {
    const q = question(
      'antiderivative',
      'x^{\\frac{2}{3}}',
      '\\frac{3}{5}x^{\\frac{5}{3}}',
    );
    expect(grade(q, ['\\frac{3}{5}x^{\\frac{5}{3}}+C'])).toEqual(CORRECT);
  });

  it('rejects a hole that the integrand does not have', () => {
    const q = question('antiderivative', 'x', '\\frac{x^2}{2}');
    expect(
      grade(q, ['\\frac{x^2}{2}+\\frac{x-1.23}{x-1.23}+C']),
    ).toEqual(wrong('domain'));
  });

  it('does not grade other letters', () => {
    const q = question('antiderivative', 'x', '\\frac{x^2}{2}');
    expect(grade(q, ['\\frac{x^2}{2}+k']).status).toBe('invalid');
    expect(grade(q, ['']).status).toBe('invalid');
  });
});

describe('exact-value questions', () => {
  // Key, answer, expected feedback code (none means correct).
  const cases: [string, string, string?][] = [
    ['\\frac{\\pi}{4}', '0.785', 'exact'],
    ['\\frac{\\pi}{4}', '\\arctan(1)'],
    ['\\frac{\\pi}{4}', '0.785398163397448', 'exact'],
    ['\\frac52', '2.5'],
    ['\\frac13\\ln2', '\\ln(2^{1/3})'],
    ['\\frac{61}{3}', '20.333', 'exact'],
    ['\\frac{e-1}{2}', '\\frac{e}{2}-\\frac12'],
    ['\\frac{\\pi}{4}', '0.8', 'different'],
    ['\\frac{\\pi}{4}', '\\frac{785}{1000}', 'different'],
    ['\\frac{\\pi}{4}', '\\ln(-1)', 'domain'],
    ['\\frac52', '2.5009', 'exact'],
    // Many digits do not make a decimal exact.
    ['\\frac{\\pi}{4}', '0.7853981633974483096156608458', 'exact'],
  ];
  it.each(cases)('key %s: %s', (key, answer, code) => {
    expect(grade(question('value', 'x', key), [answer])).toMatchObject(
      code ? wrong(code) : { status: 'correct' },
    );
  });

  it.each([
    ['7e-7', '7e-7'],
    ['7e-7', '7(e-1)'],
    ['7e-7', '7\\exponentialE -7'],
    ['2e^{2}-1', '2e^2-1'],
    ['3e+2', '2+3e'],
    ['2e-2e^{-1}', '2e-\\frac{2}{e}'],
    ['7e^{-7}', '\\frac{7}{e^7}'],
  ])('reads e after a number as Euler’s number: key %s, answer %s', (key, answer) => {
    expect(grade(question('value', 'x', key), [answer])).toMatchObject({ status: 'correct' });
  });
  it('does not take 7e-7 for a very small number', () => {
    expect(grade(question('value', 'x', '\\frac{7}{10000000}'), ['7e-7'])).toEqual(wrong('different'));
  });

  it.each(['\\frac{\\pi}{4}+C', 'x', 'k+x', 'x=2+C'])('does not grade %s', (answer) => {
    for (const kind of ['value', 'improper'] as const)
      expect(grade(question(kind, 'x', '\\frac{\\pi}{4}'), [answer])).toEqual({
        status: 'invalid',
        message: 'The answer is a number: leave out x and C.',
      });
  });

  it('keeps the Spec message when the variable is θ, and only for x and C', () => {
    const q = question('value', 'x', '1');
    const theta: Question = { ...q, domain: { ...q.domain, variable: 'theta' } };
    for (const answer of ['C', '\\theta'])
      expect(grade(theta, [answer])).toEqual({
        status: 'invalid',
        message: 'The answer is a number: leave out x and C.',
      });
    expect(grade(q, ['k'])).toEqual({
      status: 'invalid',
      message: 'Use an evaluated expression with supported functions.',
    });
  });
});

describe('improper questions', () => {
  const convergent = question('improper', '\\frac{1}{x^2}', '1');
  const divergent = question('improper', '\\frac1x', 'Diverges');

  it.each([
    'diverges',
    'Diverges',
    '\\text{diverges}',
    '\\mathrm{Diverges}',
    '\\operatorname{diverges}',
    '\\text{ diverges }',
    'd i v e r g e s',
  ])('reads %s as the word', (answer) => {
    expect(grade(divergent, [answer])).toMatchObject({ status: 'correct' });
    expect(grade(convergent, [answer])).toEqual(wrong('different'));
  });

  it('limits the length before it reads the word', () => {
    expect(grade(divergent, [`diverges${' '.repeat(2000)}`])).toEqual({
      status: 'invalid',
      message: 'Your expression is too long.',
    });
  });

  it('grades a number', () => {
    expect(grade(convergent, ['1'])).toMatchObject({ status: 'correct' });
    expect(grade(convergent, ['2'])).toEqual(wrong('different'));
    expect(grade(divergent, ['1'])).toEqual(wrong('different'));
  });

  it.each(['\\infty', '-\\infty', '\\text{diverges}+1', 'diverges \\infty', 'diverge', 'DNE'])(
    'does not grade %s',
    (answer) => {
      for (const q of [convergent, divergent])
        expect(grade(q, [answer])).toEqual({
          status: 'invalid',
          message: 'Write diverges when the integral has no finite value.',
        });
    },
  );
});
