import type { VirtualKeyboardKeycap } from 'mathlive';
import { ERASE, PLUS_C } from './answer-keys';
import type { AnswerKind, Question } from './types';

type Command = VirtualKeyboardKeycap['command'];
const typed = (text: string): Command => ['typedText', text, { focus: true, feedback: true, simulateKeystroke: true }];
const insert = (latex: string, selectionMode: 'after' | 'placeholder' = 'placeholder'): Command => ['insert', latex, { focus: true, mode: 'math', format: 'latex', selectionMode }];
// A word that is a whole answer: its key replaces what is in the field.
const replaceAll = (latex: string): Command => ['insert', latex, { focus: true, mode: 'math', format: 'latex', insertionMode: 'replaceAll', selectionMode: 'after' }];
const DIVERGES = '\\text{diverges}';
const DNE = '\\text{DNE}';
// One delete takes each of these away again (src/main.ts).
export const WHOLE_ANSWER_WORDS: readonly string[] = [DIVERGES, DNE];
// These are the same operations as MathLive's physical-key bindings/shortcuts.
// Do not pass a whole function name to typedText: MathLive 0.110 duplicates it.
export const MATH_KEYS = [
  ...'0123456789'.split('').map(text => ({ id: text, physical: text, latex: text, command: typed(text) })),
  ...['x', 't', 'y', 'z', 'u', 'v', 'w', 'r', 's'].map(text => ({ id: text, physical: text, latex: text, command: typed(text) })),
  { id: 'plus', physical: '+', latex: '+', command: typed('+') },
  { id: 'minus', physical: '-', latex: '-', command: typed('-') },
  { id: 'multiply', physical: '*', latex: '\\cdot', command: typed('*') },
  { id: 'decimal', physical: '.', latex: '.', command: typed('.') },
  { id: 'open', physical: '(', latex: '(', command: typed('(') },
  { id: 'close', physical: ')', latex: ')', command: typed(')') },
  { id: 'fraction', physical: '/', latex: '\\frac{\\placeholder{}}{\\placeholder{}}', command: insert('\\frac{#@}{#?}') },
  { id: 'power', physical: '^', latex: '\\placeholder{}^{\\placeholder{}}', command: 'moveToSuperscript' as Command },
  { id: 'sqrt', physical: 'sqrt', latex: '\\sqrt{\\placeholder{}}', command: insert('\\sqrt{#?}') },
  { id: 'exponential', physical: 'e^', latex: 'e^{\\placeholder{}}', command: insert('e^{#?}') },
  ...['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'arcsin', 'arccos', 'arctan'].map(name => ({
    id: name,
    physical: name,
    latex: `\\${name}`,
    command: insert(`\\${name}\\left(#?\\right)`),
  })),
  { id: 'f', physical: 'f', latex: 'f(\\placeholder{})', command: insert('f\\left(#?\\right)') },
  { id: 'fprime', physical: "f'", latex: "f'(\\placeholder{})", command: insert("f'\\left(#?\\right)") },
  { id: 'g', physical: 'g', latex: 'g(\\placeholder{})', command: insert('g\\left(#?\\right)') },
  { id: 'gprime', physical: "g'", latex: "g'(\\placeholder{})", command: insert("g'\\left(#?\\right)") },
  { id: 'log', physical: 'log', latex: '\\log_{\\placeholder{}}', command: insert('\\log_{#?}') },
  { id: 'theta', physical: 'theta', latex: '\\theta', command: insert('\\theta', 'after') },
  { id: 'pi', physical: 'pi', latex: '\\pi', command: insert('\\pi', 'after') },
  { id: 'constant', physical: 'C', latex: '+C', command: PLUS_C },
  { id: 'infinity', physical: 'infinity', latex: '\\infty', command: insert('\\infty', 'after') },
  { id: 'diverges', physical: 'diverges', latex: DIVERGES, command: replaceAll(DIVERGES) },
  { id: 'dne', physical: 'DNE', latex: DNE, command: replaceAll(DNE) },
];

export const KEYBOARD_COLUMNS = 9;
export type KeyboardKeycap = Omit<Partial<VirtualKeyboardKeycap>, 'width'> & { width: number };
export type KeyboardLayout = { label?: string; displayEditToolbar: boolean; rows: KeyboardKeycap[][] };

const isIntegral = (answerKind?: AnswerKind) =>
  answerKind === 'antiderivative' || answerKind === 'value' || answerKind === 'improper';
const isLimits = (answerKind?: AnswerKind) => answerKind === 'limit' || answerKind === 'constant';

// The variables on the keys. Limits always shows x, also when the question is about h:
// its keyboard is the same for every question, so it gives no hint.
export function keyboardVars({ answerKind, domain }: Pick<Question, 'answerKind' | 'domain'>): string[] {
  if (isLimits(answerKind)) return ['x'];
  return domain.curve ? ['x', 'y'] : [domain.variable];
}

function questionVariable(vars: string[]): string {
  return vars.includes('y') ? 'x' : vars[0] ?? 'x';
}

function variableLatex(variable: string): string {
  return variable === 'theta' ? '\\theta' : variable;
}

export function altFor(id: string, vars: string[] = ['x'], answerKind?: AnswerKind): { latex: string; spoken: string } | undefined {
  const variable = questionVariable(vars);
  const altLetters: Record<string, string> = {
    '7': 'x',
    '8': 'y',
    '9': 'z',
    '4': 'u',
    '5': 'v',
    '6': 'w',
    '1': 'r',
    '2': 's',
    '3': 't',
  };
  if (altLetters[id]) return { latex: altLetters[id], spoken: altLetters[id] };

  if (id === 'sin') return { latex: '\\sin^{-1}', spoken: 'inverse sine' };
  if (id === 'cos') return { latex: '\\cos^{-1}', spoken: 'inverse cosine' };
  if (id === 'tan') return { latex: '\\tan^{-1}', spoken: 'inverse tangent' };
  if (id === 'sec') return { latex: '\\sec^{2}', spoken: 'secant squared' };
  if (id === 'csc') return { latex: '\\csc^{2}', spoken: 'cosecant squared' };
  if (id === 'cot') return { latex: '\\cot^{2}', spoken: 'cotangent squared' };
  if (id === 'fraction') return { latex: '\\div', spoken: 'divide' };
  if (id === 'power') return { latex: '\\placeholder{}^{2}', spoken: 'squared' };
  if (id === 'sqrt') return { latex: `\\sqrt{${variableLatex(variable)}}`, spoken: `square root of ${variable}` };
  if (id === 'open') return { latex: '\\left|\\placeholder{}\\right|', spoken: 'absolute value' };
  if (id === 'exponential') return { latex: 'e', spoken: 'e' };
  if (id === 'ln' && isIntegral(answerKind)) return { latex: '\\ln\\left|\\placeholder{}\\right|', spoken: 'natural log of an absolute value' };
  if (id === 'ln') return { latex: '\\log_{\\placeholder{}}', spoken: 'log base' };
  if (id === '0') return { latex: '\\theta', spoken: 'theta' };
  if (id === 'decimal') return { latex: '\\pi', spoken: 'pi' };
  if (id === 'constant') return { latex: '.', spoken: 'decimal point' };
  return undefined;
}

const actionCommands: Record<string, Command> = {
  left: ['performWithFeedback', 'moveToPreviousChar'],
  right: ['performWithFeedback', 'moveToNextChar'],
  backspace: ERASE,
};
const actionLabels: Record<string, string> = {
  left: '<svg class=svg-glyph><use xlink:href=#svg-arrow-left /></svg>',
  right: '<svg class=svg-glyph><use xlink:href=#svg-arrow-right /></svg>',
  backspace: '<svg class=svg-glyph><use xlink:href=#svg-delete-backward /></svg>',
};

const action = (id: string, tooltip: string, width = 1): KeyboardKeycap => {
  const shortcut = `[${id}]`;
  const command = actionCommands[id];
  const label = actionLabels[id];
  const className = `action hide-shift practice-key-${id}`;
  return {
    key: shortcut,
    label,
    command,
    class: className,
    tooltip,
    width,
    shift: { label, command, class: className, tooltip },
  };
};

const enter = (): KeyboardKeycap => {
  const command: Command = ['insert', '', { insertionMode: 'insertAfter' }];
  const className = 'action practice-enter practice-key-check hide-shift';
  return {
    label: 'Check',
    class: className,
    tooltip: 'check answer',
    width: 2,
    command,
    shift: { label: 'Check', command, class: className, tooltip: 'check answer' },
  };
};

function alternateCommand(id: string, vars: string[], answerKind?: AnswerKind): Command {
  const alternate = altFor(id, vars, answerKind)!;
  const variable = questionVariable(vars);
  if (id === 'sin') return MATH_KEYS.find(item => item.id === 'arcsin')!.command;
  if (id === 'cos') return MATH_KEYS.find(item => item.id === 'arccos')!.command;
  if (id === 'tan') return MATH_KEYS.find(item => item.id === 'arctan')!.command;
  if (id === 'sec' || id === 'csc' || id === 'cot') return insert(`${alternate.latex}\\left(#?\\right)`);
  if (id === 'fraction') return insert('\\div', 'after');
  if (id === 'power') return insert('#@^{2}', 'after');
  if (id === 'sqrt') return insert(`\\sqrt{${variableLatex(variable)}}`, 'after');
  if (id === 'open') return insert('\\left|#?\\right|');
  // Alts run while MathLive is shifted, and shifted typedText capitalises letters (e → E),
  // so letter alts insert LaTeX instead (plan R13).
  if (id === 'exponential') return insert('e', 'after');
  if (id === 'ln') return insert(isIntegral(answerKind) ? '\\ln\\left|#?\\right|' : '\\log_{#?}');
  if (id === '0') return MATH_KEYS.find(item => item.id === 'theta')!.command;
  if (id === 'constant') return MATH_KEYS.find(item => item.id === 'decimal')!.command;
  if (id === 'decimal') return MATH_KEYS.find(item => item.id === 'pi')!.command;
  return insert(alternate.latex, 'after');
}

// Faces too wide for the normal key size; the class makes them smaller.
const templateKeyIds = new Set(['f', 'fprime', 'g', 'gprime', 'diverges', 'dne']);

function keyFor(id: string, vars: string[], answerKind?: AnswerKind, width = 1): KeyboardKeycap {
  const item = MATH_KEYS.find(item => item.id === id)!;
  const alternate = altFor(id, vars, answerKind);
  const classNames = [`practice-key-${id}`];
  if (templateKeyIds.has(id)) classNames.push('practice-key-template');
  if (alternate) classNames.push('practice-has-alt');
  // The two second functions that a phone prints on the key.
  if (id === 'power' || (id === 'ln' && isIntegral(answerKind))) classNames.push('practice-mark');
  if (item.physical.length > 2) classNames.push('small');

  const keycap: KeyboardKeycap = {
    latex: item.latex,
    command: item.command,
    width,
    class: classNames.join(' '),
    tooltip: ({
      plus: 'plus', minus: 'minus', multiply: 'times', decimal: 'decimal point',
      open: 'left parenthesis', close: 'right parenthesis', fraction: 'fraction',
      power: 'power', sqrt: 'square root', exponential: 'e to the power',
      sin: 'sine with brackets', cos: 'cosine with brackets', tan: 'tangent with brackets',
      sec: 'secant with brackets', csc: 'cosecant with brackets', cot: 'cotangent with brackets', f: 'f of', fprime: 'f prime of', g: 'g of', gprime: 'g prime of',
      ln: 'natural log with brackets', log: 'log base', theta: 'theta', pi: 'pi',
      constant: 'plus C at the end', dne: 'does not exist',
    } as Record<string, string>)[id] ?? id,
  };

  if (alternate) {
    const altClassNames = [`practice-key-${id}`, 'practice-has-alt', 'practice-alt-on'];
    if (item.physical.length > 2) altClassNames.push('small');
    keycap.shift = {
      latex: alternate.latex,
      command: alternateCommand(id, vars, answerKind),
      class: altClassNames.join(' '),
      tooltip: alternate.spoken,
    };
  }
  return keycap;
}

const shiftLabel = [
  '<svg class="practice-shift-off" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.5 3.8 12.2h4.6v5.3h7.2v-5.3h4.6z" /></svg>',
  '<svg class="practice-shift-on" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.5 3.8 12.2h4.6v5.3h7.2v-5.3h4.6z" /></svg>',
  '<svg class="practice-shift-lock" viewBox="0 0 24 26" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.5 3.8 12.2h4.6v5.3h7.2v-5.3h4.6z" /><rect x="8.4" y="20.5" width="7.2" height="2.2" rx="0.6" /></svg>',
].join('');

const shiftKey = (): KeyboardKeycap => ({
  class: 'shift practice-shift',
  tooltip: 'shift',
  label: shiftLabel,
  width: 1,
});

export function layoutsFor(vars: string[], functions: string[] = [], answerKind?: AnswerKind): KeyboardLayout[] {
  const key = (id: string, width?: number) => keyFor(id, vars, answerKind, width);
  const variable = questionVariable(vars);
  const abstract = functions.length > 0;
  const secAndCsc = answerKind === 'improper'
    ? [key('diverges', 2)]
    : isLimits(answerKind)
    ? [key('infinity'), key('dne')]
    : [key(abstract ? 'f' : 'sec'), key(abstract ? 'fprime' : 'csc')];
  return [{
    displayEditToolbar: true,
    rows: [
      [key('sin'), key('cos'), key(abstract ? 'g' : 'tan'), key('7'), key('8'), key('9'), key('fraction'), key(variable), shiftKey()],
      [...secAndCsc, key(abstract ? 'gprime' : 'cot'), key('4'), key('5'), key('6'), key('multiply'), key('power'), key('sqrt')],
      [key('open'), key('close'), key('exponential'), key('1'), key('2'), key('3'), key('minus'), action('backspace', 'delete', 2)],
      [action('left', 'move left'), action('right', 'move right'), key('ln'), key('0', 2), key(answerKind === 'antiderivative' ? 'constant' : 'decimal'), key('plus'), enter()],
    ],
  }];
}

export const mathKeyboardLayouts = layoutsFor(['x']);
