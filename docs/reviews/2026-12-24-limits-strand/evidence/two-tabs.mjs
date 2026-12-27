// Two tabs of the same build in one browser: does the tab that saves later replace the progress of the other one?
// Run from the repository root: npx vite --host 127.0.0.1 --port 5197 --strictPort, then
// node docs/reviews/2026-12-24-limits-strand/evidence/two-tabs.mjs http://127.0.0.1:5197
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/package.json")("@playwright/test");
const url = process.argv[2];
const stored = (page) => page.evaluate(() => new Promise((ok, no) => {
  const r = indexedDB.open("derivative-studio", 1);
  r.onerror = () => no(r.error);
  r.onsuccess = () => {
    const q = r.result.transaction("state").objectStore("state").get("latest");
    q.onsuccess = () => { r.result.close(); ok({ sequence: q.result?.progress.sequence, skills: Object.keys(q.result?.progress.skills ?? {}).length }); };
  };
}));
const browser = await chromium.launch();
const context = await browser.newContext(); context.setDefaultTimeout(5000);
const a = await context.newPage();
await a.goto(url);
await a.getByRole("button", { name: /start practicing/i }).first().click();
await a.waitForTimeout(600);
const b = await context.newPage();
await b.goto(url);
await b.waitForTimeout(600);
console.log("both open        ", await stored(a));
const skip = (page) => page.getByRole("button", { name: /^skip/i }).first().click();
for (let i = 0; i < 5; i++) { await skip(a); await a.waitForTimeout(400); }
console.log("tab A: 5 skips   ", await stored(a));
// Tab B was opened before that. It only goes to the background, as when the student changes the tab.
await b.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
await b.waitForTimeout(400);
console.log("tab B hides      ", await stored(a));
await browser.close();
