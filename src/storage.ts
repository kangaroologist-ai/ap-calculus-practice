import { openDB } from "idb";
import type { AccountRecord } from "./account";
import type { AppState, Progress, Session } from "./progress";
import { migrateProgress, LATEST_FORMAT } from "./migrate";
import { hasLearningProgress, OtherTabError, signInOf, type SyncMark } from "./sync";
import { serverTime } from "./account-api";
import { SKILLS } from "./catalog";
import type { PortableProgress } from "./transfer";
let dbPromise: ReturnType<typeof openDB> | undefined;
const db = () =>
  (dbPromise ??= openDB("derivative-studio", 1, {
    upgrade(db) {
      db.createObjectStore("state");
    },
  }));
// A page of an older version can still be open in another tab, and it cannot be
// changed. It reads and writes "current", "backup", "pre-migration" and "account".
// This version keeps its own state, backup and account under names that the older
// page does not know. The account of an older page holds a login code, which this
// version never reads. It writes "current" too, so that an older page that starts
// later refuses it; an older state in "current" is therefore news from an older page.
const LATEST = "latest";
const BACKUP = "latest-backup";
const ACCOUNT = "user";
// The account record of 1.6.1, which signed in with a login code.
const CODE_ACCOUNT = "latest-account";
// Practice that left the page before it was saved online, one copy for each account.
const ASIDE = "aside:";
// The copy that a student chose against before the sign-in was complete, one for each account.
// It is offered to that account only and goes when the account leaves.
const KEPT = "kept:";
// The account whose session ended last, for the other tabs: they say so too.
const ENDED = "ended";
const ASIDE_MS = 180 * 24 * 60 * 60 * 1000;
// The last state that both pages shared: the one from before the update, or the
// first saved state on a new device. A page of 1.6.0 uses the names above too, and
// it replaces newer progress without a look. It saves nothing and asks for a reload
// when LATEST is there and BEFORE is not, so BEFORE only holds `false`, which it
// reads as missing, and the state has a name that it does not know. LATEST is never
// missing: it is empty when there is no progress. Every page clears BEFORE at sign-out.
const BEFORE = "pre-migration";
const BEFORE_STATE = "before-update";
const EMPTY = {};
// The last state of an older page that this version has dealt with.
const OLDER = "older-page";
// Set by a sign-out in this version, because an older page can still hold what was
// cleared: everything it saves when it was signed in too, else its state until then.
const SIGNED_OUT = "signed-out";
interface SignOut {
  at: number;
  olderPageToo: boolean;
}
// Kept without a name: the key says whose it is. `at` is the time of the server, never of the
// device, whose clock can be years off.
export interface AsideCopy {
  progress: Progress;
  mark?: SyncMark;
  at?: number;
}
interface KeptCopy {
  progress: Progress;
  at?: number;
}
// A later version with a new format or more skills has to take new names for its
// state, backup and account; then a page of this version is the older page.
type Stored =
  | AppState
  | AccountRecord
  | AsideCopy
  | KeptCopy
  | { id: number }
  | SignOut
  | typeof EMPTY
  | false;
type Store = {
  get(key: string): Promise<unknown>;
  put(value: Stored, key: string): Promise<unknown>;
  delete(key: string): Promise<unknown>;
  getAllKeys(): Promise<unknown[]>;
};
const stateIn = async (store: Store, key: string) =>
  (await store.get(key)) as AppState | undefined;
const accountIn = async (store: Store) =>
  (await store.get(ACCOUNT)) as AccountRecord | undefined;
async function latestIn(store: Store): Promise<AppState | undefined> {
  const latest = await stateIn(store, LATEST);
  return latest?.progress ? latest : undefined;
}
async function beforeIn(store: Store): Promise<AppState | undefined> {
  const before = await store.get(BEFORE);
  return before === false
    ? stateIn(store, BEFORE_STATE)
    : (before as AppState | undefined);
}
async function putBefore(store: Store, s: AppState) {
  await store.put(s, BEFORE_STATE);
  await store.put(false, BEFORE);
}
async function stopVersion160(store: Store) {
  const before = await store.get(BEFORE);
  if (before) await putBefore(store, before as AppState);
  if (!(await store.get(LATEST))) await store.put(EMPTY, LATEST);
}
const practisedAt = (s: AppState | undefined) => s?.progress?.updatedAt ?? 0;
const hasLearned = (s: AppState) =>
  !!s.progress && hasLearningProgress(s.progress);
// Written by an older version: a lower format, or the same format with fewer skills.
function isOlder(a: AppState, b: AppState): boolean {
  const format = (s: AppState) => s.progress?.formatVersion ?? 0,
    skills = (s: AppState) => s.progress?.skillCount ?? 0;
  return (
    format(a) < format(b) || (format(a) === format(b) && skills(a) < skills(b))
  );
}
async function clearedHere(store: Store, older: AppState): Promise<boolean> {
  const signOut = (await store.get(SIGNED_OUT)) as SignOut | undefined;
  return (
    !!signOut && (signOut.olderPageToo || practisedAt(older) <= signOut.at)
  );
}
// Whether only the older page was used since the update, so that its state goes on.
async function olderPageGoesOn(
  store: Store,
  older: AppState,
  before: AppState,
  own: AppState,
): Promise<boolean> {
  if (
    (await clearedHere(store, older)) ||
    practisedAt(older) === practisedAt(await stateIn(store, OLDER))
  )
    return false;
  // This version was the first one to save something here.
  if (!isOlder(before, own))
    return !hasLearned(own) && hasLearned(older) && !(await store.get(ACCOUNT));
  if (practisedAt(own) !== practisedAt(before)) return false;
  // One of several older pages can save progress from before the update. An older
  // copy goes on only when the student put it there: a download or an import has
  // its own id, and an import, a restore and a new start leave a backup.
  return (
    practisedAt(older) > practisedAt(before) ||
    (practisedAt(older) < practisedAt(before) &&
      ((!!older.lastImportedId &&
        older.lastImportedId !== before.lastImportedId) ||
        practisedAt(await stateIn(store, "backup")) >= practisedAt(before)))
  );
}
// New practice on an older page becomes the backup, once. Says whether it did now.
async function keepOlderPage(
  store: Store,
  older: AppState,
  own: AppState,
): Promise<boolean> {
  for (const known of [
    own,
    await beforeIn(store),
    await stateIn(store, OLDER),
  ])
    if (known && practisedAt(known) === practisedAt(older)) return false;
  await store.put(older, OLDER);
  // "Restore backup" is for the student of this page: not for somebody who signed
  // out here, and not for the student of a login code on the older page when an
  // account is signed in here, because nothing says that both are one person.
  const allowed =
    !((await store.get("account")) && (await accountIn(store))) &&
    !(await clearedHere(store, older));
  if (!hasLearned(older) || !allowed) return false;
  await store.put(older, BACKUP);
  return true;
}
export class SignedOutElsewhereError extends Error {
  constructor() {
    super("You signed out in another tab. Reload this page.");
    this.name = "SignedOutElsewhereError";
  }
}
// Every page clears BEFORE at sign-out, and an older page leaves LATEST behind.
async function refuseAfterSignOut(store: Store) {
  if ((await latestIn(store)) && (await store.get(BEFORE)) === undefined)
    throw new SignedOutElsewhereError();
}
// Several tabs of this version can be open (S1). This is what this tab last read or
// wrote: the text of LATEST and the sign-in of the account. When the records say
// something else, another tab has saved, and this tab goes on from there.
interface Known {
  state?: string;
  account?: AccountRecord;
}
export interface Newer {
  // Undefined after a sign-out in the other tab.
  state: AppState | undefined;
  account: AccountRecord | undefined;
}
const textOf = (s: AppState | undefined) => s && JSON.stringify(s);
async function learn(store: Store, tab: Known) {
  tab.state = textOf(await latestIn(store));
  tab.account = await accountIn(store);
}
async function newerIn(store: Store, tab: Known): Promise<Newer | undefined> {
  const state = await latestIn(store),
    account = await accountIn(store),
    // This page can itself be the older one, after a later update.
    later =
      !!state &&
      (state.progress.formatVersion > LATEST_FORMAT ||
        state.progress.skillCount > SKILLS.length);
  return later ||
    (textOf(state) === tab.state &&
      signInOf(account) === signInOf(tab.account) &&
      !!account?.question === !!tab.account?.question)
    ? undefined
    : { state, account };
}
async function refuseWhenNotNewest(store: Store, tab: Known) {
  await refuseAfterSignOut(store);
  if (await newerIn(store, tab)) throw new OtherTabError();
}
async function putState(store: Store, s: AppState) {
  const current = await stateIn(store, "current"),
    latest = await latestIn(store);
  if (current && isOlder(current, s)) {
    await keepOlderPage(store, current, s);
    // Both pages hold the same practice, for example after a download: the older
    // page can go on from here, as after an update.
    if (practisedAt(current) === practisedAt(s))
      await putBefore(store, current);
  }
  if (!(await beforeIn(store))) await putBefore(store, s);
  await store.put(s, "current");
  // This page can itself be the older one, after a later update.
  if (!latest || !isOlder(s, latest)) await store.put(s, LATEST);
}
// The state that the page of `next` saved last; an older page can have replaced
// "current", and after a later update "latest" is not of this page.
async function ownState(
  store: Store,
  next: AppState,
): Promise<AppState | undefined> {
  const current = await stateIn(store, "current"),
    latest = await latestIn(store);
  return latest &&
    !isOlder(next, latest) &&
    (!current || isOlder(current, latest))
    ? latest
    : current;
}
// Puts `next` in the place of this version's state, which becomes the backup. An
// empty state does not take the place of a backup that is there.
async function replaceWith(store: Store, next: AppState, backUp = true) {
  const own = await ownState(store, next),
    current = await stateIn(store, "current"),
    before = await beforeIn(store);
  let replaced = own;
  if (current && own && before && isOlder(current, own)) {
    // An unused page replaces what the student did on the older page.
    const goesOn = await olderPageGoesOn(store, current, before, own);
    if ((await keepOlderPage(store, current, own)) && goesOn)
      replaced = undefined;
  }
  if (
    replaced &&
    backUp &&
    (hasLearned(replaced) || !(await store.get(BACKUP)))
  )
    await store.put(replaced, BACKUP);
  await putState(store, next);
}
async function newestState(store: Store): Promise<AppState | undefined> {
  const current = await stateIn(store, "current"),
    latest = await latestIn(store),
    before = await beforeIn(store),
    ownBackup = await stateIn(store, BACKUP),
    // The older page signed out: what it saved after that is new.
    signedOutThere = !!latest && (!current || !before),
    // This version signed out, and the older page still holds that student.
    signedOutHere =
      !signedOutThere && !!current && (await clearedHere(store, current));
  let backup = signedOutHere ? undefined : await stateIn(store, "backup");
  if (latest && current && before) {
    if (!isOlder(current, latest)) return current;
    if (!(await olderPageGoesOn(store, current, before, latest))) {
      await keepOlderPage(store, current, latest);
      await store.put(latest, "current");
      return latest;
    }
    if (
      practisedAt(current) < practisedAt(before) &&
      practisedAt(backup) < practisedAt(before)
    )
      backup = latest;
  }
  if (!latest && current && signedOutHere) {
    await store.put(current, OLDER);
    await store.delete("current");
    return undefined;
  }
  // The first start of this version, or the older page goes on: its records are
  // taken over. After a sign-out there nothing of this version stays.
  const records: [string, Stored | undefined][] = [
    [LATEST, undefined],
    [OLDER, undefined],
    [BACKUP, backup ?? (signedOutThere ? undefined : ownBackup)],
  ];
  if (signedOutThere)
    records.push(
      [ACCOUNT, undefined],
      [SIGNED_OUT, undefined],
      [BEFORE_STATE, undefined],
    );
  for (const [key, value] of records)
    await (value ? store.put(value, key) : store.delete(key));
  return current;
}
// Copies go after 180 days, and only when the time of the server says so too: the clock of the
// device can be far ahead.
const expired = (at: number, serverNow: number) =>
  Date.now() - at > ASIDE_MS && serverNow - at > ASIDE_MS;
async function copyIn<T extends KeptCopy>(
  store: Store,
  key: string,
  serverNow: number | undefined,
): Promise<T | undefined> {
  const copy = (await store.get(key)) as T | undefined;
  if (!copy || serverNow === undefined) return copy;
  // Made before the server had given its time: the 180 days start now.
  if (copy.at === undefined) await store.put({ ...copy, at: serverNow }, key);
  else if (expired(copy.at, serverNow)) return void (await store.delete(key));
  return copy;
}
export function loadState(): Promise<AppState | undefined> {
  return write(async (store, tab) => {
    await store.delete(CODE_ACCOUNT);
    const state = await newestState(store);
    await stopVersion160(store);
    await learn(store, tab);
    return state;
  });
}
export function sweepCopies(serverNow: number | undefined): Promise<void> {
  return write(async (store) => {
    for (const key of await store.getAllKeys())
      if (
        typeof key === "string" &&
        (key.startsWith(ASIDE) || key.startsWith(KEPT))
      )
        await copyIn(store, key, serverNow);
  });
}
// The account that belongs to the state which this tab read last, from the same
// transaction: another tab can change both. loadState() comes first.
export function loadAccount(): Promise<AccountRecord | undefined> {
  return enqueue(async () => structuredClone(known.account));
}
// A sign-in starts from a device without an account. Any other save is about the
// sign-in that is stored: a late one must not bring back a student who signed out.
export function saveAccount(record: AccountRecord, signIn = false) {
  const snapshot = structuredClone(record);
  return write(async (store, tab) => {
    await refuseAfterSignOut(store);
    const stored = await accountIn(store);
    if (
      signIn
        ? stored || tab.account
        : !stored || signInOf(stored) !== signInOf(snapshot)
    )
      throw new OtherTabError();
    // Another window has saved practice since this page looked. The page has to see that before
    // it says whether there is practice to ask about.
    if (signIn && (await newerIn(store, tab))) throw new OtherTabError();
    // Another tab has synced since; the server only counts up.
    if (
      stored?.mark &&
      stored.mark.revision > (snapshot.mark?.revision ?? 0)
    )
      return;
    if (signIn) {
      // Before this sign-in the practice of a student who is signed in on the older
      // page could become the backup here; it is not for another student.
      const older = await stateIn(store, OLDER);
      if (
        older &&
        (await store.get("account")) &&
        practisedAt(older) === practisedAt(await stateIn(store, BACKUP))
      )
        await store.delete(BACKUP);
      await store.delete(ENDED);
    } else if (stored?.question) snapshot.question = true;
    // Only an answer ends the question, not a late save of another tab.
    else delete snapshot.question;
    await store.put(snapshot, ACCOUNT);
    if (signIn) tab.account = snapshot;
  });
}
// The stored account, which another tab can have synced; undefined when this tab
// does not have the newest progress or the account of the device.
export function accountOfNewest(): Promise<AccountRecord | undefined> {
  return write(async (store, tab) => {
    await refuseAfterSignOut(store);
    return (await newerIn(store, tab)) ? undefined : accountIn(store);
  });
}
export interface Left {
  // What the page shows now.
  state: AppState | undefined;
  // The practice was not saved online and is set aside for the next sign-in.
  aside: boolean;
  // That copy is in the memory of this page only, because nothing can be stored.
  unstored?: Progress;
  // The stored records of the account could not be cleared.
  stuck?: true;
}
// The account leaves the device: every local trace of it and its progress goes.
// Practice that is not online is set aside first. While the question is open the
// practice belongs to nobody, so it stays. `ended`: the session has ended by itself.
export function leaveAccount(record: AccountRecord, ended = false): Promise<Left> {
  return write(async (store, tab) => {
    const stored = await accountIn(store);
    // Another tab has done this already.
    if (!stored || signInOf(stored) !== signInOf(record))
      throw new OtherTabError();
    const state = await latestIn(store);
    await store.delete(KEPT + stored.id);
    if (ended) await store.put({ id: stored.id }, ENDED);
    else await store.delete(ENDED);
    if (stored.question) {
      await store.delete(ACCOUNT);
      await learn(store, tab);
      return { state, aside: false };
    }
    const aside =
      !!state &&
      hasLearned(state) &&
      stored.mark?.updatedAt !== state.progress.updatedAt;
    if (aside)
      await store.put(
        {
          progress: state.progress,
          ...(stored.mark ? { mark: stored.mark } : {}),
          at: serverTime(),
        },
        ASIDE + stored.id,
      );
    const last = (await store.get(SIGNED_OUT)) as SignOut | undefined;
    const signOut: SignOut = {
      at: Date.now(),
      olderPageToo: !!last?.olderPageToo || !!(await store.get("account")),
    };
    for (const key of ["current", "backup", "account", BEFORE])
      await store.delete(key);
    for (const key of [BEFORE_STATE, BACKUP, ACCOUNT, OLDER])
      await store.delete(key);
    await store.put(EMPTY, LATEST);
    await store.put(signOut, SIGNED_OUT);
    await learn(store, tab);
    return { state: undefined, aside };
  });
}
export function readAside(
  id: number,
  serverNow?: number,
): Promise<AsideCopy | undefined> {
  return write(async (store) => copyIn<AsideCopy>(store, ASIDE + id, serverNow));
}
/** The sign-in that is stored now; another tab can have replaced the one of this tab. */
export function storedSignIn(): Promise<string | undefined> {
  return write(async (store) => signInOf(await accountIn(store)));
}
/** Whether another tab saw the session of this account end, and whether it set practice aside. */
export function endedElsewhere(
  id: number,
): Promise<{ aside: boolean } | undefined> {
  return write(async (store) =>
    ((await store.get(ENDED)) as { id: number } | undefined)?.id === id
      ? { aside: !!(await store.get(ASIDE + id)) }
      : undefined,
  );
}
/** The copy that the student of this account chose against. */
export function keepCopy(id: number, p: PortableProgress): Promise<void> {
  const { exportedAt, ...progress } = p;
  return write(async (store) => {
    await store.put({ progress, at: serverTime() }, KEPT + id);
  });
}
export function hasKeptCopy(id: number): Promise<boolean> {
  return write(async (store) => !!(await store.get(KEPT + id)));
}
export function forgetKeptCopy(id: number): Promise<void> {
  return write(async (store) => {
    await store.delete(KEPT + id);
  });
}
export function hasBackup(): Promise<boolean> {
  return write(async (store) => !!(await stateIn(store, BACKUP)));
}
// The kept copy and the state change places. Only for the account that it belongs to.
export function restoreKept(id: number): Promise<AppState> {
  return write(async (store, tab) => {
    await refuseWhenNotNewest(store, tab);
    const copy = (await store.get(KEPT + id)) as KeptCopy | undefined;
    if (!copy || (await accountIn(store))?.id !== id)
      throw Error("There is no saved backup to restore.");
    const restored = validateLocalState({
      version: 1,
      progress: copy.progress,
    }).state;
    const own = await ownState(store, restored);
    await replaceWith(store, restored, false);
    if (own)
      await store.put({ progress: own.progress, at: serverTime() }, KEPT + id);
    else await store.delete(KEPT + id);
    await learn(store, tab);
    return restored;
  });
}
export function dropAside(id: number): Promise<void> {
  return write(async (store) => {
    await store.delete(ASIDE + id);
  });
}
// The answer to "Is this practice yours?": the record keeps no question from now on.
// `instead` is the answer "No": that copy takes the place of the practice, which becomes
// the backup, in the same transaction, so that practice which was declined never goes online.
// Gives the new state then.
export function answerQuestion(
  record: AccountRecord,
  instead?: { progress: PortableProgress; id: string; mark?: SyncMark },
): Promise<AppState | undefined> {
  const snapshot = structuredClone(record);
  return write(async (store, tab) => {
    await refuseWhenNotNewest(store, tab);
    const stored = await accountIn(store);
    if (!stored?.question || signInOf(stored) !== signInOf(snapshot))
      throw new OtherTabError();
    delete snapshot.question;
    let next: AppState | undefined;
    if (instead) {
      const { exportedAt, ...progress } = instead.progress;
      next = { version: 1, progress, lastImportedId: instead.id };
      await replaceWith(store, next);
      if (instead.mark) snapshot.mark = instead.mark;
    }
    await store.put(snapshot, ACCOUNT);
    await learn(store, tab);
    return next;
  });
}
type StorageNavigator = {
  storage?: {
    persisted?: () => Promise<boolean>;
    persist?: () => Promise<boolean>;
  };
};
export async function requestPersistentStorage(
  nav: StorageNavigator | undefined = globalThis.navigator,
): Promise<boolean> {
  try {
    const storage = nav?.storage;
    if (!storage?.persisted) return false;
    if (await storage.persisted()) return true;
    if (!storage.persist) return false;
    return await storage.persist();
  } catch {
    return false;
  }
}
let writes: Promise<unknown> = Promise.resolve();
function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const next = writes.then(operation);
  writes = next.catch(() => {});
  return next;
}
let known: Known = {};
// One change of the stored records: all of it, or nothing when it throws.
function write<T>(
  operation: (store: Store, tab: Known) => Promise<T>,
): Promise<T> {
  return enqueue(async () => {
    const tx = (await db()).transaction("state", "readwrite"),
      tab = { ...known };
    let result: T;
    try {
      result = await operation(tx.store, tab);
    } catch (error) {
      try {
        tx.abort();
      } catch {
        /* A failed write has ended the transaction already. */
      }
      await tx.done.catch(() => {});
      throw error;
    }
    await tx.done;
    known = tab;
    return result;
  });
}
export function validateLocalState(s: AppState): {
  state: AppState;
  migrated: boolean;
  from: number;
} {
  if (!s || s.version !== 1)
    throw Error(
      "This saved progress version is not supported. It has not been changed.",
    );
  const { progress, from } = migrateProgress(s.progress);
  const state = { ...s, progress };
  // Format 3 had the same questions, all of them Derivatives. The sessions of
  // older formats have other questions and rules, so they end.
  if (from === 3 && s.session)
    state.session = { ...(s.session as Session), strand: "derivatives" };
  else if (from !== LATEST_FORMAT) delete state.session;
  return {
    state,
    migrated: JSON.stringify(state) !== JSON.stringify(s),
    from,
  };
}
// Gives the state to go on with: another tab can have migrated and saved it first, or
// the student has signed out there since, and nothing is left.
export function commitMigration(
  before: AppState,
  after: AppState,
  formatUpgrade: boolean,
): Promise<AppState | undefined> {
  return write(async (store, tab) => {
    const newer = await newerIn(store, tab);
    await learn(store, tab);
    if (newer) return newer.state;
    const original = await beforeIn(store);
    if (formatUpgrade || original === undefined || isOlder(before, after))
      await putBefore(store, before);
    await putState(store, after);
    await learn(store, tab);
    return after;
  });
}
// One save of the page. `change` runs inside the transaction, so no other tab comes
// between, and gets what another tab saved since this one last looked. It gives the
// state to save, if any, and says whether the page goes on from `newer`.
export function updateState(
  change: (newer: Newer | undefined) => { taken?: boolean; save?: AppState },
): Promise<void> {
  return write(async (store, tab) => {
    await refuseAfterSignOut(store);
    await stopVersion160(store);
    const newer = await newerIn(store, tab),
      { taken, save } = change(newer);
    if (taken) await learn(store, tab);
    if (!save) return;
    const next = structuredClone(save),
      current = await stateIn(store, "current");
    const before = (await beforeIn(store)) ?? next;
    // This page was not used, so the practice of the older page stays for the next start.
    if (
      current &&
      isOlder(current, next) &&
      (await olderPageGoesOn(store, current, before, next))
    )
      return;
    await putState(store, next);
    await learn(store, tab);
  });
}
// A tab that is not up to date writes nothing.
export function saveState(s: AppState) {
  const snapshot = structuredClone(s);
  return updateState((newer) => (newer ? {} : { save: snapshot }));
}
// The conflict prompt keeps the copy that loses as the backup.
export function saveBackup(p: PortableProgress, stillRight = () => true) {
  const { exportedAt, ...progress } = p;
  const snapshot: AppState = { version: 1, progress };
  return write(async (store, tab) => {
    await refuseWhenNotNewest(store, tab);
    if (!stillRight()) throw new OtherTabError();
    await store.put(snapshot, BACKUP);
  });
}
// `keepBackup` false: the replaced state is already online (or empty), so the
// existing backup, which may hold a copy the student chose against, stays.
// `stillRight` runs inside the transaction: the page can have changed since it decided.
export function replaceState(
  p: PortableProgress,
  id: string,
  keepBackup = true,
  stillRight = () => true,
): Promise<AppState> {
  return write(async (store, tab) => {
    await refuseWhenNotNewest(store, tab);
    if (!stillRight()) throw new OtherTabError();
    const { exportedAt, ...progress } = p;
    const next: AppState = { version: 1, progress, lastImportedId: id };
    const old = await ownState(store, next);
    if (
      old?.lastImportedId === id &&
      !old.session &&
      !old.parked &&
      JSON.stringify(old.progress) === JSON.stringify(progress)
    )
      return old;
    await replaceWith(store, next, keepBackup);
    await learn(store, tab);
    return next;
  });
}
export function restoreBackup(): Promise<AppState> {
  return write(async (store, tab) => {
    await refuseWhenNotNewest(store, tab);
    const backup = await stateIn(store, BACKUP);
    if (!backup) throw Error("There is no saved backup to restore.");
    const restored = validateLocalState(backup).state;
    // The two states change places, also when this page's state is empty.
    await store.delete(BACKUP);
    await replaceWith(store, restored);
    await learn(store, tab);
    return restored;
  });
}
export function resetState(s: AppState) {
  const snapshot = structuredClone(s);
  return write(async (store, tab) => {
    await refuseWhenNotNewest(store, tab);
    await replaceWith(store, snapshot);
    await learn(store, tab);
  });
}
