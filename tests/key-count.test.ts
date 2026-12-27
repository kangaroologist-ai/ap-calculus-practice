import { describe, expect, it } from 'vitest';
import { skillsOf } from '../src/catalog';
import { copyPieces } from '../src/copy-pieces';
import { latex } from '../src/math';
import { answerKeys, MOST_TAPS, tapsFor } from '../src/key-count';
import { generateQuestion } from '../src/questions';
import { say } from '../src/say';
import { TEMPLATES } from '../src/templates';
import { isTyped } from '../src/tiles';
import type { Expr, Question } from '../src/types';

const question = (source: Expr, prompt: string, answer: Expr, answerKind?: Question['answerKind']) =>
  ({ source: [source], prompt, answers: [answer], answerKind }) as Question;

describe('taps of an answer', () => {
  it('counts a copied part as one tap and leaves out the last closing move', () => {
    const inside: Expr = ['Add', ['Power', 'x', 2], 1];
    const q = question(['Sin', inside], latex(['Sin', inside]), ['Multiply', 2, 'x', ['Cos', inside]]);
    expect(answerKeys(q)).toEqual([['2', 'x', 'cos(', `copy ${JSON.stringify(inside)}`]]);
    expect(tapsFor(q)).toBe(4);
  });

  it('ends an antiderivative with the +C key', () => {
    const q = question(['Cos', 'x'], '\\int \\cos(x)\\,dx', ['Sin', 'x'], 'antiderivative');
    expect(answerKeys(q)).toEqual([['sin(', 'x', '+C']]);
  });

  // Polar, parametric and vector answers keep their length: the Spec leaves them out.
  it(`stays at ${MOST_TAPS} for every typed template`, () => {
    const over: string[] = [];
    for (const strand of ['derivatives', 'integrals'] as const)
      for (const { id } of skillsOf(strand))
        for (const { key } of TEMPLATES[id]) {
          if (!isTyped(key) || ['parametric', 'vector', 'polar'].includes(id)) continue;
          for (let seed = 0; seed < 40; seed++) {
            const q = generateQuestion(id, `taps:${seed}`, { key, ok: () => true });
            const taps = tapsFor(q);
            if (taps > MOST_TAPS) over.push(`${key} ${taps}: ${q.prompt}`);
          }
        }
    expect(over.slice(0, 5)).toEqual([]);
  }, 60_000);
});

describe('the parts to copy', () => {
  it('stand in the prompt where they say', () => {
    for (const strand of ['derivatives', 'integrals'] as const)
      for (const { id } of skillsOf(strand))
        for (const { key } of TEMPLATES[id])
          for (let seed = 0; seed < 5; seed++) {
            const q = generateQuestion(id, `copy:${seed}`, { key, ok: () => true });
            const pieces = copyPieces(q);
            pieces.forEach(({ from, to, inside }, i) => {
              expect(to, `${key} ${q.prompt}`).toBeLessThanOrEqual(q.prompt.length);
              if (inside === undefined) return;
              // The bigger part comes first and holds the smaller one.
              expect(inside).toBeLessThan(i);
              expect(from).toBeGreaterThanOrEqual(pieces[inside].from);
              expect(to).toBeLessThanOrEqual(pieces[inside].to);
            });
          }
  });

  it('are none in a question that asks for a number', () => {
    const q = question(['Sin', 'x'], '\\int_0^{1}\\sin(x)\\,dx', 1, 'value');
    expect(copyPieces(q)).toEqual([]);
  });
});

describe('the spoken names', () => {
  it.each<[Expr, string]>([
    [['Sin', ['Add', ['Power', 'x', 2], 1]], 'sine of x squared plus 1'],
    [['Exp', ['Multiply', 3, 'x']], 'e to the 3 x'],
    [['Add', ['Multiply', 2, 'x'], -3], '2 x minus 3'],
    [['Sqrt', 'x'], 'square root of x'],
    [['Power', ['Cos', 'x'], 3], 'the quantity cosine of x, end quantity, cubed'],
    [['Fn', 'f', 1, 'x'], 'f prime of x'],
  ])('%j', (e, words) => expect(say(e)).toBe(words));
});
