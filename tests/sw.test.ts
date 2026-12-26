// The service worker, run with a browser that the test plays: no browser that we have shows notifications without a screen.
import { beforeEach, expect, test, vi } from "vitest";

const SITE = "https://practice.test";
type Listener = (event: object) => void;
const listeners = new Map<string, Listener>();
const shown = vi.fn(async (_title: string, _options: NotificationOptions) => {});
const openWindow = vi.fn(async (_url: string) => null);
let pages: { url: string; focus: () => Promise<void> }[] = [];

vi.stubGlobal("self", {
  location: { origin: SITE },
  skipWaiting: async () => {},
  registration: { showNotification: shown },
  clients: { matchAll: async () => pages, openWindow },
  addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
});
// Not by its name: a service worker has other types than a page, so tsconfig.sw.json checks it.
const worker: string = "../src/sw.ts";
await import(worker);

async function send(type: string, event: object) {
  let work: Promise<unknown> = Promise.resolve();
  listeners.get(type)!({ ...event, waitUntil: (promise: Promise<unknown>) => (work = promise) });
  await work;
}
const push = (text: string | null) => send("push", { data: text === null ? null : { json: () => JSON.parse(text) as unknown } });
const click = async (data: unknown) => {
  const close = vi.fn();
  await send("notificationclick", { notification: { data, close } });
  expect(close).toHaveBeenCalledOnce();
};
beforeEach(() => {
  shown.mockClear();
  openWindow.mockClear();
  pages = [];
});

test("nothing but these three: no fetch handler, so the site never comes from an old copy", () => {
  expect([...listeners.keys()].sort()).toEqual(["install", "notificationclick", "push"]);
});
test("a push shows its title and its sentence", async () => {
  await push(JSON.stringify({ web_push: 8030, notification: { title: "AP Calculus", body: "Time for today’s 5 questions.", navigate: `${SITE}/`, lang: "en" } }));
  expect(shown).toHaveBeenCalledExactlyOnceWith("AP Calculus", { body: "Time for today’s 5 questions.", icon: "/icon-192.png", tag: "daily", renotify: true, data: `${SITE}/` });
});
test("a push that cannot be read shows something too", async () => {
  for (const text of [null, "not JSON", "null", "{}", '{"notification":{"title":5}}']) await push(text);
  expect(shown.mock.calls).toEqual(Array(5).fill(["AP Calculus", { body: "Time to practice.", icon: "/icon-192.png", tag: "daily", renotify: true, data: "/" }]));
});
test("a tap opens practice, or the page that is open already; never another site", async () => {
  await click(`${SITE}/`);
  await click("https://evil.test/x");
  expect(openWindow.mock.calls).toEqual([["/"], ["/"]]);
  const help = { url: `${SITE}/help`, focus: vi.fn(async () => {}) }, practice = { url: `${SITE}/#topics`, focus: vi.fn(async () => {}) };
  pages = [help, practice];
  await click(`${SITE}/`);
  expect([help.focus.mock.calls.length, practice.focus.mock.calls.length, openWindow.mock.calls.length]).toEqual([0, 1, 2]);
});
