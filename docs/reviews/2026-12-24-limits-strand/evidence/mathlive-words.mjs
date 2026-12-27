// What the answer box stores for the words of a limit, typed on a physical keyboard and put in by a key.
// Run from the repository root with a dev server: node .../mathlive-words.mjs http://127.0.0.1:5199 chromium|webkit
import { createRequire } from "node:module";
const pw = createRequire(process.cwd() + "/package.json")("@playwright/test");
const [url, name] = process.argv.slice(2);
const browser = await pw[name].launch();
const page = await browser.newPage(); page.setDefaultTimeout(8000);
await page.goto(url);
await page.getByRole("button", { name: /practicing/i }).first().click();
const field = page.locator("math-field"); await field.waitFor();
const value = () => field.evaluate((f) => f.value);
const clear = () => field.evaluate((f) => { f.value = ""; f.focus(); });
// The first key after the page opens can be lost here, because the field has no focus yet: "x" takes that place.
for (const text of ["x", "DNE", "dne", "does not exist", "infinity", "-infinity", "oo", "-oo", "(-oo)", "+oo", "no limit", "undefined", "none", "1/3", "d.n.e."]) {
  await clear(); await page.keyboard.type(text, { delay: 25 }); await page.waitForTimeout(80);
  console.log(name, JSON.stringify(text).padEnd(18), await value());
}
for (const [label, latex, options] of [["∞ key", "\\infty", { selectionMode: "after" }], ["DNE key", "\\text{DNE}", { insertionMode: "replaceAll", selectionMode: "after" }]]) {
  await clear(); await page.keyboard.type("3-", { delay: 25 });
  await field.evaluate((f, [l, o]) => f.executeCommand(["insert", l, { focus: true, mode: "math", format: "latex", ...o }]), [latex, options]);
  const stored = await value(); await page.keyboard.press("Backspace"); const once = await value(); await page.keyboard.press("Backspace");
  console.log(name, `${label} after "3-"`.padEnd(18), stored, "| one delete:", once || "(empty)", "| two:", await value() || "(empty)");
}
await browser.close();
