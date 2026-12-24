// A real browser gets this version while a page of a released version is still open; then the site goes back and forward again.
// node docs/reviews/2026-12-24-limits-strand/evidence/upgrade.mjs <dist of this version> <name=dist of a released version>...
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
const { chromium, firefox, webkit } = createRequire(process.cwd() + "/package.json")("@playwright/test");
const [dist, ...released] = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const stored = (page) => page.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open("derivative-studio", 1); r.onerror = () => no(r.error); r.onsuccess = () => { const s = r.result.transaction("state").objectStore("state"), out = {}, keys = s.getAllKeys(), all = s.getAll(); all.onsuccess = () => { keys.result.forEach((k, i) => (out[k] = all.result[i] ?? null)); r.result.close(); ok(out); }; }; }));
const hide = (page, value) => page.evaluate((v) => { Object.defineProperty(document, "hidden", { value: v, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, value);
const skip = async (page, n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => document.getElementById("next").click()); await sleep(600); } };
const OWN = "state-f4-s64", text = async (page, at) => (await page.locator(at).first().textContent({ timeout: 1500 }).catch(() => "-")).trim().slice(0, 120);
async function history(browser, name, version, old) {
  const context = await browser.newContext(), say = (...x) => console.log(`${name} | ${version} |`, ...x); let site = old;
  await context.route("**/*", (route) => { const path = new URL(route.request().url()).pathname, file = join(site, path === "/" ? "index.html" : path);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? "application/octet-stream" }) : route.fulfill({ status: 404, body: "" }); });
  const open = async () => { const page = await context.newPage(); await page.goto("http://localhost:5196/"); return page; };
  const first = await open(); await first.locator('.strand[data-strand="derivatives"] button, #start').first().click(); await first.locator("math-field").first().waitFor(); await skip(first, 4); await hide(first, true); await sleep(400);
  const was = await stored(first), sequence = (was.latest ?? was.current).progress.sequence;
  site = dist; const page = await open(); await page.locator("math-field").first().waitFor(); await sleep(400);
  const now = await stored(page); say("saved", sequence, "| this version shows", now[OWN].progress.sequence, "with", now[OWN].progress.skillCount, "skills | same question:", JSON.stringify(now[OWN].session?.current?.question?.id) === JSON.stringify((was.latest ?? was.current).session?.current?.question?.id), "| records:", Object.keys(now).join(" "));
  await page.evaluate(() => document.getElementById("close-modal")?.click()); await sleep(300); await skip(page, 3); await hide(page, true);
  await hide(first, false); await skip(first, 2); await hide(first, true); await sleep(400);
  say("3 more here, 2 on the open old page: saved", (await stored(page))[OWN].progress.sequence, "| the old page says:", await text(first, "#notice")); await first.close();
  await hide(page, false); await skip(page, 1); await hide(page, true); await sleep(300); await page.close();
  const again = await open(); await sleep(900); const s = await stored(again); say("after a reload:", s[OWN].progress.sequence, "| backup:", s["backup-f4-s64"]?.progress.sequence ?? "none"); await again.close();
  site = old; const back = await open(); await sleep(900); say("the site goes back:", await text(back, "h1"), "/", await text(back, ".boot-error p")); await back.close();
  site = dist; const last = await open(); await sleep(900); say("and forward again:", (await stored(last))[OWN].progress.sequence); await context.close();
}
await Promise.all([chromium, firefox, webkit].map(async (type) => { const browser = await type.launch(); for (const r of released) { const [version, old] = r.split("="); await history(browser, type.name(), version, old).catch((e) => console.log(type.name(), version, "FAILED", e.message.slice(0, 400))); } await browser.close(); }));
