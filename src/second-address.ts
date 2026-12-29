// The teacher's website can have two addresses, and a browser can be signed in at both. The service
// says which way a sign-out goes over the second one; that address sends the browser straight back
// with `?left=1`.
const NOTE = "sign-out-over";
const ANSWER_MS = 3000;

export interface WayOver {
  url: string;
  // The sign-out began at the website, or on /teacher, and ends there.
  toHome: boolean;
}

/** Whether a site answers. One that does not must not hold a sign-out up. */
export async function answers(origin: string): Promise<boolean> {
  const request = new AbortController(),
    timer = setTimeout(() => request.abort(), ANSWER_MS);
  try {
    return (await fetch(`${origin}/api/here`, { signal: request.signal, cache: "no-store", credentials: "omit" })).ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** What this tab has not heard the end of. Without storage the page just does not remind. */
export function noteWayOver(way: WayOver | undefined) {
  try {
    if (way) sessionStorage.setItem(NOTE, JSON.stringify(way));
    else sessionStorage.removeItem(NOTE);
  } catch {}
}
export function notedWayOver(): WayOver | undefined {
  try {
    const way = JSON.parse(sessionStorage.getItem(NOTE) ?? "null") as Partial<WayOver> | null;
    if (typeof way?.url === "string" && way.url.startsWith("https://")) return { url: way.url, toHome: way.toHome === true };
  } catch {}
  return undefined;
}
