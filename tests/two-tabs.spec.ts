import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { skillsOf } from '../src/catalog';
import { latex } from '../src/math';
import { freshProgress, type AppState } from '../src/progress';
import type { Config } from '../src/types';
import { WHATS_NEW } from '../src/whats-new';

// Two tabs of one version in one browser: neither replaces what the other saved (S1 of the two-tabs task).

const config: Config = {
  schemaVersion: 1,
  revision: 'two-tabs-e2e',
  initialUnlockedLevel: 1,
  sessionLength: 3,
  disabledFamilies: skillsOf('derivatives').map(({ id }) => id).filter((id) => id !== 'constant' && id !== 'power'),
};

/** Playwright keeps every page focused and visible, so a test says when a tab is hidden or comes to the front. */
async function openTab(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.addInitScript(() => {
    // The browser's own focus events would come at a moment that the test does not choose.
    window.addEventListener('focus', (event) => {
      if (event.isTrusted && event.target === window) event.stopImmediatePropagation();
    }, true);
  });
  await page.goto('/');
  await expect(page.locator('.practice-card')).toBeVisible();
  return page;
}
async function openFirst(context: BrowserContext): Promise<Page> {
  await context.route('**/practice-config.json', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(config),
  }));
  await context.addInitScript((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
  const page = await openTab(context);
  await start(page).click();
  await expect(field(page)).toBeVisible();
  return page;
}
async function setHidden(page: Page, hidden: boolean): Promise<void> {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}
/** The student changes from one tab to the other. */
async function changeTab(from: Page, to: Page): Promise<void> {
  await setHidden(from, true);
  await setHidden(to, false);
}
const start = (page: Page) => page.locator('.strand[data-strand="derivatives"] button');
const field = (page: Page) => page.locator('math-field').first();
const shownQuestion = (page: Page) => page.locator('.question-body .formula, .question-body [role="math"]').first().getAttribute('aria-label');

async function stored(page: Page, key = 'state-f4-s64'): Promise<AppState> {
  return page.evaluate((name) => new Promise((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const get = request.result.transaction('state').objectStore('state').get(name);
      get.onsuccess = () => {
        request.result.close();
        resolve(get.result as AppState);
      };
    };
  }), key);
}
const sequence = async (page: Page) => (await stored(page)).progress.sequence;
async function skip(page: Page, times = 1): Promise<void> {
  for (let i = 0; i < times; i++) {
    const before = (await stored(page)).session!.current!.question.id;
    await page.getByRole('button', { name: 'Skip', exact: true }).click();
    await expect.poll(async () => (await stored(page)).session!.current!.question.id).not.toBe(before);
    await expect(page.getByRole('button', { name: 'Skip', exact: true })).toBeEnabled();
  }
}
async function type(page: Page, value: string): Promise<void> {
  await field(page).evaluate((element, next) => {
    const mathfield = element as HTMLElement & { value: string };
    mathfield.focus();
    mathfield.value = next;
    mathfield.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: next }));
  }, value);
}
const answerOf = (state: AppState) => latex(state.session!.current!.question.answers[0]);

test('a tab that only goes to the background does not take the progress back', async ({ context }) => {
  const a = await openFirst(context);
  const b = await openTab(context);
  await setHidden(b, true);
  await skip(a, 5);
  expect(await sequence(a)).toBe(5);
  const saved = await stored(a);
  await setHidden(b, false);
  await setHidden(b, true);
  await b.waitForTimeout(300);
  // Nothing at all is written, also no value that drawing the page fills in.
  expect(await stored(a)).toEqual(saved);
  await b.close();
  await a.waitForTimeout(300);
  expect(await sequence(a)).toBe(5);
});

test('a tab that comes to the front shows the newest question, and an answer there counts on top', async ({ context }) => {
  const a = await openFirst(context);
  const b = await openTab(context);
  await setHidden(b, true);
  const old = await shownQuestion(b);
  // An answer that was typed here and not checked is given up; nothing is recorded as skipped.
  await type(b, '3x');
  await skip(a, 5);
  await changeTab(a, b);
  await expect.poll(() => shownQuestion(b)).not.toBe(old);
  expect(await shownQuestion(b)).toBe(await shownQuestion(a));
  await expect(field(b)).toHaveJSProperty('value', '');
  expect((await stored(b)).session!.skipped).toBe(5);

  // The new field takes the keys at once, because the student was typing.
  await expect(field(b)).toBeFocused();
  await b.keyboard.type('7');
  await expect(field(b)).toHaveJSProperty('value', '7');
  await type(b, answerOf(await stored(b)));
  await b.getByRole('button', { name: 'Check answer' }).click();
  await expect(b.locator('#feedback')).toContainText('Correct');
  expect(await sequence(b)).toBe(6);

  await changeTab(b, a);
  await expect(a.locator('#feedback')).toContainText('Correct');
  await expect(a.locator('#streak')).toHaveText('1 in a row');
  // No countdown starts by itself in the tab that took it over.
  await a.waitForTimeout(1_800);
  await expect(a.getByRole('button', { name: 'Next question →' })).toBeVisible();
});

test('an answer, a hint and a skip on a page that is not up to date count on the newest progress', async ({ context }) => {
  const a = await openFirst(context);
  // Each page shows a question of its own.
  const answering = await openTab(context), first = answerOf(await stored(a));
  await skip(a, 2);
  const hinting = await openTab(context);
  await skip(a, 2);
  const skipping = await openTab(context);
  await skip(a);
  expect(await sequence(a)).toBe(5);

  await type(answering, first);
  await answering.getByRole('button', { name: 'Check answer' }).click();
  await expect(answering.locator('#feedback')).toContainText('Correct');
  expect(await sequence(a)).toBe(6);
  expect((await stored(a)).progress.streak).toBe(1);

  await hinting.getByRole('button', { name: 'Need a hint?' }).click();
  await expect(hinting.locator('.hint-panel')).toBeVisible();
  expect(await sequence(a)).toBe(7);

  await skipping.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect.poll(() => sequence(a)).toBe(8);
  // The next answer of the first tab counts on top of all of them.
  await a.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect.poll(() => sequence(a)).toBe(9);
});

test('a question that both tabs show counts once', async ({ context }) => {
  const a = await openFirst(context);
  const b = await openTab(context);
  const answer = answerOf(await stored(a));
  await type(a, answer);
  await a.getByRole('button', { name: 'Check answer' }).click();
  await expect(a.locator('#feedback')).toContainText('Correct');
  await setHidden(a, true);
  expect(await sequence(a)).toBe(1);
  await type(b, answer);
  await b.getByRole('button', { name: 'Check answer' }).click();
  await expect(b.locator('#feedback')).toContainText('Correct');
  expect(await sequence(a)).toBe(1);
  expect((await stored(a)).progress.streak).toBe(1);
});

test('each topic keeps its open question when the other tab changes the topic', async ({ context }) => {
  const a = await openFirst(context);
  const b = await openTab(context);
  await setHidden(b, true);
  const derivatives = await shownQuestion(a);
  await a.getByRole('link', { name: 'AP Calculus Practice: all topics' }).click();
  await a.locator('.strand[data-strand="integrals"] button').click();
  await expect.poll(async () => (await stored(a)).session?.strand).toBe('integrals');
  await expect.poll(() => shownQuestion(a)).not.toBe(derivatives);
  await changeTab(a, b);
  await expect.poll(() => shownQuestion(b)).toBe(await shownQuestion(a));
  await b.getByRole('link', { name: 'AP Calculus Practice: all topics' }).click();
  await start(b).click();
  await expect.poll(() => shownQuestion(b)).toBe(derivatives);
  expect(await sequence(b)).toBe(0);
});

test('a reset and a restored backup in one tab hold in the other one', async ({ context }) => {
  const a = await openFirst(context);
  const b = await openTab(context);
  await setHidden(b, true);
  await skip(a, 3);
  await a.getByRole('button', { name: 'Reset progress' }).click();
  await a.getByRole('button', { name: 'Reset this device' }).click();
  await expect(start(a)).toHaveText(/Start practicing/);
  // A dialog that speaks of the old state closes.
  await b.getByRole('button', { name: 'Move progress' }).click();
  await changeTab(a, b);
  await expect(start(b)).toHaveText(/Start practicing/);
  await expect(b.locator('#dialog')).toHaveCount(0);
  await setHidden(b, true);
  await b.waitForTimeout(300);
  expect(await sequence(b)).toBe(0);
  expect((await stored(b, 'backup-f4-s64')).progress.sequence).toBe(3);

  await setHidden(b, false);
  await b.getByRole('button', { name: 'Restore backup' }).click();
  await b.locator('#confirm-restore').click();
  await expect(field(b)).toBeVisible();
  await changeTab(b, a);
  await expect(field(a)).toBeVisible();
  expect(await sequence(a)).toBe(3);
  await skip(a);
  expect(await sequence(a)).toBe(4);
});

test('a second window shows the newest progress when it gets the focus', async ({ context }) => {
  const a = await openFirst(context);
  const b = await openTab(context);
  await skip(a, 2);
  // An untrusted event passes the filter in openTab().
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect.poll(() => shownQuestion(b)).toBe(await shownQuestion(a));
  await skip(b);
  expect(await sequence(b)).toBe(3);
});
