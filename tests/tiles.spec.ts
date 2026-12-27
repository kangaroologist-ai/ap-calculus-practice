import { expect, test, type Page } from '@playwright/test';
import { copyPieces } from '../src/copy-pieces';
import { generateQuestion } from '../src/questions';
import { say } from '../src/say';
import { TILE_KEYS, type TileState } from '../src/tiles';
import { latex } from '../src/math';
import type { Expr, Question, TileFill } from '../src/types';
import { openSavedQuestion } from './helpers/saved-question';

const skillOf = (key: string): string => key.replace(/\.(basic|mix)\..*$/, '');
const strandOf = (key: string) => (key.startsWith('int.') ? 'integrals' : 'derivatives') as 'integrals' | 'derivatives';
const tileQuestion = (key: string, seed = 'tiles-e2e'): Question =>
  generateQuestion(skillOf(key), seed, { key, ok: () => true, tiles: true });

const bank = (page: Page) => page.locator('#tile-bank .tile');
const sign = (page: Page, spoken: string) => page.locator('#tile-signs').getByRole('button', { name: spoken, exact: true });
async function tap(page: Page, fill: TileFill): Promise<void> {
  for (const what of fill)
    if (typeof what === 'number') await bank(page).nth(what).click();
    else await sign(page, what === '+' ? 'plus' : 'minus').click();
}
const check = (page: Page) => page.locator('#submit');
const savedTiles = (page: Page): Promise<TileState | undefined> =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('derivative-studio', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const get = request.result.transaction('state').objectStore('state').get('current');
          get.onsuccess = () => {
            request.result.close();
            resolve(get.result?.session?.current?.tiles);
          };
        };
      }),
  );

test('a tile question: fill it, get the reason for a mistake, take a tile back, and be right', async ({ page }) => {
  const q = tileQuestion('combine.basic.product_quotient');
  const { key, slips } = q.tiles!;
  await openSavedQuestion(page, 'derivatives', q);
  await expect(page.locator('#tile-answer')).toBeVisible();
  await expect(page.locator('math-field')).toHaveCount(0);
  await expect(check(page)).toBeDisabled();
  await expect(page.locator('.tile-blank.is-on')).toHaveCount(1);
  await expect(page.getByRole('group', { name: 'numerator' })).toBeVisible();
  await expect(page.locator('[data-tile="blank-0"]')).toHaveAttribute('aria-label', /^empty expression, blank 1 of \d+$/);

  await tap(page, slips[0].fill);
  await expect(check(page)).toBeEnabled();
  await check(page).click();
  await expect(page.locator('#answer-message')).toHaveText(slips[0].text);
  await expect(page.locator('#tile-answer')).toHaveAttribute('data-verdict', 'incorrect');
  // The line is full: the rest of the bank waits until a blank gives its tile back.
  await expect(page.locator('#tile-bank .tile:not([aria-disabled="true"])')).toHaveCount(0);

  // A tap on a blank gives its tile back and chooses it for the next one.
  const at = key.findIndex((what, i) => what !== slips[0].fill[i]);
  for (let i = at; i < key.length; i++) {
    if (key[i] === slips[0].fill[i]) continue;
    await page.locator(`[data-tile="blank-${i}"]`).click();
    await expect(page.locator('#answer-message')).toBeHidden();
    await tap(page, [key[i]]);
  }
  await check(page).click();
  await expect(page.locator('#tile-answer')).toHaveAttribute('data-verdict', 'correct');
  // The finished answer is one formula without multiplication signs.
  await expect(page.locator('.tile-done')).toBeVisible();
  expect(await page.locator('.tile-done').innerText()).not.toMatch(/[⋅·×]/);
});

test('a half-filled tile question is there again after a reload', async ({ page }) => {
  const q = tileQuestion('int.sub-back.basic.power');
  await openSavedQuestion(page, 'integrals', q);
  await tap(page, q.tiles!.key.slice(0, 3));
  await expect.poll(async () => (await savedTiles(page))?.fill.filter((x) => x !== null).length).toBe(3);
  await page.reload();
  await expect(page.locator('.tile-blank.is-full')).toHaveCount(3);
  await tap(page, q.tiles!.key.slice(3));
  await check(page).click();
  await expect(page.locator('#tile-answer')).toHaveAttribute('data-verdict', 'correct');
});

test('the keys of a computer fill, delete, move and check', async ({ page }) => {
  const q = tileQuestion('combine.mix.trig_product'),
    { key } = q.tiles!;
  await openSavedQuestion(page, 'derivatives', q);
  await expect(page.locator('#tile-answer')).toBeVisible();
  const full = page.locator('.tile-blank.is-full');
  await page.keyboard.press(String((key[0] as number) + 1));
  await expect(full).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(full).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-tile="blank-1"]')).toHaveClass(/is-on/);
  await page.keyboard.press('ArrowLeft');
  for (const what of key) await page.keyboard.press(typeof what === 'number' ? String(what + 1) : what!);
  await page.keyboard.press('Enter');
  await expect(page.locator('#tile-answer')).toHaveAttribute('data-verdict', 'correct');
});

// The line never breaks into two rows. On the narrowest phones a long one scrolls.
for (const width of [393, 320])
  test(`every tile card stays inside a ${width} px screen, on one line`, async ({ page }) => {
    test.setTimeout(90_000);
    // Without the flight of the tiles the places are final at once.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const key of TILE_KEYS) {
      const q = tileQuestion(key);
      await openSavedQuestion(page, strandOf(key), q, width);
      await expect(page.locator('#tile-answer')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      // It scrolls only when it already has the smallest size, also while it is half filled.
      for (const what of q.tiles!.key) {
        await tap(page, [what]);
        const { spare, size } = await page.evaluate(() => {
          const line = document.querySelector<HTMLElement>('.tile-line')!;
          return { spare: line.clientWidth - line.scrollWidth, size: parseFloat(getComputedStyle(line).fontSize) };
        });
        expect(spare >= 0 || size === 11, `${key}: cut at ${size} px`).toBe(true);
      }
      const seen = await page.evaluate(() => {
        const line = document.querySelector<HTMLElement>('.tile-line')!;
        const middles = [...line.children].map((el) => {
          const { top, bottom } = el.getBoundingClientRect();
          return (top + bottom) / 2;
        });
        return {
          page: document.documentElement.scrollWidth - innerWidth,
          spread: Math.max(...middles) - Math.min(...middles),
          size: parseFloat(getComputedStyle(line).fontSize),
          low: Math.min(...[...document.querySelectorAll('#tile-bank .tile, #tile-signs .tile')].map((el) => el.getBoundingClientRect().height)),
        };
      });
      expect(seen.page, `${key}: the page scrolls sideways`).toBeLessThanOrEqual(0);
      expect(seen.spread, `${key}: two rows`).toBeLessThan(14);
      expect(seen.size, key).toBeGreaterThanOrEqual(11);
      expect(seen.low, `${key}: a tile is too low for a finger`).toBeGreaterThanOrEqual(44);
      await check(page).click();
      await expect(page.locator('#tile-answer'), key).toHaveAttribute('data-verdict', 'correct');
    }
  });

// 60 ms after the answer gets the focus, MathLive takes it once more, also from a button that has it
// by then. A timer set later in the same page runs after that one.
const focusSettles = (page: Page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 70)));

test('a tap on a part of the question copies it into the answer', async ({ page }) => {
  const q = generateQuestion('chain', 'copy-e2e', { key: 'chain.mix.function_power_sum', ok: () => true });
  await openSavedQuestion(page, 'derivatives', q);
  const field = page.locator('math-field');
  await expect(field).toBeVisible();
  const pieces = copyPieces(q);
  await expect(page.locator('.copy-piece')).toHaveCount(pieces.length);
  await field.focus();
  const value = () => field.evaluate((el) => (el as HTMLElement & { value: string }).value);
  for (const [i, { e }] of pieces.entries()) {
    await field.evaluate((el) => ((el as HTMLElement & { value: string }).value = ''));
    const button = page.getByRole('button', { name: `copy ${say(e)}`, exact: true });
    // The keyboard reaches the inner part that a bigger one covers.
    await focusSettles(page);
    await button.focus();
    await page.keyboard.press('Enter');
    expect(await value(), String(i)).not.toBe('');
    await expect(field).toBeFocused();
  }
  // A mouse or a finger copies the part under it, and the caret stays in the answer.
  await field.evaluate((el) => ((el as HTMLElement & { value: string }).value = ''));
  const box = (await page.locator('.copy-piece').last().boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  expect(await value()).not.toBe('');
  await expect(field).toBeFocused();
});

// The brackets of a copied part, with the keys of a computer: Shift comes before ^, * and (.
test('a copied sum or product keeps its brackets when it is multiplied or raised', async ({ page }) => {
  const e = ['Add', ['Multiply', 5, 'x'], 1] as Expr,
    source: Expr = ['Multiply', ['Power', e, 2], ['Sin', 'x']];
  const q = { ...generateQuestion('product', 'brackets-e2e', { ok: () => true }), source: [source], prompt: latex(source) };
  await openSavedQuestion(page, 'derivatives', q);
  const field = page.locator('math-field');
  await expect(field).toBeVisible();
  const value = () => field.evaluate((el) => (el as HTMLElement & { value: string }).value);
  const copy = async (part: Expr) => {
    await field.evaluate((el) => ((el as HTMLElement & { value: string }).value = ''));
    await focusSettles(page);
    await page.getByRole('button', { name: `copy ${say(part)}`, exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(field).toBeFocused();
  };
  await copy(e);
  await page.keyboard.press('Shift+Digit6');
  await page.keyboard.press('2');
  expect(await value()).toBe('\\left(5x+1\\right)^2');
  await copy(e);
  await page.keyboard.press('Shift+Digit8');
  await page.keyboard.press('x');
  expect(await value()).toBe('\\left(5x+1\\right)\\cdot x');
  await copy(['Power', e, 2]);
  await page.keyboard.press('Shift+Digit6');
  await page.keyboard.press('2');
  expect(await value()).toBe('\\left(\\left(5x+1\\right)^2\\right)^2');
});

test('a question that asks for a number has nothing to copy', async ({ page }) => {
  await openSavedQuestion(page, 'integrals', generateQuestion('int.def', 'copy-none', { ok: () => true }));
  await expect(page.locator('math-field')).toBeVisible();
  await expect(page.locator('.copy-piece')).toHaveCount(0);
});
