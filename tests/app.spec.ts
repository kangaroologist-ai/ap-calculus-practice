import { encodeProgress, makePortableProgress } from '../src/transfer';
import { WHATS_NEW } from '../src/whats-new';
import { test as base, expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createEmptyCard, fsrs, Rating, State } from 'ts-fsrs';
import { freshProgress, PARAMETERS, stateFor, storeCard } from '../src/progress';
import type { AppState, Progress, SkillState } from '../src/progress';
import { skillsOf } from '../src/catalog';
import { latex } from '../src/math';
import { questionFingerprint } from '../src/question-identity';
import type { Config } from '../src/types';

const SKILLS = skillsOf('derivatives');

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const screenshotDir = path.resolve(appDir, 'artifacts/e2e');
mkdirSync(screenshotDir, { recursive: true });

const skillIds = SKILLS.map(({ id }) => id);

type FixtureConfig = Omit<Config, 'disabledFamilies'> & {
  disabledFamilies?: string[];
};

const configFor = (
  overrides: Partial<FixtureConfig> = {},
): Config => ({
  schemaVersion: 1,
  revision: 'e2e-fixture',
  initialUnlockedLevel: 1,
  disabledFamilies: [],
  sessionLength: 1,
  ...overrides,
});

function onlySkill(skill: string, level: number, sessionLength = 1): Config {
  return configFor({
    initialUnlockedLevel: level,
    sessionLength,
    disabledFamilies: skillIds.filter((id) => id !== skill),
  });
}

function dueReviewCard(now: number) {
  // Build a real FSRS Review card, then place its next review just before the
  // fixed test clock. The four prior Good ratings make this a legitimate
  // mature card rather than a hand-written state that production could never
  // produce.
  let reviewAt = now - 365 * 24 * 60 * 60 * 1000;
  let card = createEmptyCard(new Date(reviewAt));
  for (let i = 0; i < 5; i += 1) {
    card = fsrs(PARAMETERS).next(card, new Date(reviewAt), Rating.Good).card;
    reviewAt = card.due.getTime() + 1000;
  }
  return { ...storeCard(card), due: now - 1000 };
}

function seededSkill(
  skill: string,
  now: number,
  passed = false,
  due = now - 1000,
): SkillState {
  return {
    card: { ...dueReviewCard(now), due },
    basic: {
      streak: passed ? 2 : 1,
      lastQ: questionFingerprint(`e2e-seed:${skill}`),
      passed,
      repair: false,
    },
    mix: { streak: 0, passed: false, repair: false },
    failureStreak: 0,
    otherSinceFailure: 0,
    extraPracticeGiven: false,
    lastSeen: 0,
  };
}

function levelTwoFlowProgress(config: Config, now: number): Progress {
  const progress = freshProgress(config, now);
  // One first-try correct answer passes every Level 1 skill under the mastery
  // model, so the constant answer below unlocks Level 2 through the UI.
  // Exponential is already passed and its spaced review becomes due just after
  // Level 2 opens; a wrong answer there then rates the mature card Again and
  // puts the passed skill into repair. Log stays a fresh enabled skill.
  progress.skills.constant = seededSkill('constant', now);
  progress.skills.exp = seededSkill('exp', now, true, now + 30_000);
  return progress;
}

async function seedCurrentState(
  page: Page,
  config: Config,
  progress = freshProgress(config),
): Promise<void> {
  // This is deliberately test-owned state. Each Playwright context has its
  // own origin storage, and the app never receives a seed in production.
  await writeCurrentState(page, { version: 1, progress });
}

async function writeCurrentState(page: Page, state: unknown): Promise<void> {
  // Seeded learners have already read the current What's new notes; tests/whats-new.spec.ts covers the window.
  await page.evaluate((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
  await page.evaluate((saved) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('state')) {
        request.result.createObjectStore('state');
      }
    };
    request.onerror = () => reject(request.error ?? new Error('Could not seed IndexedDB.'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('state', 'readwrite');
      transaction.objectStore('state').put(saved, 'current');
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not seed IndexedDB.'));
    };
  }), state);
}

async function openApp(
  page: Page,
  config: Config,
  viewport?: { width: number; height: number },
  progress = freshProgress(config),
) {
  if (viewport) await page.setViewportSize(viewport);
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(config),
  }));

  // Navigate to a same-origin resource before seeding so IndexedDB belongs to
  // the app origin, then let the real app boot from the seeded state.
  await page.goto('/practice-config.json');
  await seedCurrentState(page, config, progress);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
}

async function setMathfield(field: ReturnType<Page['locator']>, value: string): Promise<void> {
  await field.evaluate((element, nextValue) => {
    const mathfield = element as HTMLElement & { value: string };
    mathfield.focus();
    mathfield.value = nextValue as string;
    mathfield.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      inputType: 'insertText',
      data: nextValue as string,
    }));
  }, value);
}

async function hideMathKeyboard(page: Page): Promise<void> {
  await page.evaluate(() => window.mathVirtualKeyboard?.hide());
}

async function expectVisuallyHidden(page: Page, selector: string): Promise<void> {
  const element = page.locator(selector);
  await expect(element).toBeAttached();
  const box = await element.boundingBox();
  expect(box?.width ?? 0).toBeLessThanOrEqual(1);
  expect(box?.height ?? 0).toBeLessThanOrEqual(1);
}

async function pressMathKey(page: Page, id: string): Promise<void> {
  const keyClass = id === 'shift' ? 'practice-shift' : `practice-key-${id}`;
  await page.locator(`.ML__keyboard .MLK__layer.is-visible .${keyClass}`).click();
}

// Clicking "Math keyboard" blurs the answer field, and the app focuses it again. MathLive 0.110
// connects a focused field to its keyboard 60 ms later (mathlive.mjs onFocus), in the same task
// that gives the field DOM focus. A key pressed before that is dropped. A person can't tap that
// fast, but a test can, so wait for the field's focus before the first key.
async function openMathKeyboard(page: Page, field: ReturnType<Page['locator']>): Promise<void> {
  await page.getByRole('button', { name: 'Math keyboard' }).click();
  await expect(page.locator('.ML__keyboard .MLK__layer.is-visible')).toBeVisible();
  await expect(field).toBeFocused();
}

async function holdMathKey(page: Page, id: string, duration = 600): Promise<void> {
  const key = page.locator(`.ML__keyboard .MLK__layer.is-visible .practice-key-${id}`);
  await expect(key).toBeVisible();
  const box = await key.boundingBox();
  if (!box) throw new Error(`Math keyboard key ${id} has no visible box.`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try {
    await page.waitForTimeout(duration);
  } finally {
    await page.mouse.up();
  }
  await page.waitForTimeout(150);
}

async function keyboardShiftPressCount(page: Page): Promise<number> {
  return page.evaluate(() =>
    (window.mathVirtualKeyboard as typeof window.mathVirtualKeyboard & { shiftPressCount: number })
      .shiftPressCount,
  );
}

async function keyboardRows(page: Page) {
  return page.evaluate(() => {
    const layer = document.querySelector('.ML__keyboard .MLK__layer.is-visible');
    if (!layer) throw new Error('The math keyboard is not visible.');
    return Array.from(layer.querySelectorAll('.MLK__row')).map((row) =>
      Array.from(row.querySelectorAll('.MLK__keycap')).map((keycap) => ({
        id: Array.from(keycap.classList)
          .find((name) => name.startsWith('practice-key-'))
          ?.slice('practice-key-'.length),
        spoken: keycap.getAttribute('data-tooltip'),
        face: keycap.querySelector('.ML__latex')?.textContent ?? '',
      })),
    );
  });
}

async function screenshot(page: Page, name: string): Promise<void> {
  const browserName = page.context().browser()?.browserType().name() ?? 'unknown';
  await page.screenshot({
    path: path.join(screenshotDir, `${browserName}-${name}.png`),
    fullPage: true,
  });
}

async function scrollDialogToBottom(page: Page): Promise<void> {
  const metrics = await page.locator('#dialog').evaluate((dialog) => {
    const element = dialog as HTMLDialogElement;
    const before = { scrollHeight: element.scrollHeight, clientHeight: element.clientHeight };
    element.scrollTop = element.scrollHeight;
    return { ...before, after: element.scrollTop };
  });
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
  expect(metrics.after).toBeGreaterThan(0);
}

const test = base;

test('practice has one site heading and an accessible SVG keyboard button', async ({ page }) => {
  await openApp(page, onlySkill('constant', 1));
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveAccessibleName(/^AP Calculus/);
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveAccessibleName(/^AP Calculus/);
  const keyboard = page.getByRole('button', { name: 'Math keyboard', exact: true });
  await expect(keyboard).toHaveAccessibleName('Math keyboard');
  await expect(keyboard.locator('svg')).toHaveCount(1);
  await expect(keyboard.locator('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('correct answers make Next the sole primary action and Enter continues', async ({ page }) => {
  await page.clock.install();
  await openApp(page, onlySkill('constant', 1));
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect(page.locator('math-field').first()).toBeFocused();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await setMathfield(page.locator('math-field').first(), '0');
  await page.locator('#submit').click();
  await expect(page.locator('#feedback.correct')).toHaveJSProperty('hidden', false);
  await expect(page.locator('#feedback')).toContainText('Correct');
  await expectVisuallyHidden(page, '#feedback');
  await expect(page.locator('#submit')).toBeHidden();
  await expect(page.locator('#hint')).toBeHidden();
  await expect(page.locator('#next')).toBeVisible();
  await expect(page.locator('#next')).toHaveClass('button primary');
  await expect(page.locator('.actions .button.primary')).toHaveCount(1);
  await expect(page.locator('#next')).toHaveText('Next question →');
  await expect(page.locator('#next')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await readStoredState(page)).session?.completed).toBe(1);
  await expect(page.locator('#submit')).toBeVisible();
  await expect(page.locator('#hint')).toBeVisible();
  await expect(page.locator('#next')).toHaveClass('text-button next');
  await expect(page.locator('#next')).toHaveText('Skip');
});

for (const [status, answer] of [['incorrect', '5'], ['invalid', '']] as const) {
  test(`${status} answers retain Check, hint, and Skip controls`, async ({ page }) => {
    await openApp(page, onlySkill('constant', 1));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await setMathfield(field, answer);
    await page.locator('#submit').click();
    await expect(page.locator(`#feedback.${status}`)).toHaveJSProperty('hidden', false);
    await expectVisuallyHidden(page, '#feedback');
    await expect(page.locator('#submit')).toBeVisible();
    await expect(page.locator('#submit')).toBeEnabled();
    await expect(page.locator('#submit')).toHaveClass('button primary');
    await expect(page.locator('#hint')).toBeVisible();
    await expect(page.locator('#hint')).toBeEnabled();
    await expect(page.locator('#next')).toBeVisible();
    await expect(page.locator('#next')).toHaveClass('text-button next');
    await expect(page.locator('#next')).toHaveText('Skip');
    await expect(field).toBeFocused();
  });
}

test('worked solution keeps Check and the text-button Next action', async ({ page }) => {
  await openApp(page, onlySkill('constant', 1));
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await page.locator('#hint').click();
  await expect(page.locator('#hints')).toContainText('HINT');
  await screenshot(page, 'constant-03-hint');
  await page.locator('#hint').click();
  await page.locator('#hint').click();
  await expect(page.locator('#hints')).toContainText('WORKED SOLUTION');
  await expect(page.locator('#submit')).toBeVisible();
  await expect(page.locator('#submit')).toHaveClass('button primary');
  await expect(page.locator('#hint')).toBeVisible();
  await expect(page.locator('#hint')).toBeDisabled();
  await expect(page.locator('#next')).toHaveText('Next question →');
  await expect(page.locator('#next')).toHaveClass('text-button next');
});

for (const [trigger, title] of [['#transfer', 'Move your progress'], ['#whats-new', 'What’s new']]) {
  test(`${title} opens with heading focus and Tab reaches Close`, async ({ page, browserName }) => {
    await openApp(page, onlySkill('constant', 1));
    // Open from the keyboard: focus restoration matters to keyboard users, and Safari does not
    // focus a button on click, so a mouse click would leave nothing to restore in WebKit.
    await page.locator(trigger).focus();
    await page.keyboard.press('Enter');
    const heading = page.locator('#dialog h2');
    await expect(heading).toHaveText(title);
    await expect(heading).toHaveAttribute('tabindex', '-1');
    await expect(heading).toBeFocused();
    // Safari moves focus to buttons with Option+Tab; plain Tab skips them by default.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog')).toHaveCount(0);
    await expect(page.locator(trigger)).toBeFocused();
  });
}

test('formula aria labels use speakable text', async ({ page }) => {
  await openApp(page, configFor());
  const formulas = page.locator('.formula[aria-label]');
  await expect(formulas.first()).toBeVisible();
  const labels = await formulas.evaluateAll((items) =>
    items.map((item) => item.getAttribute('aria-label') ?? ''),
  );
  expect(labels.length).toBeGreaterThan(0);
  expect(labels.every((label) => !label.includes('\\'))).toBe(true);
  await expect(page.locator('.formula[role="math"]')).toHaveCount(labels.length);
});

test('welcome resumes practice and names the next skill when progress exists', async ({ page }) => {
  const config = configFor();
  const progress = freshProgress(config);
  stateFor(progress, 'constant', Date.now());
  await openApp(page, config, undefined, progress);
  await expect(page.getByRole('button', { name: /Derivatives: continue practicing/ })).toBeVisible();
  await expect(page.getByText('Level 1 · Constants', { exact: true })).toBeVisible();
});

test('boots with a frozen v1 state, migrates it, and retains the original before migration', async ({ page }) => {
  const config = configFor();
  const saved = JSON.parse(
    readFileSync(path.join(appDir, 'tests/fixtures/local-state-v1.json'), 'utf8'),
  ) as AppState;
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(config),
  }));
  await page.goto('/practice-config.json');
  await writeCurrentState(page, saved);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Derivatives: continue practicing/ })).toBeVisible();

  await page.locator('.progress-summary').click();
  const levelOne = page.locator('.path-level[data-level="1"]');
  await levelOne.locator('summary').click();
  const constant = levelOne.locator('.path-skill').filter({ hasText: 'Constants' });
  await expect(constant.locator('.skill-status')).toHaveText('Basic ✓ · 82%');

  const records = await page.evaluate(() => new Promise<{ current: unknown; preMigration: unknown }>((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onerror = () => reject(request.error ?? new Error('Could not read migrated state.'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('state', 'readonly');
      const store = transaction.objectStore('state');
      const current = store.get('current');
      const preMigration = store.get('before-update-f4-s64');
      transaction.oncomplete = () => {
        database.close();
        resolve({ current: current.result, preMigration: preMigration.result });
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not read migrated state.'));
    };
  }));
  expect((records.current as AppState).progress.formatVersion).toBe(4);
  expect((records.current as AppState).session).toBeUndefined();
  expect(records.preMigration).toEqual(saved);
});

test('path uses singular skill counts and shows a level with no enabled skill as a plain row', async ({ page }) => {
  const config = configFor({ disabledFamilies: ['parametric', 'vector', 'polar'] });
  const now = Date.now();
  const progress = freshProgress(config, now);
  progress.skills.constant = {
    ...seededSkill('constant', now, true),
    mix: { streak: 2, passed: true, repair: false },
  };
  await openApp(page, config, undefined, progress);
  await page.locator('.progress-summary').click();

  await expect(page.locator('.progress-summary > span')).toHaveText('Derivatives · Level 1 · 1 skill ready');
  const levelOne = page.locator('.path-level[data-level="1"]');
  await expect(levelOne).toHaveJSProperty('tagName', 'DETAILS');
  await expect(levelOne.locator('summary small')).toHaveText('1 of 4 skills ready');

  const notIncluded = page.locator('.path-level[data-level="6"]');
  await expect(notIncluded).toHaveJSProperty('tagName', 'DIV');
  await expect(notIncluded.locator('summary')).toHaveCount(0);
  await expect(notIncluded.locator('.path-chevron')).toHaveCount(0);
  await expect(notIncluded.locator('.path-skills')).toHaveCount(0);
  await expect(notIncluded).toContainText('Not included');
  await expect(page.getByText('No enabled skills in this level.')).toHaveCount(0);
});

test('path says one skill ready when a level has a single enabled skill', async ({ page }) => {
  const config = onlySkill('constant', 1);
  const now = Date.now();
  const progress = freshProgress(config, now);
  progress.skills.constant = {
    ...seededSkill('constant', now, true),
    mix: { streak: 2, passed: true, repair: false },
  };
  await openApp(page, config, undefined, progress);
  await page.locator('.progress-summary').click();

  await expect(page.locator('.progress-summary > span')).toHaveText('Derivatives · Level 1 · 1 skill ready');
  await expect(page.locator('.path-level[data-level="1"] summary small')).toHaveText('1 of 1 skill ready');
});

test.describe('Derivative Studio browser flows', () => {
  test('constant first question: zero, blur, export/import, restore, and damaged code', async ({ page }) => {
    const config = onlySkill('constant', 1);
    await openApp(page, config);
    await screenshot(page, 'constant-01-welcome');

    // SPEC-U1: the welcome equation's differential d is upright (\mathrm{d}),
    // so it must never sit inside MathLive's italic math-variable glyph class.
    await expect(page.locator('.welcome-equation .ML__mathit', { hasText: /^d$/ })).toHaveCount(0);
    await expect(page.locator('.welcome-equation')).toContainText('d');

    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('constant');
    const field = page.locator('math-field').first();
    await expect(field).toHaveAttribute('aria-label', "f'(x)");
    await setMathfield(field, '0');

    // A real click outside the custom math field exercises its blur path and
    // checks that the draft is retained by the app's input listener.
    await page.locator('.question-body h2').click();
    await expect(field).toHaveJSProperty('value', '0');
    await screenshot(page, 'constant-02-zero-after-blur');

    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#next')).toHaveText('Next question →');

    await expect(page.locator('#submit')).toBeHidden();
    await expect(page.locator('#hint')).toBeHidden();
    await expect(page.locator('#next')).toHaveClass('button primary');

    await page.getByRole('button', { name: 'Move progress' }).click();
    await page.getByRole('button', { name: 'Export progress' }).click();
    const exportCode = page.locator('#export-code');
    await expect(exportCode).toBeVisible();
    const code = await exportCode.inputValue();
    expect(code).toMatch(/^DSP2\.[a-f0-9]{8}\.[A-Za-z0-9_-]+$/);
    await screenshot(page, 'constant-04-export');
    await scrollDialogToBottom(page);
    await screenshot(page, 'constant-04-export-bottom');

    await page.locator('#close-modal').click();
    await expect(page.locator('#dialog')).toHaveCount(0);
    await page.locator('#reset').click();
    await expect(page.locator('#confirm-reset')).toBeVisible();
    await page.locator('#confirm-reset').click();
    await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();

    // Reset created a local backup. Restore swaps the full prior app state
    // back in, including the submitted question and its feedback.
    await page.locator('#restore').click();
    await expect(page.locator('#confirm-restore')).toBeVisible();
    await page.locator('#confirm-restore').click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#submit')).toBeHidden();
    await expect(page.locator('#hint')).toBeHidden();
    await expect(page.locator('#next')).toHaveClass('button primary');
    await expect(page.locator('#next')).toHaveText('Next question →');
    await screenshot(page, 'constant-05-restored');

    // Reset again so the imported snapshot visibly replaces a fresh state.
    await page.locator('#reset').click();
    await expect(page.locator('#confirm-reset')).toBeVisible();
    await page.locator('#confirm-reset').click();
    await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();

    await page.getByRole('button', { name: 'Move progress' }).click();
    await page.getByRole('button', { name: 'Import progress' }).click();
    await page.locator('#import-code').fill(code);
    await page.getByRole('button', { name: 'Review import' }).click();
    await expect(page.locator('#import-preview')).toContainText('Review this snapshot');
    await expect(page.locator('#import-preview')).toContainText('Replace with this progress');
    await screenshot(page, 'constant-06-import-preview');
    await scrollDialogToBottom(page);
    await screenshot(page, 'constant-06-import-preview-bottom');

    // Closing the preview is a true cancellation: fresh welcome state remains.
    await page.locator('#close-modal').click();
    await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();

    await page.getByRole('button', { name: 'Move progress' }).click();
    await page.getByRole('button', { name: 'Import progress' }).click();
    await page.locator('#import-code').fill(code);
    await page.getByRole('button', { name: 'Review import' }).click();
    await page.getByRole('button', { name: 'Replace with this progress' }).click();
    await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
    await screenshot(page, 'constant-07-import-replaced');

    await page.getByRole('button', { name: 'Move progress' }).click();
    await page.getByRole('button', { name: 'Import progress' }).click();
    await page.locator('#import-code').fill('DSP1.00000000.AAAA');
    await page.getByRole('button', { name: 'Review import' }).click();
    await expect(page.locator('#modal-error')).toContainText('incomplete or damaged');
    await screenshot(page, 'constant-08-damaged-code');
  });
});

test('valid import preview is cleared before a damaged code is reviewed', async ({ page }) => {
  const config = onlySkill('constant', 1);
  await openApp(page, config);
  await page.getByRole('button', { name: 'Move progress' }).click();
  await page.getByRole('button', { name: 'Export progress' }).click();
  const validCode = await page.locator('#export-code').inputValue();
  await page.locator('#close-modal').click();

  await page.getByRole('button', { name: 'Move progress' }).click();
  await page.getByRole('button', { name: 'Import progress' }).click();
  await page.locator('#import-code').fill(validCode);
  await page.getByRole('button', { name: 'Review import' }).click();
  await expect(page.locator('#confirm-import')).toBeVisible();

  await page.locator('#import-code').fill('DSP1.00000000.AAAA');
  await expect(page.locator('#confirm-import')).toHaveCount(0);
  await page.getByRole('button', { name: 'Review import' }).click();
  await expect(page.locator('#modal-error')).toContainText('incomplete or damaged');
  await expect(page.locator('#confirm-import')).toHaveCount(0);
});

test('the import review shows a level for each strand that has progress', async ({ page }) => {
  const config = configFor();
  await openApp(page, config);
  await page.getByRole('button', { name: 'Move progress' }).click();
  await page.getByRole('button', { name: 'Import progress' }).click();
  const review = async (skills: string[]) => {
    const now = Date.now();
    const progress = freshProgress(config, now);
    progress.unlocked = { derivatives: 2, integrals: 3, limits: 1 };
    for (const id of skills)
      Object.assign(stateFor(progress, id, now), {
        lastSeen: 1,
        basic: { streak: 2, passed: true, repair: false },
        mix: { streak: 2, passed: true, repair: false },
      });
    await page.locator('#import-code').fill(encodeProgress(makePortableProgress(progress, now)));
    await page.getByRole('button', { name: 'Review import' }).click();
  };
  const preview = page.locator('#import-preview');
  await review(['constant']);
  await expect(preview).toContainText('Unlocked through Derivatives Level 2 · 1 skills started');
  await review(['int.power']);
  await expect(preview).toContainText('Unlocked through Integrals Level 3 · 1 skills started');
  await expect(preview).toContainText('Basic passed 1 · Ready 1');
  await review(['constant', 'int.power']);
  await expect(preview).toContainText('Unlocked through Derivatives Level 2 and Integrals Level 3 · 2 skills started');
});

test('immediate MathLive draft survives reset and restore', async ({ page }) => {
  const config = onlySkill('constant', 1);
  await openApp(page, config);
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  const field = page.locator('math-field').first();
  await setMathfield(field, '7');

  // Do not blur or wait after the input event: reset must flush the latest
  // draft before replacing the live state, then restore must recover it.
  await page.locator('#reset').click();
  await page.locator('#confirm-reset').click();
  await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
  await page.locator('#restore').click();
  await page.locator('#confirm-restore').click();
  await expect(page.locator('math-field').first()).toHaveJSProperty('value', '7');
});

const levelCases = [
  { skill: 'constant', level: 1, label: 'Constants', values: ['0'] },
  { skill: 'exp', level: 2, label: 'Exponential functions', values: ['e^x'] },
  { skill: 'product', level: 3, label: 'Product rule', values: ['x'] },
  { skill: 'nested', level: 4, label: 'Nested chain rule', values: ['x'] },
  { skill: 'implicit', level: 5, label: 'Implicit differentiation', values: ['x/y'] },
  { skill: 'vector', level: 6, label: 'Vector derivatives', values: ['t', 'cos(t)'] },
] as const;

for (const item of levelCases) {
  test(`level ${item.level} ${item.label} accepts its answer fields`, async ({ page }) => {
    await openApp(page, onlySkill(item.skill, item.level));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe(item.skill);
    await expect(page.locator('#streak')).toContainText('in a row');
    await expect(page.locator('.session-track')).toHaveCount(0);

    const fields = page.locator('math-field');
    await expect(fields).toHaveCount(item.values.length);
    for (const [index, value] of item.values.entries()) {
      await setMathfield(fields.nth(index), value);
    }
    await page.locator('.question-body h2').click();
    for (const [index, value] of item.values.entries()) {
      await expect(fields.nth(index)).toHaveJSProperty('value', value);
    }
    await screenshot(page, `level-${item.level}-${item.skill}-input`);

    // Submit as part of the UI path so worker grading and the feedback region
    // are exercised for one-field and multi-field questions alike.
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toHaveJSProperty('hidden', false);
    await expectVisuallyHidden(page, '#feedback');
  });
}

test('mobile vector layout has no horizontal clipping', async ({ page }) => {
  await openApp(page, onlySkill('vector', 6), { width: 390, height: 844 });
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('vector');
  await setMathfield(page.locator('math-field').nth(0), 't');
  await setMathfield(page.locator('math-field').nth(1), 'cos(t)');
  await page.locator('.question-body h2').click();
  await hideMathKeyboard(page);

  const metrics = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const fields = Array.from(document.querySelectorAll('math-field')).map((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width };
    });
    const card = document.querySelector('.practice-card')?.getBoundingClientRect();
    return {
      viewport,
      documentWidth: document.documentElement.scrollWidth,
      fields,
      card: card ? { left: card.left, right: card.right } : undefined,
    };
  });
  expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.viewport + 1);
  for (const field of metrics.fields) {
    expect(field.left).toBeGreaterThanOrEqual(-1);
    expect(field.right).toBeLessThanOrEqual(metrics.viewport + 1);
  }
  expect(metrics.card?.left ?? -1).toBeGreaterThanOrEqual(-1);
  expect(metrics.card?.right ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(metrics.viewport + 1);
  await screenshot(page, 'mobile-vector-no-clipping');
});

async function readStoredState(page: Page): Promise<AppState> {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onerror = () => reject(request.error ?? new Error('Could not read IndexedDB.'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('state', 'readonly');
      const get = transaction.objectStore('state').get('current');
      get.onsuccess = () => {
        database.close();
        resolve(get.result as AppState);
      };
      get.onerror = () => reject(get.error ?? new Error('Could not read current state.'));
    };
  }));
}

async function currentAnswer(page: Page, fieldIndex = 0): Promise<string> {
  const answer = (await readStoredState(page)).session?.current?.question.answers[fieldIndex];
  if (answer === undefined) throw new Error('The current question has no expected answer.');
  return latex(answer);
}

async function readStoredProgress(page: Page): Promise<Progress> {
  return (await readStoredState(page)).progress;
}

test('cross-context transfer preserves FSRS fields and imports a generated QR image', async ({ browser }) => {
  const config = onlySkill('constant', 1);
  const sourceContext = await browser.newContext();
  const targetContext = await browser.newContext();
  const qrContext = await browser.newContext();
  const source = await sourceContext.newPage();
  const target = await targetContext.newPage();
  const qrTarget = await qrContext.newPage();
  try {
    await openApp(source, config);
    // A fresh snapshot remains a single QR frame, which keeps the generated
    // PNG fixture deterministic while the next export exercises a real FSRS
    // review with the larger text code.
    await source.getByRole('button', { name: 'Move progress' }).click();
    await source.getByRole('button', { name: 'Export progress' }).click();
    await expect(source.locator('#qr-label')).toHaveText('Scan to move your progress');
    const qrCode = await source.locator('#export-code').inputValue();
    expect(qrCode).toMatch(/^DSP2\.[a-f0-9]{8}\.[A-Za-z0-9_-]+$/);
    const qrDataUrl = await source.locator('#qr').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/png'));
    const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
    await source.locator('#close-modal').click();

    await source.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await setMathfield(source.locator('math-field').first(), '0');
    await source.locator('.question-body h2').click();
    await source.getByRole('button', { name: 'Check answer' }).click();
    await expect(source.locator('#feedback')).toContainText('Correct');
    const sourceProgress = await readStoredProgress(source);

    await source.getByRole('button', { name: 'Move progress' }).click();
    await source.getByRole('button', { name: 'Export progress' }).click();
    const code = await source.locator('#export-code').inputValue();

    await openApp(target, config);
    await target.getByRole('button', { name: 'Move progress' }).click();
    await target.getByRole('button', { name: 'Import progress' }).click();
    await target.locator('#import-code').fill(code);
    await target.getByRole('button', { name: 'Review import' }).click();
    await target.getByRole('button', { name: 'Replace with this progress' }).click();
    await expect(target.locator('#dialog')).toHaveCount(0);
    await expect.poll(async () => (await readStoredProgress(target)).sequence).toBe(sourceProgress.sequence);
    await expect(target.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
    const targetProgress = await readStoredProgress(target);
    expect(targetProgress.skills.constant.card).toEqual(sourceProgress.skills.constant.card);
    expect(targetProgress.skills.constant.basic).toEqual(sourceProgress.skills.constant.basic);
    expect(targetProgress.skills.constant.mix).toEqual(sourceProgress.skills.constant.mix);
    expect(targetProgress.skills.constant.card.due).toBe(sourceProgress.skills.constant.card.due);
    await screenshot(target, 'cross-context-imported-fsrs');

    await openApp(qrTarget, config);
    await qrTarget.getByRole('button', { name: 'Move progress' }).click();
    await qrTarget.getByRole('button', { name: 'Import progress' }).click();
    await qrTarget.locator('#qr-file').setInputFiles({
      name: 'derivative-progress.png',
      mimeType: 'image/png',
      buffer: qrBuffer,
    });
    await expect(qrTarget.locator('#import-preview')).toContainText('Review this snapshot');
    await screenshot(qrTarget, 'qr-image-import-preview');
  } finally {
    await sourceContext.close();
    await targetContext.close();
    await qrContext.close();
  }
});

test('delayed start config keeps global actions disabled until session starts', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The delayed network race is covered once in Chromium.');
  const config = onlySkill('constant', 1);
  let configRequests = 0;
  let releaseStart: (() => void) | undefined;
  const startGate = new Promise<void>((resolve) => { releaseStart = resolve; });
  await page.route('**/practice-config.json', async (route) => {
    configRequests += 1;
    if (configRequests >= 3) await startGate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(config) });
  });
  await page.goto('/practice-config.json');
  await seedCurrentState(page, config);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();

  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect(page.locator('#start')).toBeDisabled();
  await expect(page.locator('#transfer')).toBeDisabled();
  await expect(page.locator('#restore')).toBeDisabled();
  await expect(page.locator('#reset')).toBeDisabled();
  releaseStart?.();
  await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('constant');
  await expect(page.locator('#transfer')).toBeEnabled();
});

test('delayed QR decode cannot restore a preview after the code changes', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The delayed QR revision race is covered once in Chromium.');
  await page.addInitScript(() => {
    const original = window.createImageBitmap.bind(window) as (...args: any[]) => Promise<ImageBitmap>;
    const scope = window as unknown as {
      __e2eBitmapStarted?: boolean;
      __e2eReleaseBitmap?: () => void;
    };
    scope.__e2eBitmapStarted = false;
    Object.defineProperty(window, 'createImageBitmap', {
      configurable: true,
      value: async (...args: any[]) => {
        scope.__e2eBitmapStarted = true;
        const bitmap = await original(...args);
        await new Promise<void>((resolve) => { scope.__e2eReleaseBitmap = resolve; });
        return bitmap;
      },
    });
  });
  const config = onlySkill('constant', 1);
  await openApp(page, config);
  await page.getByRole('button', { name: 'Move progress' }).click();
  await page.getByRole('button', { name: 'Export progress' }).click();
  const qrDataUrl = await page.locator('#qr').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL('image/png'));
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
  await page.locator('#close-modal').click();
  await page.getByRole('button', { name: 'Move progress' }).click();
  await page.getByRole('button', { name: 'Import progress' }).click();
  await page.locator('#qr-file').setInputFiles({ name: 'delayed.png', mimeType: 'image/png', buffer: qrBuffer });
  await expect.poll(() => page.evaluate(() => (window as unknown as { __e2eBitmapStarted?: boolean }).__e2eBitmapStarted)).toBe(true);

  await page.locator('#import-code').fill('DSP1.00000000.AAAA');
  await page.evaluate(() => (window as unknown as { __e2eReleaseBitmap?: () => void }).__e2eReleaseBitmap?.());
  await expect(page.locator('#import-preview')).toBeEmpty();
  await expect(page.locator('#confirm-import')).toHaveCount(0);
});

test('Level 2 remediation round trip preserves FSRS and due across contexts', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'The sequential virtual-clock transfer flow runs once in Chromium.');
  const fixedNow = Date.UTC(2026, 8, 18, 0, 0, 0);
  const config = configFor({
    sessionLength: 8,
    disabledFamilies: skillIds.filter((id) => !['constant', 'exp', 'log'].includes(id)),
  });
  const seeded = levelTwoFlowProgress(config, fixedNow);
  const desktopContext = await browser.newContext();
  const mobileContext = await browser.newContext();
  const desktop = await desktopContext.newPage();
  const mobile = await mobileContext.newPage();
  try {
    await desktop.clock.install({ time: fixedNow });
    await openApp(desktop, config, undefined, seeded);
    await desktop.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(async () => (await readStoredState(desktop)).session?.current?.question.primarySkill).toBe('constant');
    await setMathfield(desktop.locator('math-field').first(), '0');
    await desktop.locator('.question-body h2').click();
    await desktop.getByRole('button', { name: 'Check answer' }).click();
    await expect(desktop.locator('#feedback')).toContainText('Correct');
    const unlocked = await readStoredProgress(desktop);
    expect(unlocked.unlocked.derivatives).toBe(2);

    // Cancel the armed auto-advance before moving the clock, then let the
    // seeded exp review fall due so Next opens its spaced review question.
    await desktop.locator('math-field').first().focus();
    await desktop.clock.fastForward(60_000);
    await desktop.locator('#next').click();
    await expect.poll(async () => (await readStoredState(desktop)).session?.current?.question.primarySkill).toBe('exp');
    await setMathfield(desktop.locator('math-field').first(), '0');
    await desktop.locator('.question-body h2').click();
    await desktop.getByRole('button', { name: 'Check answer' }).click();
    await expect(desktop.locator('#feedback')).toHaveJSProperty('hidden', false);
    await expectVisuallyHidden(desktop, '#feedback');
    await expect(desktop.locator('#feedback')).not.toContainText('Correct');
    const relearning = await readStoredProgress(desktop);
    const relearningSkill = relearning.skills.exp;
    expect(relearningSkill.basic.repair).toBe(true);
    expect(relearningSkill.otherSinceFailure).toBe(0);
    expect(relearningSkill.failureStreak).toBeGreaterThan(0);
    // A passed line's legacy streak is pinned at two, so a failed due review
    // shows up in repair, failureStreak and the card state rather than the streak.
    expect(relearningSkill.basic.streak).toBe(2);
    expect(relearningSkill.card.state).toBe(State.Relearning);
    expect(relearningSkill.card.due).toBeGreaterThan(fixedNow);

    await desktop.getByRole('button', { name: 'Move progress' }).click();
    await desktop.getByRole('button', { name: 'Export progress' }).click();
    const mobileImportCode = await desktop.locator('#export-code').inputValue();
    expect(mobileImportCode).toMatch(/^DSP2\.[a-f0-9]{8}\.[A-Za-z0-9_-]+$/);
    await screenshot(desktop, 'level2-flow-desktop-relearning-export');
    await desktop.locator('#close-modal').click();

    await mobile.clock.install({ time: fixedNow });
    // Seed with the same virtual clock as the browser, not the test runner's wall clock.
    await openApp(mobile, config, { width: 390, height: 844 }, freshProgress(config, fixedNow));
    await mobile.getByRole('button', { name: 'Move progress' }).click();
    await mobile.getByRole('button', { name: 'Import progress' }).click();
    await mobile.locator('#import-code').fill(mobileImportCode);
    await mobile.getByRole('button', { name: 'Review import' }).click();
    await expect(mobile.locator('#import-preview')).toContainText('Review this snapshot');
    await mobile.getByRole('button', { name: 'Replace with this progress' }).click();
    // The UI click handler is intentionally fire-and-forget; wait for its
    // async IndexedDB replacement rather than treating the underlying welcome
    // screen as proof that the transaction has committed.
    await expect(mobile.locator('#dialog')).toHaveCount(0);
    await expect.poll(async () => (await readStoredProgress(mobile)).sequence).toBe(relearning.sequence);
    await expect(mobile.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
    const imported = await readStoredProgress(mobile);
    const { exportedAt: _exportTime, ...portableRelearning } = makePortableProgress(relearning);
    expect(imported).toEqual(portableRelearning);
    expect(imported.skills.exp.card).toEqual(relearning.skills.exp.card);
    await screenshot(mobile, 'level2-flow-mobile-imported-relearning');

    const advanceBy = relearningSkill.card.due - fixedNow + 1000;
    await mobile.clock.fastForward(advanceBy);
    const advancedNow = await mobile.evaluate(() => Date.now());
    expect(advancedNow).toBeGreaterThan(relearningSkill.card.due);
    // The repaired exp question returns only after two other questions, and
    // the fresh log skill is the only available new Basic work. Skipping does
    // not record an outcome, so two skips bring the repair question back.
    await mobile.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(async () => (await readStoredState(mobile)).session?.current?.question.primarySkill).toBe('log');
    await mobile.locator('#next').click();
    await expect.poll(async () => (await readStoredState(mobile)).session?.current?.question.primarySkill).toBe('log');
    await mobile.locator('#next').click();
    await expect.poll(async () => (await readStoredState(mobile)).session?.current?.question.primarySkill).toBe('exp');

    // Read the actual question persisted by the UI so this orchestration test
    // remains independent of chooser seed details. Mathematical equivalence
    // and worker grading are covered by the separate math and grader suites.
    await expect.poll(async () => (await readStoredState(mobile)).session?.current?.question.primarySkill).toBe('exp');
    const retryState = await readStoredState(mobile);
    const retryAnswer = latex(retryState.session!.current!.question.answers[0]);
    await setMathfield(mobile.locator('math-field').first(), retryAnswer);
    await mobile.locator('.question-body h2').click();
    await mobile.getByRole('button', { name: 'Check answer' }).click();
    await expect(mobile.locator('#feedback')).toContainText('Correct');
    const firstRecovery = await readStoredProgress(mobile);
    expect(firstRecovery.skills.exp.basic.repair).toBe(true);
    const cardAfterDueReview = structuredClone(firstRecovery.skills.exp.card);
    // The mastery model keeps a passed skill in repair until its estimate is
    // back at the pass threshold, which needs several correct answers after a
    // failed due review. The card changes only on the first answer because it
    // is no longer due at the frozen mobile clock after that.
    let previousSignature = retryState.session!.current!.question.signature;
    for (let retry = 0; retry < 6; retry += 1) {
      if (!(await readStoredProgress(mobile)).skills.exp.basic.repair) break;
      await mobile.locator('#next').click();
      await expect.poll(async () => (await readStoredState(mobile)).session?.current?.question.primarySkill).toBe('exp');
      await expect.poll(async () => (await readStoredState(mobile)).session?.current?.question.signature).not.toBe(previousSignature);
      const nextRetryState = await readStoredState(mobile);
      previousSignature = nextRetryState.session!.current!.question.signature;
      await setMathfield(mobile.locator('math-field').first(), latex(nextRetryState.session!.current!.question.answers[0]));
      await mobile.getByRole('button', { name: 'Check answer' }).click();
      await expect(mobile.locator('#feedback')).toContainText('Correct');
      expect((await readStoredProgress(mobile)).skills.exp.card).toEqual(cardAfterDueReview);
    }
    const recovered = await readStoredProgress(mobile);
    expect(recovered.skills.exp.card).toEqual(cardAfterDueReview);
    expect(recovered.skills.exp.basic.repair).toBe(false);
    expect(recovered.skills.exp.otherSinceFailure).toBe(2);
    expect(recovered.skills.exp.basic.streak).toBe(2);
    expect(recovered.skills.exp.card.state).not.toBe(State.Relearning);
    expect(recovered.skills.exp.card.due).toBeGreaterThan(advancedNow);
    await screenshot(mobile, 'level2-flow-mobile-recovered');

    await mobile.getByRole('button', { name: 'Move progress' }).click();
    await mobile.getByRole('button', { name: 'Export progress' }).click();
    const desktopReturnCode = await mobile.locator('#export-code').inputValue();
    expect(desktopReturnCode).toMatch(/^DSP2\.[a-f0-9]{8}\.[A-Za-z0-9_-]+$/);
    await mobile.locator('#close-modal').click();

    await desktop.getByRole('button', { name: 'Move progress' }).click();
    await desktop.getByRole('button', { name: 'Import progress' }).click();
    await desktop.locator('#import-code').fill(desktopReturnCode);
    await desktop.getByRole('button', { name: 'Review import' }).click();
    await expect(desktop.locator('#import-preview')).toContainText('Review this snapshot');
    await desktop.getByRole('button', { name: 'Replace with this progress' }).click();
    await expect(desktop.locator('#dialog')).toHaveCount(0);
    await expect.poll(async () => (await readStoredProgress(desktop)).sequence).toBe(recovered.sequence);
    await expect(desktop.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
    const returned = await readStoredProgress(desktop);
    const { exportedAt: _returnTime, ...portableRecovered } = makePortableProgress(recovered);
    expect(returned).toEqual(portableRecovered);
    expect(returned.skills.exp.card.due).toBe(recovered.skills.exp.card.due);
    await screenshot(desktop, 'level2-flow-desktop-returned-recovered');
  } finally {
    await desktopContext.close();
    await mobileContext.close();
  }
});

test('camera denial shows the paste-or-image fallback', async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    const devices = navigator.mediaDevices;
    if (devices) {
      Object.defineProperty(devices, 'getUserMedia', {
        configurable: true,
        value: () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
      });
    }
  });
  await openApp(page, onlySkill('constant', 1));
  await page.getByRole('button', { name: 'Move progress' }).click();
  await page.getByRole('button', { name: 'Import progress' }).click();
  await page.getByRole('button', { name: 'Scan with camera' }).click();
  await expect(page.locator('#modal-error')).toContainText(/Camera access is unavailable|Camera scanning needs HTTPS/);
  await screenshot(page, 'camera-denied-fallback');
});

test('mobile visual representatives: 360, 390 keyboard, 430, landscape, and 200% zoom', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Representative visual states use Chromium; functional paths run on all projects.');
  const config = onlySkill('vector', 6);
  await openApp(page, config, { width: 360, height: 800 });

  const renderState = async (
    name: string,
    viewport: { width: number; height: number },
    mode?: 'keyboard' | 'zoom',
  ) => {
    await page.setViewportSize(viewport);
    await page.goto('/practice-config.json');
    await seedCurrentState(page, config);
    await page.goto('/');
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await setMathfield(page.locator('math-field').first(), 't');
    await setMathfield(page.locator('math-field').nth(1), 'cos(t)');
    await page.locator('.question-body h2').click();
    if (mode === 'keyboard') {
      await page.getByRole('button', { name: 'Math keyboard' }).click();
      await expect(page.locator('.ML__keyboard')).toBeVisible();
      const secondField = page.locator('math-field').nth(1);
      await secondField.focus();
      await expect.poll(async () => page.evaluate(() => {
        const field = document.querySelectorAll('math-field')[1]?.getBoundingClientRect();
        const actions = document.querySelector('.actions')?.getBoundingClientRect();
        return field && actions ? field.bottom <= actions.top - 15 : false;
      })).toBe(true);
      const secondFieldMetrics = await page.evaluate(() => {
        const field = document.querySelectorAll('math-field')[1]?.getBoundingClientRect();
        const actions = document.querySelector('.actions')?.getBoundingClientRect();
        return {
          fieldBottom: field?.bottom ?? Number.POSITIVE_INFINITY,
          actionsTop: actions?.top ?? Number.NEGATIVE_INFINITY,
        };
      });
      expect(secondFieldMetrics.fieldBottom).toBeLessThanOrEqual(secondFieldMetrics.actionsTop - 15);
    }
    if (mode === 'zoom') {
      await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
      const widthMetrics = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      expect(widthMetrics.documentWidth).toBeLessThanOrEqual(widthMetrics.viewport + 1);
    }
    await screenshot(page, name);
  };

  await renderState('mobile-360-portrait', { width: 360, height: 800 });
  await renderState('mobile-390-keyboard', { width: 390, height: 844 }, 'keyboard');
  await renderState('mobile-430-portrait', { width: 430, height: 932 });
  await renderState('mobile-landscape', { width: 844, height: 390 });
  await renderState('mobile-200-percent-zoom', { width: 390, height: 844 }, 'zoom');
});

test('mobile keyboard keeps the answer above keys, hides, and grades', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile keyboard geometry is verified once in Chromium.');
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await openApp(page, onlySkill('constant', 1));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await field.focus();
    await setMathfield(field, await currentAnswer(page));
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await expect(page.locator('.ML__keyboard')).toBeVisible();

    const activeLayer = page.locator('.MLK__layer.is-visible');
    const enterKey = activeLayer.locator('.practice-enter:visible');
    const hideKey = activeLayer.locator('.kb-tool[data-act="hide"]:visible');
    await expect(enterKey).toHaveText('Check');
    await expect(hideKey).toHaveCount(1);
    const geometry = await page.evaluate(() => {
      const keyboardTop = window.mathVirtualKeyboard.boundingRect.top;
      const field = document.querySelector('math-field')!.getBoundingClientRect();
      const actions = document.querySelector('.actions')!.getBoundingClientRect();
      return {
        keyboardTop,
        fieldTop: field.top,
        fieldBottom: field.bottom,
        actionsWidth: actions.width,
        actionsHeight: actions.height,
        viewportHeight: innerHeight,
      };
    });
    expect(geometry.fieldTop).toBeGreaterThanOrEqual(0);
    expect(geometry.fieldBottom).toBeLessThanOrEqual(geometry.keyboardTop + 1);
    expect(geometry.actionsWidth).toBeLessThanOrEqual(1);
    expect(geometry.actionsHeight).toBeLessThanOrEqual(1);
    expect(geometry.keyboardTop).toBeLessThanOrEqual(geometry.viewportHeight + 1);
    await screenshot(page, 'mobile-keyboard-submit-above-keyboard');

    await hideKey.tap();
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(false);
    await expect(page.locator('.MLK__layer.is-visible .kb-tool[data-act="hide"]:visible')).toHaveCount(0);

    await page.getByRole('button', { name: 'Math keyboard' }).click();
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await page.locator('.MLK__layer.is-visible .practice-enter:visible').tap();
    await expect(page.locator('#feedback')).toContainText('Correct');
  } finally {
    await context.close();
  }
});

test('phone keyboard keeps the in-field verdict and new hints above the keyboard', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile keyboard geometry is verified once in Chromium.');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await openApp(page, onlySkill('constant', 1, 3));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await field.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await setMathfield(field, '5');
    await page.locator('.MLK__layer.is-visible .practice-enter:visible').tap();
    const verdict = page.locator('.answer-box[data-verdict="incorrect"] .answer-verdict');
    await expect(verdict).toBeVisible();
    await expect(verdict).toHaveText('! Not quite');
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    const verdictBottom = (await verdict.boundingBox())!.y + (await verdict.boundingBox())!.height;
    const keyboardTop = await page.evaluate(() => window.mathVirtualKeyboard.boundingRect.top);
    expect(verdictBottom).toBeLessThanOrEqual(keyboardTop);

    const feedback = page.locator('#feedback');
    await expect(feedback).toBeAttached();
    await expect(feedback).toHaveJSProperty('hidden', false);
    await expect(feedback).not.toHaveAttribute('aria-hidden', 'true');
    await expect(feedback).toContainText('Not quite.');
    expect((await feedback.innerText()).trim().length).toBeGreaterThan('Not quite.'.length);
    await screenshot(page, 'mobile-keyboard-incorrect-feedback-hidden');

    await page.locator('.MLK__layer.is-visible .kb-tool[data-act="hint"]:visible').tap();
    const hintPanel = page.locator('#hints .hint-panel');
    await expect(hintPanel).toBeVisible();
    await expect.poll(async () => {
      const panel = (await hintPanel.boundingBox())!;
      const top = await page.evaluate(() => window.mathVirtualKeyboard.boundingRect.top);
      return panel.y < top;
    }).toBe(true);
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await expect(field).toBeFocused();
    await screenshot(page, 'mobile-keyboard-hint-visible');
  } finally {
    await context.close();
  }
});

test('phone keyboard shows in-field verdicts and clears them when the answer changes', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile keyboard geometry is verified once in Chromium.');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await openApp(page, onlySkill('constant', 1));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await field.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);

    await setMathfield(field, '3x^{2}\\sin(x)+x^{3}\\cos(x)-\\frac{2}{x}+5');
    await page.locator('.MLK__layer.is-visible .practice-enter:visible').tap();
    const incorrectBox = page.locator('.answer-box[data-verdict="incorrect"]');
    const incorrectVerdict = incorrectBox.locator('.answer-verdict');
    await expect(incorrectVerdict).toHaveText('! Not quite');
    const longAnswerGeometry = await page.evaluate(() => {
      const field = document.querySelector('math-field')!.getBoundingClientRect();
      const verdict = document.querySelector('.answer-box[data-verdict="incorrect"] .answer-verdict')!.getBoundingClientRect();
      return {
        fieldTop: field.top,
        fieldBottom: field.bottom,
        fieldLeft: field.left,
        fieldRight: field.right,
        verdictTop: verdict.top,
        verdictBottom: verdict.bottom,
        verdictLeft: verdict.left,
        verdictRight: verdict.right,
        backgroundImage: getComputedStyle(document.querySelector('.answer-verdict')!).backgroundImage,
      };
    });
    expect(longAnswerGeometry.verdictLeft).toBeGreaterThan(longAnswerGeometry.fieldLeft + 40);
    expect(longAnswerGeometry.verdictTop).toBeGreaterThanOrEqual(longAnswerGeometry.fieldTop);
    expect(longAnswerGeometry.verdictBottom).toBeLessThanOrEqual(longAnswerGeometry.fieldBottom);
    expect(longAnswerGeometry.verdictRight).toBeLessThanOrEqual(longAnswerGeometry.fieldRight);
    expect(longAnswerGeometry.backgroundImage).toContain('linear-gradient');
    await screenshot(page, 'mobile-keyboard-long-wrong-verdict');

    const correctAnswer = await currentAnswer(page);
    await setMathfield(field, correctAnswer);
    await expect(page.locator('.answer-box')).not.toHaveAttribute('data-verdict');
    await page.locator('.MLK__layer.is-visible .practice-enter:visible').tap();
    const correctVerdict = page.locator('.answer-box[data-verdict="correct"] .answer-verdict');
    const meter = page.locator('.answer-box .answer-meter');
    await expect(correctVerdict).toHaveText('Correct');
    await expect(meter).toBeVisible();
    await expect(page.locator('#next')).toBeFocused();

    const correctGeometry = await page.evaluate(() => {
      const keyboardTop = window.mathVirtualKeyboard.boundingRect.top;
      const verdict = document.querySelector('.answer-box .answer-verdict')!.getBoundingClientRect();
      const meter = document.querySelector('.answer-box .answer-meter')!.getBoundingClientRect();
      const actions = document.querySelector('.actions')!.getBoundingClientRect();
      return {
        keyboardTop,
        verdictBottom: verdict.bottom,
        meterBottom: meter.bottom,
        actionsWidth: actions.width,
        actionsHeight: actions.height,
      };
    });
    expect(correctGeometry.verdictBottom).toBeLessThanOrEqual(correctGeometry.keyboardTop);
    expect(correctGeometry.meterBottom).toBeLessThanOrEqual(correctGeometry.keyboardTop);
    expect(correctGeometry.actionsWidth).toBeLessThanOrEqual(1);
    expect(correctGeometry.actionsHeight).toBeLessThanOrEqual(1);
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await screenshot(page, 'mobile-keyboard-correct-verdict');
  } finally {
    await context.close();
  }
});

test('after Skip on the phone keyboard the keys go into the new question', async ({ browser }) => {
  // In every browser: Safari refuses the focus of a new answer field when the old one was removed
  // while it had the focus, and then every key is lost.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await openApp(page, configFor({ initialUnlockedLevel: 2, sessionLength: 12 }));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await field.focus();
    // On a touch screen the keyboard opens with the focus.
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    const signature = async () => (await readStoredState(page)).session?.current?.question.signature;
    for (let question = 1; question <= 4; question += 1) {
      const before = await signature();
      await page.locator('.MLK__layer.is-visible .kb-tool[data-act="skip"]:visible').tap();
      await expect.poll(signature).not.toBe(before);
      await expect(field, `question ${question}`).toBeFocused();
      await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
      // MathLive connects a focused field to its keyboard after 60 ms (see openMathKeyboard).
      await page.waitForTimeout(120);
      await pressMathKey(page, '7');
      await expect(field, `question ${question}`).toHaveJSProperty('value', '7');
    }
    // The same when the student goes to the topics and comes back.
    await page.getByRole('link', { name: 'AP Calculus Practice: all topics' }).click();
    await page.getByRole('button', { name: /Derivatives: continue practicing/ }).click();
    await expect(field).toBeFocused();
    expect(pageErrors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('phone keyboard tab-row controls preserve focus and skip to another question', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile keyboard controls are verified once in Chromium.');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await openApp(page, onlySkill('constant', 1, 3));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await field.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);

    const visibleTools = page.locator('.MLK__layer.is-visible .kb-tool:visible');
    await expect(visibleTools).toHaveCount(3);
    const hintTool = page.locator('.ML__keyboard .MLK__toolbar > .left .kb-tool[data-act="hint"]');
    const skipTool = page.locator('.ML__keyboard .MLK__toolbar > .left .kb-tool[data-act="skip"]');
    const hideTool = page.locator('.ML__keyboard .ML__edit-toolbar .kb-tool[data-act="hide"]');
    await expect(hintTool).toHaveText('Hint?');
    await expect(skipTool).toHaveText('Skip');
    await expect(hideTool).toHaveAttribute('aria-label', 'Hide keyboard');
    for (const tool of [hintTool, skipTool, hideTool]) {
      const box = await tool.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    // Skip first: this configuration has only two questions due, so skipping after the
    // second would end the session (which rightly closes the keyboard).
    const previousQuestion = (await readStoredState(page)).session?.current?.question.signature;
    await page.locator('.MLK__layer.is-visible .kb-tool[data-act="skip"]:visible').tap();
    await expect.poll(async () => (await readStoredState(page)).session?.current?.question.signature)
      .not.toBe(previousQuestion);
    expect((await readStoredState(page)).session?.finished).toBe(false);
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    const nextField = page.locator('math-field').first();
    await expect(nextField).toBeFocused();

    for (let hint = 0; hint < 3; hint += 1) {
      await page.locator('.MLK__layer.is-visible .kb-tool[data-act="hint"]:visible').tap();
      await expect(page.locator('#hints .hint-panel')).toBeVisible();
      await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
      await expect(nextField).toBeFocused();
    }
    await expect(page.locator('.MLK__layer.is-visible .kb-tool[data-act="hint"]')).toBeHidden();

    await setMathfield(nextField, await currentAnswer(page));
    await nextField.press('Enter');
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(visibleTools).toHaveCount(1);
    await expect(page.locator('.MLK__layer.is-visible .kb-tool[data-act="hide"]:visible')).toHaveCount(1);
    await expect(page.locator('.MLK__layer.is-visible .kb-tool[data-act="hint"]')).toBeHidden();
    await expect(page.locator('.MLK__layer.is-visible .kb-tool[data-act="skip"]')).toBeHidden();
    expect(pageErrors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('phone keyboard enter key grades and advances in two taps', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Mobile keyboard controls are verified once in Chromium.');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await openApp(page, onlySkill('constant', 1, 3));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    const firstQuestion = (await readStoredState(page)).session?.current?.question.signature;
    await field.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await setMathfield(field, await currentAnswer(page));

    const enterKey = page.locator('.MLK__layer.is-visible .practice-enter:visible');
    await expect(enterKey).toHaveText('Check');
    await enterKey.tap();
    await expect(page.locator('.answer-box[data-verdict="correct"] .answer-verdict')).toHaveText('Correct');
    await expect(enterKey).toHaveText('Next');
    await expect(page.locator('#next')).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);

    await enterKey.tap();
    await expect.poll(async () => (await readStoredState(page)).session?.current?.question.signature)
      .not.toBe(firstQuestion);
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await expect(page.locator('math-field').first()).toBeFocused();
    expect(pageErrors).toEqual([]);
  } finally {
    await context.close();
  }
});

test('one-page math keyboard exposes y and inverse-trig through shift and long press', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'MathLive keyboard insertion is verified in the Chromium representative.');
  await openApp(page, onlySkill('implicit', 5), { width: 390, height: 844 });
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  const field = page.locator('math-field').first();
  await field.focus();
  await openMathKeyboard(page, field);
  await expect(page.locator('.MLK__layer.is-visible')).toHaveCount(1);
  await expect(page.locator('.ML__keyboard .MLK__toolbar .layer-switch')).toHaveCount(0);

  await pressMathKey(page, 'shift');
  await pressMathKey(page, '8');
  await expect(field).toHaveJSProperty('value', 'y');
  await expect.poll(() => keyboardShiftPressCount(page)).toBe(0);

  await setMathfield(field, '');
  await holdMathKey(page, '8');
  await expect(field).toHaveJSProperty('value', 'y');
  await expect.poll(() => keyboardShiftPressCount(page)).toBe(0);

  await setMathfield(field, '');
  await pressMathKey(page, 'shift');
  await pressMathKey(page, 'sin');
  await expect(field).toHaveJSProperty('value', '\\arcsin\\left(\\placeholder{}\\right)');
  await expect.poll(() => keyboardShiftPressCount(page)).toBe(0);

  await setMathfield(field, '');
  await holdMathKey(page, 'sin');
  await expect(field).toHaveJSProperty('value', '\\arcsin\\left(\\placeholder{}\\right)');
  await expect.poll(() => keyboardShiftPressCount(page)).toBe(0);
  await screenshot(page, 'mobile-one-page-keyboard-alternates');
});

// With only abstract enabled, this fixed instant makes the first question
// abstract.basic.inner h(x)=f(5x), so the keyboard layout is deterministic.
const ABSTRACT_KEYBOARD_NOW = Date.UTC(2026, 9, 21, 0, 12, 0);
const KEY_PLACEHOLDER = '\u25A2';
const ABSTRACT_KEY_IDS = ['f', 'fprime', 'g', 'gprime'];

test('abstract questions replace tan, sec, csc, cot with f and g keys', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'The abstract-function keyboard is checked in Chromium and WebKit (S6).');
  await page.clock.setFixedTime(ABSTRACT_KEYBOARD_NOW);
  const config = onlySkill('abstract', 5);
  await openApp(page, config, { width: 390, height: 844 }, freshProgress(config, ABSTRACT_KEYBOARD_NOW));
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('abstract');
  const question = (await readStoredState(page)).session!.current!.question;
  expect(question.templateKey).toBe('abstract.basic.inner');
  expect(question.source).toEqual([['Fn', 'f', 0, ['Multiply', 5, 'x']]]);

  const field = page.locator('math-field').first();
  await field.focus();
  await openMathKeyboard(page, field);

  const rows = await keyboardRows(page);
  expect(rows[0][2]).toEqual({ id: 'g', spoken: 'g of', face: `g(${KEY_PLACEHOLDER})` });
  expect(rows[1].slice(0, 3)).toEqual([
    { id: 'f', spoken: 'f of', face: `f(${KEY_PLACEHOLDER})` },
    { id: 'fprime', spoken: 'f prime of', face: `f\u2032(${KEY_PLACEHOLDER})` },
    { id: 'gprime', spoken: 'g prime of', face: `g\u2032(${KEY_PLACEHOLDER})` },
  ]);

  // h(x)=f(5x) has derivative 5f'(5x): build it from the function key and digits.
  for (const id of ['5', 'multiply', 'fprime', '5', 'x']) await pressMathKey(page, id);
  await pressMathKey(page, 'check');
  await expect(page.locator('.answer-box[data-verdict="correct"] .answer-verdict')).toHaveText('Correct');
  await expect(page.locator('#feedback')).toContainText('Correct');
  await screenshot(page, 'mobile-abstract-function-keyboard');
});

test('a slow checker download does not use up the calculation time', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'The slow checker start is checked in Chromium and WebKit (T14).');
  await page.clock.setFixedTime(ABSTRACT_KEYBOARD_NOW);
  let workerRequests = 0;
  await page.route(/grading\.worker/, async (route) => {
    workerRequests += 1;
    await new Promise((resolve) => setTimeout(resolve, 4_000));
    await route.continue();
  });
  const config = onlySkill('abstract', 5);
  await openApp(page, config, { width: 390, height: 844 }, freshProgress(config, ABSTRACT_KEYBOARD_NOW));
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('abstract');

  const field = page.locator('math-field').first();
  await field.focus();
  await openMathKeyboard(page, field);
  // h(x)=f(5x) has derivative 5f'(5x), as in the keyboard test above.
  for (const id of ['5', 'multiply', 'fprime', '5', 'x']) await pressMathKey(page, id);
  await pressMathKey(page, 'check');
  // The checker needs about 4 s to arrive; that time must not count as calculation.
  await expect(page.locator('.answer-box[data-verdict="correct"] .answer-verdict'))
    .toHaveText('Correct', { timeout: 15_000 });
  expect(workerRequests).toBeGreaterThan(0);
});

for (const width of [390, 320]) {
  test(`abstract function key faces fit inside their key at ${width}px`, async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'The abstract-function keyboard is checked in Chromium and WebKit (S6).');
    await page.clock.setFixedTime(ABSTRACT_KEYBOARD_NOW);
    const config = onlySkill('abstract', 5);
    await openApp(page, config, { width, height: 844 }, freshProgress(config, ABSTRACT_KEYBOARD_NOW));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('abstract');
    const field = page.locator('math-field').first();
    await field.focus();
    await page.getByRole('button', { name: 'Math keyboard' }).click();
    await expect(page.locator('.ML__keyboard .MLK__layer.is-visible')).toBeVisible();

    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      const fits = await page.evaluate((ids) => {
        const layer = document.querySelector('.ML__keyboard .MLK__layer.is-visible');
        if (!layer) throw new Error('The math keyboard is not visible.');
        return ids.map((id) => {
          const keycap = layer.querySelector(`.practice-key-${id}`);
          const face = keycap?.querySelector('.ML__latex');
          if (!keycap || !face) throw new Error(`The ${id} key face is missing.`);
          return {
            id,
            keyWidth: keycap.getBoundingClientRect().width,
            faceWidth: face.getBoundingClientRect().width,
          };
        });
      }, ABSTRACT_KEY_IDS);
      for (const { id, keyWidth, faceWidth } of fits)
        expect(faceWidth, `${id} face at ${width}px (${scheme})`).toBeLessThanOrEqual(keyWidth - 4);
      if (scheme === 'light') await screenshot(page, `abstract-keys-${width}`);
    }
  });
}

test('non-abstract questions keep tan, sec, csc and cot in the same positions', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'The plain keyboard layout is checked in Chromium and WebKit (S6).');
  await openApp(page, onlySkill('constant', 1), { width: 390, height: 844 });
  await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
  await expect.poll(async () => (await readStoredState(page)).session?.current?.question.primarySkill).toBe('constant');
  const field = page.locator('math-field').first();
  await field.focus();
  await page.getByRole('button', { name: 'Math keyboard' }).click();
  await expect(page.locator('.ML__keyboard .MLK__layer.is-visible')).toBeVisible();

  const rows = await keyboardRows(page);
  expect(rows[0][2]).toEqual({ id: 'tan', spoken: 'tangent with brackets', face: 'tan' });
  expect(rows[1].slice(0, 3)).toEqual([
    { id: 'sec', spoken: 'secant with brackets', face: 'sec' },
    { id: 'csc', spoken: 'cosecant with brackets', face: 'csc' },
    { id: 'cot', spoken: 'cotangent with brackets', face: 'cot' },
  ]);
});

test('first-use keyboard alt tip disappears after Shift and stays dismissed after reload', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Phone keyboard onboarding is verified once in Chromium.');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    const page = await context.newPage();
    await openApp(page, onlySkill('constant', 1));
    expect(await page.evaluate(() => localStorage.getItem('apcalc.keyboardAltTipSeen'))).toBeNull();
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const field = page.locator('math-field').first();
    await field.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());

    const tip = page.locator('.ML__keyboard .MLK__toolbar > .left .kb-alt-tip');
    await expect(tip).toHaveText('Hold a key or tap ⇧ for more');
    await expect(tip).toBeVisible();
    await page.locator('.ML__keyboard .MLK__layer.is-visible .practice-shift').tap();
    await expect(tip).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('apcalc.keyboardAltTipSeen'))).toBe('true');

    await page.reload();
    const resume = page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ });
    if (await resume.count()) await resume.click();
    const resumedField = page.locator('math-field').first();
    await resumedField.waitFor({ state: 'visible' });
    await resumedField.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect(page.locator('.ML__keyboard .MLK__toolbar > .left .kb-alt-tip')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('apcalc.keyboardAltTipSeen'))).toBe('true');
  } finally {
    await context.close();
  }
});

for (const view of [
  { name: 'desktop keyboard closed', width: 1280, height: 860, phone: false, keyboardOpen: false },
  { name: 'phone keyboard closed', width: 390, height: 844, phone: true, keyboardOpen: false },
  { name: 'phone keyboard open', width: 390, height: 844, phone: true, keyboardOpen: true },
] as const) {
  test(`answer-box results remain visible with ${view.name}`, async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Answer-box result states are verified once in Chromium.');
    const context = await browser.newContext({
      viewport: { width: view.width, height: view.height },
      hasTouch: view.phone,
    });
    try {
      const page = await context.newPage();
      await openApp(page, onlySkill('constant', 1, 5), { width: view.width, height: view.height });
      await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
      const field = page.locator('math-field').first();
      const verdict = page.locator('.answer-verdict');
      const message = page.locator('#answer-message');
      const feedback = page.locator('#feedback');
      const autoNext = page.locator('#auto-next');
      const actions = page.locator('.actions');

      async function restoreKeyboardState(): Promise<void> {
        if (view.keyboardOpen) {
          await field.focus();
          await page.evaluate(() => window.mathVirtualKeyboard.show());
        } else {
          // MathLive focuses asynchronously; if the keyboard is hidden before that focus lands,
          // the field's focus handler reopens it on a touch device. Let it land first.
          await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('MATH-FIELD');
          await page.locator('.question-body h2').click();
          await page.evaluate(() => window.mathVirtualKeyboard.hide());
        }
        await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible))
          .toBe(view.keyboardOpen);
      }

      async function submit(): Promise<void> {
        if (view.keyboardOpen) {
          await page.locator('.ML__keyboard .practice-enter:visible').tap();
        } else {
          await page.locator('#submit').click();
        }
      }

      async function expectActionsVisibility(): Promise<void> {
        if (view.keyboardOpen) {
          const actionBox = await actions.boundingBox();
          expect(actionBox?.width ?? 0).toBeLessThanOrEqual(1);
          expect(actionBox?.height ?? 0).toBeLessThanOrEqual(1);
        } else {
          await expect(actions).toBeVisible();
        }
      }

      await field.focus();
      await restoreKeyboardState();
      const borderBeforeVerdict = await field.evaluate((element) =>
        getComputedStyle(element).borderTopColor,
      );
      await setMathfield(field, '');
      await restoreKeyboardState();
      await submit();
      await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'invalid');
      await expect(verdict).toHaveText('Check your input');
      await expect(message).toBeVisible();
      await expect(message).toContainText('Enter an answer first.');
      expect(await field.evaluate((element) => getComputedStyle(element).borderTopColor))
        .toBe(borderBeforeVerdict);
      await expect(feedback).toHaveJSProperty('hidden', false);
      const invalidReason = (await message.textContent())?.trim() ?? '';
      expect(invalidReason).not.toBe('');
      await expect(feedback).toContainText(invalidReason);
      await expectVisuallyHidden(page, '#feedback');
      await expectVisuallyHidden(page, '#auto-next');
      if (view.keyboardOpen) {
        const captionBottom = await message.evaluate((element) => element.getBoundingClientRect().bottom);
        const keyboardTop = await page.evaluate(() => window.mathVirtualKeyboard.boundingRect.top);
        expect(captionBottom).toBeLessThanOrEqual(keyboardTop);
      }
      await expectActionsVisibility();

      await setMathfield(field, '1');
      await expect(page.locator('.answer-box')).not.toHaveAttribute('data-verdict');
      await expect(verdict).toBeEmpty();
      await expect(message).toBeHidden();
      await restoreKeyboardState();
      await submit();
      await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'incorrect');
      await expect(verdict).toHaveText('! Not quite');
      await expect(feedback).toContainText('Check the rule for each part.');
      await expectVisuallyHidden(page, '#feedback');
      await expectVisuallyHidden(page, '#auto-next');
      await expectActionsVisibility();

      await setMathfield(field, '0');
      await expect(page.locator('.answer-box')).not.toHaveAttribute('data-verdict');
      await expect(verdict).toBeEmpty();
      await restoreKeyboardState();
      await submit();
      await expect(page.locator('.answer-box')).toHaveAttribute('data-verdict', 'correct');
      await expect(verdict).toHaveText('Correct');
      await expect(page.locator('.answer-meter')).toBeVisible();
      await expect(feedback).toContainText('Correct');
      await expectVisuallyHidden(page, '#feedback');
      await expectVisuallyHidden(page, '#auto-next');
      await expectActionsVisibility();
    } finally {
      await context.close();
    }
  });
}

// On an iPhone, opening IndexedDB sometimes hung ("Opening your practice…" forever) or failed
// (straight into a temporary session). Both now ask for a reload first (task
// 2026-09-27-iphone-viewport-storage G1, S3).
for (const failure of ['hangs', 'fails'] as const) {
  test(`when opening saved progress ${failure}, practice asks for a reload`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Storage start-up is verified once in Chromium.');
    await page.addInitScript((mode) => {
      if (mode === 'fails') {
        const open = indexedDB.open.bind(indexedDB);
        indexedDB.open = ((name: string, version?: number) => {
          if (name === 'derivative-studio') throw new DOMException('Simulated failure', 'UnknownError');
          return open(name, version);
        }) as typeof indexedDB.open;
        return;
      }
      // A real hang: an earlier open keeps its upgrade transaction busy forever, so the app's
      // own open of the same database is queued behind it and never completes.
      const blocker = indexedDB.open('derivative-studio', 1);
      blocker.onupgradeneeded = () => {
        const store = blocker.result.createObjectStore('state');
        const spin = () => { store.get('spin').onsuccess = spin; };
        spin();
      };
    }, failure);
    await page.goto('/');
    if (failure === 'hangs') {
      // Still waiting before the timeout, as the page used to do forever.
      await page.waitForTimeout(3000);
      await expect(page.locator('.boot')).toBeVisible();
    }
    await expect(page.getByRole('heading', { name: 'We couldn’t open your saved progress.' }))
      .toBeVisible({ timeout: failure === 'hangs' ? 8000 : 3000 });
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue without saving' }).click();
    await expect(page.locator('#notice')).toContainText('Temporary session');
    await expect(page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ })).toBeVisible();
  });
}
