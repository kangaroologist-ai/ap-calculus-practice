// Start before the release: opens the live site (1.6.0) with progress, waits until the new version is live, then checks the old tab
// and a new one, without a sign-in. node docs/reviews/2026-12-24-two-tabs/evidence/live-upgrade.mjs <new bundle name>
import { createRequire } from "node:module";
const { chromium, webkit, devices } = createRequire(process.cwd() + "/package.json")("@playwright/test");
const url = "https://ap-calculus-practice.pages.dev/", bundle = process.argv[2], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stored = (page) => page.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open("derivative-studio", 1); r.onerror = () => no(r.error); r.onsuccess = () => { const s = r.result.transaction("state").objectStore("state"), out = {}; const keys = s.getAllKeys(), all = s.getAll(); all.onsuccess = () => { keys.result.forEach((k, i) => (out[k] = all.result[i])); r.result.close(); ok(out); }; }; }));
const hide = (page, value) => page.evaluate((v) => { Object.defineProperty(document, "hidden", { value: v, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, value);
const skip = async (page, n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => document.getElementById("next").click()); await sleep(700); } };
const version = (page) => page.locator("#whats-new").textContent();
const runs = [];
for (const [name, type, options] of [["chromium", chromium, {}], ["webkit (iPhone 14)", webkit, devices["iPhone 14"]]]) {
  const browser = await type.launch(), context = await browser.newContext(options), old = await context.newPage();
  await old.goto(url); await old.locator('.strand[data-strand="derivatives"] button').click(); await old.locator("math-field").first().waitFor(); await skip(old, 4); await hide(old, true); await sleep(400);
  console.log(name, "| before:", await version(old), "| sequence", (await stored(old)).latest.progress.sequence); runs.push({ name, browser, context, old });
}
console.log("READY"); const limit = Date.now() + 25 * 60_000;
while (!(await (await fetch(url, { cache: "no-store" })).text()).includes(bundle)) { if (Date.now() > limit) { console.log("the new version did not come"); process.exit(1); } await sleep(4000); }
await sleep(5000);
for (const { name, browser, context, old } of runs) {
  const before = await stored(old), page = await context.newPage(); await page.goto(url); await page.locator("math-field").first().waitFor(); await sleep(500);
  const after = await stored(page), same = JSON.stringify(after.latest) === JSON.stringify(before.latest);
  console.log(name, "| new tab:", await version(page), "| same progress and question:", same, "| notes:", (await page.locator("#dialog h3").first().textContent().catch(() => "none")), "| pre-migration:", after["pre-migration"]);
  await page.evaluate(() => document.getElementById("close-modal")?.click()); await sleep(400); await skip(page, 3); const seven = (await stored(page)).latest.progress.sequence;
  await hide(page, true); await hide(old, false); await skip(old, 1); await hide(old, true); await sleep(500);
  const now = (await stored(page)).latest.progress.sequence;
  console.log(name, "| new tab saved", seven, "| after a skip in the old 1.6.0 tab:", now, "| the old tab says:", (await old.locator("#notice").textContent()).trim());
  const second = await context.newPage(); await second.goto(url); await second.locator("math-field").first().waitFor(); await hide(second, true); await hide(page, false); await skip(page, 2); await hide(second, false); await hide(second, true); await sleep(500);
  console.log(name, "| two tabs of the new version: 9 expected,", (await stored(page)).latest.progress.sequence); await browser.close();
}
console.log("END");
