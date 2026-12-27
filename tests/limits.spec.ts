import { test, expect, type Page } from '@playwright/test';
import { skillsOf } from '../src/catalog';
import { keyTex } from '../src/limit-templates';
import { latex } from '../src/math';
import { freshProgress, stateFor, type AppState, type Progress, type Session } from '../src/progress';
import { generateQuestion } from '../src/questions';
import { TEMPLATES } from '../src/templates';
import type { Config, Question } from '../src/types';
import { WHATS_NEW } from '../src/whats-new';

// Three strands on the practice screen: S11, S12, S13, S15 and S24 of the Limits strand.

const FIXED_NOW = Date.UTC(2026, 11, 24, 0, 0, 0);
const LIMIT_LINE = 'Give the exact value, ∞, −∞ or DNE.';
const CONSTANT_LINE = 'Give the exact value of k.';

// Derivatives gives only constants and powers; Limits and Integrals start at level 1.
const config: Config = {
  schemaVersion: 1,
  revision: 'limits-e2e',
  initialUnlockedLevel: 1,
  sessionLength: 3,
  disabledFamilies: skillsOf('derivatives').map(({ id }) => id).filter((id) => id !== 'constant' && id !== 'power'),
};

const make = (key: string, seed = 'limits-e2e'): Question =>
  generateQuestion(key.split('.').slice(0, 2).join('.'), seed, { key });

const limitsSession = (question: Question, hintsUsed = 0): Session => ({
  strand: 'limits',
  config,
  completed: 0,
  independent: 0,
  assisted: 0,
  skipped: 0,
  finished: false,
  current: { question, draft: [''], hintsUsed, recorded: hintsUsed > 0, closed: false, reason: 'New skill' },
});

/** Opens the app on this state; it can run again on the same page. */
async function openState(page: Page, session?: Session, progress: Progress = freshProgress(config, FIXED_NOW)): Promise<void> {
  await page.goto('/practice-config.json');
  await page.evaluate((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
  const seeded: AppState = { version: 1, progress, ...(session ? { session } : {}) };
  await page.evaluate((state) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('state')) request.result.createObjectStore('state');
    };
    request.onerror = () => reject(request.error ?? new Error('Could not seed IndexedDB.'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('state', 'readwrite');
      transaction.objectStore('state').clear();
      transaction.objectStore('state').put(state, 'current');
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not seed IndexedDB.'));
    };
    // Playwright's argument type cannot unfold the recursive Expr type.
  }), seeded as unknown);
  await page.goto('/');
  await expect(page.locator('.practice-card')).toBeVisible();
}

async function useConfig(page: Page, practice: Config): Promise<void> {
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(practice),
  }));
}

test.beforeEach(async ({ page }) => useConfig(page, config));

async function readStoredState(page: Page): Promise<AppState> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onerror = () => reject(request.error ?? new Error('Could not read IndexedDB.'));
    request.onsuccess = () => {
      const database = request.result;
      const get = database.transaction('state', 'readonly').objectStore('state').get('current');
      get.onsuccess = () => {
        database.close();
        resolve(get.result as AppState);
      };
      get.onerror = () => reject(get.error ?? new Error('Could not read current state.'));
    };
  }));
}

const start = (page: Page, strand: Session['strand']) => page.locator(`.strand[data-strand="${strand}"] button`);
const field = (page: Page) => page.locator('math-field').first();
const message = (page: Page) => page.locator('#answer-message');
const questionFormulas = (page: Page) => page.locator('.question-body > .formula-wrap .formula, .with-given .formula');

async function openTopics(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'AP Calculus Practice: all topics' }).click();
  await expect(page.getByRole('heading', { name: 'Choose a topic' })).toBeFocused();
}

/** The saved question in front, once it belongs to the strand. */
async function questionOf(page: Page, strand: Session['strand']): Promise<Question> {
  await expect(field(page)).toBeVisible();
  await expect.poll(async () => (await readStoredState(page)).session?.strand).toBe(strand);
  return (await readStoredState(page)).session!.current!.question;
}

async function setMathfield(page: Page, value: string): Promise<void> {
  await field(page).evaluate((element, nextValue) => {
    const mathfield = element as HTMLElement & { value: string };
    mathfield.focus();
    mathfield.value = nextValue as string;
    mathfield.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: nextValue as string }));
  }, value);
}

async function check(page: Page, answer: string): Promise<void> {
  await setMathfield(page, answer);
  await page.getByRole('button', { name: 'Check answer' }).click();
}

/** Every formula on the page that is wider than its place, and the page itself. */
async function tooWide(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const wide = Array.from(document.querySelectorAll<HTMLElement>('.formula'))
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.scrollWidth} > ${el.clientWidth}: ${el.getAttribute('aria-label')}`);
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) wide.push(`page: ${root.scrollWidth} > ${root.clientWidth}`);
    return wide;
  });
}

test('a change to Derivatives and back finds the same Limits question', async ({ page }) => {
  await openState(page);
  await expect(start(page, 'limits')).toHaveClass(/\bprimary\b/);
  await start(page, 'limits').click();
  const limit = await questionOf(page, 'limits');
  expect(limit.primarySkill).toBe('lim.sub');
  await expect(page.locator('.answer-equation .ML__latex')).toHaveText('=');
  await expect(field(page)).toHaveAttribute('aria-label', 'Limit');
  await expect(page.locator('.domain')).toHaveText(LIMIT_LINE);
  await expect(page.getByText(LIMIT_LINE)).toHaveCount(1);
  await setMathfield(page, '7');

  await openTopics(page);
  await expect(start(page, 'limits')).toHaveText(/^Continue practicing/);
  await start(page, 'derivatives').click();
  const derivative = await questionOf(page, 'derivatives');
  await check(page, latex(derivative.answers[0]));
  await expect(page.locator('#feedback')).toContainText('Correct');
  // The focus in the answer stops the countdown.
  await field(page).focus();
  await expect(page.locator('#auto-next')).toBeHidden();

  await openTopics(page);
  await expect(start(page, 'derivatives')).toHaveClass(/\bprimary\b/);
  await expect(start(page, 'limits')).not.toHaveClass(/\bprimary\b/);
  await start(page, 'limits').click();
  expect(await questionOf(page, 'limits')).toEqual(limit);
  await expect(field(page)).toHaveJSProperty('value', '7');
  expect((await readStoredState(page)).session).toMatchObject({ completed: 0, skipped: 0 });

  await check(page, keyTex(limit.answers[0]));
  await expect(page.locator('#feedback')).toContainText('Correct');
  await expect(page.locator('#streak')).toContainText('2 in a row');
});

test('before any practice the panel shows Limits; after an answer in Derivatives that strand is in front', async ({ page }) => {
  await openState(page);
  await page.locator('.progress-summary').click();
  await expect(page.locator('.path-level')).toHaveCount(6);
  await expect(page.locator('.path-level').first()).toContainText('Substitute');
  // The path of each topic is there before any practice; looking at it starts nothing.
  const topics = page.getByRole('group', { name: 'Topic' });
  await expect(topics.getByRole('button')).toHaveText(['Limits', 'Derivatives', 'Integrals']);
  await expect(topics.getByRole('button', { name: 'Limits' })).toHaveAttribute('aria-pressed', 'true');
  await topics.getByRole('button', { name: 'Integrals' }).click();
  await expect(page.locator('.path-level')).toHaveCount(7);
  await expect(page.getByRole('heading', { name: 'Choose a topic' })).toBeVisible();

  const progress = freshProgress(config, FIXED_NOW);
  stateFor(progress, 'power', FIXED_NOW).lastSeen = 1;
  await openState(page, undefined, progress);
  await expect(start(page, 'derivatives')).toHaveClass(/\bprimary\b/);
  for (const strand of ['limits', 'integrals'] as const)
    await expect(start(page, strand)).not.toHaveClass(/\bprimary\b/);
});

test('the sentence of Derivatives goes away when the teacher turned the strand off', async ({ page }) => {
  await useConfig(page, { ...config, disabledFamilies: skillsOf('derivatives').map(({ id }) => id) });
  await openState(page);
  const row = page.locator('.strand[data-strand="derivatives"]');
  await expect(row).toContainText('Not included');
  await expect(row).not.toContainText('Practice the rules.');
  await expect(start(page, 'derivatives')).toHaveCount(0);
});

test('a constant question shows its function above the question and asks for k', async ({ page }) => {
  const question = make('lim.cont.basic.pieces');
  await openState(page, limitsSession(question));
  await expect(page.getByRole('heading', { name: 'Find k' })).toBeVisible();
  const formulas = questionFormulas(page);
  await expect(formulas).toHaveCount(2);
  await expect(formulas.nth(0)).toHaveAttribute('aria-label', /piecewise: .* when .*; end piecewise/);
  await expect(formulas.nth(1)).toHaveAttribute('aria-label', /is continuous at/);
  const label = page.locator('.answer-equation');
  for (const sign of ['k', '=']) await expect(label).toContainText(sign);
  await expect(page.locator('.domain')).toHaveText(CONSTANT_LINE);
  await expect(page.getByText(CONSTANT_LINE)).toHaveCount(1);
  await expect(page.getByText(LIMIT_LINE)).toHaveCount(0);
  await check(page, keyTex(question.answers[0]));
  await expect(page.locator('.answer-verdict')).toHaveText('Correct');
});

test('the solution gives the reason of a step whose formula is already there', async ({ page }) => {
  const question = make('lim.lhop.basic.ln');
  const first = question.steps[0];
  expect(first.math).toBe(question.hintMath);
  await openState(page, limitsSession(question, 3));
  const panel = page.locator('.hint-panel');
  await expect(panel.getByText(first.text, { exact: true })).toHaveCount(1);
  await expect(panel.locator('.formula-wrap')).toHaveCount(question.steps.length);
});

test('the key after DNE replaces the word, typed or on the math keyboard', async ({ page }) => {
  await openState(page, limitsSession(make('lim.pole.basic.even')));
  const field = page.locator('math-field');
  const value = () => field.evaluate((element) => (element as HTMLElement & { value: string }).value);
  const writeWord = async () => {
    await field.focus();
    await field.evaluate((element) => { (element as HTMLElement & { value: string }).value = '\\text{DNE}'; });
  };
  for (const [typed, stored] of [['oo', '\\infty'], ['-oo', '-\\infty'], ['5', '5']]) {
    await writeWord();
    await page.keyboard.type(typed);
    await expect.poll(value).toBe(stored);
  }
  await page.getByRole('button', { name: 'Math keyboard' }).click();
  await writeWord();
  for (const key of ['minus', 'infinity']) await page.locator(`.practice-key-${key}`).first().click();
  await expect.poll(value).toBe('-\\infty');
});

test('a limit is spoken with its point and its side', async ({ page }) => {
  const question = make('lim.pole.basic.one_side');
  await openState(page, limitsSession(question));
  const name = await questionFormulas(page).getAttribute('aria-label');
  expect(name).toMatch(new RegExp(`the limit as .* goes to .* from the ${question.limit!.side}, of `));
  expect(name).not.toContain('subscript');
});

test('DNE for an infinite limit shows its message under the answer box', async ({ page }) => {
  const question = make('lim.pole.basic.even');
  await openState(page, limitsSession(question));
  await check(page, '\\text{DNE}');
  await expect(page.locator('.answer-verdict')).toHaveText('! Not quite');
  await expect(message(page)).toBeVisible();
  await expect(message(page)).toHaveText('DNE is not enough here: the function goes to ∞ or to −∞. Say which.');
  await check(page, keyTex(question.answers[0]));
  await expect(page.locator('.answer-verdict')).toHaveText('Correct');
});

test('an answer that is not graded records nothing', async ({ page }) => {
  await openState(page, limitsSession(make('lim.pole.basic.even')));
  await check(page, '\\infty+1');
  await expect(page.locator('.answer-verdict')).toHaveText('Check your input');
  await expect(message(page)).toHaveText('Write one answer: a number, ∞, −∞ or DNE.');
  await expect(page.locator('#segments .full')).toHaveCount(0);
  await expect.poll(async () => (await readStoredState(page)).session?.current?.verdict?.status).toBe('invalid');
  const saved = await readStoredState(page);
  expect(saved.session?.current?.recorded).toBe(false);
  expect(saved.progress.skills).toEqual({});
});

test('the second hint shows the sentence of the question above its formula', async ({ page }) => {
  const question = make('lim.factor.basic.trinomial');
  await openState(page, limitsSession(question));
  const parts = page.locator('.hint-panel > *');
  await page.locator('#hint').click();
  await expect(parts).toHaveCount(2);
  await expect(parts.nth(1)).toHaveText(question.hints[0]);
  await page.locator('#hint').click();
  await expect(parts).toHaveCount(4);
  await expect(parts.nth(2)).toHaveText(question.hints[1]);
  await expect(parts.nth(3)).toHaveClass('formula-wrap');
  await page.locator('#hint').click();
  await expect(page.locator('.hint-panel .eyebrow')).toHaveText('WORKED SOLUTION');
  await expect(page.locator('.hint-panel')).toContainText(question.steps.at(-1)!.text);
});

test('the Roadmap button of a Limits question opens the Limits roadmap', async ({ page }) => {
  await openState(page, limitsSession(make('lim.sub.basic.poly')));
  await page.getByRole('button', { name: 'Roadmap', exact: true }).click();
  const dialog = page.locator('dialog#dialog');
  await expect(dialog.getByRole('heading', { name: 'Limits roadmap' })).toBeFocused();
  await expect(dialog.locator('.rm[data-chart="limits"] .rm-node').first()).toBeVisible();
});

test('at 320 px the switch has three parts on one line and changes only the panel', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const progress = freshProgress(config, FIXED_NOW);
  ['int.power', 'power', 'lim.sub'].forEach((id, i) => {
    stateFor(progress, id, FIXED_NOW).lastSeen = i + 1;
  });
  await openState(page, limitsSession(make('lim.sub.basic.poly')), progress);
  await questionOf(page, 'limits');
  await page.locator('.progress-summary').click();
  const topics = page.getByRole('group', { name: 'Topic' });
  const parts = topics.getByRole('button');
  await expect(parts).toHaveText(['Limits', 'Derivatives', 'Integrals']);
  const boxes = await parts.evaluateAll((buttons) => buttons.map((b) => ({
    top: b.getBoundingClientRect().top,
    right: b.getBoundingClientRect().right,
    spare: b.clientWidth - b.scrollWidth,
    font: getComputedStyle(b).fontSize,
  })));
  for (const box of boxes) {
    expect(box.top).toBe(boxes[0].top);
    expect(box.right).toBeLessThanOrEqual(320);
    expect(box.spare).toBeGreaterThanOrEqual(0);
    expect(box.font).toBe('13px');
  }
  expect(await tooWide(page)).toEqual([]);
  await topics.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `artifacts/e2e/limits-switch-320-${testInfo.project.name}.png` });

  const before = await readStoredState(page);
  const levels = page.locator('.path-level');
  await parts.filter({ hasText: 'Integrals' }).click();
  await expect(levels).toHaveCount(7);
  await parts.filter({ hasText: 'Limits' }).click();
  await expect(parts.filter({ hasText: 'Limits' })).toHaveAttribute('aria-pressed', 'true');
  await expect(levels).toHaveCount(6);
  await expect(levels.nth(1)).toContainText('Infinite limits');
  await expect(field(page)).toBeVisible();
  expect(await readStoredState(page)).toEqual(before);
});

test('the input guide names the keys of Limits', async ({ page }) => {
  await openState(page);
  await page.getByRole('button', { name: 'Input guide' }).click();
  await expect(page.locator('#dialog li').filter({ hasText: 'DNE' })).toHaveText(
    '∞ and DNE have their own keys in Limits. For −∞, press − and then ∞.',
  );
});

test.describe('at 320 px no part of a question is wider than the screen', () => {
  for (const { id } of skillsOf('limits').filter((skill) => TEMPLATES[skill.id]?.length))
    test(id, async ({ page }, testInfo) => {
      // Up to 18 questions, each with a new start of the app.
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 320, height: 700 });
      for (const { key } of TEMPLATES[id])
        for (const n of [1, 2, 3]) {
          const question = make(key, `limits-e2e:${key}:${n}`);
          // With all hints used the page shows the given formula, the question, hint 2 and the solution.
          await openState(page, limitsSession(question, 3));
          await expect(questionFormulas(page)).toHaveCount(question.given ? 2 : 1);
          await expect.soft(page.locator('.question-body .formula .ML__error'), `${key} ${n}: MathLive markup`).toHaveCount(0);
          await expect(page.locator('.hint-panel')).toContainText(question.hints[1]);
          await expect(page.locator('.hint-panel .formula')).toHaveCount(
            1 + question.steps.filter(({ math }) => math !== question.hintMath).length,
          );
          expect.soft(await tooWide(page), `${key} ${n}: ${question.given ?? ''} ${question.prompt}`).toEqual([]);
          if (n === 1 && question.given)
            await page.screenshot({ path: `artifacts/e2e/${key}-320-${testInfo.project.name}.png` });
        }
    });
});

test('on a phone with the keyboard open every hint step comes into view', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile keyboard geometry is verified once in Chromium.');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  await useConfig(page, config);
  await openState(page, limitsSession(make('lim.pole.basic.even')));
  await field(page).focus();
  await page.evaluate(() => window.mathVirtualKeyboard.show());
  const hint = page.locator('.MLK__layer.is-visible .kb-tool[data-act="hint"]:visible');
  let shown = 0;
  for (const heading of ['HINT', 'HINT', 'WORKED SOLUTION']) {
    await hint.tap();
    await expect(page.locator('.hint-panel .eyebrow')).toHaveText(heading);
    const added = page.locator('.hint-panel > *').nth(shown);
    await expect(added).toBeAttached();
    await expect.poll(async () => {
      const keyboardTop = await page.evaluate(() => window.mathVirtualKeyboard.boundingRect.top);
      const box = (await added.boundingBox())!, answer = (await page.locator('.answer-box').boundingBox())!;
      return box.y + Math.min(box.height, 40) < keyboardTop && answer.y >= 0;
    }).toBe(true);
    shown = await page.locator('.hint-panel > *').count();
  }
  await context.close();
});
