import { expect, type BrowserContext, type Page } from "@playwright/test";
import { latex } from "../../src/math";
import type { AppState } from "../../src/progress";
import { decodeProgress } from "../../src/transfer";
import { test, type Site } from "../helpers/site";

// Invented students.
const ADA = 11,
  BEN = 12;
const PASSWORD = "correct horse";
const LONG_NAME = "Anastasiyaaleksandrovnavishnevskayatestt";

test.beforeEach(async ({ site }) => {
  const classes = [{ prefix: "TEST", name: "Test class", own: true }];
  await site.service.add({ id: ADA, group: "student", name: "Ada Test", username: "ada1", classes }, PASSWORD);
  await site.service.add({ id: BEN, group: "student", name: "Ben Test", username: "ben1", classes }, PASSWORD);
});

async function readStored(page: Page, key: string): Promise<unknown> {
  return page.evaluate(
    (requested) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("derivative-studio", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("state");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const get = database.transaction("state", "readonly").objectStore("state").get(requested);
          get.onsuccess = () => {
            database.close();
            resolve(get.result);
          };
          get.onerror = () => reject(get.error);
        };
      }),
    key,
  );
}
const sequence = async (page: Page, key = "state-f4-s64") =>
  ((await readStored(page, key)) as AppState | undefined)?.progress?.sequence ?? 0;
const onlineSequence = (site: Site, account: number) => {
  const saved = site.service.progress.get(account)?.progress;
  return saved ? decodeProgress(saved).sequence : 0;
};
const writes = (site: Site) => site.service.log.filter((entry) => entry === "PUT /api/progress").length;

const start = (page: Page) => page.getByRole("button", { name: /Derivatives: (start|continue) practicing/ });
async function open(context: BrowserContext, address = "/"): Promise<Page> {
  const page = await context.newPage();
  await page.goto(address);
  return page;
}

async function answerOne(page: Page): Promise<void> {
  const forward = start(page).or(page.locator("#next"));
  await forward.first().waitFor();
  await forward.first().click();
  const field = page.locator("math-field").first();
  await field.waitFor({ state: "visible" });
  let value = "";
  await expect
    .poll(async () => {
      const state = (await readStored(page, "current")) as AppState | undefined;
      const current = state?.session?.current;
      value = current && !current.verdict ? latex(current.question.answers[0]!) : "";
      return value;
    })
    .not.toBe("");
  await field.evaluate((element, next) => {
    const mathfield = element as HTMLElement & { value: string };
    mathfield.focus();
    mathfield.value = next;
    mathfield.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: next }));
  }, value);
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.locator("#feedback")).toContainText("Correct");
}

const accountButton = (page: Page, name = "Ada Test") =>
  page.getByRole("button", { name: `Signed in as ${name}`, exact: true });
const headerSignIn = (page: Page) =>
  page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true });
const dialog = (page: Page) => page.locator("#account-dialog");
const front = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("focus")));

/** Through the home and back, as the header's button does in a browser. */
async function signIn(page: Page, site: Site, account = ADA, name = "Ada Test") {
  site.homeAccount = account;
  await headerSignIn(page).click();
  await expect(accountButton(page, name)).toBeVisible();
}
async function signedIn(context: BrowserContext, site: Site, account = ADA, name = "Ada Test") {
  const page = await open(context);
  await signIn(page, site, account, name);
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  return page;
}
async function noPageScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

test("signs in through the home, shows the name and saves practice", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await expect(page.locator("#footer-note")).toHaveText("Signed in as Ada Test");
  expect(new URL(page.url()).pathname).toBe("/");
  await accountButton(page).click();
  const sheet = page.locator("#dialog");
  await expect(sheet).toContainText("Signing out saves your progress online, then removes it from this device.");
  await expect(sheet.locator(".account-facts dd")).toHaveText(["Ada Test", "Test class", "Saved online", "Nothing to save yet", /./, ""]);
  await sheet.getByRole("button", { name: "Close" }).click();
  await answerOne(page);
  await expect.poll(() => onlineSequence(site, ADA), { timeout: 12_000 }).toBeGreaterThan(0);
  const record = (await readStored(page, "account-f4-s64")) as Record<string, unknown>;
  expect(Object.keys(record).sort()).toEqual(["classes", "id", "mark", "name", "signedInAt", "username"]);
});

test("asks once whether the practice is yours, in every tab and after a reload", async ({ context, site }) => {
  const page = await open(context);
  await answerOne(page);
  await signInFromPractice(page, site);
  await expect(dialog(page)).toContainText("Is this practice yours?");
  await expect(dialog(page)).toContainText("Signed in as Ada Test.");
  // Neither Escape nor a second one puts the question away.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeVisible();
  await expect(page.locator("#account-status")).toHaveText("Not saved online yet");
  const other = await open(context);
  await expect(dialog(other)).toContainText("Is this practice yours?");
  await other.reload();
  await expect(dialog(other)).toContainText("Is this practice yours?");
  expect(writes(site)).toBe(0);
  // The reason and the note are read out after the title.
  const described = (await dialog(page).getAttribute("aria-describedby"))!.split(" ");
  await expect(page.locator(`#${described[0]}`)).toContainText("Signed in as Ada Test.");
  await dialog(page).getByRole("button", { name: "Yes, save it to my account" }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(accountButton(page)).toBeFocused();
  await expect.poll(() => onlineSequence(site, ADA)).toBeGreaterThan(0);
  await front(other);
  await expect(dialog(other)).toBeHidden();
  await expect(accountButton(other)).toBeVisible();
});

/** A device with practice: the header's button, then the question. */
async function signInFromPractice(page: Page, site: Site) {
  site.homeAccount = ADA;
  await headerSignIn(page).click();
  await expect(dialog(page)).toBeVisible();
}

test("No keeps the practice as the backup of this device", async ({ context, site }) => {
  const page = await open(context);
  await answerOne(page);
  const practised = await sequence(page);
  await signInFromPractice(page, site);
  await dialog(page).getByRole("button", { name: "No", exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  expect(await sequence(page)).toBe(0);
  expect(await sequence(page, "backup-f4-s64")).toBe(practised);
  expect(onlineSequence(site, ADA)).toBe(0);
});

test("the Home Screen icon signs in with the form in the page", async ({ context, site }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const bodies: string[] = [];
  context.on("request", (request) => {
    if (request.postData()) bodies.push(request.postData()!);
  });
  const page = await open(context);
  await headerSignIn(page).click();
  const username = dialog(page).getByLabel("Username"),
    password = dialog(page).locator("#signin-password"),
    submit = dialog(page).getByRole("button", { name: "Sign in", exact: true });
  await expect(username).toBeFocused();
  await expect(username).toHaveAttribute("autocomplete", "username");
  await expect(username).toHaveAttribute("autocapitalize", "none");
  // Only what is empty is marked, and the message leaves with the first key.
  await username.fill("Ada1");
  await submit.click();
  await expect(dialog(page).getByRole("alert")).toHaveText("Enter your username and password.");
  await expect(password).toHaveAttribute("aria-invalid", "true");
  await expect(password).toBeFocused();
  await expect(username).not.toHaveAttribute("aria-invalid", "true");
  await password.fill("w");
  await expect(dialog(page).getByRole("alert")).toHaveText("");
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await username.fill("Ada1");
  await password.fill("wrong password");
  await dialog(page).getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await password.press("Enter");
  await expect(dialog(page).getByRole("alert")).toHaveText("The username or password is not right.");
  await expect(password).toHaveAttribute("aria-invalid", "true");

  site.service.tooMany = true;
  await submit.click();
  await expect(dialog(page).getByRole("alert")).toHaveText("Too many tries. Wait 10 minutes, then try again.");
  site.service.tooMany = false;
  site.service.offline = true;
  await submit.click();
  await expect(dialog(page).getByRole("alert")).toHaveText("No connection. Try again.");
  site.service.offline = false;

  await password.fill(PASSWORD);
  await submit.click();
  await expect(accountButton(page)).toBeFocused();
  await expect(dialog(page)).toBeHidden();
  expect(site.service.log).not.toContain("GET /api/start");
  expect(bodies.join()).not.toContain(PASSWORD);
  expect(bodies.join()).not.toContain("wrong password");
});

test("sign-out saves first, then clears this device and ends its session", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await answerOne(page);
  await accountButton(page).click();
  await page.locator("#signout").click();
  await expect(headerSignIn(page)).toBeVisible();
  await expect(start(page)).toBeVisible();
  expect(onlineSequence(site, ADA)).toBeGreaterThan(0);
  expect(await sequence(page)).toBe(0);
  expect(await readStored(page, "account-f4-s64")).toBeUndefined();
  expect(site.service.sessions.size).toBe(0);
  expect(await context.cookies(site.practice)).not.toContainEqual(expect.objectContaining({ name: "signed-in" }));
});

test("sign-out without a network clears nothing", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await answerOne(page);
  await context.setOffline(true);
  await accountButton(page).click();
  await page.locator("#signout").click();
  await expect(page.locator("#modal-error")).toHaveText("You are still signed in. Connect to the internet, then sign out.");
  await expect(page.locator("#signout")).toBeFocused();
  await expect(page.locator("#signout")).toHaveText("Sign out");
  await expect(accountButton(page)).toBeVisible();
  expect(await sequence(page)).toBeGreaterThan(0);
  await context.setOffline(false);
  await page.locator("#signout").click();
  await expect(headerSignIn(page)).toBeVisible();
});

test("says when the session has ended, and keeps unsaved practice for the return", async ({ context, site }) => {
  const page = await signedIn(context, site);
  site.service.offline = true;
  await answerOne(page);
  const practised = await sequence(page);
  site.service.offline = false;
  site.service.end(ADA);
  await front(page);
  await expect(dialog(page)).toContainText("You were signed out.");
  await expect(dialog(page)).toContainText("Your newest practice is kept on this device.");
  await expect(dialog(page).getByRole("heading")).toBeFocused();
  expect(await sequence(page)).toBe(0);
  await dialog(page).getByRole("button", { name: "Practice without an account" }).click();
  await expect(dialog(page)).toBeHidden();
  await signIn(page, site);
  await expect.poll(() => onlineSequence(site, ADA)).toBe(practised);
  await expect.poll(() => sequence(page)).toBe(practised);
});

test("without the cookie the account leaves before anything shows, also without the service", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await answerOne(page);
  await expect.poll(() => onlineSequence(site, ADA), { timeout: 12_000 }).toBeGreaterThan(0);
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  await context.clearCookies({ name: "signed-in" });
  site.service.offline = true;
  await page.reload();
  await expect(dialog(page)).toContainText("You were signed out.");
  await expect(headerSignIn(page)).toBeVisible();
  await expect(start(page)).toBeVisible();
  expect(await sequence(page)).toBe(0);
  // The address does not show it in every browser: WebKit keeps the page when nothing answers.
  const leaves = page.waitForRequest((request) => request.url().endsWith("/api/start?to=practice"));
  await dialog(page).getByRole("button", { name: "Sign in again" }).click();
  await leaves;
});

test("goes on without a connection to the service", async ({ context, site }) => {
  const page = await signedIn(context, site);
  site.service.offline = true;
  await page.reload();
  await expect(page.locator("#account-status")).toHaveText("Offline: saved on this device");
  await answerOne(page);
  site.service.offline = false;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  expect(onlineSequence(site, ADA)).toBeGreaterThan(0);
});

test("another account takes the place of the first", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await answerOne(page);
  await expect.poll(() => onlineSequence(site, ADA), { timeout: 12_000 }).toBeGreaterThan(0);
  // Ben signs in at the home, in this browser.
  await context.addCookies(
    site.service.open(BEN).cookies.map((line) => {
      const [name, value] = line.split(";")[0]!.split("=") as [string, string];
      return { name, value, url: site.practice, secure: true, sameSite: "Lax" as const };
    }),
  );
  await page.reload();
  await expect(accountButton(page, "Ben Test")).toBeVisible();
  expect(await sequence(page)).toBe(0);
  expect(await readStored(page, `aside:${ADA}`)).toBeUndefined();
  expect(onlineSequence(site, BEN)).toBe(0);
});

test("a sign-out that the home started runs at once and goes back there", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await answerOne(page);
  await page.goto(`/?signout=${site.service.signOutValue(ADA)}`);
  await expect(page).toHaveURL(`${site.home}/out`);
  expect(onlineSequence(site, ADA)).toBeGreaterThan(0);
  expect(site.service.sessions.size).toBe(0);
  await page.goto("/");
  await expect(headerSignIn(page)).toBeVisible();
  expect(await sequence(page)).toBe(0);
  await expect(dialog(page)).toBeHidden();
});

test("a sign-out without the value of the home waits for the button", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await page.goto("/?signout=");
  await expect(dialog(page)).toContainText("Sign out?");
  expect(new URL(page.url()).search).toBe("");
  expect(site.service.sessions.size).toBe(1);
  await dialog(page).getByRole("button", { name: "Stay signed in" }).click();
  await expect(dialog(page)).toBeHidden();
  await page.goto("/?signout=not-from-home");
  await expect(dialog(page)).toContainText("Select Sign out to finish.");
  expect(site.service.sessions.size).toBe(1);
  await dialog(page).getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(`${site.home}/out`);
  expect(site.service.sessions.size).toBe(0);
});

test("says when a sign-in did not finish", async ({ context, site }) => {
  const page = await open(context, "/?signin=again");
  await expect(dialog(page)).toContainText("Sign-in did not finish.");
  expect(new URL(page.url()).search).toBe("");
  site.homeAccount = ADA;
  await dialog(page).getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(accountButton(page)).toBeVisible();
});

test("two devices that both practised ask which copy to keep", async ({ browser, site }) => {
  const one = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: site.practice }),
    two = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: site.practice });
  try {
    const first = await signedIn(one, site),
      second = await signedIn(two, site);
    // Only the service is out of reach; the page can still load its own parts.
    await two.route("**/api/**", (route) => route.abort());
    await answerOne(second);
    await answerOne(second);
    await answerOne(first);
    // The save waits five quiet seconds.
    await expect.poll(() => onlineSequence(site, ADA), { timeout: 12_000 }).toBeGreaterThan(0);
    const there = onlineSequence(site, ADA),
      here = await sequence(second);
    expect(await sequence(first)).toBe(there);
    expect(there).toBeLessThan(here);
    await two.unroute("**/api/**");
    await second.evaluate(() => window.dispatchEvent(new Event("online")));
    const sheet = second.locator("#dialog");
    await expect(sheet).toContainText("Two copies of your progress");
    // Put off: the page says that this practice is not online, and asks again.
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(second.locator("#account-status")).toHaveText("Not saved online yet");
    const warning = await second.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.color = "var(--warning)";
      document.body.append(probe);
      return getComputedStyle(probe).color;
    });
    await expect(second.locator("#account-status-label .status-dot")).toHaveCSS("background-color", warning);
    await front(second);
    await sheet.getByRole("button", { name: "Use the online copy" }).click();
    await expect.poll(() => sequence(second)).toBe(there);
    expect(await sequence(second, "backup-f4-s64")).toBe(here);
  } finally {
    await one.close();
    await two.close();
  }
});

for (const width of [390, 375, 320]) {
  test(`at ${width} px a long name leaves the page without a horizontal scroll`, async ({ context, site }) => {
    site.service.people.get(ADA)!.name = LONG_NAME;
    await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    const page = await open(context);
    await page.setViewportSize({ width, height: 800 });
    await headerSignIn(page).click();
    await noPageScroll(page);
    for (const control of await dialog(page).locator("input, .button, .text-button").all())
      // The laid-out height: the drawn one shrinks while a control is pressed.
      expect(await control.evaluate((node) => (node as HTMLElement).offsetHeight), await control.innerText()).toBeGreaterThanOrEqual(44);
    await dialog(page).getByLabel("Username").fill("ada1");
    await dialog(page).locator("#signin-password").fill(PASSWORD);
    await dialog(page).locator("#signin-password").press("Enter");
    await expect(accountButton(page, LONG_NAME)).toBeVisible();
    await expect(page.locator("#account-status")).toHaveText("Saved online");
    await noPageScroll(page);
    const status = page.locator("#account-status");
    expect(await status.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    await accountButton(page, LONG_NAME).click();
    await noPageScroll(page);
  });
}

test("an address without the value of the home signs nobody out by itself", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await page.goto("/?signout=&quiet=1");
  await expect(dialog(page)).toContainText("Sign out?");
  expect(site.service.sessions.size).toBe(1);
  await dialog(page).getByRole("button", { name: "Stay signed in" }).click();
  await expect(accountButton(page)).toBeVisible();
});

/** Refuses writes to the keys that start with `prefix`, as a full or a locked store does. */
const refuse = (page: Page, prefix: string) =>
  page.addInitScript((start) => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (localStorage.getItem("refuse") && String(key).startsWith(start))
        throw new DOMException("full", "QuotaExceededError");
      return put.call(this, value, key);
    };
  }, prefix);
const startRefusing = (page: Page) => page.evaluate(() => localStorage.setItem("refuse", "1"));

test("opens practice when the store is too full to set unsaved practice aside", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await refuse(page, "aside:");
  await page.reload();
  site.service.offline = true;
  await answerOne(page);
  const practised = await sequence(page);
  await context.clearCookies({ name: "signed-in" });
  await startRefusing(page);
  await page.reload();
  await expect(dialog(page)).toContainText("You were signed out.");
  await expect(dialog(page)).toContainText("only in this open page");
  await expect(page.locator("#notice")).toContainText("This page saves nothing on this device");
  // "Sign in again" leaves the page, and the only copy with it.
  await expect(page.locator("#export-kept")).toHaveClass(/primary/);
  await expect(page.locator("#sign-in-again")).toHaveClass(/subtle/);
  // The store is as it was, and the newest practice can be taken along.
  expect(await sequence(page)).toBe(practised);
  await dialog(page).getByRole("button", { name: "Export that practice" }).click();
  const code = await page.locator("#export-code").inputValue();
  expect(decodeProgress(code).sequence).toBe(practised);
  await page.locator("#close-modal").click();
  await dialog(page).getByRole("button", { name: "Practice without an account" }).click();
  await expect(start(page)).toBeVisible();
  // The store holds the practice of somebody else: nothing here may write into it.
  for (const [open, confirm, name] of [
    ["#restore", "#confirm-restore", "Restore"],
    ["#reset", "#confirm-reset", "Reset"],
  ] as const) {
    await page.locator(open).click();
    await page.locator(confirm).click();
    await expect(page.locator("#modal-error")).toContainText(`${name} cannot safely replace progress.`);
    expect(await sequence(page)).toBe(practised);
    await page.locator("#close-modal").click();
  }
});

test("says that nothing is stored when the account could not be written at the sign-in", async ({ context, site }) => {
  const page = await open(context);
  await refuse(page, "account-f4-s64");
  await page.reload();
  await startRefusing(page);
  await signIn(page, site);
  await expect(page.locator("#notice")).toContainText("This page saves nothing on this device");
});

test("does not promise a backup after No where nothing can be stored", async ({ context, site }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  const page = await open(context);
  await refuse(page, "state-f4-s64");
  await page.reload();
  await answerOne(page);
  await startRefusing(page);
  await page.locator("#next").click();
  await expect(page.locator("#notice")).toContainText("Temporary session");
  await headerSignIn(page).click();
  await dialog(page).getByLabel("Username").fill("ada1");
  await dialog(page).locator("#signin-password").fill(PASSWORD);
  await dialog(page).locator("#signin-password").press("Enter");
  await expect(dialog(page)).toContainText("Is this practice yours?");
  await expect(dialog(page)).toContainText("This browser cannot store anything, so with No it is not kept as a backup.");
});

test("says that the session has ended when only the clearing failed", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await refuse(page, "signed-out-f4-s64");
  await page.reload();
  await expect(accountButton(page)).toBeVisible();
  await startRefusing(page);
  await accountButton(page).click();
  await page.locator("#signout").click();
  await expect(dialog(page)).toContainText("You are signed out.");
  await expect(dialog(page)).toContainText("could not clear the saved practice");
  await expect(page.locator("body")).not.toContainText("You are still signed in");
  expect(site.service.sessions.size).toBe(0);
});

test("an old tab that signs out leaves the session of the next person", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await accountButton(page).click();
  // Ben signs in at the home, in this browser; this tab has not looked yet.
  await context.addCookies(
    site.service.open(BEN).cookies.map((line) => {
      const [name, value] = line.split(";")[0]!.split("=") as [string, string];
      return { name, value, url: site.practice, secure: true, sameSite: "Lax" as const };
    }),
  );
  await page.locator("#signout").click();
  await expect(accountButton(page, "Ben Test")).toBeVisible();
  expect([...site.service.sessions.values()].filter((s) => s.account === BEN)).toHaveLength(1);
  expect(site.service.log).not.toContain("POST /api/signout");
});

test("too many saves at sign-out have their own text", async ({ context, site }) => {
  const page = await signedIn(context, site);
  site.service.tooMany = true;
  await answerOne(page);
  await accountButton(page).click();
  await page.locator("#signout").click();
  await expect(page.locator("#modal-error")).toHaveText(
    "You are still signed in. Too many tries. Wait 10 minutes, then try again.",
  );
  await expect(page.locator("#account-status")).not.toHaveText("Saved online");
});

test("says why a sign-in did not finish after the home has signed in", async ({ context, site }) => {
  site.service.failing = "GET /api/me";
  site.homeAccount = ADA;
  const page = await open(context);
  await headerSignIn(page).click();
  await expect(dialog(page)).toContainText("Sign-in did not finish.");
  await expect(dialog(page)).toContainText("Online saving is unavailable right now. Try again later.");
});

test("a second tab says that the session has ended too", async ({ context, site }) => {
  const first = await signedIn(context, site);
  const second = await open(context);
  await expect(accountButton(second)).toBeVisible();
  site.service.end(ADA);
  await front(first);
  await expect(dialog(first)).toContainText("You were signed out.");
  await front(second);
  await expect(dialog(second)).toContainText("You were signed out.");
});

test("offers the copy that was not chosen after No, to that account only", async ({ context, site }) => {
  const page = await signedIn(context, site);
  await answerOne(page);
  await expect.poll(() => onlineSequence(site, ADA), { timeout: 12_000 }).toBeGreaterThan(0);
  const there = onlineSequence(site, ADA);
  // Practice that is not online, then the session ends.
  site.service.offline = true;
  await answerOne(page);
  const own = await sequence(page);
  site.service.offline = false;
  site.service.end(ADA);
  await front(page);
  await dialog(page).getByRole("button", { name: "Practice without an account" }).click();
  await answerOne(page);
  // The online copy has moved on, on another device.
  const saved = site.service.progress.get(ADA)!;
  site.service.progress.set(ADA, { ...saved, revision: saved.revision + 1 });
  site.homeAccount = ADA;
  await headerSignIn(page).click();
  // Put off: the page still says who is signed in, and does not ask again by itself.
  await expect(dialog(page)).toContainText("Signed in as Ada Test.");
  await dialog(page).getByRole("button", { name: "Close" }).click();
  const choose = page.getByRole("button", { name: "Choose a copy" });
  await expect(choose).toBeVisible();
  await expect(choose).toBeFocused();
  await expect(headerSignIn(page)).toHaveCount(0);
  await expect(page.locator("#account-status")).toHaveText("Not saved online yet");
  await expect(page.locator("#footer-note")).toHaveText("Signed in as Ada Test");
  await front(page);
  await expect(dialog(page)).toBeHidden();
  await choose.click();
  await dialog(page).getByRole("button", { name: "Use the online copy" }).click();
  await expect(dialog(page)).toContainText("With No, it is kept as a backup on this device until you sign out.");
  await dialog(page).getByRole("button", { name: "No", exact: true }).click();
  await expect(dialog(page)).toBeHidden();
  expect(await sequence(page)).toBe(there);
  expect(await sequence(page, "backup-f4-s64")).toBe(1);
  await page.locator("#restore").click();
  await expect(page.locator("#confirm-restore")).toBeVisible();
  await page.getByRole("button", { name: "Restore the copy you did not choose" }).click();
  await expect.poll(() => sequence(page)).toBe(own);
});
