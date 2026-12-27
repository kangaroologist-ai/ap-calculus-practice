// The check-in, the leaderboard and "Keep practicing", as a student sees them. All people are invented.
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { skillsOf } from "../../src/catalog";
import { keyTex } from "../../src/limit-templates";
import { checkInsOf, freshProgress, localPracticeDay, stateFor, totalsOf, type AppState, type Progress } from "../../src/progress";
import { dayNumber, dayOf } from "../../src/streak";
import { encodeProgress, makePortableProgress } from "../../src/transfer";
import type { Config, Strand } from "../../src/types";
import { WHATS_NEW } from "../../src/whats-new";
import { test, type Site } from "../helpers/site";

const config = JSON.parse(readFileSync("public/practice-config.json", "utf8")) as Config;
const ADA = 11, EULER = 12, TAYLOR = 13, GAUSS = 14;
const ONE = { prefix: "ONE", name: "Class one", own: true }, TWO = { prefix: "TWO", name: "Class two", own: true };

/** Practice of the days before today, and of today. */
function practiced(before: number[], today: number): Progress {
  const p = freshProgress(config),
    now = dayNumber(localPracticeDay());
  p.practiceDays = Object.fromEntries([...before, today].map((n, i) => [dayOf(now - before.length + i), n]).filter(([, n]) => n));
  delete p.checkIns;
  checkInsOf(p);
  p.updatedAt = Date.now() - 1000;
  p.week = today ? { day: totalsOf(p).week, solved: today, at: p.updatedAt, unlearned: {} } : undefined;
  return p;
}
function put(site: Site, id: number, p: Progress, solved?: number) {
  const totals = totalsOf(p);
  if (solved !== undefined) totals.solved = solved;
  site.service.progress.set(id, { revision: 1, progress: encodeProgress(makePortableProgress(p)), updatedAt: p.updatedAt, savedAt: Date.now(), totals });
}
test.beforeEach(async ({ site, page }) => {
  await page.addInitScript((v) => localStorage.setItem("apcalc.whatsNewSeen", v), WHATS_NEW[0].version);
  for (const [id, name] of [[ADA, "Ada"], [EULER, "Euler"], [TAYLOR, "Taylor"], [GAUSS, "Gauss"], [15, "Newton"], [16, "Fermat"]] as const)
    await site.service.add({ id, group: "student", name: `${name} Test`, username: name.toLowerCase(), classes: [ONE] });
});
async function open(page: Page, site: Site, account = ADA, topic = "Derivatives") {
  site.homeAccount = account;
  await page.goto("/");
  await page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  await start(page, topic).click();
  await expect(page.locator("#submit")).toBeVisible();
  // MathLive takes the focus a moment later.
  if ((page.viewportSize()?.width ?? 1280) > 700) await expect(page.locator("math-field").first()).toBeFocused();
}
const start = (page: Page, topic: string) =>
  page.getByRole("button", { name: new RegExp(`${topic}: (start|continue) practicing`) });
const stored = (page: Page) =>
  page.evaluate(() => new Promise<AppState>((resolve) => {
    const request = indexedDB.open("derivative-studio", 1);
    request.onsuccess = () => {
      const get = request.result.transaction("state").objectStore("state").get("current");
      get.onsuccess = () => {
        request.result.close();
        resolve(get.result as AppState);
      };
    };
  }));
async function answer(page: Page, value?: string) {
  let right = "";
  await expect.poll(async () => {
    const current = (await stored(page)).session?.current;
    return (right = current && current.verdict?.status !== "correct" ? keyTex(current.question.answers[0]!) : "");
  }).not.toBe("");
  await page.locator("math-field").first().evaluate((element, next) => {
    const field = element as HTMLElement & { value: string };
    field.focus();
    field.value = next;
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
  }, value ?? right);
  await page.locator("#submit").click();
}
const segments = (page: Page) => page.locator("#segments .full");
const keepGoing = (page: Page) => page.getByRole("button", { name: "Keep going" });
const place = (page: Page) => page.locator("#trophy .rank");

test("the fifth right answer of the day is the check-in, once", async ({ page, site }) => {
  put(site, ADA, practiced([5, 6], 3));
  await open(page, site);
  await expect(segments(page)).toHaveCount(3);
  await expect(page.locator("#segments")).toHaveAttribute("aria-label", "3 of 5 questions today");
  await expect(page.locator("#days")).toHaveText("Day 2");
  // A wrong answer does not count, and its correction does.
  await answer(page, "x^{99}");
  await expect(page.locator("#feedback")).toContainText("Not quite");
  await expect(segments(page)).toHaveCount(3);
  await answer(page);
  await expect(segments(page)).toHaveCount(4);
  await expect(page.locator("#check-in")).toHaveCount(0);
  await expect(page.locator("#submit")).toBeVisible();
  await answer(page);
  const screen = page.locator("#check-in");
  await expect(screen).toBeVisible();
  await expect(screen.locator(".count .new")).toHaveText("3");
  await expect(screen.locator(".since")).toHaveText(/^16 questions since /);
  await expect(keepGoing(page)).toBeFocused();
  // The question under it cannot be reached.
  await expect(page.locator("#submit")).toBeHidden();
  // A tap that is too quick closes nothing.
  await page.keyboard.press("Enter");
  await expect(screen).toBeVisible();
  await page.waitForTimeout(1200);
  await keepGoing(page).click();
  await expect(screen).toHaveCount(0);
  await expect(page.locator("math-field").first()).toBeFocused();
  await expect(page.locator("#days")).toHaveText("Day 3");
  await expect(page.locator("#segments")).toHaveClass(/plain/);
  // Not a second time today; the button brings it back.
  await answer(page);
  await expect(page.locator("#submit")).toBeVisible();
  await expect(screen).toHaveCount(0);
  await page.locator("#days").click();
  await expect(screen).toBeVisible();
  await expect(screen).not.toHaveClass(/party/);
  await keepGoing(page).click();
  await expect(screen).toHaveCount(0);
  // What is online says the same.
  await expect.poll(() => site.service.progress.get(ADA)?.totals, { timeout: 12_000 }).toMatchObject({ today: 6, run: 3, solved: 6 });
});

test("without an account there is a check-in, but no leaderboard and no reminder", async ({ page, site }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Derivatives: start practicing/ }).click();
  await expect(page.locator("#trophy")).toBeHidden();
  await expect(page.locator("#days")).toBeHidden();
  for (let i = 1; i <= 5; i++) {
    await answer(page);
    if (i < 5) await expect(segments(page)).toHaveCount(i);
    if (i < 5) await expect(page.locator("#submit")).toBeVisible();
  }
  await expect(page.locator("#check-in .count strong")).toHaveText("1");
  await expect(page.locator("#check-in .since")).toHaveText("5 questions today");
  await expect(page.locator("#check-in #reminder")).toHaveCount(0);
  expect(site.service.log.filter((entry) => entry.includes("/api/board"))).toEqual([]);
});

test("Limits counts for the sounds, the check-in and the leaderboard, together with Derivatives", async ({ page, site }) => {
  await page.addInitScript(() => {
    // Every play as the number of its sound, in the order in which the sounds came.
    const played: number[] = [],
      known: (AudioBuffer | null)[] = [],
      start = AudioBufferSourceNode.prototype.start;
    Object.assign(window, { played });
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!known.includes(this.buffer)) known.push(this.buffer);
      played.push(known.indexOf(this.buffer) + 1);
      return start.apply(this, args);
    };
  });
  const played = () => page.evaluate(() => (window as unknown as { played: number[] }).played);
  put(site, ADA, practiced([5], 2));
  put(site, EULER, practiced([], 0), 4);
  const loaded = Promise.all([1, 2, 3, 4, 5].map((n) => page.waitForResponse(new RegExp(`rise-${n}`))));
  await open(page, site, ADA, "Limits");
  await loaded;
  const next = async (n: number) => {
    await expect(segments(page)).toHaveCount(n);
    await expect(page.locator("#submit")).toBeVisible();
  };
  await answer(page);
  await next(3);
  await expect.poll(played).toEqual([1]);
  // A wrong limit: no sound, nothing counts; its correction counts.
  await answer(page, "987654");
  await expect(page.locator("#feedback")).toContainText("Not quite");
  await expect(segments(page)).toHaveCount(3);
  expect(await played()).toEqual([1]);
  await answer(page);
  await next(4);
  await expect.poll(async () => (await played()).length).toBe(2);
  // The fifth of the day is a derivative.
  await page.getByRole("link", { name: "AP Calculus Practice: all topics" }).click();
  await start(page, "Derivatives").click();
  await expect(page.locator("#submit")).toBeVisible();
  await answer(page);
  await expect(page.locator("#check-in .count .new")).toHaveText("2");
  await page.waitForTimeout(1200);
  await keepGoing(page).click();
  await page.locator("#trophy").click();
  await expect(page.locator("#board .names span")).toHaveText(["You", "Euler"]);
  await expect(page.locator("#board .own .tip")).toHaveText("5");
  await expect.poll(() => site.service.progress.get(ADA)?.totals, { timeout: 12_000 }).toMatchObject({ today: 5, run: 2, solved: 5 });
});

test("the leaderboard: the way to the last place, the place, and hiding the name", async ({ page, site }) => {
  put(site, ADA, practiced([], 2));
  for (const [id, solved] of [[EULER, 9], [TAYLOR, 6], [GAUSS, 3]] as const) put(site, id, practiced([], 0), solved);
  await open(page, site);
  await expect(place(page)).toHaveCount(0);
  await page.locator("#trophy").click();
  const board = page.locator("#board");
  await expect(board.locator(".togo")).toHaveText("2 more to pass Gauss");
  await expect(board.locator(".you-label")).toHaveText("You 2");
  await expect(board.locator(".names span")).toHaveText(["Euler", "Taylor", "Gauss"]);
  await page.getByLabel("All classes").check();
  await expect(board.locator(".names span")).toHaveText(["Euler", "Taylor", "Gauss"]);
  await expect(board.locator(".podium")).toHaveAttribute("aria-label", "1. Euler 9, 2. Taylor 6, 3. Gauss 3. You 2");
  await keepGoing(page).click();
  await expect(page.locator("math-field").first()).toBeFocused();
  // Two more: third place, and the last answer counts although its save was still to come.
  await answer(page);
  await expect(segments(page)).toHaveCount(3);
  await expect(page.locator("#submit")).toBeVisible();
  await answer(page);
  await expect(segments(page)).toHaveCount(4);
  await page.locator("#trophy").click();
  await expect(board.locator(".names .own")).toHaveText("You");
  await expect(board.locator(".own .tip")).toHaveText("4");
  await expect(board.locator(".you-label")).toHaveCount(0);
  // The question was right already: the next one stands under the board.
  await keepGoing(page).click();
  await expect(page.locator("#submit")).toBeVisible();
  await expect(place(page)).toHaveText("3");
  await expect(page.locator("#trophy")).toHaveAccessibleName("Leaderboard. You are 3rd in your class");
  // Off the board.
  await page.locator("#account").click();
  const shown = page.getByRole("switch", { name: "Show my name on the leaderboard" });
  await expect(shown).toHaveAttribute("aria-checked", "true");
  await shown.click();
  await expect(shown).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => site.service.offBoard.has(ADA)).toBe(true);
  await page.locator("#close-modal").click();
  await expect(place(page)).toHaveCount(0);
  await page.locator("#trophy").click();
  await expect(board.locator(".togo")).toHaveText("Your name is hidden");
  await expect(board.locator(".names span")).toHaveText(["Euler", "Taylor", "Gauss"]);
  await keepGoing(page).click();
  // And on it again; the choice is the account's, so it holds after a reload.
  await page.reload();
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  await page.locator("#account").click();
  await expect(shown).toHaveAttribute("aria-checked", "false");
  await shown.click();
  await expect.poll(() => site.service.offBoard.has(ADA)).toBe(false);
  await page.locator("#close-modal").click();
  await expect(place(page)).toHaveText("3");
});

test("a failed change of the switch goes back and says so", async ({ page, site }) => {
  await open(page, site);
  await page.locator("#account").click();
  const shown = page.getByRole("switch", { name: "Show my name on the leaderboard" });
  site.service.failing = "PUT /api/board";
  await shown.click();
  await expect(page.locator("#show-name-error")).toHaveText("This could not be changed right now. Try again.");
  await expect(shown).toHaveAttribute("aria-checked", "true");
});

test("the leaderboard without a connection offers to try again; an empty one says how it starts", async ({ page, site }) => {
  await open(page, site);
  site.service.offline = true;
  await page.locator("#trophy").click();
  await expect(page.locator("#board-body")).toHaveText("No connection.Try again");
  site.service.offline = false;
  await page.locator("#board-again").click();
  await expect(page.locator("#board-chart")).toHaveText("1 question puts you on the board");
  await expect(keepGoing(page)).toBeFocused();
});

test("a session that has ended closes the leaderboard", async ({ page, site }) => {
  put(site, ADA, practiced([], 2));
  await open(page, site);
  site.service.end(ADA);
  await page.locator("#trophy").click();
  await expect(page.locator("#board")).toHaveCount(0);
  await expect(page.locator("#account")).toHaveCount(0);
});

test("several classes have their names in the choice, and more than three boards a list", async ({ page, site }) => {
  const classes = [ONE, TWO];
  await site.service.add({ id: 21, group: "teacher", name: "Tess Test", username: "tess", classes });
  await site.service.add({ id: 22, group: "owner", name: "Kai Test", username: "kai", classes: [...classes, { prefix: "TRE", name: "Class three", own: false }] });
  put(site, EULER, practiced([], 0), 9);
  await open(page, site, 21);
  await page.locator("#trophy").click();
  await expect(page.locator("#board .seg label")).toHaveText(["Class one", "Class two"]);
  await expect(page.locator("#board .names")).toHaveText("Euler");
  await expect(page.locator("#board .you-label")).toHaveCount(0);
  await page.getByLabel("Class two").check();
  await expect(page.locator("#board-chart")).toHaveText("This board starts with 2 students.");
  await keepGoing(page).click();
  await page.locator("#account").click();
  await expect(page.getByRole("switch", { name: "Show my name on the leaderboard" })).toHaveCount(0);
  await page.locator("#signout").click();
  await expect(page.locator("#account")).toHaveCount(0);
  await open(page, site, 22);
  await page.locator("#trophy").click();
  await expect(page.locator("#board-choice option")).toHaveText(["Class one", "Class two", "Class three", "All classes"]);
});

for (const [topic, strand] of [["Derivatives", "derivatives"], ["Limits", "limits"]] as [string, Strand][])
test(`${topic}: when nothing is new or due, Keep practicing goes on with learned skills`, async ({ page, site }) => {
  const p = practiced([], 0),
    later = Date.now() + 20 * 86_400_000;
  p.unlocked[strand] = Math.max(...skillsOf(strand).map(({ level }) => level));
  p.pendingDiagnostics = [];
  p.sequence = 1;
  for (const { id } of skillsOf(strand)) {
    const state = stateFor(p, id, Date.now() - 86_400_000);
    state.basic = { streak: 2, passed: true, repair: false };
    state.mix = { streak: 2, passed: true, repair: false };
    state.lastSeen = 1;
    state.card = { ...state.card, due: later, last_review: Date.now() - 86_400_000 };
    state.mastery = 0.99;
  }
  put(site, ADA, p);
  site.homeAccount = ADA;
  await page.goto("/");
  await page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  await start(page, topic).click();
  await expect(page.locator(".card-top")).toContainText("ALL CAUGHT UP");
  await page.getByRole("button", { name: "Keep practicing" }).click();
  const skill = async () => (await stored(page)).session?.current?.question.primarySkill;
  await expect(page.locator("#submit")).toBeVisible();
  const first = await skill();
  await answer(page);
  await expect(segments(page)).toHaveCount(1);
  await expect(page.locator("#submit")).toBeVisible();
  await expect.poll(skill).not.toBe(first);
});
test("with less motion nothing moves", async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  put(site, ADA, practiced([5, 6], 4));
  put(site, EULER, practiced([], 0), 9);
  await open(page, site);
  await answer(page);
  await expect(page.locator("#check-in")).toBeVisible();
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest(".cover, .card-top, .segments")).length);
  expect(await moving()).toBe(0);
  await expect(page.locator("#check-in .sparks")).toBeHidden();
  await page.waitForTimeout(450);
  await keepGoing(page).click();
  await page.locator("#trophy").click();
  await expect(page.locator("#board .bar")).toHaveCount(2);
  expect(await moving()).toBe(0);
});

for (const [streak, run] of [[128, 5], [128, 128], [28, 28]])
  test(`${streak} in a row and Day ${run} stay in one line on every phone`, async ({ page, site }) => {
    const p = practiced([40, 9, 5, 0, 5, 5], 4);
    p.streak = streak;
    p.checkIns = { ...checkInsOf(p), run, longest: run, total: run };
    put(site, ADA, p);
    await open(page, site);
    await expect(page.locator("#days")).toHaveText(`Day ${run}`);
    for (const width of [430, 414, 393, 390, 375, 360, 320]) {
      await page.setViewportSize({ width, height: 844 });
      const [left, right] = await page.locator("#streak, .status-tools").evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map((r) => r.top + r.height / 2));
      expect(Math.abs(left! - right!), `at ${width} px`).toBeLessThanOrEqual(6);
    }
  });

test("the row of the reminder is in the check-in, too", async ({ page, site, browserName }) => {
  test.skip(browserName !== "chromium", "WebKit has no push here.");
  put(site, ADA, practiced([5, 6], 5));
  await open(page, site);
  await page.locator("#days").click();
  await expect(page.locator("#check-in").getByRole("switch", { name: "Daily reminder" })).toBeVisible();
  // The account window takes its place.
  await page.locator("#account").click();
  await expect(page.locator("#check-in")).toHaveCount(0);
  await expect(page.locator("#dialog").getByRole("switch", { name: "Daily reminder" })).toBeVisible();
});

for (const [width, height] of [[320, 640], [390, 844], [667, 375], [1280, 900]])
  test(`at ${width} px the row, the check-in and the leaderboard fit`, async ({ page, site }) => {
    await page.setViewportSize({ width, height });
    const p = practiced([40, 9, 5, 0, 5, 5], 4);
    p.streak = 128;
    put(site, ADA, p, 4);
    for (const [id, solved] of [[EULER, 1190], [TAYLOR, 220], [GAUSS, 30]] as const) put(site, id, practiced([], 0), solved);
    await open(page, site);
    const row = await page.locator(".card-top > *:not(.unseen), .status-tools > *").evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => Math.round(r.top + r.height / 2)));
    // One line.
    expect(Math.max(...row) - Math.min(...row)).toBeLessThanOrEqual(6);
    for (const id of ["#days", "#trophy", "#sound"]) expect((await page.locator(id).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const spill = (sel: string) => page.locator(sel).evaluate((cover) => {
      const box = cover.getBoundingClientRect();
      return [...cover.querySelectorAll<HTMLElement>("p, span, button, strong")].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width && getComputedStyle(e).visibility !== "hidden" && !e.closest(".visually-hidden, .unseen, .sparks, .roll, .katex, .ML__latex") && (r.left < box.left - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1);
      }).map((e) => e.className || e.textContent);
    });
    // A long card: all the hints are open.
    await page.evaluate(() => window.mathVirtualKeyboard.hide());
    for (const name of ["Need a hint?", "Show next hint", "Show solution"]) await page.getByRole("button", { name }).evaluate((button: HTMLElement) => button.click());
    await expect(page.locator("#hint")).toHaveText("Solution shown");
    await page.locator("#days").click();
    expect(await spill("#check-in")).toEqual([]);
    await expect(keepGoing(page)).toBeInViewport({ ratio: 1 });
    // Escape goes back, too.
    await page.keyboard.press("Escape");
    await expect(page.locator("#check-in")).toHaveCount(0);
    await page.evaluate(() => window.mathVirtualKeyboard.hide());
    await page.locator("#trophy").click();
    await expect(page.locator("#board .bar")).toHaveCount(3);
    await page.waitForTimeout(700);
    expect(await spill("#board")).toEqual([]);
    await expect(keepGoing(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
