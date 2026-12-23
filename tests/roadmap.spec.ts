import { test, expect, type Locator, type Page } from '@playwright/test';
import { CHARTS, chartById, type ChartId } from '../src/roadmap/data';
import { WALKS, type Walk } from '../src/roadmap/walks';

// S2: the roadmap page - the charts, and the examples that go round them.

const section = (page: Page, id: ChartId) => page.locator(`section#${id}`);
const node = (root: Locator, id: string) => root.locator(`.rm-node[data-node="${id}"]`);
const walkOf = (chart: ChartId, id: string): Walk => WALKS[chart].find((w) => w.id === id)!;

/** What takes step i of an example on: the branch that the next step stands on, or the one button. */
function onward(chart: ChartId, walk: Walk, i: number): 'yes' | 'no' | 'next' {
  const at = chartById(chart).nodes.find((n) => n.id === walk.steps[i].at);
  if (at?.kind !== 'decision') return 'next';
  return at.ifYes === walk.steps[i + 1].at ? 'yes' : 'no';
}
const press = (root: Locator, what: string) => root.locator(`[data-answer="${what}"]`).click();

test('each section shows every node of its chart, its formulas, its examples and its side list', async ({ page }) => {
  await page.goto('/roadmap.html');
  for (const chart of CHARTS) {
    const root = section(page, chart.id);
    await expect(root.getByRole('heading', { level: 2, name: chart.title })).toBeVisible();
    await expect(root.locator('.rm-node')).toHaveCount(1 + chart.nodes.length);
    await expect(root.locator('.rm-flow > li')).toHaveCount(1 + chart.nodes.length);
    // Every box but the loop box has a formula, and no formula has an error.
    await expect(root.locator('.rm-alg')).toHaveCount(chart.nodes.length);
    await expect(root.locator('.ML__error')).toHaveCount(0);
    await expect(root.locator('.rm-chip')).toHaveCount(WALKS[chart.id].length);
    await expect(root.locator('.rm-side-table tbody tr')).toHaveCount(chart.side.length);
    await expect(root.getByText(chart.sideTitle)).toBeVisible();
    // The lines are drawn: a yes and a no per decision.
    const decisions = chart.nodes.filter((n) => n.kind === 'decision').length;
    await expect(root.locator('.rm-lines > text')).toHaveCount(2 * decisions);
  }
  expect(await page.locator('script[src*="mermaid"]').count()).toBe(0);
});

for (const [chart, id, rounds] of [['limits', 'factor', 2], ['derivatives', 'layers', 4], ['integrals', 'parts', 2]] as const) {
  test(`the right answers take the ${chart} example "${id}" to its end`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/roadmap.html#${chart}`);
    const root = section(page, chart);
    const walk = walkOf(chart, id);
    await root.locator(`[data-walk="${id}"]`).click();
    for (let i = 0; i < walk.steps.length; i++) {
      await expect(node(root, walk.steps[i].at), `step ${i + 1}`).toHaveAttribute('aria-current', 'step');
      await expect(root.locator('.rm-node[aria-current]')).toHaveCount(1);
      if (i < walk.steps.length - 1) await press(root, onward(chart, walk, i));
    }
    await expect(root.locator('.rm-round')).toHaveText(`Round ${rounds}`);
    await expect(root.locator('.rm-stage')).toContainText('Done');
    // Back goes back one step; Again starts the same example; Next example opens the one after it.
    await root.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(node(root, walk.steps.at(-2)!.at)).toHaveAttribute('aria-current', 'step');
    await press(root, onward(chart, walk, walk.steps.length - 2));
    await root.getByRole('button', { name: 'Again', exact: true }).click();
    await expect(root.locator('.rm-round')).toHaveText('Round 1');
    await expect(root.locator(`[data-walk="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
  });
}

test('a wrong answer gives the reason and keeps the example where it is', async ({ page }) => {
  await page.goto('/roadmap.html#derivatives');
  const root = section(page, 'derivatives');
  await expect(node(root, 'Q1')).toHaveAttribute('aria-current', 'step');
  await press(root, 'yes'); // x²eˣ is not one table function
  await expect(root.locator('.rm-why')).toContainText('Look again.');
  await expect(root.locator('.rm-why')).toContainText('one function at a time');
  await expect(node(root, 'Q1')).toHaveAttribute('aria-current', 'step');
  await press(root, 'no');
  await expect(node(root, 'Q2')).toHaveAttribute('aria-current', 'step');
  await expect(root.locator('.rm-why')).toContainText('No.');
});

test('a right Yes keeps its reason in view above the step that it leads to', async ({ page }) => {
  await page.goto('/roadmap.html#derivatives');
  const root = section(page, 'derivatives');
  for (const what of ['no', 'no', 'no', 'yes']) await press(root, what);
  await expect(root.locator('.rm-why')).toContainText('Yes.');
  await expect(root.locator('.rm-why')).toContainText('The last step multiplies');
  await expect(root.locator('.rm-did')).toContainText('Product rule.');
});

test('choosing a box opens an example that stands on it', async ({ page }) => {
  await page.goto('/roadmap.html');
  const limits = section(page, 'limits');
  // The open example does not use L'Hôpital: another example opens.
  await node(limits, 'A4').click();
  await expect(node(limits, 'A4')).toHaveAttribute('aria-current', 'step');
  await expect(limits.locator('[data-walk="hospital"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(limits.locator('.rm-why')).toContainText('New example:');
  // The loop box: the example goes back to the top. The start box: it starts again.
  await node(limits, 'L').click();
  await expect(node(limits, 'S')).toHaveAttribute('aria-current', 'step');
  await expect(limits.locator('.rm-round')).toHaveText('Round 2');
  await node(limits, 'S').click();
  await expect(limits.locator('.rm-round')).toHaveText('Round 1');
  // Another chart on the page keeps its own example.
  await expect(node(section(page, 'derivatives'), 'Q1')).toHaveAttribute('aria-current', 'step');
});

test('Tab goes through the boxes in loop order, and Enter and Space choose one', async ({ page, browserName }) => {
  // WebKit moves focus to buttons with Alt+Tab only, as Safari does by default.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.goto('/roadmap.html');
  const root = section(page, 'integrals');
  await node(root, 'Q4').focus();
  await page.keyboard.press(tab);
  await expect(node(root, 'X')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(node(root, 'X')).toHaveAttribute('aria-current', 'step');
  await expect(root.locator('.rm-stage')).toContainText('None of these works');
  await page.keyboard.press(tab);
  await expect(node(root, 'Q5')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(node(root, 'Q5')).toHaveAttribute('aria-current', 'step');
  await expect(root.locator('.rm-stage')).toContainText('Is the rest a table');
});

test('the answer buttons keep the keyboard focus from step to step', async ({ page }) => {
  await page.goto('/roadmap.html#derivatives');
  const root = section(page, 'derivatives');
  // No, No, No: the focus stays on the same answer.
  await root.locator('[data-answer="no"]').focus();
  for (const at of ['Q2', 'Q3', 'Q4']) {
    await page.keyboard.press('Enter');
    await expect(node(root, at)).toHaveAttribute('aria-current', 'step');
    await expect(root.locator('[data-answer="no"]')).toBeFocused();
  }
  await root.locator('[data-answer="yes"]').focus();
  await page.keyboard.press('Enter');
  await expect(node(root, 'A4')).toHaveAttribute('aria-current', 'step');
  await expect(root.locator('[data-answer="next"]')).toBeFocused();
  // Back to the first step: the button turns off, and the focus does not fall out of the stage.
  await root.getByRole('button', { name: 'Back', exact: true }).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
  await expect(node(root, 'Q1')).toHaveAttribute('aria-current', 'step');
  await expect(root.getByRole('button', { name: 'Play' })).toBeFocused();
});

test('Play goes through the example by itself, and anything else stops it', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/roadmap.html#limits');
  const root = section(page, 'limits');
  await root.locator('[data-walk="oneside"]').click();
  await root.getByRole('button', { name: 'Play' }).click();
  await expect(root.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.clock.runFor(30_000);
  await expect(node(root, 'E2')).toHaveAttribute('aria-current', 'step');
  await expect(root.getByRole('button', { name: 'Play' })).toBeVisible();

  const play = root.getByRole('button', { name: 'Play' });
  const others: [string, () => Promise<void>][] = [
    ['the wheel', async () => { await page.mouse.move(300, 300); await page.mouse.wheel(0, 40); }],
    ['a scroll key', () => page.keyboard.press('PageDown')],
    ['the notes', () => root.getByRole('button', { name: 'Notes on this box' }).click()],
    ['another chart', () => node(section(page, 'integrals'), 'Q1').click()],
    // A finger that moves a little on Pause: the click still means Pause.
    ['Pause with a small move', async () => {
      const pause = root.getByRole('button', { name: 'Pause' });
      await pause.evaluate((el) => el.dispatchEvent(new Event('touchmove', { bubbles: true })));
      await pause.click();
    }],
  ];
  for (const [what, act] of others) {
    await root.locator('[data-walk="factor"]').click();
    await play.click();
    await expect(root.getByRole('button', { name: 'Pause' }), what).toBeVisible();
    await act();
    await expect(play, what).toBeVisible();
    const at = await root.locator('.rm-node[aria-current]').getAttribute('data-node');
    await page.clock.runFor(8_000);
    await expect(node(root, at!), `${what}: the example rests`).toHaveAttribute('aria-current', 'step');
  }
});

test('the piece travels, and nothing is left behind; with reduced motion nothing travels', async ({ page }) => {
  await page.goto('/roadmap.html#derivatives');
  const root = section(page, 'derivatives');
  const moving = root.locator('.rm-token, .rm-trace, .rm-ghosts, .rm-expr-old');
  await press(root, 'no');
  await expect(root.locator('.rm-token')).toHaveCount(1);
  await expect(moving).toHaveCount(0);
  // Fast answers cut the motion short; the page still ends in the right state.
  for (const what of ['no', 'no', 'yes', 'next', 'yes']) await press(root, what);
  await expect(node(root, 'E')).toHaveAttribute('aria-current', 'step');
  await expect(moving).toHaveCount(0);
  await expect(root.locator('.rm-expr [data-k="u"]')).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await root.locator('[data-walk="chain"]').click();
  await press(root, 'no');
  expect(await moving.count()).toBe(0);
  await expect(node(root, 'Q2')).toHaveAttribute('aria-current', 'step');
});

test('the three anchors open their sections', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const id of ['limits', 'derivatives', 'integrals']) {
    await page.goto(`/roadmap.html#${id}`);
    await expect(page.locator(`section#${id} h2`)).toBeInViewport();
  }
  await page.goto('/roadmap.html');
  await page.locator('nav a[href="#integrals"]').click();
  await expect(page.locator('section#integrals h2')).toBeInViewport();
  // On a low screen a link of the page also brings the first question's box into view.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('nav a[href="#derivatives"]').click();
  await expect.poll(() => freeRoom(section(page, 'derivatives'), '.rm-node.is-on')).toBeGreaterThanOrEqual(-1);
});

for (const [width, height] of [[390, 844], [320, 568]]) {
  test(`at ${width} px nothing scrolls sideways and the current box is never under the stage`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/roadmap.html#integrals');
    const root = section(page, 'integrals');
    const walk = walkOf('integrals', 'sum');
    await root.locator('[data-walk="sum"]').click();
    for (let i = 0; i < walk.steps.length; i++) {
      await expect(node(root, walk.steps[i].at)).toHaveAttribute('aria-current', 'step');
      const free = await root.evaluate((el) => {
        const box = el.querySelector('.rm-node.is-on')!.getBoundingClientRect();
        const stage = el.querySelector('.rm-stage')!.getBoundingClientRect();
        const line = el.querySelector('.rm-expr-tex')!.getBoundingClientRect();
        return { above: box.top, gap: stage.top - box.bottom, left: line.left, right: innerWidth - line.right };
      });
      expect(free.above, `step ${i + 1}: top`).toBeGreaterThanOrEqual(0);
      expect(free.gap, `step ${i + 1}: under the stage`).toBeGreaterThanOrEqual(-1);
      expect(Math.min(free.left, free.right), `step ${i + 1}: the expression`).toBeGreaterThanOrEqual(0);
      if (i < walk.steps.length - 1) await press(root, onward('integrals', walk, i));
    }
    const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(widths[0]).toBeLessThanOrEqual(widths[1]);
    const rights = await page.locator('.rm-node').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
    for (const right of rights) expect(right).toBeLessThanOrEqual(width);
  });
}

/** How far a box of a chart is inside the part of the window that the stage leaves free (negative: covered). */
const freeRoom = (root: Locator, selector: string) =>
  root.evaluate((el, s) => {
    const box = el.querySelector(s)!.getBoundingClientRect();
    return Math.min(box.top, el.querySelector('.rm-stage')!.getBoundingClientRect().top - box.bottom);
  }, selector);

for (const [width, height] of [[390, 664], [320, 568]]) {
  test(`at ${width} x ${height} px a chart that is opened by its link shows the first question and its box`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // Slow formula fonts change the heights after the page has opened.
    await page.route('**/*.woff2', async (route) => {
      await new Promise((done) => setTimeout(done, 300));
      await route.continue().catch(() => undefined);
    });
    for (const id of ['limits', 'derivatives', 'integrals'] as const) {
      await page.goto('/help.html');
      await page.goto(`/roadmap.html#${id}`);
      await expect.poll(() => freeRoom(section(page, id), '.rm-node.is-on'), id).toBeGreaterThanOrEqual(-1);
    }
    // The notes make the stage taller: the box stays in view.
    const root = section(page, 'integrals');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await root.getByRole('button', { name: 'Notes on this box' }).click();
    await expect.poll(() => freeRoom(root, '.rm-node.is-on')).toBeGreaterThanOrEqual(-1);
    await expect(root.getByRole('button', { name: 'Notes on this box' })).toBeInViewport();
  });
}

test('on a phone the keyboard focus is never on a box under the stage', async ({ page, browserName }) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/roadmap.html#derivatives');
  const root = section(page, 'derivatives');
  await root.locator('.rm-chip').last().focus();
  for (let i = 0; i < 1 + chartById('derivatives').nodes.length; i++) {
    await page.keyboard.press(tab);
    await expect(root.locator('.rm-node:focus')).toHaveCount(1);
    expect(await freeRoom(root, '.rm-node:focus'), `box ${i + 1}`).toBeGreaterThanOrEqual(-1);
  }
});

test('a decision describes its yes and no targets to keyboard users', async ({ page }) => {
  await page.goto('/roadmap.html');
  await expect(node(section(page, 'integrals'), 'Q4')).toHaveAccessibleDescription(
    /^Yes: Is the rest a table function of □\?*\. No: None of these works/,
  );
});

test('the notes give the full words, the note and the finished examples of the box', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/roadmap.html#limits');
  const root = section(page, 'limits');
  await node(root, 'E').click();
  await root.getByRole('button', { name: 'Notes on this box' }).click();
  const notes = root.locator('.rm-notes');
  // The wording comes from the chart data, so a change of wording there needs no change here.
  const data = chartById('limits').nodes.find((n) => n.id === 'E')!;
  await expect(notes).toContainText(data.lines.join(' '));
  await expect(notes).toContainText(data.note!.slice(0, 40));
  // A formula inside a note is typeset, not shown as code.
  await node(root, 'Q1').click();
  await expect(notes.locator('p [role="math"]')).toHaveCount(1);
  await expect(notes).not.toContainText('$');
  await node(root, 'E').click();
  const wraps = notes.locator('.formula-wrap');
  await expect(wraps).toHaveCount(3);
  // The piecewise example is wider than the panel at this width; the two short ones are not.
  await expect(wraps.nth(2).locator('.formula-scroll')).toBeVisible();
  await expect(wraps.nth(0).locator('.formula-scroll')).toBeHidden();
  await expect(wraps.nth(2).locator('.formula')).toHaveAttribute('aria-label', /piecewise/);
});
