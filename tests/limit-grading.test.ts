import { describe, expect, it } from 'vitest';
import { incorrectFeedback } from '../src/feedback';
import { grade, parseAnswer } from '../src/grading';
import type { AnswerKind, Expr, Question } from '../src/types';

const PLUS: Expr = 'Infinity';
const MINUS: Expr = ['Negate', 'Infinity'];
const DNE: Expr = 'DNE';

function question(
  answerKind: AnswerKind,
  formula: string,
  key: Expr,
  limit?: Question['limit'],
): Question {
  return {
    id: 'limit-grading:test',
    seed: 'limit-grading:test',
    generatorVersion: 'test',
    template: 0,
    templateKey: 'limit.test',
    answerKind,
    limit,
    family: 'limit',
    level: 1,
    primarySkill: 'lim.test',
    supportingSkills: [],
    title: 'Find the limit',
    prompt: '',
    source: [parseAnswer(formula, ['x'])],
    answers: [key],
    labels: ['L'],
    domain: { variable: 'x', intervals: [[0.2, 2.5]], guards: [] },
    domainText: '',
    hints: [],
    hintMath: '',
    steps: [],
    signature: 'limit-grading:test',
  };
}
const exact = (value: string) => parseAnswer(value, []);
const CORRECT = { status: 'correct' };
const wrong = (feedbackCode: string) => ({ status: 'incorrect', feedbackCode });
const invalid = (message: string) => ({ status: 'invalid', message });
const ONE_ANSWER = invalid('Write one answer: a number, ∞, −∞ or DNE.');
const WRITE_DNE = invalid('Write DNE when the limit does not exist.');
const NO_VARIABLE = invalid('The answer is a number, ∞, −∞ or DNE: leave out x.');
const K_NUMBER = invalid('k is a number.');

// 1/x at 0, 1/x² at 0, −2/(x+1)² at −1, 3/(x−2) at 2 from the left, and a limit of 1/3.
const jump = question('limit', '\\frac1x', DNE, { point: 0 });
const up = question('limit', '\\frac{1}{x^2}', PLUS, { point: 0 });
const down = question('limit', '\\frac{-2}{(x+1)^2}', MINUS, { point: -1 });
const oneSided = question('limit', '\\frac{3}{x-2}', MINUS, { point: 2, side: 'left' });
const third = question('limit', '\\frac{x}{3x+1}', exact('\\frac13'), { point: 'Infinity' });
const findK = question('constant', 'x+1', 3);

const INFINITY = [
  '\\infty', '∞', 'infinity', 'Infinity', 'INFINITY', 'infty', 'oo', 'OO',
  '\\text{infinity}', '\\text{Infinity}', '\\mathrm{infinity}', '\\text{oo}', '\\text{∞}',
  // What the answer field makes of the typed word.
  '\\in finity',
];
const PLUS_FORMS = [
  ...INFINITY,
  ...INFINITY.map((x) => `+${x}`),
  '(\\infty)', '(+\\infty)', '+(\\infty)', '\\left(\\infty\\right)', '((\\infty))', '\\, \\infty ~',
];
const MINUS_FORMS = [
  ...INFINITY.flatMap((x) => [`-${x}`, `−${x}`]),
  '(-\\infty)', '-(\\infty)', '\\left(-\\infty\\right)', '-\\left(\\infty\\right)', '-{\\infty}',
  '- \\infty', '\\text{-infinity}', '\\text{ - Infinity }',
];
const DNE_FORMS = [
  'DNE', 'dne', 'Dne', 'd n e', '\\text{DNE}', '\\text{dne}', '\\mathrm{DNE}', '\\operatorname{DNE}',
  'does not exist', 'Does Not Exist', 'DOES NOT EXIST', 'doesnotexist', '\\text{does not exist}',
  '\\text{Does not exist}', 'does\\ not~exist', 'd.n.e.', 'D.N.E.', '\\text{D.N.E.}',
  'DNE.', '\\text{Does not exist.}',
  // As the answer field stores the typed words.
  'does\\neg exist', 'does\\neg exist.',
];

describe('the words of a limit answer', () => {
  it.each(PLUS_FORMS)('reads %s as ∞', (answer) => {
    expect(grade(up, [answer])).toMatchObject(CORRECT);
    for (const q of [down, oneSided, jump, third])
      expect(grade(q, [answer])).toEqual(wrong('different'));
  });

  it.each(MINUS_FORMS)('reads %s as −∞', (answer) => {
    for (const q of [down, oneSided])
      expect(grade(q, [answer])).toMatchObject(CORRECT);
    for (const q of [up, jump, third])
      expect(grade(q, [answer])).toEqual(wrong('different'));
  });

  it.each(DNE_FORMS)('reads %s as DNE', (answer) => {
    expect(grade(jump, [answer])).toMatchObject(CORRECT);
    for (const q of [up, down, oneSided])
      expect(grade(q, [answer])).toEqual(wrong('unbounded'));
    expect(grade(third, [answer])).toEqual(wrong('different'));
  });

  it.each([
    'no limit, DNE', '\\text{no limit}\\infty',
    '\\pm\\infty', '±∞', '±\\infty', '\\pm 3', '±3', '\\pm x', '\\infty+1', '2\\infty', '\\frac{1}{\\infty}',
    '\\infty-\\infty', '-(-\\infty)', '--\\infty', '(\\infty', '\\infty x', 'x=\\infty',
    '\\infty,-\\infty', '\\text{infinity or -infinity}', 'DNE+1', '-DNE', '\\text{DNE}\\infty',
    '\\infty\\text{ DNE}', 'DNE 3', 'does not exist 2',
  ])('does not grade %s: one answer only', (answer) => {
    for (const q of [jump, up, down, third])
      expect(grade(q, [answer])).toEqual(ONE_ANSWER);
  });

  it.each([
    'undefined', 'Undefined', 'UNDEFINED', '\\text{undefined}', 'undef\\in ed', 'none', 'None',
    '\\text{none}', 'no limit', 'No Limit', 'nolimit', 'NOLIMIT', '\\text{no limit}',
    'no\\lim_{\\placeholder{}\\to\\placeholder{}}it',
  ])('asks for DNE instead of %s', (answer) => {
    for (const q of [jump, up, third])
      expect(grade(q, [answer])).toEqual(WRITE_DNE);
  });

  it('limits the length before it reads a word', () => {
    expect(grade(jump, [`DNE${' '.repeat(2000)}`])).toEqual(
      invalid('Your expression is too long.'),
    );
  });
});

describe('numbers in limit questions', () => {
  // Key, answer, expected feedback code (none means correct).
  const cases: [string, string, string?][] = [
    ['\\frac13', '\\frac13'],
    ['\\frac13', '\\frac{2}{6}'],
    ['\\frac13', '0.333', 'exact'],
    ['\\frac13', '0.3', 'different'],
    ['\\frac13', '3', 'different'],
    ['\\frac13', '\\frac{1}{0}', 'domain'],
    ['\\frac52', '2.5'],
    ['0', '0'],
    ['-4', '-4'],
    ['\\frac{\\sqrt2}{4}', '\\frac{1}{2\\sqrt2}'],
    ['e', 'e'],
    ['\\pi', '3.1416', 'exact'],
  ];
  it.each(cases)('key %s: %s', (key, answer, code) => {
    for (const kind of ['limit', 'constant'] as const)
      expect(grade(question(kind, 'x', exact(key), { point: 0 }), [answer])).toMatchObject(
        code ? wrong(code) : CORRECT,
      );
  });

  it.each(['0', '1', '-2', '0.5', '\\pi'])('%s is wrong when the limit is ∞, −∞ or DNE', (answer) => {
    for (const q of [jump, up, down, oneSided])
      expect(grade(q, [answer])).toEqual(wrong('different'));
  });

  it.each(['x', 'h', 't', '\\theta', '3+x', '2h', 'x=3'])('does not grade the variable in %s', (answer) => {
    for (const q of [jump, up, third])
      expect(grade(q, [answer])).toEqual(NO_VARIABLE);
  });

  it('does not grade an empty answer', () => {
    for (const q of [jump, third, findK])
      expect(grade(q, [''])).toEqual(invalid('Enter an answer first.'));
  });
});

describe('constant questions', () => {
  it('grades the number k', () => {
    expect(grade(findK, ['3'])).toMatchObject(CORRECT);
    expect(grade(findK, ['4'])).toEqual(wrong('different'));
  });

  it.each([
    '\\infty', '-\\infty', 'infinity', 'DNE', 'does not exist', '\\pm 3', 'undefined',
    'x', 'h', 't', '\\theta', 'k', '2k', 'k+1', 'k=\\infty',
  ])('answers %s with "k is a number."', (answer) => {
    expect(grade(findK, [answer])).toEqual(K_NUMBER);
  });

  it.each(['k=3', 'k = 3', 'K=3', '3=k', 'k=4'])('asks for the value only: %s', (answer) => {
    expect(grade(findK, [answer])).toEqual(invalid('Give the value of k only.'));
  });
});

describe('messages of the examples in the Spec', () => {
  const shown = (q: Question, answer: string) => {
    const verdict = grade(q, [answer]);
    if (verdict.status !== 'incorrect') throw Error(`${answer} is ${verdict.status}`);
    const { lead, text } = incorrectFeedback(q, verdict.feedbackCode);
    return `${lead} ${text}`;
  };
  it('asks for the exact value', () => {
    expect(shown(third, '0.333')).toBe('Not quite. Give the exact value, not a decimal.');
  });
  it('says why DNE is not enough, for one side and for two', () => {
    for (const q of [up, down, oneSided])
      expect(shown(q, 'DNE')).toBe(
        'Not quite. DNE is not enough here: the function goes to ∞ or to −∞. Say which.',
      );
  });
});

describe('improper integrals keep their rules', () => {
  const convergent = question('improper', '\\frac{1}{x^2}', 1);
  const divergent = question('improper', '\\frac1x', 'Diverges');
  const WRITE_DIVERGES = invalid('Write diverges when the integral has no finite value.');
  it.each<[string, object, object]>([
    ['\\infty', WRITE_DIVERGES, WRITE_DIVERGES],
    ['-\\infty', WRITE_DIVERGES, WRITE_DIVERGES],
    ['∞', WRITE_DIVERGES, WRITE_DIVERGES],
    ['DNE', WRITE_DIVERGES, WRITE_DIVERGES],
    ['\\text{does not exist}', WRITE_DIVERGES, WRITE_DIVERGES],
    ['diverges', wrong('different'), CORRECT],
    ['1', CORRECT, wrong('different')],
    ['x', invalid('The answer is a number: leave out x and C.'), invalid('The answer is a number: leave out x and C.')],
  ])('%s', (answer, whenConvergent, whenDivergent) => {
    expect(grade(convergent, [answer])).toMatchObject(whenConvergent);
    expect(grade(divergent, [answer])).toMatchObject(whenDivergent);
  });
});
