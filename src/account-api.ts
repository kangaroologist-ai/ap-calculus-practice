// The routes of the accounts service that the practice site calls. All are under /api on this
// site; the session is in a cookie that scripts cannot read.
import type { Totals } from "./streak";
import { decodeProgress, type PortableProgress } from "./transfer";

export type Group = "owner" | "screen" | "teacher" | "own-student" | "student";
export interface ClassRef {
  prefix: string;
  name: string;
  own: boolean;
}
export interface Account {
  id: number;
  group: Group;
  name: string;
  username: string;
  classes: ClassRef[];
}

export interface OnlineCopy {
  revision: number;
  // Undefined for an account with no saved copy yet.
  progress: PortableProgress | undefined;
  updatedAt: number | null;
}
export interface Me extends OnlineCopy {
  account: Account;
}
export type PutResult =
  | { status: "saved"; revision: number }
  | ({ status: "conflict" } & OnlineCopy);

export type AccountErrorKind =
  | "signed-out"
  | "wrong-password"
  | "too-many-attempts"
  // Another account is signed in here now.
  | "other-account"
  // A sign-out whose value from the home is wrong or used.
  | "confirm"
  | "not-allowed"
  | "bad-request"
  | "unavailable"
  | "offline"
  // The request is from before the last sign-in of this page: its answer says nothing now.
  | "stale";

export class AccountError extends Error {
  readonly kind: AccountErrorKind;
  constructor(kind: AccountErrorKind) {
    super(kind);
    this.name = "AccountError";
    this.kind = kind;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

async function jsonObject(response: Response) {
  try {
    const value: unknown = await response.json();
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function errorKind(status: number, code: unknown): AccountErrorKind {
  if (status === 401)
    return code === "bad_password" ? "wrong-password" : "signed-out";
  if (status === 403) return "not-allowed";
  if (status === 409 && code === "other_account") return "other-account";
  if (status === 409 && code === "confirm") return "confirm";
  if (status === 429) return "too-many-attempts";
  if (status === 400 || status === 413 || status === 422) return "bad-request";
  return "unavailable";
}

// Each sign-in of this page. A request from before the last one must not sign anybody out:
// it is given up, and a 401 that still arrives is not believed.
let signIns = 0;
const underWay = new Set<AbortController>();
function newSignIn() {
  signIns++;
  for (const request of underWay) request.abort();
  underWay.clear();
}

// The time of the server, from the `Date` header of the last answer. The clock of the
// device can be far off.
let server: { at: number; heard: number } | undefined;
export const serverTime = (): number | undefined =>
  server && server.at + (performance.now() - server.heard);

async function send(
  path: string,
  method: "GET" | "POST" | "PUT",
  body?: unknown,
  keepalive = false,
): Promise<Response> {
  const mine = signIns,
    request = new AbortController();
  underWay.add(request);
  // A request that hangs would leave "Signing out…" for ever. A save of a large progress on a
  // slow line gets longer. Safari 15 has no AbortSignal.timeout. It is not cleared: it also
  // ends a body that hangs, and does nothing to a finished request.
  setTimeout(() => request.abort(), method === "PUT" ? 30_000 : 15_000);
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      cache: "no-store",
      signal: request.signal,
      ...(body === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
      ...(keepalive ? { keepalive: true } : {}),
    });
  } catch {
    throw new AccountError(mine === signIns ? "offline" : "stale");
  } finally {
    underWay.delete(request);
  }
  const date = Date.parse(response.headers.get("Date") ?? "");
  if (date) server = { at: date, heard: performance.now() };
  if (response.status === 401 && mine !== signIns) throw new AccountError("stale");
  return response;
}

async function failure(response: Response) {
  return new AccountError(
    errorKind(response.status, (await jsonObject(response))?.error),
  );
}

function onlineCopy(data: Record<string, unknown> | undefined): OnlineCopy {
  if (
    !data ||
    !isCount(data.revision) ||
    !(data.progress === null || typeof data.progress === "string") ||
    !(data.updatedAt === null || typeof data.updatedAt === "number")
  )
    throw new AccountError("unavailable");
  return {
    revision: data.revision,
    progress:
      data.progress === null ? undefined : decodeProgress(data.progress),
    updatedAt: data.updatedAt,
  };
}

const isClass = (value: unknown): value is ClassRef =>
  isRecord(value) &&
  typeof value.prefix === "string" &&
  typeof value.name === "string";

export const isClassList = (value: unknown): value is ClassRef[] =>
  Array.isArray(value) && value.every(isClass);

/** The place of a student on the leaderboard of a class, when it is one of the first three. */
export interface OwnPlace {
  place: number | null;
  // Null for staff, who are on no leaderboard.
  hidden: boolean | null;
}
type PlaceListener = (account: number, own: OwnPlace) => void;
let tellPlace: PlaceListener = () => {};
/** `/api/me` and every save bring the place along. */
export const onPlace = (listener: PlaceListener) => {
  tellPlace = listener;
};
function heardPlace(account: number, data: Record<string, unknown> | undefined) {
  if (data?.hidden !== null && typeof data?.hidden !== "boolean") return;
  tellPlace(account, { place: isCount(data.place) ? data.place : null, hidden: data.hidden });
}

async function meIn(response: Response): Promise<Me> {
  if (!response.ok) throw await failure(response);
  const data = await jsonObject(response),
    account = data?.account;
  if (
    !isRecord(account) ||
    !isCount(account.id) ||
    typeof account.group !== "string" ||
    typeof account.name !== "string" ||
    typeof account.username !== "string" ||
    !isClassList(account.classes)
  )
    throw new AccountError("unavailable");
  heardPlace(account.id, data);
  return { account: account as unknown as Account, ...onlineCopy(data) };
}

export const getMe = async (): Promise<Me> => meIn(await send("/api/me", "GET"));

/** The form in the page. `key` comes from keyOf(); the password itself is never sent. */
export const signInWithKey = async (
  username: string,
  key: string,
  place: { touch: boolean; icon: boolean },
): Promise<Me> => {
  newSignIn();
  return meIn(await send("/api/session", "POST", { username, key, place }));
};

export async function putProgress(
  body: {
    account: number;
    baseRevision: number;
    progress: string;
    updatedAt: number;
    totals: Totals;
  },
  keepalive = false,
): Promise<PutResult> {
  const response = await send("/api/progress", "PUT", body, keepalive);
  if (response.status === 409) {
    const data = await jsonObject(response);
    if (data?.error !== "conflict")
      throw new AccountError(errorKind(409, data?.error));
    return { status: "conflict", ...onlineCopy(data) };
  }
  if (!response.ok) throw await failure(response);
  const data = await jsonObject(response);
  if (!data || !isCount(data.revision)) throw new AccountError("unavailable");
  heardPlace(body.account, data);
  return { status: "saved", revision: data.revision };
}

export interface BoardPlace {
  name: string;
  solved: number;
  own: boolean;
}
export interface Board {
  name: string;
  // So many places are shown at most.
  size: number;
  places: BoardPlace[];
  // The caller can come onto this board.
  counted: boolean;
}
export interface Boards {
  // Null for staff.
  hidden: boolean | null;
  solved: number | null;
  classes: Board[];
  // Null for a teacher.
  all: Board | null;
}
const isBoard = (value: unknown): value is Board =>
  isRecord(value) &&
  typeof value.name === "string" &&
  isCount(value.size) &&
  typeof value.counted === "boolean" &&
  Array.isArray(value.places) &&
  value.places.every((p) => isRecord(p) && typeof p.name === "string" && isCount(p.solved) && typeof p.own === "boolean");
/** The leaderboards of this week. */
export async function getBoard(): Promise<Boards> {
  const response = await send("/api/board", "GET");
  if (!response.ok) throw await failure(response);
  const data = await jsonObject(response);
  if (
    !data ||
    (data.hidden !== null && typeof data.hidden !== "boolean") ||
    (data.solved !== null && !isCount(data.solved)) ||
    !Array.isArray(data.classes) ||
    !data.classes.every(isBoard) ||
    (data.all !== null && !isBoard(data.all))
  )
    throw new AccountError("unavailable");
  return { hidden: data.hidden, solved: data.solved, classes: data.classes, all: data.all };
}
/** Whether the other students see the name of this one. */
export async function putBoard(body: { account: number; hidden: boolean }): Promise<void> {
  const response = await send("/api/board", "PUT", body);
  if (!response.ok) throw await failure(response);
}

/**
 * `v` is the value that the home made for a sign-out that started there. Gives the way over the
 * second address of the home, when there is one and this page has to go there.
 */
export async function endSession(v?: string): Promise<string | undefined> {
  const response = await send("/api/signout", "POST", v === undefined ? {} : { v });
  if (!response.ok) throw await failure(response);
  // The session has ended, whatever the body says.
  const data = response.status === 204 ? undefined : await jsonObject(response).catch(() => undefined);
  return typeof data?.url === "string" && data.url.startsWith("https://") ? data.url : undefined;
}

export interface PushAddress {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface OnlineReminder {
  on: boolean;
  // After local midnight.
  minute: number;
  // The time zone that the reminder follows; null when it is off.
  zone: string | null;
  // The public key that a browser needs to make an address.
  key: string;
  // The push service has ended the address, and the student has not switched the reminder off.
  ended: boolean;
}
/** The daily reminder of this device. */
export async function getReminder(): Promise<OnlineReminder> {
  const response = await send("/api/reminder", "GET");
  if (!response.ok) throw await failure(response);
  const data = await jsonObject(response);
  if (typeof data?.on !== "boolean" || !isCount(data.minute) || typeof data.key !== "string" || (data.zone !== null && typeof data.zone !== "string"))
    throw new AccountError("unavailable");
  return { on: data.on, minute: data.minute, zone: data.zone, key: data.key, ended: data.ended === true };
}
/** `address`: null switches the reminder off here, and the service forgets the old address. */
export async function putReminder(body: {
  account: number;
  minute: number;
  zone: string;
  address: PushAddress | null;
}): Promise<void> {
  const response = await send("/api/reminder", "PUT", body);
  if (!response.ok) throw await failure(response);
}

/** For staff: the progress of their students. */
export async function getTeacher(): Promise<Record<string, unknown>> {
  const response = await send("/api/teacher", "GET");
  if (!response.ok) throw await failure(response);
  const data = await jsonObject(response);
  if (!data) throw new AccountError("unavailable");
  return data;
}
