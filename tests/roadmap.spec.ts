import { test, expect } from '@playwright/test';
import { CHARTS, chartById, type ChartId } from '../src/roadmap/data';

// S2: the roadmap page.

/** The number of worked examples of one node, taken from the chart data. */
function exampleCount(chartId: ChartId, nodeId: string): number {
  const node = chartById(chartId).nodes.find((n) => n.id === nodeId);
  if (!node) throw new Error(`No node "${nodeId}" in chart "${chartId}"`);
  return node.examples?.length ?? 0;
}

test('each section shows every node of its chart and its side list', async ({ page }) => {
  await page.goto('/roadmap.html');
  for (const chart of CHARTS) {
    const section = page.locator(`section#${chart.id}`);
    await expect(section.getByRole('heading', { level: 2, name: chart.title })).toBeVisible();
    await expect(section.locator('.rm-node')).toHaveCount(1 + chart.nodes.length);
    await expect(section.locator('.rm-flow > li')).toHaveCount(1 + chart.nodes.length);
    await expect(section.locator('.rm-side-table tbody tr')).toHaveCount(chart.side.length);
    await expect(section.getByText(chart.sideTitle)).toBeVisible();
    // The lines are drawn: one path and one arrow head per line, and a yes and a no per decision.
    const decisions = chart.nodes.filter((n) => n.kind === 'decision').length;
    await expect(section.locator('.rm-lines text')).toHaveCount(2 * decisions);
  }
  expect(await page.locator('script[src*="mermaid"]').count()).toBe(0);
});

test('a click fills the detail panel and marks the node', async ({ page }) => {
  await page.goto('/roadmap.html');
  const section = page.locator('section#limits');
  const panel = section.locator('.rm-detail');
  await expect(panel).toContainText('Select a box');
  const node = section.locator('.rm-node[data-node="A3"]');
  await node.click();
  await expect(node).toHaveAttribute('aria-pressed', 'true');
  // The wording comes from the chart data, so a change of wording there needs no change here.
  const data = chartById('limits').nodes.find((n) => n.id === 'A3')!;
  for (const line of data.lines) await expect(panel).toContainText(line);
  await expect(panel).toContainText(data.note!.slice(0, 40));
  await expect(panel.locator('.formula')).toHaveCount(exampleCount('limits', 'A3'));
  // Another chart on the page keeps its own selection.
  await expect(page.locator('section#derivatives .rm-detail')).toContainText('Select a box');
});

test('Tab then Enter, and Space, fill the detail panel in loop order', async ({ page, browserName }) => {
  // WebKit moves focus to buttons with Alt+Tab only, as Safari does by default.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.goto('/roadmap.html');
  const section = page.locator('section#integrals');
  const panel = section.locator('.rm-detail');
  await section.locator('.rm-node[data-node="Q4"]').focus();
  await page.keyboard.press(tab);
  await expect(section.locator('.rm-node[data-node="X"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel).toContainText('None of these works');
  await page.keyboard.press(tab);
  await expect(section.locator('.rm-node[data-node="Q5"]')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(panel).toContainText('Is the rest a table');
  await expect(section.locator('.rm-node[data-node="Q5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(section.locator('.rm-node[data-node="X"]')).toHaveAttribute('aria-pressed', 'false');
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
});

test('the page does not scroll sideways at 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/roadmap.html#integrals');
  await expect(page.locator('section#integrals .rm-lines path').first()).toBeAttached();
  await page.locator('section#integrals .rm-node[data-node="A6"]').click();
  await expect(page.locator('section#integrals .rm-detail .formula')).toHaveCount(exampleCount('integrals', 'A6'));
  const widths = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(widths.scroll).toBeLessThanOrEqual(widths.client);
  // Every node fits inside the screen.
  const boxes = await page.locator('.rm-node').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
  for (const right of boxes) expect(right).toBeLessThanOrEqual(390);
});

test('a decision describes its yes and no targets to keyboard users', async ({ page }) => {
  await page.goto('/roadmap.html');
  const q1 = page.locator('.rm[data-chart="integrals"] .rm-node[data-node="Q4"]');
  await expect(q1).toHaveAccessibleDescription(/^Yes: Is the rest a table function of □\?*\. No: None of these works/);
});

test('a formula wider than the detail panel shows its scroll cue', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/roadmap.html#limits');
  const chart = page.locator('.rm[data-chart="limits"]');
  await chart.locator('.rm-node[data-node="E"]').click();
  const wraps = chart.locator('.rm-detail .formula-wrap');
  await expect(wraps).toHaveCount(3);
  // The piecewise example is wider than the panel at this width; the two short ones are not.
  await expect(wraps.nth(2).locator('.formula-scroll')).toBeVisible();
  await expect(wraps.nth(0).locator('.formula-scroll')).toBeHidden();
  await expect(wraps.nth(2).locator('.formula')).toHaveAttribute('aria-label', /piecewise/);
});
