import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { chooseNext, freshProgress, recordOutcome, totalsOf, type Current } from "../../src/progress";
import { skillsOf } from "../../src/catalog";
import { encodeProgress, makePortableProgress } from "../../src/transfer";
import type { Config } from "../../src/types";
import { test, type Site } from "../helpers/site";

// Invented people.
const TEACHER = 1,
  ADA = 11,
  BEN = 12;
const class1 = { prefix: "ONE", name: "Class one", own: true },
  class2 = { prefix: "TWO", name: "Class two", own: false };

test.beforeEach(async ({ site }) => {
  await site.service.add({ id: TEACHER, group: "teacher", name: "Tess Test", username: "tess", classes: [class1, class2] });
  await site.service.add({ id: ADA, group: "student", name: "Ada Test", username: "ada1", classes: [class1, class2], reissue: true });
  await site.service.add({ id: BEN, group: "student", name: "Ben Test", username: "ben1", classes: [class2] });
});

async function openAs(page: Page, site: Site, account: number) {
  site.homeAccount = account;
  // What a visit does first: no session, so the home, then back here.
  await page.goto("/teacher");
}

test("somebody who is not signed in goes to the home", async ({ page, site }) => {
  await page.goto("/teacher");
  await expect(page).toHaveURL(new RegExp(`^${site.home}/go\\?to=teacher&c=`));
});

test("a student reads that the page is for teachers", async ({ page, site }) => {
  await openAs(page, site, ADA);
  await expect(page.getByRole("heading", { name: "This page is for teachers." })).toBeFocused();
  await expect(page.locator("#teacher-view")).toBeHidden();
  await expect(page.getByRole("link", { name: "Back to practice" })).toBeVisible();
});

test("shows the classes and the grid, with a student of two classes in both", async ({ page, site }) => {
  await openAs(page, site, TEACHER);
  await expect(page).toHaveURL(`${site.practice}/teacher`);
  const grid = page.locator("#teacher-grid");
  await expect(grid.locator(".teacher-class-label")).toHaveText(["Class one", "Class two"]);
  await expect(grid.getByRole("rowheader", { name: /Ada Test/ })).toHaveCount(2);
  await expect(page.locator("#teacher-count")).toHaveText("2 students");
  await expect(page.locator("#teacher-error")).toBeHidden();
  const slip = grid.getByRole("link", { name: "New code for Ada Test" }).first();
  await expect(slip).toHaveAttribute("href", `${site.home}/code/${ADA}`);
  await expect(grid.getByRole("link", { name: "New code for Ben Test" })).toHaveCount(0);
  expect((await slip.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  for (const select of await page.locator(".teacher-select").all())
    expect((await select.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.getByLabel("Class").selectOption("ONE");
  await expect(page.locator("#teacher-count")).toHaveText("1 student");
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("shows the skills of Limits, also for a student whose page is older", async ({ page, site }) => {
  const config = JSON.parse(readFileSync("public/practice-config.json", "utf8")) as Config;
  const p = freshProgress(config);
  for (let i = 0; i < 3; i++) {
    const current: Current = { ...chooseNext(p, config, "limits", Date.now() + i), draft: [""], hintsUsed: 0, recorded: false, closed: false };
    recordOutcome(p, current, config, { status: "correct", evidence: "numeric" }, Date.now() + i);
  }
  const put = (id: number, progress: string) =>
    site.service.progress.set(id, { revision: 1, progress, updatedAt: Date.now(), savedAt: Date.now(), totals: totalsOf(p) });
  put(ADA, encodeProgress(makePortableProgress(p)));
  // Saved by a page of 1.10.0, which has no Limits.
  put(BEN, readFileSync("tests/fixtures/dsp2-profile6-48.txt", "utf8").trim());
  await openAs(page, site, TEACHER);
  const grid = page.locator("#teacher-grid"), topic = page.getByLabel("Topic");
  const cells = (name: string) => grid.getByRole("row", { name: new RegExp(name) }).first().locator(".teacher-cell");
  await expect(topic.locator("option")).toHaveText(["Limits", "Derivatives", "Integrals"]);
  await expect(topic).toHaveValue("derivatives");
  const started = (name: string) => cells(name).filter({ hasText: /%/ });
  expect(await started("Ben Test").count()).toBeGreaterThan(5);
  await topic.selectOption("limits");
  await expect(grid.locator(".teacher-skill-heading")).toHaveText(skillsOf("limits").map(({ label }) => label));
  await expect(started("Ada Test")).toHaveCount(Object.keys(p.skills).length);
  await expect(started("Ben Test")).toHaveCount(0);
  await expect(grid.getByRole("row", { name: /Ben Test/ })).not.toContainText(/newer|damaged|read/i);
});

test("offers to try again without a connection, and signs out through the practice page", async ({ page, site }) => {
  await openAs(page, site, TEACHER);
  await expect(page.locator("#teacher-view")).toBeVisible();
  site.service.offline = true;
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByRole("alert")).toHaveText("No connection. Try again.");
  await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
  // What was loaded stays.
  await expect(page.locator("#teacher-count")).toHaveText("2 students");
  site.service.offline = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("#teacher-error")).toBeHidden();
  await expect(page.getByRole("button", { name: "Refresh" })).toBeFocused();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.locator("#account-dialog")).toContainText("Sign out?");
  await page.locator("#account-dialog").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(`${site.home}/out`);
  expect(site.service.sessions.size).toBe(0);
});

test("keeps the focus when the answer comes before the browser draws", async ({ page, site }) => {
  await openAs(page, site, TEACHER);
  await expect(page.locator("#teacher-view")).toBeVisible();
  site.service.offline = true;
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
  site.service.offline = false;
  // Both answers are here already, so the page is done before the hidden button loses the focus.
  await page.evaluate(async () => {
    const ask = window.fetch,
      answers = new Map<string, Response>();
    for (const path of ["/api/teacher", "/practice-config.json"]) {
      const response = await ask(path);
      const body = await response.text();
      const ready = new Response(body, { status: response.status, headers: response.headers });
      ready.json = async () => JSON.parse(body);
      answers.set(path, ready);
    }
    window.fetch = async (input) => answers.get(String(input))!;
    document.querySelector<HTMLButtonElement>("#teacher-retry")!.click();
  });
  await expect(page.locator("#teacher-error")).toBeHidden();
  await expect(page.getByRole("button", { name: "Refresh" })).toBeFocused();
});

test("goes to the home when the session has ended meanwhile", async ({ page, site }) => {
  await openAs(page, site, TEACHER);
  await expect(page.locator("#teacher-view")).toBeVisible();
  site.service.end(TEACHER);
  site.homeAccount = undefined;
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page).toHaveURL(new RegExp(`^${site.home}/go\\?to=teacher&c=`));
});

test("shows nothing of the class in a page that was left and comes back", async ({ page, site }) => {
  await openAs(page, site, TEACHER);
  await expect(page.locator("#teacher-view")).toBeVisible();
  const leave = () =>
    page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  const comeBack = () =>
    page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await leave();
  await expect(page.locator("#teacher-view")).toBeHidden();
  expect(await page.locator("main").textContent()).not.toMatch(/Ada Test|Ben Test|Class one/);
  await comeBack();
  await expect(page.locator("#teacher-count")).toHaveText("2 students");
  // Signed out meanwhile.
  await leave();
  site.service.end(TEACHER);
  site.homeAccount = undefined;
  await comeBack();
  await expect(page).toHaveURL(new RegExp(`^${site.home}/go\\?to=teacher&c=`));
});
