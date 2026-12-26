// The service worker of the site: it shows a reminder and opens practice from it. It has no fetch handler and no cache, so the site
// always comes from the network, as before. Safari 18.4 and later shows the same message without it.
declare const self: ServiceWorkerGlobalScope;
export {}; // a module of its own, so that `self` is not the one of the page

interface Reminder {
  title: string;
  body: string;
  navigate: string;
}
function reminderIn(data: PushMessageData | null): Reminder {
  let found: Partial<Record<keyof Reminder, unknown>> = {};
  try {
    found = (data?.json() as { notification?: typeof found } | null)?.notification ?? {};
  } catch {
    // A browser that gets a push and shows nothing loses its permission, so something is shown in any case.
  }
  const { title, body, navigate } = found;
  return {
    title: typeof title === "string" ? title : "AP Calculus",
    body: typeof body === "string" ? body : "Time to practice.",
    navigate: typeof navigate === "string" ? navigate : "/",
  };
}

self.addEventListener("install", () => void self.skipWaiting());
self.addEventListener("push", (event) => {
  const { title, body, navigate } = reminderIn(event.data);
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      // A new reminder takes the place of an old one that nobody has touched.
      tag: "daily",
      // Without this it would do so without a sound.
      renotify: true,
      data: navigate,
    } as NotificationOptions),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const target = new URL(String(event.notification.data ?? "/"), self.location.origin);
      const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // A page of practice that is open already keeps its question. Only this site is ever opened.
      const open = pages.find((page) => new URL(page.url).pathname === "/");
      if (open) await open.focus();
      else await self.clients.openWindow(target.origin === self.location.origin ? target.pathname : "/");
    })(),
  );
});
