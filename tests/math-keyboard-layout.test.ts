import { describe, expect, it } from 'vitest';
import { skillsOf } from '../src/catalog';
import { parseAnswer } from '../src/grading';
import { PLUS_C } from '../src/answer-keys';
import { altFor, KEYBOARD_COLUMNS, keyboardVars, layoutsFor, MATH_KEYS, WHOLE_ANSWER_WORDS } from '../src/math-keyboard';
import { generateQuestion } from '../src/questions';
import { TEMPLATES } from '../src/templates';
import type { Expr, Question } from '../src/types';

const SKILLS = skillsOf('derivatives');

const LAYOUT_CASES = [
  { vars: ['x'], variable: 'x', latex: 'x' },
  { vars: ['t'], variable: 't', latex: 't' },
  { vars: ['theta'], variable: 'theta', latex: '\\theta' },
  { vars: ['x', 'y'], variable: 'x', latex: 'x' },
] as const;

const EXPECTED_PRIMARY_TOOLTIPS: Record<string, string> = {
  '0': '0',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  x: 'x',
  y: 'y',
  z: 'z',
  u: 'u',
  v: 'v',
  w: 'w',
  r: 'r',
  s: 's',
  t: 't',
  theta: 'theta',
  plus: 'plus',
  minus: 'minus',
  multiply: 'times',
  open: 'left parenthesis',
  close: 'right parenthesis',
  decimal: 'decimal point',
  fraction: 'fraction',
  power: 'power',
  sqrt: 'square root',
  exponential: 'e to the power',
  sin: 'sine with brackets',
  cos: 'cosine with brackets',
  tan: 'tangent with brackets',
  sec: 'secant with brackets',
  csc: 'cosecant with brackets',
  cot: 'cotangent with brackets',
  ln: 'natural log with brackets',
};

const EXPECTED_ALT_TOOLTIPS: Record<string, string> = {
  '0': 'theta',
  '1': 'r',
  '2': 's',
  '3': 't',
  '4': 'u',
  '5': 'v',
  '6': 'w',
  '7': 'x',
  '8': 'y',
  '9': 'z',
  decimal: 'pi',
  exponential: 'e',
  fraction: 'divide',
  ln: 'log base',
  open: 'absolute value',
  power: 'squared',
  sec: 'secant squared',
  csc: 'cosecant squared',
  cot: 'cotangent squared',
  sin: 'inverse sine',
  cos: 'inverse cosine',
  tan: 'inverse tangent',
  sqrt: 'square root of',
};

const EXPECTED_ACTION_TOOLTIPS: Record<string, string> = {
  left: 'move left',
  right: 'move right',
  backspace: 'delete',
  check: 'check answer',
};

function keyId(keycap: { class?: string }): string | undefined {
  return keycap.class?.match(/(?:^|\s)practice-key-([^\s]+)/)?.[1];
}

function shiftObject(keycap: { shift?: string | Partial<import('mathlive').VirtualKeyboardKeycap> }) {
  return typeof keycap.shift === 'object' && keycap.shift !== null ? keycap.shift : undefined;
}

function keyAt(layout: ReturnType<typeof layoutsFor>[number], rowNumber: number, columnNumber: number) {
  let column = 1;
  for (const keycap of layout.rows[rowNumber - 1]) {
    if (columnNumber >= column && columnNumber < column + keycap.width) return keycap;
    column += keycap.width;
  }
  throw new Error(`No key at row ${rowNumber}, column ${columnNumber}`);
}

function mathKeycaps(layout: ReturnType<typeof layoutsFor>[number]) {
  const mathIds = new Set(MATH_KEYS.map(key => key.id));
  return layout.rows.flat().filter(keycap => {
    const id = keyId(keycap);
    return id !== undefined && mathIds.has(id);
  });
}

const EXPECTED_POSITIONS: Array<Array<{ id: string; width?: number }>> = [
  [
    { id: 'sin' }, { id: 'cos' }, { id: 'tan' }, { id: '7' }, { id: '8' }, { id: '9' },
    { id: 'fraction' }, { id: 'variable' }, { id: 'shift' },
  ],
  [
    { id: 'sec' }, { id: 'csc' }, { id: 'cot' }, { id: '4' }, { id: '5' }, { id: '6' },
    { id: 'multiply' }, { id: 'power' }, { id: 'sqrt' },
  ],
  [
    { id: 'open' }, { id: 'close' }, { id: 'exponential' }, { id: '1' }, { id: '2' },
    { id: '3' }, { id: 'minus' }, { id: 'backspace', width: 2 },
  ],
  [
    { id: 'left' }, { id: 'right' }, { id: 'ln' }, { id: '0', width: 2 },
    { id: 'decimal' }, { id: 'plus' }, { id: 'check', width: 2 },
  ],
];

const expectedInsert = (latex: string, selectionMode: 'after' | 'placeholder' = 'placeholder') => [
  'insert', latex, { focus: true, mode: 'math', format: 'latex', selectionMode },
];
const expectedTyped = (text: string) => [
  'typedText', text, { focus: true, feedback: true, simulateKeystroke: true },
];

function variableLatex(variable: string): string {
  return variable === 'theta' ? '\\theta' : variable;
}

function expectedAltCommand(id: string, variable: string, latex: string) {
  if (id === 'sin') return MATH_KEYS.find(key => key.id === 'arcsin')?.command;
  if (id === 'cos') return MATH_KEYS.find(key => key.id === 'arccos')?.command;
  if (id === 'tan') return MATH_KEYS.find(key => key.id === 'arctan')?.command;
  if (id === 'sec' || id === 'csc' || id === 'cot') return expectedInsert(`${latex}\\left(#?\\right)`);
  if (id === 'fraction') return expectedInsert('\\div', 'after');
  if (id === 'power') return expectedInsert('#@^{2}', 'after');
  if (id === 'sqrt') return expectedInsert(`\\sqrt{${variableLatex(variable)}}`, 'after');
  if (id === 'open') return expectedInsert('\\left|#?\\right|');
  if (id === 'exponential') return expectedInsert('e', 'after');
  if (id === 'ln') return expectedInsert('\\log_{#?}');
  if (id === '0') return MATH_KEYS.find(key => key.id === 'theta')?.command;
  if (id === 'decimal') return MATH_KEYS.find(key => key.id === 'pi')?.command;
  return expectedInsert(latex, 'after');
}

describe.each(LAYOUT_CASES)('math keyboard for $vars', ({ vars, variable, latex: variableFace }) => {
  const layouts = layoutsFor([...vars]);

  it('provides one edit-toolbar layout with four rows of nine units', () => {
    expect(layouts).toHaveLength(1);
    expect(layouts[0].displayEditToolbar).toBe(true);
    expect(layouts[0].label).toBeUndefined();
    const [layout] = layouts;
    expect(layout.rows).toHaveLength(4);
    layout.rows.forEach((row, rowIndex) => {
      expect(row.reduce((sum, keycap) => sum + keycap.width, 0), `row ${rowIndex + 1}`).toBe(KEYBOARD_COLUMNS);
    });
  });

  it('places every primary key and width at the specified grid position', () => {
    const [layout] = layouts;
    EXPECTED_POSITIONS.forEach((row, rowIndex) => {
      let column = 1;
      row.forEach(({ id, width = 1 }) => {
        const keycap = keyAt(layout, rowIndex + 1, column);
        if (id === 'shift') {
          expect(keycap.class?.split(/\s+/)).toContain('shift');
        } else if (id === 'variable') {
          expect(keyId(keycap)).toBe(variable);
          expect(keycap.latex).toBe(variableFace);
        } else {
          expect(keyId(keycap)).toBe(id);
        }
        expect(keycap.width).toBe(width);
        column += width;
      });
    });
  });

  it('uses a KaTeX LaTeX face and the existing primary command for every math key', () => {
    const [layout] = layouts;
    mathKeycaps(layout).forEach(keycap => {
      const id = keyId(keycap)!;
      expect(keycap.latex, `${id} face`).toBeDefined();
      expect(keycap.label, `${id} should render through LaTeX`).toBeUndefined();
      expect(keycap.command, `${id} primary command`).toEqual(MATH_KEYS.find(key => key.id === id)?.command);
      expect(keycap.tooltip, `${id} spoken name`).toBe(EXPECTED_PRIMARY_TOOLTIPS[id]);
      expect(keycap.class?.split(/\s+/), `${id} template class`).not.toContain('practice-key-template');
    });
    expect(keyAt(layout, 2, 7).latex).toBe('\\cdot');
    expect(keyAt(layout, 3, 7).latex).toBe('-');
    expect(keyAt(layout, 1, 7).latex).toBe('\\frac{\\placeholder{}}{\\placeholder{}}');
    expect(keyAt(layout, 2, 8).latex).toBe('\\placeholder{}^{\\placeholder{}}');
    expect(keyAt(layout, 2, 9).latex).toBe('\\sqrt{\\placeholder{}}');
    expect(keyAt(layout, 3, 1).latex).toBe('(');
    expect(keyAt(layout, 3, 3).latex).toBe('e^{\\placeholder{}}');
    expect(keyAt(layout, 4, 3).latex).toBe('\\ln');
  });

  it('gives every alternate its face, insertion command, class, and spoken name', () => {
    const [layout] = layouts;
    mathKeycaps(layout).forEach(keycap => {
      const id = keyId(keycap)!;
      const alternate = altFor(id, [...vars]);
      if (!alternate) {
        expect(keycap.shift, `${id} should not have an alternate`).toBeUndefined();
        expect(keycap.class?.split(/\s+/)).not.toContain('practice-has-alt');
        return;
      }

      expect(keycap.class?.split(/\s+/)).toContain('practice-has-alt');
      const shift = shiftObject(keycap)!;
      expect(shift).toMatchObject({
        latex: alternate.latex,
        command: expectedAltCommand(id, variable, alternate.latex),
        class: expect.stringContaining(`practice-key-${id}`),
        tooltip: id === 'sqrt' ? `${EXPECTED_ALT_TOOLTIPS[id]} ${variable}` : EXPECTED_ALT_TOOLTIPS[id],
      });
      expect(shift.class?.split(/\s+/)).toContain('practice-has-alt');
      expect(shift.class?.split(/\s+/)).toContain('practice-alt-on');
      expect(shift.label).toBeUndefined();
    });
    expect(altFor('power', [...vars])?.latex).toBe('\\placeholder{}^{2}');
    expect(altFor('sqrt', [...vars])?.latex).toBe(`\\sqrt{${variableFace}}`);
    expect(altFor('unknown', [...vars])).toBeUndefined();
  });

  it('keeps navigation and Check unchanged when Shift is active', () => {
    const [layout] = layouts;
    for (const [row, column] of [[4, 1], [4, 2], [3, 8], [4, 8]] as const) {
      const keycap = keyAt(layout, row, column);
      expect(keycap.class?.split(/\s+/)).toContain('hide-shift');
      expect(shiftObject(keycap)).toMatchObject({
        label: keycap.label,
        command: keycap.command,
        class: keycap.class,
        tooltip: keycap.tooltip,
      });
    }
    const [shift] = layout.rows[0].slice(-1);
    expect(shift.class?.split(/\s+/)).toContain('shift');
    expect(shift.tooltip).toBe('shift');
    expect(shift.label).toContain('practice-shift-off');
    expect(shift.label).toContain('practice-shift-on');
    expect(shift.label).toContain('practice-shift-lock');
    expect(shift.label?.match(/aria-hidden="true"/g)).toHaveLength(3);
  });

  // Variables are the one allowed repeat: the question's variable has its own key and the
  // same letter is also a digit alt (plan S1). The two spell the command differently on
  // purpose: an alt runs while MathLive is shifted, where typedText would capitalise the
  // letter, so letter alts use insert (plan R13). Compare what is inserted, not the spelling.
  const insertedVariable = (command: unknown) =>
    Array.isArray(command) && (command[0] === 'typedText' || command[0] === 'insert') &&
    /^([a-z]|\\theta)$/.test(String(command[1]))
      ? String(command[1])
      : undefined;
  const VARIABLE_COMMANDS = { has: (serialized: string) => insertedVariable(JSON.parse(serialized)) !== undefined };

  it('does not repeat a math command among primaries and alternates, except variables', () => {
    const commands = new Set<string>();
    mathKeycaps(layouts[0]).forEach(keycap => {
      for (const command of [keycap.command, shiftObject(keycap)?.command]) {
        if (command === undefined || VARIABLE_COMMANDS.has(JSON.stringify(command))) continue;
        const serialized = JSON.stringify(command);
        expect(commands.has(serialized), `duplicate command ${serialized}`).toBe(false);
        commands.add(serialized);
      }
    });
  });

  it('keeps the Check key behavior and action names', () => {
    const [layout] = layouts;
    const check = keyAt(layout, 4, 8);
    expect(check.label).toBe('Check');
    expect(check.class?.split(/\s+/)).toContain('action');
    expect(check.tooltip).toBe(EXPECTED_ACTION_TOOLTIPS.check);
    expect(check.command).toEqual(['insert', '', { insertionMode: 'insertAfter' }]);
    expect(check.width).toBe(2);
    expect(check.insert).toBeUndefined();
    expect(check.key).toBeUndefined();
    expect(check.latex).toBeUndefined();

    for (const [row, column, id] of [[4, 1, 'left'], [4, 2, 'right'], [3, 8, 'backspace']] as const) {
      const action = keyAt(layout, row, column);
      expect(keyId(action)).toBe(id);
      expect(action.tooltip).toBe(EXPECTED_ACTION_TOOLTIPS[id]);
    }
  });
});

const ABSTRACT_FUNCTION_KEYS = [
  { row: 1, column: 3, id: 'g', name: 'g', order: 0, latex: 'g(\\placeholder{})', command: 'g\\left(#?\\right)', spoken: 'g of' },
  { row: 2, column: 1, id: 'f', name: 'f', order: 0, latex: 'f(\\placeholder{})', command: 'f\\left(#?\\right)', spoken: 'f of' },
  { row: 2, column: 2, id: 'fprime', name: 'f', order: 1, latex: "f'(\\placeholder{})", command: "f'\\left(#?\\right)", spoken: 'f prime of' },
  { row: 2, column: 3, id: 'gprime', name: 'g', order: 1, latex: "g'(\\placeholder{})", command: "g'\\left(#?\\right)", spoken: 'g prime of' },
] as const;

function insertedLatex(id: string): string {
  const command = MATH_KEYS.find(key => key.id === id)?.command;
  if (!Array.isArray(command) || command[0] !== 'insert') throw new Error(`${id} has no insert command.`);
  return String(command[1]);
}

describe('math keyboard for abstract-function questions', () => {
  const vars = ['x'];
  const [layout] = layoutsFor([...vars], ['f', 'g']);
  const [plain] = layoutsFor([...vars]);

  it('puts f, f prime, g and g prime in the four function positions', () => {
    ABSTRACT_FUNCTION_KEYS.forEach(({ row, column, id }) => {
      const keycap = keyAt(layout, row, column);
      expect(keyId(keycap), `row ${row}, column ${column}`).toBe(id);
      expect(keycap.width).toBe(1);
    });
  });

  it('gives every function key a LaTeX face, an inserting command and a spoken name', () => {
    ABSTRACT_FUNCTION_KEYS.forEach(({ row, column, id, latex, command, spoken }) => {
      const keycap = keyAt(layout, row, column);
      expect(keycap.latex, `${id} face`).toBe(latex);
      expect(keycap.label, `${id} should render through LaTeX`).toBeUndefined();
      expect(keycap.command, `${id} command`).toEqual(expectedInsert(command));
      expect(keycap.tooltip, `${id} spoken name`).toBe(spoken);
      expect(shiftObject(keycap), `${id} should not have an alternate`).toBeUndefined();
      expect(keycap.class?.split(/\s+/)).toContain('practice-key-template');
      expect(keycap.class?.split(/\s+/)).not.toContain('practice-has-alt');
    });
  });

  it('leaves every other key and position equal to the plain layout', () => {
    const replaced = new Set(ABSTRACT_FUNCTION_KEYS.map(({ row, column }) => `${row},${column}`));
    for (let row = 1; row <= 4; row += 1) {
      for (let column = 1; column <= KEYBOARD_COLUMNS; column += 1) {
        if (replaced.has(`${row},${column}`)) continue;
        expect(keyAt(layout, row, column), `row ${row}, column ${column}`)
          .toEqual(keyAt(plain, row, column));
      }
    }
  });

  it('inserts LaTeX that parses as Fn nodes with the typed argument', () => {
    ABSTRACT_FUNCTION_KEYS.forEach(({ id, name, order }) => {
      expect(parseAnswer(insertedLatex(id).replace('#?', 'x^{3}'), vars, ['f', 'g']))
        .toEqual(['Fn', name, order, ['Power', 'x', 3]]);
    });
  });
});

describe('math keyboard for Integrals questions', () => {
  const vars = ['x'];
  const [plain] = layoutsFor([...vars]);

  function expectOtherKeysUnchanged(layout: typeof plain, replaced: string[]) {
    for (let row = 1; row <= 4; row += 1) {
      expect(layout.rows[row - 1].reduce((sum, keycap) => sum + keycap.width, 0), `row ${row}`).toBe(KEYBOARD_COLUMNS);
      for (let column = 1; column <= KEYBOARD_COLUMNS; column += 1) {
        if (replaced.includes(`${row},${column}`)) continue;
        expect(keyAt(layout, row, column), `row ${row}, column ${column}`)
          .toEqual(keyAt(plain, row, column));
      }
    }
  }

  it('gives value questions the layout of derivative questions, with ln|▫| as the second function of ln', () => {
    const [layout] = layoutsFor([...vars], [], 'value');
    const ln = keyAt(layout, 4, 3);
    expect(ln.command).toEqual(keyAt(plain, 4, 3).command);
    expect(shiftObject(ln)).toMatchObject({
      latex: '\\ln\\left|\\placeholder{}\\right|',
      command: expectedInsert('\\ln\\left|#?\\right|'),
      tooltip: 'natural log of an absolute value',
    });
    expectOtherKeysUnchanged(layout, ['4,3']);
  });

  it('prints the second function on two keys only', () => {
    for (const [answerKind, printed] of [
      [undefined, ['power']],
      ['limit', ['power']],
      ['antiderivative', ['power', 'ln']],
      ['value', ['power', 'ln']],
      ['improper', ['power', 'ln']],
    ] as const) {
      const [layout] = layoutsFor([...vars], [], answerKind);
      expect(layout.rows.flat().filter(({ class: c }) => c?.split(' ').includes('practice-mark')).map(keyId)).toEqual(printed);
    }
  });

  it('puts + C in the decimal position of antiderivative questions, with the point as its alternate', () => {
    const [layout] = layoutsFor([...vars], [], 'antiderivative');
    const keycap = keyAt(layout, 4, 6);
    expect(keyId(keyAt(plain, 4, 6))).toBe('decimal');
    expect(keyId(keycap)).toBe('constant');
    expect(keycap.width).toBe(1);
    expect(keycap.latex).toBe('+C');
    expect(keycap.command).toEqual(PLUS_C);
    expect(keycap.tooltip).toBe('plus C at the end');
    expect(keycap.class?.split(/\s+/)).toContain('practice-has-alt');
    expect(shiftObject(keycap)).toMatchObject({
      latex: '.',
      command: expectedTyped('.'),
      tooltip: 'decimal point',
    });
    // The long press finds the alternate by the key's id.
    expect(altFor('constant', [...vars], 'antiderivative')).toEqual({ latex: '.', spoken: 'decimal point' });
    expectOtherKeysUnchanged(layout, ['4,3', '4,6']);
  });

  it('puts one wide diverges key in the sec and csc positions of improper questions', () => {
    const [layout] = layoutsFor([...vars], [], 'improper');
    const keycap = keyAt(layout, 2, 1);
    expect(keyAt(layout, 2, 2)).toBe(keycap);
    expect(keyId(keycap)).toBe('diverges');
    expect(keycap.width).toBe(2);
    expect(keycap.latex).toBe('\\text{diverges}');
    expect(keycap.tooltip).toBe('diverges');
    expect(keycap.command).toEqual([
      'insert',
      '\\text{diverges}',
      { focus: true, mode: 'math', format: 'latex', insertionMode: 'replaceAll', selectionMode: 'after' },
    ]);
    expect(keycap.shift).toBeUndefined();
    expect(altFor('diverges', [...vars])).toBeUndefined();
    expect(keycap.class?.split(/\s+/)).not.toContain('practice-has-alt');
    expectOtherKeysUnchanged(layout, ['2,1', '2,2', '4,3']);
  });
});

describe('math keyboard for Limits questions', () => {
  const [plain] = layoutsFor(['x']);
  const [layout] = layoutsFor(['x'], [], 'limit');

  it('puts ∞ and DNE in the sec and csc positions, without a second symbol', () => {
    const infinity = keyAt(layout, 2, 1);
    expect(keyId(infinity)).toBe('infinity');
    expect(infinity.latex).toBe('\\infty');
    expect(infinity.tooltip).toBe('infinity');
    expect(infinity.command).toEqual(expectedInsert('\\infty', 'after'));

    const dne = keyAt(layout, 2, 2);
    expect(keyId(dne)).toBe('dne');
    expect(dne.latex).toBe('\\text{DNE}');
    expect(dne.tooltip).toBe('does not exist');
    expect(dne.command).toEqual([
      'insert',
      '\\text{DNE}',
      { focus: true, mode: 'math', format: 'latex', insertionMode: 'replaceAll', selectionMode: 'after' },
    ]);

    for (const keycap of [infinity, dne]) {
      expect(keycap.width).toBe(1);
      expect(keycap.shift).toBeUndefined();
      expect(altFor(keyId(keycap)!)).toBeUndefined();
      expect(keycap.class?.split(/\s+/)).not.toContain('practice-has-alt');
    }
  });

  it('leaves every other key and position equal to the plain layout', () => {
    layout.rows.forEach((row, rowIndex) => {
      expect(row).toHaveLength(plain.rows[rowIndex].length);
      row.forEach((keycap, index) => {
        if (rowIndex === 1 && index < 2) return;
        expect(keycap, `row ${rowIndex + 1}, key ${index + 1}`).toEqual(plain.rows[rowIndex][index]);
      });
    });
  });

  it('shows x for a question about h, and for both answer kinds', () => {
    const domain: Question['domain'] = { variable: 'h', intervals: [], guards: [] };
    for (const answerKind of ['limit', 'constant'] as const) {
      expect(keyboardVars({ answerKind, domain })).toEqual(['x']);
      expect(layoutsFor(keyboardVars({ answerKind, domain }), [], answerKind)).toEqual([layout]);
    }
  });

  it.each(skillsOf('limits').filter(({ id }) => TEMPLATES[id]).map(({ id }) => id))(
    'is the same for every template of %s',
    (id) => {
      for (const { key } of TEMPLATES[id])
        for (let seed = 0; seed < 5; seed += 1) {
          const question = generateQuestion(id, `keyboard:${key}:${seed}`, { key, ok: () => true });
          expect(
            layoutsFor(keyboardVars(question), question.domain.functions ?? [], question.answerKind),
            question.id,
          ).toEqual([layout]);
        }
    },
  );
});

it('lists every key that replaces the whole answer as a whole-answer word', () => {
  const replacing = MATH_KEYS.filter(({ command }) => JSON.stringify(command).includes('replaceAll'));
  expect(replacing.map(({ latex }) => latex)).toEqual(WHOLE_ANSWER_WORDS);
});

const ANSWER_HEAD_TO_KEY_ID:Record<string, string> = {
  Add: 'plus',
  Negate: 'minus',
  Subtract: 'minus',
  Multiply: 'multiply',
  Divide: 'fraction',
  Power: 'power',
  Sqrt: 'sqrt',
  Exp: 'exponential',
  Sin: 'sin',
  Cos: 'cos',
  Tan: 'tan',
  Sec: 'sec',
  Csc: 'csc',
  Cot: 'cot',
  Ln: 'ln',
  Rational: 'fraction',
  // Second symbols of their keys.
  Abs: 'open',
  Arcsin: 'sin',
  Arctan: 'tan',
};

function fnKeyId(expr: Expr): string | undefined {
  if (!Array.isArray(expr) || expr[0] !== 'Fn') return undefined;
  const [, name, order] = expr;
  if ((name !== 'f' && name !== 'g') || (order !== 0 && order !== 1)) return undefined;
  return `${name}${order === 1 ? 'prime' : ''}`;
}

function collectAnswerHeads(expr: Expr, visit: (head: string, keyId: string | undefined) => void): void {
  if (!Array.isArray(expr)) return;
  const head = expr[0];
  const key = head === 'Fn'
    ? fnKeyId(expr)
    : head === 'Power' && expr[1] === 'ExponentialE'
      ? 'exponential'
      : ANSWER_HEAD_TO_KEY_ID[head];
  visit(head, key);
  expr.slice(1).forEach(part => collectAnswerHeads(part, visit));
}

it('can enter every answer operator head using a primary or alternate key', () => {
  const seedsPerTemplate = 10;
  for (const skill of [...SKILLS, ...skillsOf('integrals')]) {
    TEMPLATES[skill.id].forEach((template, templateIndex) => {
      for (let seedIndex = 0; seedIndex < seedsPerTemplate; seedIndex += 1) {
        const seed = `${skill.id}:template-${templateIndex}:seed-${String(seedIndex).padStart(3, '0')}`;
        const question = generateQuestion(skill.id, seed, {
          key: template.key,
          role: template.role,
          ok: () => true,
        });
        const vars = question.domain.curve ? ['x', 'y'] : [question.domain.variable];
        const [layout] = layoutsFor(vars, question.domain.functions ?? []);
        const availableKeyIds = new Set(layout.rows.flatMap(row => row.flatMap(keycap => {
          const id = keyId(keycap);
          if (!id || !MATH_KEYS.some(key => key.id === id)) return [];
          return [id, ...(shiftObject(keycap)?.command === undefined ? [] : [id])];
        })));

        question.answers.forEach(answer =>
          collectAnswerHeads(answer, (head, id) => {
            expect(id, `Unmapped MathJSON head "${head}" in ${question.id}`).toBeDefined();
            if (id) {
              expect(availableKeyIds, `MathJSON head "${head}" has no keyboard key in ${question.id}`).toContain(id);
            }
          }),
        );
      }
    });
  }
});
