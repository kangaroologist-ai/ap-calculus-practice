// The row "Daily reminder" in the account window. The phone's own part (its question, its push service) is played, so that every
// engine runs the same steps. The service worker has its own test: tests/sw.test.ts.
import { expect, type Page } from "@playwright/test";
import { test, type Site } from "../helpers/site";

const ADA = 11, BEN = 12;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";

test.beforeEach(async ({ site }) => {
  const classes = [{ prefix: "TEST", name: "Test class", own: true }];
  await site.service.add({ id: ADA, group: "student", name: "Ada Test", username: "ada1", classes }, "correct horse");
  await site.service.add({ id: BEN, group: "student", name: "Ben Test", username: "ben1", classes }, "correct horse");
  site.homeAccount = ADA;
});

interface Phone {
  permission?: NotificationPermission;
  // What the student taps in the phone's question.
  answer?: NotificationPermission;
  icon?: boolean;
  // Safari outside the icon.
  noPush?: boolean;
  // No push service answers.
  dead?: boolean;
}
async function play(page: Page, phone: Phone) {
  await page.addInitScript(({ permission = "default", answer = "granted", icon, noPush, dead }) => {
    const define = (on: object, name: string, value: unknown) =>
      Object.defineProperty(on, name, { configurable: true, value });
    if (icon) define(navigator, "standalone", true);
    if (noPush) {
      delete (window as Partial<typeof window>).PushManager;
      delete (window as Partial<typeof window>).Notification;
      return;
    }
    const seen = JSON.parse(sessionStorage.getItem("phone") ?? "{}") as { permission?: string; address?: string };
    const keep = () => sessionStorage.setItem("phone", JSON.stringify(seen));
    seen.permission ??= permission;
    keep();
    define(window, "Notification", {
      get permission() {
        return (JSON.parse(sessionStorage.getItem("phone")!) as typeof seen).permission;
      },
      requestPermission: async () => {
        if (seen.permission === "default") seen.permission = answer;
        keep();
        return seen.permission;
      },
    });
    let key: ArrayBuffer;
    const made = () => seen.address && {
      endpoint: seen.address,
      options: { applicationServerKey: key },
      getKey: (name: string) => new Uint8Array(name === "auth" ? 16 : 65).buffer,
      unsubscribe: async () => { delete seen.address; keep(); return true; },
    };
    const pushManager = {
      getSubscription: async () => made() || null,
      subscribe: async (options: { applicationServerKey: Uint8Array<ArrayBuffer> }) => {
        if (dead) throw new DOMException("push service error", "AbortError");
        key = options.applicationServerKey.buffer;
        seen.address = "https://web.push.apple.com/invented";
        keep();
        return made();
      },
    };
    define(window, "PushManager", class {});
    define(navigator, "serviceWorker", { register: async () => ({ pushManager }), getRegistration: async () => ({ pushManager }), ready: Promise.resolve({ pushManager }) });
  }, phone);
}

const toggle = (page: Page) => page.getByRole("switch", { name: "Daily reminder" });
const time = (page: Page) => page.getByRole("combobox", { name: "Reminder time" });
const online = (site: Site) => [...site.service.reminders.values()];
async function openAccount(page: Page, name = "Ada Test") {
  await page.getByRole("button", { name: `Signed in as ${name}`, exact: true }).click();
  await expect(page.locator("#dialog")).toContainText("Your account");
}
async function signedIn(page: Page) {
  await page.goto("/");
  await page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true }).click();
  await openAccount(page);
}
const reopen = async (page: Page) => {
  await page.locator("#close-modal").click();
  await openAccount(page);
};

test("on after the phone's question, another time, off; the time stays", async ({ page, site }) => {
  await play(page, {});
  await signedIn(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await expect(time(page)).toHaveValue("1200");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => online(site)).toEqual([{ account: ADA, minute: 1200, zone: expect.any(String),
    address: { endpoint: "https://web.push.apple.com/invented", p256dh: "A".repeat(87), auth: "A".repeat(22) } }]);
  await time(page).selectOption("9:30 PM");
  await expect.poll(() => online(site)[0]?.minute).toBe(1290);
  expect(online(site)[0]?.address).not.toBeNull();
  await reopen(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await expect(time(page)).toHaveValue("1290");
  await toggle(page).focus();
  await page.keyboard.press("Space");
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => online(site)[0]?.address).toBeNull();
  await reopen(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await expect(time(page)).toHaveValue("1290");
});

test("no to the phone's question: the switch rests and a line says where to change it", async ({ page, site }) => {
  await play(page, { answer: "denied" });
  await signedIn(page);
  await toggle(page).click();
  await expect(page.locator("#dialog")).toContainText(/Allow notifications in your (phone|browser)’s settings/);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await expect(toggle(page)).toBeDisabled();
  await expect(toggle(page)).toHaveAccessibleDescription(/Allow notifications/);
  await expect(toggle(page)).toBeFocused();
  await expect(time(page)).toBeHidden();
  expect(online(site)).toEqual([]);
  // Allowed in the settings, and back.
  await page.evaluate(() => {
    sessionStorage.setItem("phone", '{"permission":"granted"}');
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(toggle(page)).toBeEnabled();
  await expect(time(page)).toBeVisible();
});

test("the question put away: off, and it can be asked again", async ({ page, site }) => {
  await play(page, { answer: "default" });
  await signedIn(page);
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-busy", "false");
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await expect(toggle(page)).toBeEnabled();
  expect(online(site)).toEqual([]);
});

test("a switch that did not get through goes back and says why", async ({ page, site }) => {
  await play(page, { permission: "granted" });
  await signedIn(page);
  await expect(time(page)).toBeVisible();
  site.service.failing = "PUT /api/reminder";
  await toggle(page).click();
  await expect(page.locator("#reminder-error")).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await time(page).selectOption("7:00 AM");
  await expect(time(page)).toHaveValue("1200");
  site.service.failing = false;
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("#reminder-error")).toBeHidden();
});

test("an answer that is lost: the switch shows what the service has", async ({ page, site }) => {
  await play(page, {});
  await signedIn(page);
  await expect(time(page)).toBeVisible();
  // The change arrives, its answer does not.
  await page.route("**/api/reminder", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    await route.fetch();
    await route.abort();
  });
  await toggle(page).click();
  await expect(page.locator("#reminder-error")).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  expect(online(site)[0]?.address).toBeNull();
});

test.describe("a phone that has travelled", () => {
  test.use({ timezoneId: "America/Los_Angeles" });
  test("gets the reminder by its own clock again, without opening the window", async ({ page, site }) => {
    await play(page, {});
    await signedIn(page);
    await toggle(page).click();
    await expect.poll(() => online(site)[0]?.zone).toBe("America/Los_Angeles");
    online(site)[0]!.zone = "Asia/Singapore";
    await page.reload();
    await expect.poll(() => online(site)[0]?.zone).toBe("America/Los_Angeles");
    expect(online(site)[0]).toMatchObject({ minute: 1200, address: { endpoint: "https://web.push.apple.com/invented" } });
  });
});

test("a phone that has lost its address, or whose address has ended, gets a new one when the page starts", async ({ page, site }) => {
  await play(page, {});
  await signedIn(page);
  await toggle(page).click();
  await expect.poll(() => online(site)[0]?.address).toBeTruthy();
  const puts = () => site.service.log.filter((entry) => entry === "PUT /api/reminder").length;
  expect(puts()).toBe(1);
  await page.evaluate(() => sessionStorage.setItem("phone", JSON.stringify({ permission: "granted" })));
  await page.reload();
  await expect.poll(puts).toBe(2);
  // The push service has ended it: the service has no address any more, and the browser still holds the old one.
  const [family] = site.service.reminders.keys();
  online(site)[0]!.address = null;
  site.service.ended.add(family!);
  await page.reload();
  await expect.poll(() => online(site)[0]?.address).toBeTruthy();
  expect(site.service.ended.size).toBe(0);
  // Switched off by the student: it stays off.
  await openAccount(page);
  await toggle(page).click();
  await expect.poll(() => online(site)[0]?.address).toBeNull();
  await page.reload();
  await openAccount(page);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  expect(online(site)[0]?.address).toBeNull();
});

test("a page without a reminder asks the service nothing about it", async ({ page, site }) => {
  await play(page, {});
  await signedIn(page);
  await page.reload();
  await expect(page.locator("#account-status")).toHaveText("Saved online");
  // One question, from the window that was open before.
  expect(site.service.log.filter((entry) => entry.endsWith("/api/reminder"))).toEqual(["GET /api/reminder"]);
});

test("no push service in reach", async ({ page, site }) => {
  await play(page, { permission: "granted", dead: true });
  await signedIn(page);
  await toggle(page).click();
  await expect(page.locator("#reminder-error")).toHaveText("The reminder is not available right now. Try again.");
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  expect(online(site)).toEqual([]);
});

test("no answer when the window opens: nothing claims to be off, and the row offers to look again", async ({ page, site }) => {
  await play(page, { permission: "granted" });
  site.service.failing = "GET /api/reminder";
  await signedIn(page);
  const again = page.getByRole("button", { name: "Try again" });
  await expect(again).toBeVisible();
  await expect(toggle(page)).toBeHidden();
  await expect(time(page)).toBeHidden();
  await expect(page.locator("#reminder-error")).toBeHidden();
  await again.click();
  await expect(page.locator("#reminder-error")).toHaveText("The reminder is not available right now. Try again.");
  await expect(again).toBeFocused();
  site.service.failing = false;
  await again.click();
  await expect(time(page)).toBeVisible();
  await expect(page.locator("#reminder-error")).toBeHidden();
  await expect(toggle(page)).toBeFocused();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
});

test("quick changes of the time keep the focus, and the last one counts", async ({ page, site }) => {
  await play(page, {});
  await signedIn(page);
  await toggle(page).click();
  await expect.poll(() => online(site)[0]?.address).toBeTruthy();
  await page.route("**/api/reminder", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    await route.fallback();
  });
  await time(page).focus();
  await time(page).selectOption("8:30 PM");
  await time(page).selectOption("9:00 PM");
  await time(page).selectOption("9:30 PM");
  await expect(time(page)).toBeFocused();
  await expect.poll(() => online(site)[0]?.minute).toBe(1290);
  await expect(time(page)).toHaveValue("1290");
});

test("another account in the same browser finds it off", async ({ page, site }) => {
  await play(page, {});
  await signedIn(page);
  await toggle(page).click();
  await expect.poll(() => online(site)[0]?.address).toBeTruthy();
  await page.locator("#signout").click();
  await expect(page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  expect(online(site)).toEqual([]);
  // The browser forgets the address too.
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("phone"))).not.toContain("invented");
  site.homeAccount = BEN;
  await page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true }).click();
  await openAccount(page, "Ben Test");
  await expect(time(page)).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
});

test.describe("iPhone", () => {
  test.use({ userAgent: IPHONE, viewport: { width: 390, height: 844 }, hasTouch: true });
  test("in Safari the switch shows how to add the icon, and asks nothing", async ({ page, site }) => {
    await play(page, { noPush: true });
    await signedIn(page);
    await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
    await expect(time(page)).toBeHidden();
    await toggle(page).click();
    const steps = page.locator("#dialog");
    await expect(steps).toContainText("Add the icon first");
    await expect(steps).toContainText("iPhone sends reminders only to Home Screen apps.");
    await expect(steps.getByRole("listitem")).toHaveText([/Tap Share/, "Tap Add to Home Screen", "Open the icon and sign in"]);
    await steps.getByRole("button", { name: "Not now" }).click();
    await expect(steps).toHaveCount(0);
    expect(site.service.log.filter((entry) => entry.endsWith("/api/reminder"))).toEqual([]);
  });
  test("from the icon: sign in with the form, then the switch", async ({ page, site }) => {
    await play(page, { icon: true });
    await page.goto("/");
    await page.locator(".site-header").getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByLabel("Username").fill("ada1");
    await page.getByLabel("Password", { exact: true }).fill("correct horse");
    await page.locator("#account-dialog").getByRole("button", { name: "Sign in", exact: true }).click();
    await openAccount(page);
    await toggle(page).click();
    await expect.poll(() => online(site)[0]?.address).toBeTruthy();
  });
});

for (const width of [320, 390, 1280])
  test(`at ${width} px the row fits and the switch is 44 px high`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await play(page, { permission: "denied" });
    await signedIn(page);
    // Not the box on the screen: the window is a little smaller while it opens.
    expect(await toggle(page).evaluate((element) => (element as HTMLElement).offsetHeight)).toBe(44);
    expect(await page.locator("#dialog").evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  });

test("the page has an icon and a manifest that a phone accepts", async ({ page, site }) => {
  await page.goto("/");
  const read = async (path: string) => {
    const response = await page.request.get(site.practice + path);
    expect(response.status(), path).toBe(200);
    return response;
  };
  expect(await page.locator('link[rel="apple-touch-icon"]').getAttribute("href")).toBe("/apple-touch-icon.png");
  await read("/apple-touch-icon.png");
  const manifest = (await (await read((await page.locator('link[rel="manifest"]').getAttribute("href"))!)).json()) as {
    display: string; start_url: string; short_name: string; icons: { src: string; sizes: string }[];
  };
  expect([manifest.display, manifest.start_url, manifest.short_name]).toEqual(["standalone", "/", "AP Calculus"]);
  for (const { src, sizes } of manifest.icons) {
    const png = await (await read(src)).body();
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(sizes);
  }
});
