import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { skillsOf } from '../src/catalog';
import { latex } from '../src/math';
import type { AppState } from '../src/progress';
import type { Config } from '../src/types';
import { WHATS_NEW } from '../src/whats-new';

// Two tabs of this version in one browser (S20). A tab in a test browser is always "visible", so the
// tests say when a tab goes to the background and when it comes back.

const config: Config = {
  schemaVersion: 1,
  revision: 'two-tabs-e2e',
  initialUnlockedLevel: 1,
  sessionLength: 12,
  disabledFamilies: skillsOf('derivatives').map(({ id }) => id).filter((id) => id !== 'constant'),
};

async function openTab(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.addInitScript((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
  await page.goto('/');
  await expect(page.locator('.brand')).toBeVisible();
  return page;
}
async function twoTabs(context: BrowserContext) {
  await context.route('**/practice-config.json', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(config),
  }));
  const a = await openTab(context);
  await a.locator('#start').click();
  await expect(a.locator('math-field')).toBeVisible();
  const b = await openTab(context);
  await expect(b.locator('math-field')).toBeVisible();
  return { a, b };
}
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
/** The state that this version keeps, under a name that holds the number of skills. */
const saved = (page: Page): Promise<AppState> =>
  page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const store = request.result.transaction('state').objectStore('state');
      const names = store.getAllKeys();
      names.onsuccess = () => {
        const get = store.get(names.result.find((name) => String(name).startsWith('state-'))!);
        get.onsuccess = () => {
          request.result.close();
          resolve(get.result);
        };
      };
    };
  }));
const sequence = async (page: Page) => (await saved(page)).progress.sequence;
const answer = async (page: Page, value: string) => {
  await page.locator('math-field').evaluate((field, text) => {
    (field as HTMLElement & { value: string }).value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
  await page.locator('#submit').click();
};
/** The key of the question that is open, as the student would type it. */
const key = async (page: Page) => latex((await saved(page)).session!.current!.question.answers[0]);
const skip = async (page: Page, times: number) => {
  for (let i = 0; i < times; i++) {
    const before = await sequence(page);
    await page.locator('#next').click();
    await expect.poll(() => sequence(page)).toBe(before + 1);
  }
};

test('a tab in the background never takes the progress of the other tab back', async ({ context }) => {
  const { a, b } = await twoTabs(context);
  await setHidden(b, true);
  await skip(a, 5);
  await setHidden(b, true);
  await b.waitForTimeout(300);
  expect(await sequence(a)).toBe(5);

  // Back in front, it shows the question that is open in the other tab.
  const open = (await saved(a)).session!.current!.question.id;
  await setHidden(a, true);
  await setHidden(b, false);
  await expect(b.locator('math-field')).toBeVisible();
  await skip(b, 1);
  expect(await sequence(a)).toBe(6);
  expect((await saved(b)).progress.recentQuestionSignatures.length).toBeGreaterThan(5);
  expect((await saved(b)).session!.current!.question.id).not.toBe(open);
});

test('an answer in the tab that comes back counts on top of the newest progress', async ({ context }) => {
  const { a, b } = await twoTabs(context);
  await setHidden(b, true);
  await answer(a, await key(a));
  // The answer counts one step, and the next question, which comes by itself, another one.
  await expect.poll(() => sequence(a)).toBe(2);
  await setHidden(a, true);
  await setHidden(b, false);
  await expect(b.locator('#streak')).toContainText('1 in a row');
  await answer(b, await key(b));
  await expect(b.locator('#streak')).toContainText('2 in a row');
  await expect.poll(async () => (await saved(b)).progress.streak).toBe(2);
});

test('in two windows beside each other an answer is added, and the question on the page stays', async ({ context }) => {
  const { a, b } = await twoTabs(context);
  // Both stay visible, and no focus event comes.
  await skip(a, 3);
  expect((await saved(b)).progress.practiceDays ?? {}).toEqual({});
  // A wrong answer, so that the question stays.
  const question = await b.locator('.practice-card .formula').first().innerHTML();
  await answer(b, 'x');
  await expect(b.locator('#feedback')).toContainText('Not quite');
  expect(await b.locator('.practice-card .formula').first().innerHTML()).toBe(question);
  const state = await saved(b);
  expect(state.progress.sequence).toBe(4);
  expect(Object.values(state.progress.practiceDays!)).toEqual([1]);
  expect(state.session!.current).toMatchObject({ recorded: true, draft: ['x'] });
});

test('a reset in one tab holds in the other one', async ({ context }) => {
  const { a, b } = await twoTabs(context);
  await setHidden(b, true);
  await skip(a, 2);
  await a.locator('#reset').click();
  await a.locator('#confirm-reset').click();
  await expect(a.getByRole('heading', { name: 'Choose a topic' })).toBeVisible();
  await setHidden(a, true);
  await setHidden(b, false);
  await expect(b.getByRole('heading', { name: 'Choose a topic' })).toBeVisible();
  await setHidden(b, true);
  await b.waitForTimeout(300);
  expect(await sequence(a)).toBe(0);
});
