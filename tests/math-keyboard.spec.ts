import { test, expect, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MATH_KEYS } from '../src/math-keyboard';
import type { AnswerKind, Expr } from '../src/types';
import { openSavedQuestion as openSaved } from './helpers/saved-question';

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mathLiveScript = path.join(repoDir, 'node_modules/mathlive/mathlive.js');

type MathState = {
  value: string;
  latex: string;
  selection: number[][];
  position: number;
  lastOffset: number;
};

async function installMathLive(page: Page): Promise<void> {
  await page.setContent('<math-field id="mf"></math-field>');
  await page.addScriptTag({ path: mathLiveScript });
  await page.waitForFunction(() => customElements.get('math-field'));
}

async function freshMathfield(
  page: Page,
  value: string,
  selectAll = false,
): Promise<void> {
  // Replacing the element clears MathLive's private inline-shortcut buffer.
  // Reusing a field after typing `sin` would make a following one-character
  // operation observe stale buffer state and produce a false comparison.
  await page.evaluate(({ value: nextValue, selectAll: shouldSelectAll }) => {
    const old = document.querySelector('#mf');
    if (!old) throw new Error('MathLive field is missing.');
    // Complete MathLive's blur lifecycle before disposing the old editor.
    (old as HTMLElement).blur();
    const field = document.createElement('math-field') as HTMLElement & {
      value: string;
      lastOffset: number;
      position: number;
      selection: [number, number];
    };
    field.id = 'mf';
    old.replaceWith(field);
    field.value = nextValue;
    if (shouldSelectAll && nextValue) field.selection = [0, field.lastOffset];
    else field.position = field.lastOffset;
    field.focus();
  }, { value, selectAll });
}

async function state(page: Page): Promise<MathState> {
  return page.locator('#mf').evaluate((element) => {
    const field = element as HTMLElement & {
      value: string;
      getValue(format: 'latex'): string;
      selection: { ranges: number[][] };
      position: number;
      lastOffset: number;
    };
    return {
      value: field.value,
      latex: field.getValue('latex'),
      selection: field.selection.ranges,
      position: field.position,
      lastOffset: field.lastOffset,
    };
  });
}

async function physical(page: Page, text: string): Promise<MathState> {
  await page.locator('#mf').focus();
  await page.keyboard.type(text);
  return state(page);
}

async function execute(page: Page, command: unknown): Promise<MathState> {
  await page.locator('#mf').evaluate((element, commandValue) => {
    const field = element as HTMLElement & {
      executeCommand(commandToRun: unknown): boolean;
    };
    field.executeCommand(commandValue);
  }, command);
  return state(page);
}

async function append(page: Page, text = 'z'): Promise<MathState> {
  return physical(page, text);
}

async function openPracticeKeyboard(page: Page): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  const field = page.locator('math-field').first();
  await field.waitFor({ state: 'visible' });
  await field.focus();
  await page.evaluate(() => window.mathVirtualKeyboard.show());
  await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
}

function appKeyboardKey(page: Page, id: string) {
  const keyClass = id === 'shift' ? 'practice-shift' : `practice-key-${id}`;
  return page.locator(`.ML__keyboard .MLK__layer.is-visible .${keyClass}`);
}

async function pointerPressKey(
  page: Page,
  id: string,
  holdMs = 60,
  moveBy?: { x: number; y: number },
): Promise<void> {
  const key = appKeyboardKey(page, id);
  await expect(key).toBeVisible();
  const box = await key.boundingBox();
  if (!box) throw new Error(`Math keyboard key ${id} has no visible box.`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    await page.waitForTimeout(holdMs);
    if (moveBy) await page.mouse.move(x + moveBy.x, y + moveBy.y, { steps: 5 });
  } finally {
    await page.mouse.up();
  }
  await page.waitForTimeout(180);
}

async function valueOf(page: Page): Promise<string> {
  return page.locator('math-field').first().evaluate((element) =>
    (element as HTMLElement & { value: string }).value,
  );
}

async function setValue(page: Page, value: string): Promise<void> {
  await page.locator('math-field').first().evaluate((element, nextValue) => {
    const field = element as HTMLElement & { value: string; position: number; lastOffset: number };
    field.value = nextValue as string;
    field.position = field.lastOffset;
  }, value);
}

async function shiftPressCount(page: Page): Promise<number> {
  return page.evaluate(() =>
    (window.mathVirtualKeyboard as typeof window.mathVirtualKeyboard & { shiftPressCount: number })
      .shiftPressCount,
  );
}

// Opens the app on a saved Integrals question about 1/x.
async function openIntegralQuestion(
  page: Page,
  answerKind: AnswerKind,
  primarySkill: string,
  answer: Expr,
): Promise<void> {
  await openSavedQuestion(page, 'integrals', {
    answerKind,
    id: `keyboard-e2e:${answerKind}`,
    seed: 'keyboard-e2e',
    generatorVersion: 'test',
    template: 0,
    templateKey: `${primarySkill}.basic.test`,
    role: 'basic',
    family: primarySkill,
    level: 1,
    primarySkill,
    supportingSkills: [],
    requiredSkills: [primarySkill],
    title: 'Find the integral',
    prompt: answerKind === 'improper' ? '\\int_1^{\\infty}\\frac{1}{x}\\,dx' : '\\int\\frac{1}{x}\\,dx',
    source: [['Divide', 1, 'x']],
    answers: [answer],
    labels: ['I'],
    domain: { variable: 'x', intervals: [[-2.5, -0.2], [0.2, 2.5]], guards: [] },
    domainText: '',
    hints: ['', '', ''],
    hintMath: '',
    steps: [],
    signature: `keyboard-e2e:${answerKind}`,
  });
}

// Opens the app on a saved Limits question about h.
async function openLimitQuestion(
  page: Page,
  primarySkill: string,
  prompt: string,
  source: Expr,
  answer: Expr,
): Promise<void> {
  await openSavedQuestion(page, 'limits', {
    answerKind: 'limit',
    limit: { point: 0, form: 'one' },
    id: `keyboard-e2e:${primarySkill}`,
    seed: 'keyboard-e2e',
    generatorVersion: 'test',
    template: 0,
    templateKey: `${primarySkill}.basic.test`,
    role: 'basic',
    family: primarySkill,
    level: 1,
    primarySkill,
    supportingSkills: [],
    requiredSkills: [primarySkill],
    title: 'Find the limit',
    prompt,
    source: [source],
    answers: [answer],
    labels: ['Limit'],
    domain: { variable: 'h', intervals: [[-0.5, -0.1], [0.1, 0.5]], guards: [] },
    domainText: 'Give the exact value, ∞, −∞ or DNE.',
    hints: ['', '', ''],
    hintMath: '',
    steps: [],
    signature: `keyboard-e2e:${primarySkill}`,
  });
}
async function openSavedQuestion(...args: Parameters<typeof openSaved>): Promise<void> {
  await openSaved(...args);
  const field = args[0].locator('math-field');
  await expect(field).toBeVisible();
  await field.focus();
  await expect(field).toBeFocused();
}
const openMinusInfinityQuestion = (page: Page) =>
  openLimitQuestion(page, 'lim.pole', '\\lim_{h\\to 0} \\frac{-1}{h^2}', ['Divide', -1, ['Power', 'h', 2]], ['Negate', 'Infinity']);
const openDneQuestion = (page: Page) =>
  openLimitQuestion(page, 'lim.abs', '\\lim_{h\\to 0} \\frac{|h|}{h}', ['Divide', ['Abs', 'h'], 'h'], 'DNE');

async function showKeyboard(page: Page): Promise<void> {
  await page.evaluate(() => window.mathVirtualKeyboard.show());
  await expect(page.locator('.ML__keyboard .MLK__layer.is-visible')).toBeVisible();
  // MathLive connects a focused field to its keyboard 60 ms later and drops earlier keys.
  await page.waitForTimeout(300);
}

test('an antiderivative question is answered with the +C key', async ({ page }) => {
  await openIntegralQuestion(page, 'antiderivative', 'int.power', ['Ln', ['Abs', 'x']]);
  await showKeyboard(page);
  await expect(appKeyboardKey(page, 'decimal')).toHaveCount(0);
  await expect(appKeyboardKey(page, 'constant')).toHaveAttribute('aria-label', 'plus C at the end');

  // The decimal point is its second function.
  for (const [id, hold] of [['2', 60], ['constant', 600], ['5', 60]] as const) await pointerPressKey(page, id, hold);
  expect(await valueOf(page)).toBe('2.5');
  await setValue(page, '');

  // ln|▫| is the second function of ln. +C goes to the end, also from inside the bars.
  await pointerPressKey(page, 'ln', 600);
  await pointerPressKey(page, 'x');
  await pointerPressKey(page, 'constant');
  expect(await valueOf(page)).toBe('\\ln\\left|x\\right|+C');
  // A second press adds nothing.
  await pointerPressKey(page, 'constant');
  expect(await valueOf(page)).toBe('\\ln\\left|x\\right|+C');
  await pointerPressKey(page, 'check');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('a function key opens its brackets, and one delete takes the empty ones away', async ({ page }) => {
  await openPracticeKeyboard(page);
  await page.waitForTimeout(300);
  await setValue(page, '');
  // The habit of pressing ( after sin does no harm.
  for (const id of ['sin', 'open', '3', 'x', 'close', 'multiply', '2']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('\\sin\\left(3x\\right)\\cdot2');

  await setValue(page, '5+');
  await pointerPressKey(page, 'cos');
  expect(await valueOf(page)).toBe('5+\\cos\\left(\\placeholder{}\\right)');
  await pointerPressKey(page, 'backspace');
  expect(await valueOf(page)).toBe('5+');

  // The arrow leaves the brackets, and at the end of the answer the caret stays in the field.
  await setValue(page, '');
  for (const id of ['ln', 'x', 'right', 'right', 'right', 'plus', '1']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('\\ln\\left(x\\right)+1');
  await expect(page.locator('math-field').first()).toBeFocused();
});

test('holding the power key squares, and e keeps every digit in its exponent', async ({ page }) => {
  await openPracticeKeyboard(page);
  await page.waitForTimeout(300);
  await setValue(page, '');
  await pointerPressKey(page, 'x');
  await pointerPressKey(page, 'power', 600);
  await pointerPressKey(page, 'plus');
  await pointerPressKey(page, '1');
  expect(await valueOf(page)).toBe('x^2+1');
  await setValue(page, '');
  for (const id of ['exponential', '3', 'x', 'right', 'plus', '1']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('e^{3x}+1');
  await setValue(page, '');
  for (const id of ['x', 'power', '3', 'plus', '1']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('x^3+1');
});

test('delete takes back one key at a time, also in front of empty brackets', async ({ page }) => {
  await openPracticeKeyboard(page);
  await page.waitForTimeout(300);
  await setValue(page, '');
  for (const id of ['open', 'close', '2', 'x', 'backspace', 'backspace']) await pointerPressKey(page, id);
  expect((await valueOf(page)).replace('\\placeholder{}', '')).toBe('\\left(\\right)');
  for (const [keys, left] of [
    [['2', 'multiply', 'sqrt', 'backspace'], '2\\cdot'],
    [['3', 'x', 'plus', 'sin', 'backspace'], '3x+'],
  ] as const) {
    await setValue(page, '');
    for (const id of keys) await pointerPressKey(page, id);
    expect((await valueOf(page)).trim()).toBe(left);
  }
});

test('a key works after a tap elsewhere has taken the caret away', async ({ page }) => {
  await openPracticeKeyboard(page);
  await page.waitForTimeout(300);
  await setValue(page, '');
  await pointerPressKey(page, '4');
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.evaluate(() => window.mathVirtualKeyboard.show());
  await pointerPressKey(page, 'x');
  expect(await valueOf(page)).toBe('4x');
  await expect(page.locator('math-field').first()).toBeFocused();
});

test('the diverges key replaces the whole answer and is graded as the word', async ({ page }) => {
  await openIntegralQuestion(page, 'improper', 'int.imp-inf', 'Diverges');
  await showKeyboard(page);
  for (const id of ['sec', 'csc']) await expect(appKeyboardKey(page, id)).toHaveCount(0);
  const key = appKeyboardKey(page, 'diverges');
  await expect(key).toHaveAttribute('aria-label', 'diverges');

  // The word fits its key on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 700 });
  const spare = await key.evaluate((element) => {
    const face = element.querySelector('.ML__latex')!.getBoundingClientRect();
    return element.getBoundingClientRect().width - face.width;
  });
  expect(spare).toBeGreaterThanOrEqual(4);
  await page.setViewportSize({ width: 390, height: 844 });

  // The cursor is inside the fraction, and Shift is on: the key still replaces everything.
  for (const id of ['1', 'plus', '2', 'fraction', '3', 'shift', 'diverges']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('\\text{diverges}');
  expect(await shiftPressCount(page)).toBe(0);
  // One press of the delete key takes the whole word away.
  await pointerPressKey(page, 'backspace');
  expect(await valueOf(page)).toBe('');
  // The field writes mathematics again, not text.
  for (const id of ['5', 'plus']) await pointerPressKey(page, id);
  await page.keyboard.type('3');
  expect(await valueOf(page)).toBe('5+3');
  await pointerPressKey(page, 'diverges');
  await pointerPressKey(page, 'check');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('C typed on a physical keyboard is graded as the constant', async ({ page }) => {
  await openIntegralQuestion(page, 'antiderivative', 'int.power', ['Ln', ['Abs', 'x']]);
  await page.keyboard.type('ln', { delay: 20 });
  // A bar needs a real Shift: type('|') sends Backslash alone, which opens MathLive's LaTeX mode.
  await page.keyboard.press('Shift+Backslash');
  await page.keyboard.type('x');
  await page.keyboard.press('Shift+Backslash');
  await page.keyboard.type('+');
  await page.keyboard.press('Shift+KeyC');
  await expect.poll(() => valueOf(page)).toBe('\\ln\\left|x\\right|+C');
  await page.keyboard.press('Enter');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('diverges typed on a physical keyboard is graded as the word', async ({ page }) => {
  await openIntegralQuestion(page, 'improper', 'int.imp-inf', 'Diverges');
  await page.keyboard.type('diverges', { delay: 20 });
  await expect.poll(() => valueOf(page)).toBe('diverges');
  await page.keyboard.press('Enter');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('minus and then the ∞ key is graded as −∞', async ({ page }) => {
  await openMinusInfinityQuestion(page);
  await showKeyboard(page);
  for (const id of ['sec', 'csc', 'h']) await expect(appKeyboardKey(page, id)).toHaveCount(0);
  await expect(appKeyboardKey(page, 'x')).toBeVisible();
  await expect(appKeyboardKey(page, 'infinity')).toHaveAttribute('aria-label', 'infinity');

  for (const id of ['minus', 'infinity']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('-\\infty');
  await pointerPressKey(page, 'check');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('the DNE key replaces the whole answer and one delete takes it away', async ({ page }) => {
  await openDneQuestion(page);
  await showKeyboard(page);
  const key = appKeyboardKey(page, 'dne');
  await expect(key).toHaveAttribute('aria-label', 'does not exist');

  // The word fits its key on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 700 });
  const spare = await key.evaluate((element) => {
    const face = element.querySelector('.ML__latex')!.getBoundingClientRect();
    return element.getBoundingClientRect().width - face.width;
  });
  expect(spare).toBeGreaterThanOrEqual(4);
  await page.setViewportSize({ width: 390, height: 844 });

  for (const id of ['3', 'minus', 'dne']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('\\text{DNE}');
  await pointerPressKey(page, 'backspace');
  expect(await valueOf(page)).toBe('');
  // The field writes mathematics again, not text.
  for (const id of ['1', 'fraction', '2']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toBe('\\frac12');
  await pointerPressKey(page, 'check');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'incorrect');

  await pointerPressKey(page, 'dne');
  expect(await valueOf(page)).toBe('\\text{DNE}');
  await pointerPressKey(page, 'check');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('-oo typed on a physical keyboard is graded as −∞', async ({ page }) => {
  await openMinusInfinityQuestion(page);
  await page.keyboard.type('-oo', { delay: 20 });
  await expect.poll(() => valueOf(page)).toBe('-\\infty');
  await page.keyboard.press('Enter');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('does not exist typed on a physical keyboard is graded as DNE', async ({ page }) => {
  await openDneQuestion(page);
  await page.keyboard.type('does not exist', { delay: 20 });
  // MathLive turns "not" into ¬; the grader reads it back.
  await expect.poll(() => valueOf(page)).toBe('does\\neg exist');
  await page.keyboard.press('Enter');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
});

test('custom math keys match physical input in every editing context',async ({ page }) => {
  // This single matrix exercises hundreds of cases (including continuation), not one interaction.
  // CI runners need a larger total budget; per-action and assertion limits stay unchanged.
  test.setTimeout(120_000);
  await installMathLive(page);
  const initials = ['', 'x', 'x+1', '(x+1)', '\\sin(x)'];
  // f, fprime, g and gprime insert a template with a selected placeholder, which typing cannot reproduce.
  // diverges and dne replace the whole answer with a text run; typing the word adds plain letters.
  // The function keys and e^▫ open their brackets or box, and +C goes to the end of the answer.
  const untypedKeyIds = new Set([
    'f', 'fprime', 'g', 'gprime', 'diverges', 'dne', 'constant',
    'exponential', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'arcsin', 'arccos', 'arctan',
  ]);

  for (const key of MATH_KEYS) {
    if (untypedKeyIds.has(key.id)) continue;
    for (const initial of initials) {
      for (const selectAll of [false, true]) {
        if (selectAll && !initial) continue;

        await freshMathfield(page, initial, selectAll);
        const physicalState = await physical(page, key.physical);
        const physicalAfterAppend = await append(page);

        await freshMathfield(page, initial, selectAll);
        const commandState = await execute(page, key.command);
        const commandAfterAppend = await append(page);

        expect(commandState, `${key.id} on ${JSON.stringify(initial)} selection=${selectAll}`).toEqual(physicalState);
        expect(commandAfterAppend, `${key.id} append on ${JSON.stringify(initial)} selection=${selectAll}`).toEqual(physicalAfterAppend);
      }
    }
  }
});

test('digit entry preserves smart superscript exit', async ({ page }) => {
  await installMathLive(page);

  await freshMathfield(page, 'x^{}');
  await page.locator('#mf').evaluate((element) => {
    (element as HTMLElement & { position: number }).position = 2;
  });
  const physicalState = await physical(page, '2');
  const physicalAfterAppend = await append(page, 'y');

  await freshMathfield(page, 'x^{}');
  await page.locator('#mf').evaluate((element) => {
    (element as HTMLElement & { position: number }).position = 2;
  });
  const commandState = await execute(page, MATH_KEYS.find((key) => key.id === '2')?.command);
  const commandAfterAppend = await append(page, 'y');

  expect(commandState).toEqual(physicalState);
  expect(commandAfterAppend).toEqual(physicalAfterAppend);
});

test('MathLive 0.110 shiftPressCount setter re-renders keycaps for the long-press bridge', async ({ page }) => {
  await openPracticeKeyboard(page);
  const result = await page.evaluate(() => {
    const keyboard = window.mathVirtualKeyboard as typeof window.mathVirtualKeyboard & {
      shiftPressCount: number;
      _shiftPressCount?: number;
    };
    const key = document.querySelector<HTMLElement>(
      '.ML__keyboard .MLK__layer.is-visible .practice-key-9',
    );
    if (!key) throw new Error('Could not find the 9 keycap for the MathLive upgrade guard.');
    if (!('_shiftPressCount' in keyboard)) return { hasInternalField: false };

    keyboard.shiftPressCount = 0;
    const primaryFace = key.innerHTML;
    keyboard.shiftPressCount = 1;
    const shiftedFace = key.innerHTML;
    const shiftedTooltip = key.dataset.tooltip;
    keyboard.shiftPressCount = 0;
    return { hasInternalField: true, primaryFace, shiftedFace, shiftedTooltip };
  });

  expect(
    result.hasInternalField,
    "MathLive upgrade guard: long press writes `_shiftPressCount`; re-review the bridge before upgrading MathLive.",
  ).toBe(true);
  if (!result.hasInternalField) return;
  expect(
    result.shiftedFace,
    'MathLive shiftPressCount must re-render the keycap face used by one-shot Shift and long press.',
  ).not.toBe(result.primaryFace);
  expect(result.shiftedTooltip).toBe('z');
  expect(await shiftPressCount(page)).toBe(0);
});

test('one-shot Shift, lock, and unlock use the lowercase alternate layer', async ({ page }) => {
  await openPracticeKeyboard(page);
  const shift = appKeyboardKey(page, 'shift');
  const keyboard = page.locator('.ML__keyboard');

  await pointerPressKey(page, 'shift');
  await expect(shift).toHaveAttribute('aria-pressed', 'true');
  await expect(appKeyboardKey(page, '7')).toHaveClass(/practice-alt-on/);
  const plusOpacity = await appKeyboardKey(page, 'plus').evaluate((key) => getComputedStyle(key).opacity);
  expect(plusOpacity).toBe('1');
  await pointerPressKey(page, '9');
  expect(await valueOf(page)).toBe('z');
  expect(await shiftPressCount(page)).toBe(0);
  await expect(shift).toHaveAttribute('aria-pressed', 'false');

  await setValue(page, '');
  await pointerPressKey(page, 'shift');
  await pointerPressKey(page, 'shift');
  await expect(keyboard).toHaveClass(/is-caps-lock/);
  await expect(shift).toHaveAttribute('aria-pressed', 'true');
  await pointerPressKey(page, '7');
  await pointerPressKey(page, '8');
  expect(await valueOf(page)).toBe('xy');
  expect(await shiftPressCount(page)).toBe(2);

  await pointerPressKey(page, 'shift');
  await expect(keyboard).not.toHaveClass(/is-caps-lock/);
  await expect(shift).toHaveAttribute('aria-pressed', 'false');
  expect(await shiftPressCount(page)).toBe(0);
});

test('long press inserts alts, cancels after moving away, and exposes its bubble', async ({ page }) => {
  await openPracticeKeyboard(page);

  await pointerPressKey(page, '7', 80);
  expect(await valueOf(page)).toBe('7');
  expect(await shiftPressCount(page)).toBe(0);

  await setValue(page, '');
  await pointerPressKey(page, '7', 600);
  expect(await valueOf(page)).toBe('x');
  expect(await shiftPressCount(page)).toBe(0);

  await setValue(page, '');
  await pointerPressKey(page, 'sin', 600);
  expect(await valueOf(page)).toBe('\\arcsin\\left(\\placeholder{}\\right)');
  expect(await shiftPressCount(page)).toBe(0);

  await setValue(page, '');
  await pointerPressKey(page, '7', 600, { x: 0, y: -120 });
  expect(await valueOf(page)).toBe('');
  expect(await shiftPressCount(page)).toBe(0);
  await pointerPressKey(page, '8', 80);
  expect(await valueOf(page)).toBe('8');
  expect(await shiftPressCount(page)).toBe(0);

  await setValue(page, '');
  await pointerPressKey(page, 'plus', 600);
  expect(await valueOf(page)).toBe('+');
  expect(await shiftPressCount(page)).toBe(0);
  await expect(page.locator('.practice-alt-bubble')).toHaveCount(0);

  await setValue(page, '');
  const sin = appKeyboardKey(page, 'sin');
  const box = await sin.boundingBox();
  if (!box) throw new Error('The sin key has no visible box for the bubble assertion.');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try {
    await page.waitForTimeout(600);
    await expect(page.locator('.practice-alt-bubble')).toBeVisible();
  } finally {
    await page.mouse.up();
  }
  await expect(page.locator('.practice-alt-bubble')).toHaveCount(0);
  expect(await valueOf(page)).toBe('\\arcsin\\left(\\placeholder{}\\right)');
  expect(await shiftPressCount(page)).toBe(0);
});

test('Shift leaves delete, cursor-left, and Check actions unchanged', async ({ page }) => {
  await openPracticeKeyboard(page);
  const field = page.locator('math-field').first();

  await setValue(page, 'x+1');
  await pointerPressKey(page, 'shift');
  await pointerPressKey(page, 'backspace');
  expect(await valueOf(page)).toBe('x+');
  expect(await shiftPressCount(page)).toBe(0);

  await setValue(page, 'x+1');
  const beforePosition = await field.evaluate((element) =>
    (element as HTMLElement & { position: number }).position,
  );
  await pointerPressKey(page, 'shift');
  await pointerPressKey(page, 'left');
  expect(await valueOf(page)).toBe('x+1');
  const afterPosition = await field.evaluate((element) =>
    (element as HTMLElement & { position: number }).position,
  );
  expect(afterPosition).toBeLessThan(beforePosition);
  expect(await shiftPressCount(page)).toBe(0);

  await setValue(page, '');
  await pointerPressKey(page, 'shift');
  await pointerPressKey(page, 'check');
  await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'invalid');
  await expect(page.locator('#answer-message')).toContainText('Enter an answer first.');
  expect(await valueOf(page)).toBe('');
  expect(await shiftPressCount(page)).toBe(0);
  await expect(appKeyboardKey(page, 'shift')).toHaveAttribute('aria-pressed', 'false');
});

// A phone prints only the alt of the power key, and of ln in Integrals (F16.6); MathLive hides its corner label only below 415 px,
// which a phone-only check missed (R18). From 700 px the owner wants a faint label (round 14),
// never on arrows, delete or Check.
test('a phone prints only ▫² on the power key, 700 px and more every alt, and never on action keys', async ({ page }) => {
  await openPracticeKeyboard(page);
  const keysWithAlt = await page.locator('.ML__keyboard .MLK__layer.is-visible .practice-has-alt').count();
  expect(keysWithAlt).toBeGreaterThan(0);
  for (const [width, expected] of [[390, 1], [600, 1], [700, keysWithAlt], [1280, keysWithAlt]] as const) {
    await page.setViewportSize({ width, height: 844 });
    const printed = await page.evaluate(() =>
      [...document.querySelectorAll('.ML__keyboard .MLK__layer.is-visible .MLK__shift')]
        .filter((label) => getComputedStyle(label).display !== 'none')
        .map((label) => label.parentElement!.className),
    );
    expect(printed, `alt labels printed on keys at ${width} px`).toHaveLength(expected);
    expect(printed.some((name) => name.includes('practice-key-power'))).toBe(true);
    expect(printed.some((name) => /(^|\s)(hide-shift|action)(\s|$)/.test(name))).toBe(false);
  }
});

// iOS Safari sends a compatibility mouseup after a finger tap even though MathLive cancels
// pointerdown, and MathLive resets shift on any window mouseup (plan R19). Touch emulation
// doesn't produce that mouseup, so the test sends one.
test('a finger tap on shift survives the compatibility mouseup iOS sends', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await openPracticeKeyboard(page);
    const shift = appKeyboardKey(page, 'shift');
    const box = (await shift.boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await shift.dispatchEvent('mouseup', { bubbles: true });
    expect(await shiftPressCount(page)).toBe(1);
    await expect(shift).toHaveAttribute('aria-pressed', 'true');
    // A mouseup outside the keyboard still cancels a one-shot shift.
    await page.locator('.question-body h2').dispatchEvent('mouseup', { bubbles: true });
    expect(await shiftPressCount(page)).toBe(0);
  } finally {
    await context.close();
  }
});

// On an iPhone with Safari's floating address bar, MathLive's fixed layer at height: 100% was
// 13 px taller than the visible area, hiding most of the last row. The layer now follows
// window.innerHeight (task 2026-09-27-iphone-viewport-storage R1).
test('the keyboard layer follows the visible height, so the last row stays on screen', async ({ page }) => {
  await openPracticeKeyboard(page);
  for (const height of [844, 700, 760]) {
    await page.setViewportSize({ width: 390, height });
    // Emulated browsers never make 100% taller than innerHeight, so also check the mechanism:
    // the variable tracks innerHeight and the layer takes its height from it.
    await expect.poll(() => page.evaluate(() =>
      document.documentElement.style.getPropertyValue('--practice-viewport-height'),
    )).toBe(`${height}px`);
    // Set and read in one step, so a late resize event can't reset the variable in between.
    expect(await page.evaluate(() => {
      document.documentElement.style.setProperty('--practice-viewport-height', '500px');
      return Math.round(document.querySelector<HTMLElement>('body > .ML__keyboard')!.getBoundingClientRect().height);
    })).toBe(500);
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await expect.poll(() => page.evaluate(() => {
      const layer = document.querySelector<HTMLElement>('body > .ML__keyboard')!.getBoundingClientRect();
      return Math.round(layer.height) - window.innerHeight;
    })).toBe(0);
    const overshoot = await page.evaluate(() =>
      document.querySelector('.ML__keyboard .MLK__plate')!.getBoundingClientRect().bottom - window.innerHeight,
    );
    // MathLive's plate border sits 1 px past the layer in every browser; more means the row is cut.
    expect(overshoot).toBeLessThanOrEqual(1);
  }
});

// MathLive measures the key block when it builds the keyboard; our top-row buttons made that row
// grow afterwards (32 → 44 px), so after a few questions the stale height pushed the last row
// 13 px below the screen (task 2026-09-27-iphone-viewport-storage R4).
test('the key block stays on screen across several questions', async ({ page }) => {
  await openPracticeKeyboard(page);
  for (let question = 1; question <= 4; question += 1) {
    const geometry = () => page.evaluate(() => {
      const plate = document.querySelector('.ML__keyboard .MLK__plate')!.getBoundingClientRect();
      const backdrop = document.querySelector('.ML__keyboard .MLK__backdrop')!.getBoundingClientRect();
      return { overshoot: plate.bottom - window.innerHeight, backdropGap: window.innerHeight - backdrop.bottom };
    });
    // On a busy computer the keyboard can still be sliding in.
    await expect.poll(async () => (await geometry()).overshoot, `key block past the screen on question ${question}`).toBeLessThanOrEqual(1);
    expect(Math.abs((await geometry()).backdropGap), `backdrop not at the bottom on question ${question}`).toBeLessThanOrEqual(1);
    // Skip rebuilds the keyboard for the next question without depending on the answer.
    const prompt = await page.locator('.question-body .formula').first().getAttribute('aria-label');
    await page.locator('.ML__keyboard .kb-tool[data-act="skip"]').click();
    await expect.poll(() => page.locator('.question-body .formula').first().getAttribute('aria-label')).not.toBe(prompt);
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await page.waitForTimeout(300);
  }
});

// On an iPhone the page jolted when a key left a superscript or root placeholder selected:
// MathLive scrolled the page after every key. The practice page now scrolls only when the
// keyboard really covers the answer (task 2026-09-27-iphone-viewport-storage R5).
test('typing a power or a root does not scroll the page unless the keyboard covers the answer', async ({ page }) => {
  await openPracticeKeyboard(page);
  await page.evaluate(() => {
    const calls: string[] = [];
    (window as unknown as { scrollCalls: string[] }).scrollCalls = calls;
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element, ...args: Parameters<Element['scrollIntoView']>) {
      if (this.localName === 'math-field') calls.push('scrollIntoView');
      return original.apply(this, args);
    };
  });
  const scrollY = await page.evaluate(() => window.scrollY);
  for (const id of ['x', 'power', '2', 'sqrt', 'x']) await pointerPressKey(page, id);
  expect(await valueOf(page)).toContain('\\sqrt');
  expect(await page.evaluate(() => (window as unknown as { scrollCalls: string[] }).scrollCalls)).toEqual([]);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

  // Push the answer under the keyboard: the next key still brings it back into view.
  await page.evaluate(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '700px';
    document.getElementById('answer-fields')!.before(spacer);
    window.scrollTo(0, 0);
  });
  const covered = await page.evaluate(() =>
    document.querySelector('math-field')!.getBoundingClientRect().bottom > window.mathVirtualKeyboard.boundingRect.top,
  );
  expect(covered).toBe(true);
  await pointerPressKey(page, 'power');
  const gap = await page.evaluate(() =>
    window.mathVirtualKeyboard.boundingRect.top - document.querySelector('math-field')!.getBoundingClientRect().bottom,
  );
  expect(gap).toBeGreaterThanOrEqual(15);
});

// iOS Safari scrolls the page by itself (about 12 px) when a fraction or a power makes the
// focused answer field taller. Right after a key, the page goes back to where it was; later
// scrolls belong to the student (task 2026-09-27-iphone-viewport-storage R6).
test('a scroll the browser makes by itself right after a key is undone', async ({ page }) => {
  await openPracticeKeyboard(page);
  const before = await page.evaluate(() => window.scrollY);
  await pointerPressKey(page, 'fraction');
  await page.evaluate(() => window.scrollBy({ top: 12, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollBy({ top: 12, behavior: 'instant' }));
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.scrollY)).toBe(before + 12);
});

// MathLive copies a non-empty selection into its hidden input and selects that text; on an iPhone
// that selection made Safari scroll the page after fraction, power and root (task R8). With the
// on-screen keyboard open the hidden input stays empty; the internals this relies on still exist.
test('keys that select a placeholder leave the hidden input alone while the keyboard is open', async ({ page }) => {
  await openPracticeKeyboard(page);
  expect(await page.locator('math-field').first().evaluate((element) =>
    typeof (element as unknown as { _mathfield?: { keyboardDelegate?: { setValue?: unknown } } })
      ._mathfield?.keyboardDelegate?.setValue,
  )).toBe('function');
  for (const id of ['fraction', 'power', 'sqrt']) {
    await setValue(page, '');
    await pointerPressKey(page, id);
    const sink = await page.locator('math-field').first().evaluate((element) => {
      const input = element.shadowRoot!.querySelector('.ML__keyboard-sink')!;
      const selection = document.getSelection();
      return {
        text: input.textContent,
        // A caret may rest in the focused input; selected text is what made Safari scroll.
        selected: !!selection?.anchorNode && input.contains(selection.anchorNode) && !selection.isCollapsed,
      };
    });
    expect(sink, id).toEqual({ text: '', selected: false });
  }
});
