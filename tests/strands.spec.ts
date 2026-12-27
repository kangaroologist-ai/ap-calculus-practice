import { WHATS_NEW } from '../src/whats-new';
import { test, expect, type Page } from '@playwright/test';
import { skillsOf } from '../src/catalog';
import { freshProgress } from '../src/progress';
import { latex } from '../src/math';
import type { AppState } from '../src/progress';
import type { Config } from '../src/types';

const SKILLS = skillsOf('derivatives');

// S1 (strand rows on the welcome card) and S3 (the Roadmap button and its dialog).

const FIXED_NOW = Date.UTC(2026, 8, 19, 0, 0, 0);
const START = /Derivatives: (start|continue) practicing/;

function strandConfig(): Config {
  return {
    schemaVersion: 1,
    revision: 'strands-e2e',
    initialUnlockedLevel: 1,
    sessionLength: 3,
    disabledFamilies: SKILLS.filter(({ id }) => id !== 'constant' && id !== 'power').map(({ id }) => id),
  };
}

async function openApp(page: Page, config: Config): Promise<void> {
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(config),
  }));
  await page.goto('/practice-config.json');
  const seeded = { version: 1 as const, progress: freshProgress(config, FIXED_NOW) };
  await page.evaluate((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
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
  }), seeded);
  await page.goto('/');
  await expect(page.getByRole('button', { name: START })).toBeVisible();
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

async function currentAnswer(page: Page): Promise<string> {
  let value = '';
  await expect.poll(async () => {
    const answer = (await readStoredState(page)).session?.current?.question.answers[0];
    value = answer === undefined ? '' : latex(answer);
    return value;
  }).not.toBe('');
  return value;
}

async function setMathfield(field: ReturnType<Page['locator']>, value: string): Promise<void> {
  await field.evaluate((element, nextValue) => {
    const mathfield = element as HTMLElement & { value: string };
    mathfield.focus();
    mathfield.value = nextValue as string;
    mathfield.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: nextValue as string }));
  }, value);
}

test.describe('strands and roadmaps', () => {
  test('the welcome card lists four strands with three start controls and three roadmap links', async ({ page }) => {
    await openApp(page, strandConfig());
    const rows = page.locator('.strands > .strand');
    await expect(rows).toHaveCount(4);
    await expect(rows.locator('h3')).toHaveText(['Limits', 'Derivatives', 'Integrals', 'Graphs and tables']);

    const starts = page.getByRole('button', { name: START });
    await expect(starts).toHaveCount(1);
    await expect(rows.nth(1).getByRole('button', { name: START })).toBeVisible();
    // All three buttons show the same words; their spoken names also have the topic (S12).
    const limits = rows.nth(0).getByRole('button', { name: 'Limits: start practicing' });
    const integrals = rows.nth(2).getByRole('button', { name: 'Integrals: start practicing' });
    for (const button of [limits, integrals]) await expect(button).toHaveText(/^Start practicing/);
    await expect(rows.locator('button')).toHaveCount(3);
    // A new student has one primary button: Limits.
    await expect(limits).toHaveClass(/\bprimary\b/);
    for (const button of [starts, integrals]) await expect(button).not.toHaveClass(/\bprimary\b/);
    await expect(rows.nth(0)).toContainText('Level 1 · A number comes out');
    await expect(rows.nth(1)).toContainText('Level 1 · Constants');
    await expect(rows.nth(2)).toContainText('Level 1 · Powers of x');
    await expect(page.getByText('Practice the rules. Review what needs work.')).toHaveCount(0);
    for (const i of [0, 1, 2]) await expect(rows.nth(i).getByRole('img', { name: 'Coming soon' })).toHaveCount(0);
    await expect(rows.nth(3).getByRole('img', { name: 'Coming soon' })).toHaveCount(1);
    await expect(rows.nth(3)).toContainText('The table and graph questions from all three roadmaps');

    const links = page.locator('.strands').getByRole('link', { name: /roadmap/i });
    await expect(links).toHaveCount(3);
    // The repeated label is an icon; its words are the link's title and accessible name.
    for (const link of await links.all()) await expect(link).toHaveAttribute('title', /roadmap$/);
    await expect(rows.nth(0).getByRole('link', { name: 'Limits roadmap' })).toHaveAttribute('href', '/roadmap.html#limits');
    await expect(rows.nth(1).getByRole('link', { name: 'Derivatives roadmap' })).toHaveAttribute('href', '/roadmap.html#derivatives');
    await expect(rows.nth(2).getByRole('link', { name: 'Integrals roadmap' })).toHaveAttribute('href', '/roadmap.html#integrals');
  });

  test('the Roadmap dialog opens and closes, and is not a hint', async ({ page }) => {
    await openApp(page, strandConfig());
    await page.getByRole('button', { name: START }).click();
    await expect(page.locator('math-field').first()).toBeVisible();
    const hintButton = page.locator('#hint');
    await expect(hintButton).toHaveText('Need a hint?');

    const roadmap = page.getByRole('button', { name: 'Roadmap', exact: true });
    const dialog = page.locator('dialog#dialog');

    // Open, then close with the close control.
    await roadmap.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Derivatives roadmap' })).toBeFocused();
    await expect(dialog.locator('.rm[data-chart="derivatives"] .rm-node').first()).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'All roadmaps' })).toHaveAttribute('href', '/roadmap.html');
    // The dialog has the examples and the stage of the roadmap page, but not its side list.
    await expect(dialog.locator('.rm-chip')).toHaveCount(5);
    await expect(dialog.locator('.rm-side')).toHaveCount(0);
    await dialog.locator('.rm-node[data-node="A6"]').click();
    await expect(dialog.locator('.rm-node[data-node="A6"]')).toHaveAttribute('aria-current', 'step');
    await expect(dialog.locator('.rm-stage')).toContainText('Chain rule');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toHaveCount(0);

    // Open, then close with Esc.
    await roadmap.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // Opening the roadmap records no hint and changes nothing in the hint ladder.
    await expect(hintButton).toHaveText('Need a hint?');
    await expect(page.locator('#hints')).toBeEmpty();
    expect((await readStoredState(page)).session?.current?.hintsUsed ?? 0).toBe(0);

    await expect(page.locator('#streak')).toContainText('0 in a row');
    await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#streak')).toContainText('1 in a row');
  });

  test('on a small phone the dialog opens with the first question and its box in view', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openApp(page, strandConfig());
    await page.getByRole('button', { name: START }).click();
    await page.getByRole('button', { name: 'Roadmap', exact: true }).click();
    const dialog = page.locator('dialog#dialog');
    await expect(dialog).toContainText('Answer yes or no, or select any box.');
    await expect.poll(() => dialog.evaluate((el) => {
      const box = el.querySelector('.rm-node.is-on')!.getBoundingClientRect();
      const top = el.querySelector('.modal-body')!.getBoundingClientRect().top;
      return Math.min(box.top - top, el.querySelector('.rm-stage')!.getBoundingClientRect().top - box.bottom);
    })).toBeGreaterThanOrEqual(-1);
    await expect(dialog.locator('[data-answer="yes"]')).toBeInViewport();
  });

  test('the Roadmap button sits at the right of the question title and works with the phone keyboard open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page, strandConfig());
    await page.getByRole('button', { name: START }).click();
    const field = page.locator('math-field').first();
    await expect(field).toBeVisible();

    const roadmap = page.getByRole('button', { name: 'Roadmap', exact: true });
    // In the title row, to the right of the title, and not in the button row under the answer.
    await expect(page.locator('.question-head #roadmap')).toHaveCount(1);
    await expect(page.locator('.actions #roadmap')).toHaveCount(0);
    const title = await page.locator('.question-head h2').boundingBox();
    const button = await roadmap.boundingBox();
    if (!title || !button) throw new Error('The title or the Roadmap button has no box.');
    expect(button.x).toBeGreaterThanOrEqual(title.x + title.width);
    expect(button.y).toBeLessThan(title.y + title.height);
    // At 700 px and narrower the button is its icon; the word stays its accessible name.
    await expect(roadmap.locator('.roadmap-word')).toHaveCSS('position', 'absolute');

    await field.focus();
    await page.evaluate(() => window.mathVirtualKeyboard.show());
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
    await expect(roadmap).toBeVisible();
    await roadmap.click();
    const dialog = page.locator('dialog#dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Derivatives roadmap' })).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(false);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('at 320 px Check, hint and Skip stay on one row', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openApp(page, strandConfig());
    await page.getByRole('button', { name: START }).click();
    await expect(page.locator('math-field').first()).toBeVisible();
    const centres = await page.locator('.actions > button:visible').evaluateAll((buttons) =>
      buttons.map((b) => {
        const box = b.getBoundingClientRect();
        return { id: b.id, mid: Math.round(box.top + box.height / 2) };
      }));
    expect(centres.map((c) => c.id)).toEqual(['submit', 'hint', 'next']);
    for (const c of centres) expect(Math.abs(c.mid - centres[0].mid), c.id).toBeLessThanOrEqual(2);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the site logo opens the topics during a session, and Continue practicing returns to the same question', async ({ page }) => {
    await openApp(page, strandConfig());
    await page.getByRole('button', { name: START }).click();
    await expect(page.locator('math-field').first()).toBeVisible();
    const before = (await readStoredState(page)).session?.current?.question;
    expect(before).toBeTruthy();

    await page.getByRole('link', { name: 'AP Calculus Practice: all topics' }).click();
    await expect(page.locator('.strands > .strand')).toHaveCount(4);
    await expect(page.getByRole('heading', { name: 'Choose a topic' })).toBeFocused();
    await expect(page.locator('math-field')).toHaveCount(0);
    // The open question is kept.
    expect((await readStoredState(page)).session?.current?.question).toEqual(before);

    await page.getByRole('button', { name: /Derivatives: continue practicing/ }).click();
    await expect(page.locator('math-field').first()).toBeVisible();
    expect((await readStoredState(page)).session?.current?.question).toEqual(before);

    // The logo on the roadmap page opens the topics too.
    await page.goto('/roadmap.html');
    await page.getByRole('link', { name: 'AP Calculus Practice' }).click();
    await expect(page.locator('.strands > .strand')).toHaveCount(4);
    await expect(page).not.toHaveURL(/#topics/);
    // A reload goes back to the open question.
    await page.reload();
    await expect(page.locator('math-field').first()).toBeVisible();
  });
});
