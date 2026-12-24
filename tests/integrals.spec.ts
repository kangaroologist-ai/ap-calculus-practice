import { test, expect, type Page } from '@playwright/test';
import { skillsOf } from '../src/catalog';
import { latex } from '../src/math';
import { freshProgress, stateFor, type AppState, type Session } from '../src/progress';
import type { Config, Expr, Question } from '../src/types';
import { WHATS_NEW } from '../src/whats-new';

// Two strands on the practice screen: S14, S15, S16 and S18 of the Integrals strand.

const FIXED_NOW = Date.UTC(2026, 11, 23, 0, 0, 0);

// Integrals gives only questions about 1/x; Derivatives only constants and powers.
const config: Config = {
  schemaVersion: 1,
  revision: 'integrals-e2e',
  initialUnlockedLevel: 1,
  sessionLength: 3,
  disabledFamilies: skillsOf('derivatives').map(({ id }) => id).filter((id) => id !== 'constant' && id !== 'power'),
  strands: {
    integrals: {
      initialUnlockedLevel: 1,
      disabledSkills: skillsOf('integrals').map(({ id }) => id).filter((id) => id !== 'int.log'),
    },
  },
};

const integralsSession = (part: Partial<Session>): Session => ({
  strand: 'integrals',
  config,
  completed: 0,
  independent: 0,
  assisted: 0,
  skipped: 0,
  finished: false,
  ...part,
});

async function openApp(page: Page, session?: Session, progress = freshProgress(config, FIXED_NOW), practice = config): Promise<void> {
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(practice),
  }));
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

const derivativesStart = (page: Page) => page.locator('.strand[data-strand="derivatives"] button');
const integralsStart = (page: Page) => page.locator('.strand[data-strand="integrals"] button');
const field = (page: Page) => page.locator('math-field').first();
const message = (page: Page) => page.locator('#answer-message');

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

const withoutBars = (e: Expr): Expr =>
  Array.isArray(e)
    ? e[0] === 'Abs'
      ? withoutBars(e[1] as Expr)
      : [e[0], ...(e.slice(1) as Expr[]).map(withoutBars)]
    : e;

test('changing the topic keeps the open question of each strand and records nothing', async ({ page }) => {
  await openApp(page);
  await derivativesStart(page).click();
  const derivative = await questionOf(page, 'derivatives');
  await setMathfield(page, '7');

  await openTopics(page);
  await expect(integralsStart(page)).toHaveText(/^Start practicing/);
  await expect(page.locator('.strand[data-strand="integrals"]')).toContainText('Level 1 · 1/x');
  await expect(derivativesStart(page)).toHaveText(/^Continue practicing/);
  await integralsStart(page).click();
  const integral = await questionOf(page, 'integrals');
  expect(integral.primarySkill).toBe('int.log');
  await expect(page.locator('.answer-equation .ML__latex')).toHaveText('=');
  await expect(field(page)).toHaveAttribute('aria-label', 'Antiderivative');
  const parked = (await readStoredState(page)).parked?.derivatives;
  expect(parked).toMatchObject({ completed: 0, skipped: 0 });
  expect(parked?.current?.question).toEqual(derivative);

  await check(page, `${latex(integral.answers[0])}+C`);
  await expect(page.locator('#feedback')).toContainText('Correct');
  await expect(page.locator('#streak')).toContainText('1 in a row');
  // The focus in the answer stops the countdown, so this question stays open.
  await field(page).focus();
  await expect(page.locator('#auto-next')).toBeHidden();

  // The strand practised last has the primary button, and its line names the open skill.
  await openTopics(page);
  await expect(integralsStart(page)).toHaveClass(/\bprimary\b/);
  await expect(derivativesStart(page)).not.toHaveClass(/\bprimary\b/);
  await expect(integralsStart(page)).toHaveText(/^Continue practicing/);
  await expect(page.locator('.strand[data-strand="integrals"]')).toContainText('Level 1 · 1/x');
  await expect(derivativesStart(page)).toHaveText(/^Continue practicing/);
  await expect(page.locator('.strand[data-strand="derivatives"]')).toContainText('Level 1 · Constants');

  await derivativesStart(page).click();
  expect(await questionOf(page, 'derivatives')).toEqual(derivative);
  await expect(field(page)).toHaveJSProperty('value', '7');
  await check(page, latex(derivative.answers[0]));
  await expect(page.locator('#feedback')).toContainText('Correct');
  await expect(page.locator('#streak')).toContainText('2 in a row');
  await expect(page.locator('#today-count')).toContainText('2 practiced today');
  await field(page).focus();
  await expect(page.locator('#auto-next')).toBeHidden();

  // The parked session survives a reload, and its answer counts once.
  await page.reload();
  await questionOf(page, 'derivatives');
  await openTopics(page);
  await integralsStart(page).click();
  expect(await questionOf(page, 'integrals')).toEqual(integral);
  await page.locator('#next').click();
  await expect.poll(async () => (await readStoredState(page)).session?.completed).toBe(1);
  const saved = await readStoredState(page);
  expect(saved.session).toMatchObject({ strand: 'integrals', independent: 1, skipped: 0 });
  expect(saved.progress.skills['int.log'].observations).toBe(1);
  expect(saved.progress.streak).toBe(2);
});

test('e after a number stays e while the student types', async ({ page }) => {
  await openApp(page);
  await integralsStart(page).click();
  await questionOf(page, 'integrals');
  await field(page).focus();
  await page.keyboard.type('7e-7x', { delay: 20 });
  await expect(field(page)).toHaveJSProperty('value', '7e-7x');
});

test('two starts in quick succession open one session', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.strand[data-strand="derivatives"] button')!.click();
    document.querySelector<HTMLElement>('.strand[data-strand="integrals"] button')!.click();
  });
  await questionOf(page, 'derivatives');
  expect((await readStoredState(page)).parked).toBeUndefined();
});

test('"All caught up" names the strand, and another session stays in it', async ({ page }) => {
  await openApp(page, integralsSession({ completed: 2, independent: 2, finished: true }));
  await expect(page.getByRole('heading', { name: 'All caught up in Integrals' })).toBeVisible();
  await page.getByRole('button', { name: 'Start another session' }).click();
  await questionOf(page, 'integrals');
});

test('a correct answer without bars shows the reminder and starts no countdown', async ({ page }) => {
  await page.clock.install({ time: FIXED_NOW });
  await openApp(page);
  await integralsStart(page).click();
  const question = await questionOf(page, 'integrals');
  await check(page, `${latex(withoutBars(question.answers[0]))}+C`);

  await expect(page.locator('.answer-verdict')).toHaveText('✓ Correct');
  await expect(page.locator('#feedback')).toContainText('✓ Correct.');
  await expect(page.locator('#feedback')).toContainText('can be negative here.');
  await expect(message(page)).toBeVisible();
  await expect(message(page)).toContainText('can be negative here.');
  // The formulas are typeset, not shown as LaTeX.
  await expect(message(page).locator('.ML__latex')).toHaveCount(2);
  await expect(message(page)).not.toContainText('\\');
  await expect(page.locator('#auto-next')).toBeHidden();
  await expect(page.locator('.answer-meter')).toBeHidden();
  await expect(page.locator('#next')).toBeFocused();

  await page.clock.fastForward(5_000);
  expect((await readStoredState(page)).session?.completed).toBe(0);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await readStoredState(page)).session?.completed).toBe(1);
});

test('a correct answer without a reminder starts the countdown', async ({ page }) => {
  await page.clock.install({ time: FIXED_NOW });
  await openApp(page);
  await integralsStart(page).click();
  const question = await questionOf(page, 'integrals');
  await page.clock.pauseAt(FIXED_NOW + 60_000);
  await check(page, `${latex(question.answers[0])}+C`);
  await expect(page.locator('#auto-next')).toBeVisible();
  await page.clock.runFor(3_000);
  await expect.poll(async () => (await readStoredState(page)).session?.completed).toBe(1);
});

test('the reason for a missing C is visible, and a plain wrong answer has no extra line', async ({ page }) => {
  await openApp(page);
  await integralsStart(page).click();
  const question = await questionOf(page, 'integrals');

  await check(page, 'x^5+C');
  await expect(page.locator('.answer-verdict')).toHaveText('! Not quite');
  await expect(message(page)).toBeHidden();

  await check(page, latex(question.answers[0]));
  await expect(message(page)).toBeVisible();
  await expect(message(page)).toHaveText('Your antiderivative is right, but + C is missing.');
  await setMathfield(page, 'x');
  await expect(message(page)).toBeHidden();

  // The old verdict does not come back beside the edited answer.
  await openTopics(page);
  await integralsStart(page).click();
  await expect(field(page)).toHaveJSProperty('value', 'x');
  await expect(message(page)).toBeHidden();
  await expect(page.locator('.answer-verdict')).toHaveText('');
});

test('a rounded decimal shows that the exact value is needed', async ({ page }) => {
  const question: Question = {
    answerKind: 'value',
    id: 'integrals-e2e:value',
    seed: 'integrals-e2e',
    generatorVersion: 'test',
    template: 0,
    templateKey: 'int.log.basic.test',
    role: 'basic',
    family: 'int.log',
    level: 1,
    primarySkill: 'int.log',
    supportingSkills: [],
    requiredSkills: ['int.log'],
    title: 'Find the value',
    prompt: '\\int_0^1x^2\\,dx',
    source: [['Power', 'x', 2]],
    answers: [['Divide', 1, 3]],
    labels: ['Value'],
    domain: { variable: 'x', intervals: [[0.1, 0.9]], guards: [] },
    domainText: '',
    hints: ['', '', ''],
    hintMath: '',
    steps: [],
    signature: 'integrals-e2e:value',
  };
  await openApp(page, integralsSession({
    current: { question, draft: [''], hintsUsed: 0, recorded: false, closed: false, reason: 'New skill' },
  }));
  await expect(page.locator('.input-caption')).toContainText('Exact value, not a decimal.');
  await check(page, '0.3333');
  await expect(page.locator('.answer-verdict')).toHaveText('! Not quite');
  await expect(message(page)).toHaveText('Give the exact value, not a decimal.');
  await check(page, '\\frac13+C');
  await expect(page.locator('.answer-verdict')).toHaveText('Check your input');
  await expect(message(page)).toHaveText('The answer is a number: leave out x and C.');
});

test('the second hint shows its sentence above its formula, in Integrals only', async ({ page }) => {
  await openApp(page);
  await integralsStart(page).click();
  const question = await questionOf(page, 'integrals');
  const parts = page.locator('.hint-panel > *');
  await page.locator('#hint').click();
  await expect(parts).toHaveCount(2);
  await page.locator('#hint').click();
  await expect(parts).toHaveCount(4);
  await expect(parts.nth(1)).toHaveText(question.hints[0]);
  await expect(parts.nth(2)).toHaveText(question.hints[1]);
  await expect(parts.nth(3)).toHaveClass('formula-wrap');

  await openTopics(page);
  await derivativesStart(page).click();
  const derivative = await questionOf(page, 'derivatives');
  for (const text of ['Show next hint', 'Show solution']) {
    await page.locator('#hint').click();
    await expect(page.locator('#hint')).toHaveText(text);
  }
  await expect(parts).toHaveCount(3);
  await expect(page.locator('.hint-panel')).not.toContainText(derivative.hints[1]);
});

test('the Roadmap button of an Integrals question opens the Integrals roadmap', async ({ page }) => {
  await openApp(page);
  await integralsStart(page).click();
  await questionOf(page, 'integrals');
  await page.getByRole('button', { name: 'Roadmap', exact: true }).click();
  const dialog = page.locator('dialog#dialog');
  await expect(dialog.getByRole('heading', { name: 'Integrals roadmap' })).toBeFocused();
  await expect(dialog.locator('.rm[data-chart="integrals"] .rm-node').first()).toBeVisible();
});

test('the Progress panel follows the session, and its switch changes only the panel', async ({ page }) => {
  await openApp(page);
  await derivativesStart(page).click();
  await questionOf(page, 'derivatives');
  await page.locator('.progress-summary').click();
  const levels = page.locator('.path-level');
  const topics = page.getByRole('group', { name: 'Topic' });
  await expect(levels).toHaveCount(6);
  await check(page, '7x^{99}');
  await expect(page.locator('.answer-verdict')).toHaveText('! Not quite');
  await expect(topics.getByRole('button')).toHaveText(['Limits', 'Derivatives', 'Integrals']);
  await expect(topics.getByRole('button', { name: 'Derivatives' })).toHaveAttribute('aria-pressed', 'true');

  await openTopics(page);
  await integralsStart(page).click();
  await questionOf(page, 'integrals');
  // Before the first Integrals answer the way back to the open session stays.
  await topics.getByRole('button', { name: 'Derivatives' }).click();
  await expect(topics.getByRole('button', { name: 'Derivatives' })).toBeFocused();
  await topics.getByRole('button', { name: 'Integrals' }).click();
  await expect(levels).toHaveCount(7);
  await check(page, 'x^5+C');
  await expect(page.locator('.answer-verdict')).toHaveText('! Not quite');
  await openTopics(page);
  await integralsStart(page).click();
  await expect(topics.getByRole('button', { name: 'Integrals' })).toHaveAttribute('aria-pressed', 'true');
  await expect(levels).toHaveCount(7);
  await expect(levels.first()).toContainText('The table');

  await setMathfield(page, 'x+1');
  await expect.poll(async () => (await readStoredState(page)).session?.current?.draft[0]).toBe('x+1');
  const before = await readStoredState(page);
  await topics.getByRole('button', { name: 'Derivatives' }).click();
  await expect(topics.getByRole('button', { name: 'Derivatives' })).toHaveAttribute('aria-pressed', 'true');
  await expect(topics.getByRole('button', { name: 'Derivatives' })).toBeFocused();
  await expect(levels).toHaveCount(6);
  await expect(levels.first()).toContainText('The foundations');
  await expect(field(page)).toHaveJSProperty('value', 'x+1');
  await topics.getByRole('button', { name: 'Integrals' }).click();
  await expect(levels).toHaveCount(7);
  expect(await readStoredState(page)).toEqual(before);

  // A chosen strand gives way to the strand of the next start.
  await topics.getByRole('button', { name: 'Derivatives' }).click();
  await openTopics(page);
  await integralsStart(page).click();
  await expect(levels).toHaveCount(7);
});

test('each strand shows its own level, and the last one practised is in front', async ({ page }) => {
  const progress = freshProgress(config, FIXED_NOW);
  progress.unlocked = { derivatives: 1, integrals: 3, limits: 1 };
  stateFor(progress, 'power', FIXED_NOW).lastSeen = 1;
  stateFor(progress, 'int.log', FIXED_NOW).lastSeen = 2;
  await openApp(page, undefined, progress);
  await expect(integralsStart(page)).toHaveClass(/\bprimary\b/);
  await expect(page.locator('.progress-summary')).toContainText('Integrals · Level 3');
  await page.locator('.progress-summary').click();
  await expect(page.locator('.path-level.unlocked')).toHaveCount(1);
  await page.getByRole('group', { name: 'Topic' }).getByRole('button', { name: 'Derivatives' }).click();
  await expect(page.locator('.progress-summary')).toContainText('Derivatives · Level 1');

  // The panel shows Derivatives, but the roadmap belongs to the question.
  await integralsStart(page).click();
  await questionOf(page, 'integrals');
  await page.getByRole('group', { name: 'Topic' }).getByRole('button', { name: 'Derivatives' }).click();
  await page.getByRole('button', { name: 'Roadmap', exact: true }).click();
  await expect(page.locator('dialog#dialog').getByRole('heading', { name: 'Integrals roadmap' })).toBeVisible();
});

test('a strand with every skill off has no start button', async ({ page }) => {
  await openApp(page, undefined, undefined, {
    ...config,
    strands: { integrals: { initialUnlockedLevel: 1, disabledSkills: skillsOf('integrals').map(({ id }) => id) } },
  });
  await expect(integralsStart(page)).toHaveCount(0);
  await expect(page.locator('.strand[data-strand="integrals"]')).toContainText('Not included');
  await expect(derivativesStart(page)).toBeVisible();
});

test('the input guide explains C, absolute values and diverges', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Input guide' }).click();
  const lines = page.locator('#dialog li');
  await expect(lines.filter({ hasText: 'x^2 + C' })).toHaveCount(1);
  await expect(lines.filter({ hasText: '|x|' })).toHaveCount(1);
  await expect(lines.filter({ hasText: 'diverges' })).toHaveCount(1);
});
