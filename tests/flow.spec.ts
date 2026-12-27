import { WHATS_NEW } from '../src/whats-new';
import { test as base, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { skillsOf } from '../src/catalog';
import { freshProgress, localPracticeDay } from '../src/progress';
import { latex } from '../src/math';
import type { AppState, Progress } from '../src/progress';
import type { Config } from '../src/types';

const SKILLS = skillsOf('derivatives');

const appDir = path.resolve(process.cwd());
const screenshotDir = path.resolve(appDir, 'artifacts/e2e');
mkdirSync(screenshotDir, { recursive: true });

const FIXED_NOW = Date.UTC(2026, 8, 19, 0, 0, 0);

async function expectVisuallyHidden(page: Page, selector: string): Promise<void> {
  const element = page.locator(selector);
  await expect(element).toBeAttached();
  const box = await element.boundingBox();
  expect(box?.width ?? 0).toBeLessThanOrEqual(1);
  expect(box?.height ?? 0).toBeLessThanOrEqual(1);
}

function flowConfig(): Config {
  return {
    schemaVersion: 1,
    revision: 'flow-e2e',
    initialUnlockedLevel: 1,
    sessionLength: 3,
    disabledFamilies: SKILLS
      .filter(({ id }) => id !== 'constant' && id !== 'power')
      .map(({ id }) => id),
  };
}

async function seedCurrentState(
  page: Page,
  config: Config,
  progress = freshProgress(config, FIXED_NOW),
): Promise<void> {
  const seeded = { version: 1 as const, progress };
  // Seeded learners have already read the current What's new notes; tests/whats-new.spec.ts covers the window.
  await page.evaluate((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
  await page.evaluate((state) => new Promise<void>((resolve, reject) => {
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
      transaction.objectStore('state').put(state, 'current');
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not seed IndexedDB.'));
    };
  }), seeded);
}

async function openApp(
  page: Page,
  config: Config,
  viewport?: { width: number; height: number },
  progress = freshProgress(config, FIXED_NOW),
): Promise<void> {
  if (viewport) await page.setViewportSize(viewport);
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(config),
  }));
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

async function currentAnswer(page: Page, fieldIndex = 0): Promise<string> {
  let value = '';
  await expect.poll(async () => {
    const state = await readStoredState(page);
    const answer = state.session?.current?.question.answers[fieldIndex];
    value = answer === undefined ? '' : latex(answer);
    return value;
  }).not.toBe('');
  return value;
}

async function sessionCompleted(page: Page): Promise<number> {
  return (await readStoredState(page)).session?.completed ?? -1;
}

async function currentPrimarySkill(page: Page): Promise<string> {
  return (await readStoredState(page)).session?.current?.question.primarySkill ?? '';
}

async function currentSignature(page: Page): Promise<string> {
  return (await readStoredState(page)).session?.current?.question.signature ?? '';
}

async function keyboardVisible(page: Page): Promise<boolean> {
  return page.evaluate(() => window.mathVirtualKeyboard.visible);
}

const test = base;

test.describe('session transition flows', () => {
  test('Enter advances the focused next button exactly once', async ({ page, browserName }) => {
    const config = flowConfig();
    // Keep this direct-key flow on the real clock so the app's debounced draft
    // save can settle before the navigation action.
    await openApp(page, config);
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(() => currentPrimarySkill(page)).toBe('constant');
    const firstQuestion = await currentSignature(page);
    await expect(page.locator('#streak')).toContainText('0 in a row');
    await expect(page.locator('#segments .full')).toHaveCount(0);
    await expect(page.locator('.answer-equation')).toBeVisible();

    const field = page.locator('math-field').first();
    await setMathfield(field, await currentAnswer(page));
    await field.press('Enter');
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#streak')).toContainText('1 in a row');
    await expect(page.locator('#segments .full')).toHaveCount(1);
    await page.screenshot({
      path: path.join(screenshotDir, `${browserName}-flow-streak-desktop.png`),
      fullPage: true,
    });
    await expect(page.locator('#next')).toBeFocused();
    await expect(page.locator('#next')).toBeEnabled();
    await expect.poll(() => sessionCompleted(page)).toBe(0);

    await page.keyboard.press('Enter');
    await expect.poll(() => sessionCompleted(page)).toBe(1);
    await expect.poll(() => currentSignature(page)).not.toBe(firstQuestion);

    // One first-try correct answer passes constant, so the next question is a
    // new skill. This also proves continuous practice does not stop after the
    // first two completed questions.
    const secondQuestion = await currentSignature(page);
    await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#next')).toBeEnabled();
    await page.locator('#next').click();
    await expect.poll(() => sessionCompleted(page)).toBe(2);
    await expect.poll(() => currentSignature(page)).not.toBe(secondQuestion);
  });

  test('immediate Enter grades the visible value before a delayed input event', async ({page}) => {
    await openApp(page, flowConfig());
    await page.getByRole('button', {name:/Derivatives: (start|continue) practicing/}).click();
    const field = page.locator('math-field').first();
    await expect(field).toBeFocused();
    // Reproduce MathLive's visible-value update preceding draft notification.
    await field.evaluate((element) => { (element as HTMLElement & {value:string}).value = '0'; });
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#next')).toBeFocused();
  });

  test('the 1.5-second countdown advances only once', async ({ page }) => {
    const config = flowConfig();
    await page.clock.install({ time: FIXED_NOW });
    await openApp(page, config);
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(() => currentPrimarySkill(page)).toBe('constant');
    const firstQuestion = await currentSignature(page);

    await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expectVisuallyHidden(page, '#auto-next');
    await expect(page.locator('#next')).toBeEnabled();
    await expect.poll(() => sessionCompleted(page)).toBe(0);

    await page.clock.fastForward(1_501);
    await expect.poll(() => sessionCompleted(page)).toBe(1);
    await expect.poll(() => currentSignature(page)).not.toBe(firstQuestion);
    const secondQuestion = await currentSignature(page);

    // A cleared interval must not finish the same question a second time.
    await page.clock.fastForward(1_501);
    await expect.poll(() => sessionCompleted(page)).toBe(1);
    await expect.poll(() => currentSignature(page)).toBe(secondQuestion);
  });

  test('an incorrect answer restores focus to its original math field', async ({ page }) => {
    const config = flowConfig();
    await page.clock.install({ time: FIXED_NOW });
    await openApp(page, config);
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(() => currentPrimarySkill(page)).toBe('constant');

    const field = page.locator('math-field').first();
    await setMathfield(field, '1');
    await page.getByRole('button', { name: 'Check answer' }).click();
    const feedback = page.locator('#feedback');
    await expect(feedback).toHaveJSProperty('hidden', false);
    await expectVisuallyHidden(page, '#feedback');
    await expect(feedback).toContainText('Not quite');
    await expect(feedback).not.toContainText('Correct');
    await expect(page.locator('#streak')).toContainText('0 in a row');
    await expect(page.locator('#segments .full')).toHaveCount(0);
    await expect(field).toBeFocused();
    await expect(page.locator('#auto-next')).toBeHidden();
    await expect.poll(() => sessionCompleted(page)).toBe(0);

    // The corrected answer counts for the day, but it cannot turn the failed
    // streak back into a correct streak.
    await setMathfield(field, await currentAnswer(page));
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect(page.locator('#streak')).toContainText('0 in a row');
    await expect(page.locator('#segments .full')).toHaveCount(1);
  });

  test('every success celebrates from five, with full-screen celebration from ten', async ({ page }) => {
    const config = flowConfig();
    await page.clock.install({ time: FIXED_NOW });
    const cases = [
      { before: 4, className: 'celebrate' },
      { before: 5, className: 'celebrate' },
      { before: 8, className: 'celebrate' },
      { before: 9, className: 'celebrate' },
      { before: 10, className: 'celebrate' },
    ] as const;

    for (const item of cases) {
      const progress = freshProgress(config, FIXED_NOW) as Progress;
      progress.streak = item.before;
      progress.practiceDays = { [localPracticeDay(FIXED_NOW)]: item.before };
      // Read from the days: from five questions on, today has its check-in already, and its screen does not come again.
      delete progress.checkIns;
      await openApp(page, config, undefined, progress);
      await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
      await expect.poll(() => currentPrimarySkill(page)).toBe('constant');
      await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
      await page.getByRole('button', { name: 'Check answer' }).click();
      await expect(page.locator('#feedback')).toContainText('Correct');
      await expect(page.locator('#streak')).toHaveClass(new RegExp(`\\b${item.className}\\b`));
      await expect(page.locator('#streak')).toContainText(`${item.before + 1} in a row`);
      await expect(page.locator('.full-celebration')).toHaveCount(item.before >= 9 ? 1 : 0);
      if (item.before === 9) {
        await page.clock.runFor(350);
        await page.screenshot({path:'artifacts/ux-refresh/verified-celebration.png'});
        await expect(page.locator('.full-celebration')).toHaveCSS('pointer-events','none');
      }
      await expect(page.locator('#segments .full')).toHaveCount(5);
    }
  });

  test('each correct answer sounds one step higher, a wrong one is silent, and ten in a row sounds twice', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'The other browsers have no sound device in the checks.');
    await page.addInitScript(() => {
      // Every play as the number of its sound, in the order in which the sounds came.
      const played: number[] = [];
      const known: (AudioBuffer | null)[] = [];
      Object.assign(window, { played });
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (!known.includes(this.buffer)) known.push(this.buffer);
        played.push(known.indexOf(this.buffer) + 1);
        return start.apply(this, args);
      };
    });
    const played = () => page.evaluate(() => (window as unknown as { played: number[] }).played);
    const config = { ...flowConfig(), disabledFamilies: [] };
    const progress = freshProgress(config, FIXED_NOW);
    progress.streak = 7;
    await openApp(page, config, undefined, progress);
    const loaded = Promise.all([1, 2, 3, 4, 5].map((n) => page.waitForResponse(new RegExp(`rise-${n}`))));
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await loaded;
    const answer = async (value: string) => {
      await setMathfield(page.locator('math-field').first(), value);
      await page.getByRole('button', { name: 'Check answer' }).click();
    };
    const next = async () => {
      const before = await currentSignature(page);
      await page.locator('#next').click();
      await expect.poll(() => currentSignature(page)).not.toBe(before);
    };

    await answer(await currentAnswer(page));
    await expect.poll(played).toEqual([1]);
    await next();
    await answer(await currentAnswer(page));
    await expect.poll(played).toEqual([1, 2]);
    await next();
    await answer(await currentAnswer(page));
    await expect(page.locator('#streak')).toContainText('10 in a row');
    await expect.poll(played).toEqual([1, 2, 3, 3]);
    await next();

    // Wrong: no sound. The corrected answer goes on from the last step.
    await answer('987654');
    await expect(page.locator('.answer-verdict')).toHaveText('! Not quite');
    await answer(await currentAnswer(page));
    await expect.poll(played).toEqual([1, 2, 3, 3, 4]);
    await next();

    // Off: silent, also after a reload. The scale starts again with the page.
    const field = page.locator('math-field').first();
    await field.focus();
    await page.getByRole('button', { name: 'Mute sound' }).click();
    await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible();
    await expect(field).toBeFocused();
    await answer(await currentAnswer(page));
    await expect(page.locator('.answer-verdict')).toHaveText('Correct');
    await page.reload();
    await page.getByRole('button', { name: 'Turn sound on' }).click();
    await expect(page.getByRole('button', { name: 'Mute sound' })).toBeVisible();
    expect(await played()).toEqual([]);
  });

  test('a correct answer moves the box, its check mark and the count once, and the button goes down', async ({ page }) => {
    const config = flowConfig();
    await page.clock.install({ time: FIXED_NOW });
    await openApp(page, config);
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    const submit = page.locator('#submit');
    await submit.scrollIntoViewIfNeeded();
    const box = (await submit.boundingBox())!;
    const edge = () => submit.evaluate((b) => getComputedStyle(b).boxShadow);
    expect(await edge()).toContain('0px 4px 0px 0px');
    await setMathfield(page.locator('math-field').first(), '987654');
    await page.mouse.move(box.x + box.width / 2, box.y + 2);
    await page.mouse.down();
    await expect.poll(() => submit.evaluate((b) => new DOMMatrix(getComputedStyle(b).transform).f)).toBe(4);
    await expect.poll(edge).toContain('0px 0px 0px 0px');
    // Sliding off lets the button come up again, and nothing is checked.
    await page.mouse.move(box.x + box.width / 2, box.y - 60);
    await expect(submit).not.toHaveClass(/is-down/);
    await page.mouse.up();
    await expect(page.locator('.answer-box')).not.toHaveAttribute('data-verdict');
    await page.mouse.move(box.x + box.width / 2, box.y + 2);
    await page.mouse.down();
    await expect(submit).toHaveClass(/is-down/);
    await page.mouse.up();
    // The finger was on the top edge: the button still took the press.
    const answerBox = page.locator('.answer-box');
    await expect(answerBox).toHaveAttribute('data-verdict', 'incorrect');
    await expect(answerBox).toHaveCSS('animation-name', 'none');
    await expect(submit).not.toHaveClass(/is-down/);

    await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
    await submit.click();
    await expect(answerBox).toHaveAttribute('data-verdict', 'correct');
    await expect(answerBox).toHaveCSS('animation-name', 'answer-pop');
    await expect(answerBox.locator('.answer-verdict path')).toHaveCSS('animation-name', 'check-draw');
    // A retry does not add to the count, so the count stands still.
    await expect(page.locator('#streak strong')).toHaveCSS('animation-name', 'none');
  });

  test('the speaker stays in the card at 200% text size', async ({ page }) => {
    const config = flowConfig();
    await page.clock.install({ time: FIXED_NOW });
    const progress = freshProgress(config, FIXED_NOW);
    progress.streak = 125;
    progress.practiceDays = { [localPracticeDay(FIXED_NOW)]: 140 };
    await openApp(page, config, { width: 390, height: 844 }, progress);
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect(page.getByRole('button', { name: 'Mute sound' })).toBeVisible();
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    const card = (await page.locator('.practice-card').boundingBox())!;
    const speaker = (await page.getByRole('button', { name: 'Mute sound' }).boundingBox())!;
    expect(speaker.width).toBeGreaterThanOrEqual(44);
    expect(speaker.x + speaker.width).toBeLessThanOrEqual(card.x + card.width);
  });

  test('reduced motion keeps the streak without full-screen animation', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    const config = flowConfig();
    const progress = freshProgress(config, FIXED_NOW);
    progress.streak = 9;
    await openApp(page, config, undefined, progress);
    await page.getByRole('button', {name:/Derivatives: (start|continue) practicing/}).click();
    await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
    await page.getByRole('button', {name:'Check answer'}).click();
    await expect(page.locator('#streak')).toContainText('10 in a row');
    await expect(page.locator('.full-celebration')).toHaveCount(0);
    await expect(page.locator('#streak')).toHaveCSS('animation-name','none');
    await expect(page.locator('#streak strong')).toHaveCSS('animation-name','none');
    await expect(page.locator('.answer-box')).toHaveCSS('animation-name','none');
    await expect(page.locator('.answer-verdict path')).toHaveCSS('animation-name','none');
  });

  test('opening a modal cancels an armed automatic advance', async ({ page }) => {
    const config = flowConfig();
    await page.clock.install({ time: FIXED_NOW });
    await openApp(page, config);
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await setMathfield(page.locator('math-field').first(), await currentAnswer(page));
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expectVisuallyHidden(page, '#auto-next');
    await expect(page.locator('#next')).toBeEnabled();

    await page.getByRole('button', { name: 'Input guide' }).click();
    await expect(page.locator('#dialog')).toBeVisible();
    await expect(page.locator('#auto-next')).toBeHidden();
    await page.clock.fastForward(5_000);
    await expect.poll(() => sessionCompleted(page)).toBe(0);
    await expect.poll(() => currentPrimarySkill(page)).toBe('constant');

    await page.locator('#close-modal').click();
    await page.clock.fastForward(5_000);
    await expect.poll(() => sessionCompleted(page)).toBe(0);
  });

  for (const interruption of ['editing', 'background'] as const) {
    test(`${interruption} cancels the countdown without restarting it`, async ({ page }) => {
      await page.clock.install({time: FIXED_NOW});
      await openApp(page, flowConfig());
      await page.getByRole('button', {name:/Derivatives: (start|continue) practicing/}).click();
      const field = page.locator('math-field').first();
      await setMathfield(field, await currentAnswer(page));
      await page.getByRole('button', {name:'Check answer'}).click();
      // The panel is deliberately 1x1 px, so visibility only changes when the
      // countdown is armed; wait for that before interrupting, as the title says.
      await expect(page.locator('#auto-next')).toBeVisible();
      await expectVisuallyHidden(page, '#auto-next');
      if (interruption === 'editing') await field.focus();
      else {
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', {configurable:true, value:true});
          document.dispatchEvent(new Event('visibilitychange'));
          Object.defineProperty(document, 'hidden', {configurable:true, value:false});
          document.dispatchEvent(new Event('visibilitychange'));
        });
      }
      await expect(page.locator('#auto-next')).toBeHidden();
      await page.clock.fastForward(5_000);
      expect(await sessionCompleted(page)).toBe(0);
      await page.locator('#next').click();
      await expect.poll(() => sessionCompleted(page)).toBe(1);
    });
  }

  test('on a 390px viewport, the open math keyboard and input survive Next', async ({ page, browserName }) => {
    const config = flowConfig();
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await page.clock.install({ time: FIXED_NOW });
    await openApp(page, config, { width: 390, height: 844 });
    await page.getByRole('button', { name: /Derivatives: (start|continue) practicing/ }).click();
    await expect.poll(() => currentPrimarySkill(page)).toBe('constant');

    const firstField = page.locator('math-field').first();
    const firstQuestion = (await readStoredState(page)).session?.current?.question.signature;
    await firstField.focus();
    await page.getByRole('button', { name: 'Math keyboard' }).click();
    await expect.poll(() => keyboardVisible(page)).toBe(true);
    await setMathfield(firstField, await currentAnswer(page));
    const enterKey = page.locator('.MLK__layer.is-visible .practice-enter:visible');
    await expect(enterKey).toHaveText('Check');
    await enterKey.click();
    await expect(page.locator('#feedback')).toContainText('Correct');
    await expect.poll(() => keyboardVisible(page)).toBe(true);
    await expect(page.locator('#next')).toBeEnabled();
    await expect(page.locator('#next')).toBeFocused();

    await expect(enterKey).toHaveText('Next');
    await enterKey.click();
    await expect.poll(async () => (await readStoredState(page)).session?.current?.question.signature)
      .not.toBe(firstQuestion);
    await expect.poll(() => keyboardVisible(page)).toBe(true);
    const nextField = page.locator('math-field').first();
    await expect(nextField).toBeFocused();
    await setMathfield(nextField, await currentAnswer(page));
    await expect(nextField).toHaveJSProperty('value', await currentAnswer(page));

    await page.screenshot({
      path: path.join(screenshotDir, `${browserName}-flow-mobile-390-next-input.png`),
      fullPage: true,
    });
    expect(pageErrors).toEqual([]);
  });
});
