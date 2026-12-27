// The built 1.10.0 becomes this version while pages of it are open, with and without an account. All people are invented.
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { keyTex } from "../../../../src/limit-templates";
import type { AppState } from "../../../../src/progress";
import { decodeProgress } from "../../../../src/transfer";
import { test, type Site } from "../../../../tests/helpers/site";

const { OLD_DIST, NEW_DIST } = process.env as Record<string, string>;
const ADA = 11, BEN = 12, NEW = "state-f4-s64", OLD = "latest";

test.beforeEach(async ({ site, context }) => {
  site.dist = OLD_DIST;
  const classes = [{ prefix: "TEST", name: "Test class", own: true }];
  await site.service.add({ id: ADA, group: "student", name: "Ada Test", username: "ada1", classes });
  await site.service.add({ id: BEN, group: "student", name: "Ben Test", username: "ben1", classes });
  // Neither the news of a version nor the old page's.
  await context.addInitScript(() => localStorage.setItem("apcalc.whatsNewSeen", "1.11.0"));
});

const records = (page: Page) =>
  page.evaluate(() => new Promise<Record<string, unknown>>((resolve, reject) => {
    const request = indexedDB.open("derivative-studio", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const store = request.result.transaction("state").objectStore("state"), keys = store.getAllKeys(), all = store.getAll();
      all.onsuccess = () => {
        request.result.close();
        resolve(Object.fromEntries(keys.result.map((key, i) => [String(key), all.result[i]])));
      };
    };
  }));
const state = async (page: Page, key: string) => (await records(page))[key] as AppState | undefined;
const sequence = async (page: Page, key: string) => (await state(page, key))?.progress?.sequence ?? 0;
const online = (site: Site, id = ADA) => {
  const saved = site.service.progress.get(id)?.progress;
  return saved ? decodeProgress(saved) : undefined;
};
const start = (page: Page) => page.locator('.strand[data-strand="derivatives"] button, #start').first();
const signInButton = (page: Page) => page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true });
const front = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("focus")));

async function open(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto("/");
  return page;
}
async function signIn(page: Page, site: Site) {
  site.homeAccount = ADA;
  await signInButton(page).click();
  await expect(page.locator("#account-status")).toHaveText("Saved online");
}
/** Both sides move: what is online is what this page has. */
const saved = (page: Page, key: string, site: Site) =>
  expect.poll(async () => (online(site)?.sequence ?? -1) - (await sequence(page, key)), { timeout: 15_000 }).toBe(0);
/** One more answer on an open page of 1.10.0, whose records are gone; it says so and saves nothing. */
async function goOn(old: Page) {
  if (!(await old.locator("#submit").isVisible())) await old.locator("#next").click();
  await old.locator("#submit").waitFor();
  await old.locator("math-field").first().evaluate((element) => {
    const field = element as HTMLElement & { value: string };
    field.value = "987654";
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "987654" }));
  });
  await old.locator("#submit").click();
  await expect(old.locator("#feedback")).toContainText("Not quite");
  await expect(old.locator("body")).toContainText(/Temporary session: export progress before leaving\.|You signed out in another tab\. Reload this page\./);
}
/** Answers this many questions; the last one stays in front, answered. */
async function practise(page: Page, key: string, times: number) {
  for (let i = 0; i < times; i++) {
    const forward = start(page).or(page.locator("#next"));
    await forward.or(page.locator("#submit")).first().waitFor();
    if (!(await page.locator("#submit").isVisible())) await forward.first().click();
    let value = "";
    await expect.poll(async () => {
      const current = (await state(page, key))?.session?.current;
      return (value = current && !current.verdict ? keyTex(current.question.answers[0]!) : "");
    }).not.toBe("");
    await page.locator("math-field").first().evaluate((element, next) => {
      const field = element as HTMLElement & { value: string };
      field.focus();
      field.value = next;
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: next }));
    }, value);
    await page.locator("#submit").click();
    await expect(page.locator("#feedback")).toContainText("Correct");
  }
}
const say = (page: Page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 500));

test("no account: everything comes along; an open old page takes nothing away; back and forward", async ({ context, site }) => {
  const old = await open(context);
  await practise(old, OLD, 4);
  await old.locator("#next").click();
  await expect.poll(async () => (await state(old, OLD))!.session!.current!.verdict).toBeUndefined();
  const before = (await state(old, OLD))!;
  site.dist = NEW_DIST;
  const page = await open(context);
  await expect(page.locator("#submit")).toBeVisible();
  const now = (await state(page, NEW))!;
  expect(now.progress).toEqual({ ...before.progress, skillCount: 64, unlocked: { ...before.progress.unlocked, limits: 1 } });
  expect(now.session).toEqual(before.session);
  await expect(page.locator("#segments .full")).toHaveCount(4);
  // The fifth answer here is the check-in.
  await practise(page, NEW, 1);
  await expect(page.locator("#check-in")).toBeVisible();
  const here = await sequence(page, NEW);
  // The old page goes on.
  await goOn(old);
  console.log("old page:", await say(old));
  await old.close();
  await front(page);
  expect(await sequence(page, NEW)).toBe(here);
  await page.reload();
  await expect.poll(() => sequence(page, NEW)).toBe(here);
  expect((await state(page, NEW))!.progress.checkIns!.total).toBe(1);
  console.log("records:", Object.keys(await records(page)).join(" "));
  // The site goes back to 1.10.0, and forward again.
  site.dist = OLD_DIST;
  const back = await open(context);
  await expect(back.locator("body")).toContainText(/./);
  await back.waitForTimeout(1000);
  console.log("back:", await say(back));
  await back.close();
  site.dist = NEW_DIST;
  await page.reload();
  await expect.poll(() => sequence(page, NEW)).toBe(here);
});

test("an account: signed in without a question, saved online with 64 skills; the old page overwrites nothing", async ({ context, site }) => {
  const old = await open(context);
  await signIn(old, site);
  await practise(old, OLD, 3);
  await saved(old, OLD, site);
  const before = (await state(old, OLD))!;
  site.dist = NEW_DIST;
  const page = await open(context);
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  expect((await state(page, NEW))!.progress).toMatchObject({ sequence: before.progress.sequence, week: before.progress.week, skillCount: 64 });
  await practise(page, NEW, 1);
  await saved(page, NEW, site);
  const here = await sequence(page, NEW);
  await goOn(old);
  await front(old);
  await old.waitForTimeout(12_000);
  console.log("old page of an account:", await say(old));
  expect(online(site)!.sequence).toBe(here);
  // Reloaded, it is this version.
  await old.reload();
  await expect(old.locator("#account")).toBeVisible();
  await old.waitForTimeout(1000);
  console.log("old page, reloaded:", await say(old));
  expect(await sequence(old, NEW)).toBe(here);
  expect(online(site)!.sequence).toBe(here);
});

test("an account: the old page goes on without saving, and nothing here changes", async ({ context, site }) => {
  const old = await open(context);
  await signIn(old, site);
  await practise(old, OLD, 2);
  site.dist = NEW_DIST;
  const page = await open(context);
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  const there = await sequence(page, NEW);
  await goOn(old);
  await old.waitForTimeout(12_000);
  await old.close();
  await page.reload();
  await expect.poll(() => sequence(page, NEW)).toBe(there);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("a sign-out on the old page after the update waits for its reload, and then nothing of the account shows here", async ({ context, site }) => {
  const old = await open(context);
  await signIn(old, site);
  await practise(old, OLD, 2);
  site.dist = NEW_DIST;
  const page = await open(context);
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  await old.locator("#account").click();
  await old.locator("#signout").click();
  await expect(old.locator("#modal-error")).toContainText("You are still signed in.");
  await expect(page.locator("#account")).toBeVisible();
  await old.reload();
  await old.locator("#account").click();
  await old.locator("#signout").click();
  await expect(signInButton(old)).toBeVisible();
  await front(page);
  await page.waitForTimeout(1500);
  console.log("this page after the old page's sign-out:", await say(page));
  await page.reload();
  await expect(signInButton(page)).toBeVisible();
  expect(await sequence(page, NEW)).toBe(0);
  await signIn(page, site);
  await expect.poll(() => sequence(page, NEW)).toBe(online(site)!.sequence);
  expect(online(site)!.sequence).toBeGreaterThan(1);
});

test("practice that 1.10.0 set aside when the session ended comes back at the sign-in here", async ({ context, site }) => {
  const old = await open(context);
  await signIn(old, site);
  await practise(old, OLD, 1);
  site.service.offline = true;
  await practise(old, OLD, 2);
  const practised = await sequence(old, OLD);
  site.service.offline = false;
  site.service.end(ADA);
  await front(old);
  await expect(old.locator("#account-dialog")).toContainText("Your newest practice is kept on this device.");
  await old.close();
  site.dist = NEW_DIST;
  const page = await open(context);
  await expect(signInButton(page).or(page.locator("#account-dialog")).first()).toBeVisible();
  const other = page.locator("#account-dialog").getByRole("button", { name: "Practice without an account" });
  if (await other.isVisible()) await other.click();
  await signIn(page, site);
  await expect.poll(() => sequence(page, NEW)).toBe(practised);
  await expect.poll(() => online(site)?.sequence, { timeout: 15_000 }).toBe(practised);
});

test("another device with an old page open says that it needs the update, and saves nothing over the newer one", async ({ browser, site }) => {
  const make = () => browser.newContext({ ignoreHTTPSErrors: true, baseURL: site.practice });
  const phone = await make(), laptop = await make();
  for (const c of [phone, laptop]) await c.addInitScript(() => localStorage.setItem("apcalc.whatsNewSeen", "1.11.0"));
  const old = await open(phone);
  await signIn(old, site);
  await practise(old, OLD, 1);
  await saved(old, OLD, site);
  site.dist = NEW_DIST;
  const page = await open(laptop);
  await signIn(page, site);
  await practise(page, NEW, 2);
  await saved(page, NEW, site);
  const newer = await sequence(page, NEW);
  await front(old);
  await old.waitForTimeout(1500);
  console.log("old page on the phone:", await say(old));
  await practise(old, OLD, 1);
  await old.waitForTimeout(12_000);
  expect(online(site)!.sequence).toBe(newer);
  await old.reload();
  await old.waitForTimeout(1500);
  console.log("the phone, reloaded:", await say(old));
  expect(online(site)!.sequence).toBe(newer);
  await phone.close();
  await laptop.close();
});
