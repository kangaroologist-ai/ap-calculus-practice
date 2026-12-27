// The row "Daily reminder" in the account window and in the check-in, the steps for the Home Screen icon, and the browser's own part: its question,
// the service worker and the address that a push service gives.
import { AccountError, getReminder, putReminder, type PushAddress } from "./account-api";
import { appleDevice, REMINDER_TIMES, reminderRow, timeLabel, type Device } from "./reminder";

const deviceNow = (): Device => ({
  userAgent: navigator.userAgent,
  touchPoints: navigator.maxTouchPoints,
  fromIcon:
    (navigator as { standalone?: boolean }).standalone === true ||
    matchMedia("(display-mode: standalone)").matches,
  canPush: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
  permission: "Notification" in window ? Notification.permission : undefined,
});

const svg = (size: number, box: number, path: string) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 ${box} ${box}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;

/**
 * The row of the reminder, or nothing on a browser that cannot do it: a line of the account window's list, or the line
 * below the curve of the check-in, with a bell for its name. An element #reminder-error stands below it.
 */
export function reminderHtml(place: "list" | "check-in" = "list"): string {
  const row = reminderRow(deviceNow());
  if (row === "none") return "";
  const where = appleDevice(deviceNow()) === "iPad" ? "iPad" : matchMedia("(pointer: coarse)").matches ? "phone" : "browser";
  const controls = `<span class="reminder-time"><select id="reminder-time" aria-label="Reminder time">${REMINDER_TIMES.map((minute) => `<option value="${minute}">${timeLabel(minute)}</option>`).join("")}</select>${svg(12, 12, "M2.5 4.5 6 8l3.5-3.5")}</span><span id="reminder-denied" class="reminder-denied" role="status" data-text="Allow notifications in your ${where}’s settings"></span><button type="button" id="reminder-again" class="text-button">Try again</button><button type="button" id="reminder-switch" class="switch" role="switch" aria-checked="false" aria-labelledby="reminder-label"><span><i></i></span></button>`;
  return place === "list"
    ? `<div id="reminder" class="reminder"><dt id="reminder-label">Daily reminder</dt><dd class="reminder-set">${controls}</dd></div>`
    : `<div id="reminder" class="reminder with-bell" title="Daily reminder">${svg(22, 24, "M6.5 16v-5.5a5.5 5.5 0 0 1 11 0V16l1.5 2H5zM10 20.5a2.2 2.2 0 0 0 4 0")}<span id="reminder-label" class="unseen">Daily reminder</span><div class="reminder-set">${controls}</div></div>`;
}

export const reminderErrorHtml = `<p id="reminder-error" class="notice" role="status" hidden></p>`;

export function installTitle() {
  return "Add the icon first";
}
export function installHtml(mark: string): string {
  const tile = (path: string) => `<span class="step-icon">${svg(22, 24, path)}</span>`;
  return `<p>${appleDevice(deviceNow()) ?? "iPhone"} sends reminders only to Home Screen apps.</p><ol class="install-steps"><li>${tile("M12 14.5V3M8.5 6.5 12 3l3.5 3.5M8 10H6v11h12V10h-2")}<span>Tap Share<small>iOS 26: tap ••• first</small></span></li><li>${tile("M8.5 4h7A4.5 4.5 0 0 1 20 8.5v7a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5v-7A4.5 4.5 0 0 1 8.5 4zM12 8.5v7M8.5 12h7")}<span>Tap Add to Home Screen</span></li><li>${mark}<span>Open the icon and sign in</span></li></ol><button type="button" id="install-later" class="button subtle">Not now</button>`;
}

/** Also ends a step that never answers: some networks reach no push service. */
function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    work,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(Error("too slow")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
const text = (bytes: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes ?? new ArrayBuffer(0))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const bytesOf = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function subscription() {
  return (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
}
/** Made for this key; a browser that does not say is believed. */
function madeFor(made: PushSubscription, key: string) {
  const own = (made.options as PushSubscriptionOptions | undefined)?.applicationServerKey;
  return !own || text(own) === key;
}
/** The address of this browser at its push service, made for the key of the site. */
async function addressFor(key: string): Promise<PushAddress> {
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  let made = await pushManager.getSubscription();
  // Made for another key: the push service would refuse every message.
  if (made && !madeFor(made, key)) {
    await made.unsubscribe();
    made = null;
  }
  made ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesOf(key) });
  return { endpoint: made.endpoint, p256dh: text(made.getKey("p256dh")), auth: text(made.getKey("auth")) };
}

const zoneNow = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
/** The address of this browser, when it was made for the key of the site: to any other one nothing arrives. */
async function addressOf(key: string) {
  const made = await subscription().catch(() => undefined);
  return made && madeFor(made, key) ? made : undefined;
}
/**
 * At the start of a signed-in page: a phone that has travelled gets its reminder by its own clock again, and one whose
 * address has ended gets a new one.
 */
export async function followClock(account: number): Promise<void> {
  if (reminderRow(deviceNow()) !== "ready" || Notification.permission !== "granted") return;
  const { on, ended, minute, zone, key } = await getReminder();
  if (!on && !ended) return;
  if (on && zone === zoneNow() && (await addressOf(key))) return;
  // The browser can still hold the address that its push service has ended.
  if (ended) await (await subscription())?.unsubscribe();
  await putReminder({ account, minute, zone: zoneNow(), address: await within(addressFor(key), 20_000) });
}
/** After a sign-out. The service has forgotten the address already; the browser forgets it too. */
export async function dropAddress(): Promise<void> {
  if ("serviceWorker" in navigator && "PushManager" in window) await (await subscription())?.unsubscribe();
}

export interface ReminderPage {
  account: number;
  messageOf(error: unknown): string;
  // The session has ended.
  signedOut(): void;
  showInstall(): void;
}
const FAILED = "The reminder is not available right now. Try again.";

/** Brings the row to life. It ends by itself when the window closes. */
export function startReminder(page: ReminderPage): void {
  const row = document.getElementById("reminder");
  if (!row) return;
  const toggle = row.querySelector<HTMLButtonElement>("#reminder-switch")!,
    time = row.querySelector<HTMLSelectElement>("#reminder-time")!,
    denied = row.querySelector<HTMLElement>("#reminder-denied")!,
    again = row.querySelector<HTMLButtonElement>("#reminder-again")!,
    failed = document.getElementById("reminder-error")!;
  let key: string | undefined,
    on = false,
    busy = false,
    saved = 1200;

  function draw() {
    const now = reminderRow(deviceNow()),
      // Before an answer of the service, and when there is none, nothing claims to be on or off.
      state = now !== "ready" || key !== undefined ? now : busy ? "waiting" : "unknown";
    row!.dataset.state = state;
    toggle.setAttribute("aria-checked", String(on));
    toggle.setAttribute("aria-busy", String(busy));
    // Not `disabled`: that would take the focus away from under the student.
    toggle.setAttribute("aria-disabled", String(state === "denied"));
    denied.textContent = state === "denied" ? denied.dataset.text! : "";
    if (state === "denied") toggle.setAttribute("aria-describedby", denied.id);
    else toggle.removeAttribute("aria-describedby");
  }
  function say(message: string) {
    failed.textContent = message;
    failed.hidden = !message;
  }
  /** `quiet`: nobody has asked for anything, so a failure only shows "Try again". */
  async function run(work: () => Promise<void>, quiet = false) {
    busy = true;
    draw();
    try {
      await work();
      say("");
    } catch (error) {
      if (!row!.isConnected) return;
      if (error instanceof AccountError && (error.kind === "signed-out" || error.kind === "other-account")) return page.signedOut();
      const known = error instanceof AccountError && (error.kind === "offline" || error.kind === "too-many-attempts");
      if (!quiet) say(known ? page.messageOf(error) : FAILED);
    } finally {
      busy = false;
      draw();
    }
  }
  async function look() {
    const online = await getReminder();
    // On only when a reminder can really arrive: the browser may have dropped the address or the permission.
    on = online.on && Notification.permission === "granted" && !!(await addressOf(online.key));
    saved = online.minute;
    time.value = String(saved);
    key = online.key;
    if (on && online.zone !== zoneNow()) await save(true);
  }
  /** A change that failed can still have reached the service: what it says counts, not what the page had before. */
  const change = (work: () => Promise<void>) =>
    run(async () => {
      try {
        await work();
        // Chosen while the last change was on its way.
        while (Number(time.value) !== saved) await save(on);
      } catch (error) {
        try {
          await look();
        } catch {
          // Not known: the row offers to look again.
          key = undefined;
        }
        throw error;
      }
    });
  async function save(next: boolean) {
    const minute = Number(time.value);
    await putReminder({
      account: page.account,
      minute,
      zone: zoneNow(),
      address: next ? await within(addressFor(key!), 20_000) : null,
    });
    on = next;
    saved = minute;
  }

  toggle.addEventListener("click", () => {
    if (busy || row.dataset.state === "denied") return;
    if (row.dataset.state === "install") return page.showInstall();
    // From here on the switch may slide; when the window opens it stands where it is.
    row.dataset.touched = "";
    if (on) {
      on = false;
      return void change(async () => {
        await save(false);
        // The service has forgotten the address; the browser's own part is only tidied up.
        await (await subscription().catch(() => undefined))?.unsubscribe().catch(() => false);
      });
    }
    // First of all, while the tap still counts: a browser asks only as an answer to a tap.
    const asked = Notification.requestPermission();
    void change(async () => {
      if ((await asked) !== "granted") return;
      on = true;
      draw();
      await save(true);
    });
  });
  time.addEventListener("change", () => {
    if (!busy) void change(() => save(on));
  });
  again.addEventListener("click", async () => {
    await run(look);
    if (key !== undefined) toggle.focus();
    else again.focus();
  });
  // Back from the phone's settings.
  const back = () => {
    if (!row.isConnected) return document.removeEventListener("visibilitychange", back);
    if (document.visibilityState !== "visible" || busy) return;
    if (reminderRow(deviceNow()) === "ready") void run(look, true);
    else draw();
  };
  document.addEventListener("visibilitychange", back);
  time.value = String(saved);
  if (reminderRow(deviceNow()) === "ready") void run(look, true);
  else draw();
}
