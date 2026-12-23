import { openDB } from "idb";
import type { AccountRecord } from "./account";
import type { AppState, Session } from "./progress";
import { migrateProgress, LATEST_FORMAT } from "./migrate";
import { hasLearningProgress } from "./sync";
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
// page does not know. It writes "current" too, so that an older page that starts
// later refuses it; an older state in "current" is therefore news from an older page.
const LATEST = "latest";
const BACKUP = "latest-backup";
const ACCOUNT = "latest-account";
// The state from before the last update, or the first saved state on a new device.
const BEFORE = "pre-migration";
// The last state of an older page that this version has dealt with.
const OLDER = "older-page";
type Stored = AppState | AccountRecord;
type Store = {
  get(key: string): Promise<unknown>;
  put(value: Stored, key: string): Promise<unknown>;
  delete(key: string): Promise<unknown>;
};
const stateIn = async (store: Store, key: string) =>
  (await store.get(key)) as AppState | undefined;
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
// Whether only the older page was used since the update, so that its state goes on.
async function olderPageGoesOn(
  store: Store,
  older: AppState,
  before: AppState,
  own: AppState,
): Promise<boolean> {
  if (isOlder(before, own))
    return (
      practisedAt(own) === practisedAt(before) &&
      (practisedAt(older) > practisedAt(before) ||
        // An imported copy can be older than the progress that it replaced.
        (!!older.lastImportedId &&
          older.lastImportedId !== before.lastImportedId))
    );
  // This version was the first one to save something here.
  return !hasLearned(own) && hasLearned(older) && !(await store.get(ACCOUNT));
}
// New practice on an older page becomes the backup, once.
async function keepOlderPage(store: Store, older: AppState, own: AppState) {
  for (const known of [
    own,
    await stateIn(store, BEFORE),
    await stateIn(store, OLDER),
  ])
    if (known && practisedAt(known) === practisedAt(older)) return;
  await store.put(older, OLDER);
  // Not when another student is signed in there: "Restore backup" is for this one.
  const [theirs, ours] = (await Promise.all(
    ["account", ACCOUNT].map((key) => store.get(key)),
  )) as (AccountRecord | undefined)[];
  if (hasLearned(older) && (!theirs || !ours || theirs.code === ours.code))
    await store.put(older, BACKUP);
}
// Every page clears BEFORE at sign-out, and an older page leaves LATEST behind.
async function refuseAfterSignOut(store: Store) {
  if ((await store.get(LATEST)) && !(await store.get(BEFORE)))
    throw Error("You signed out in another tab. Reload this page.");
}
// The state that this version saved last; an older page can have replaced "current".
async function ownState(store: Store): Promise<AppState | undefined> {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, LATEST);
  return latest && (!current || isOlder(current, latest)) ? latest : current;
}
async function putState(store: Store, s: AppState) {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, LATEST);
  if (current && isOlder(current, s)) await keepOlderPage(store, current, s);
  if (!(await store.get(BEFORE))) await store.put(s, BEFORE);
  await store.put(s, "current");
  // This page can itself be the older one, after a later update.
  if (!latest || !isOlder(s, latest)) await store.put(s, LATEST);
}
// Puts `next` in the place of this version's state, which becomes the backup.
async function replaceWith(store: Store, next: AppState, backUp = true) {
  const own = await ownState(store),
    current = await stateIn(store, "current");
  if (current && own && isOlder(current, own))
    await keepOlderPage(store, current, own);
  if (own && backUp) await store.put(own, BACKUP);
  await putState(store, next);
}
async function newestState(store: Store): Promise<AppState | undefined> {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, LATEST),
    before = await stateIn(store, BEFORE),
    account = (await store.get("account")) as AccountRecord | undefined,
    ownAccount = (await store.get(ACCOUNT)) as AccountRecord | undefined;
  const ownBackup = await stateIn(store, BACKUP);
  let backup = await stateIn(store, "backup");
  if (latest && current && before) {
    if (!isOlder(current, latest)) return current;
    if (!(await olderPageGoesOn(store, current, before, latest))) {
      await keepOlderPage(store, current, latest);
      await store.put(latest, "current");
      // A sign-in on the older page holds here too. Its mark speaks of the older
      // page's progress, so the first sync compares the two copies.
      if (!ownAccount && account) {
        const { mark: _, ...unmarked } = account;
        await store.put(unmarked, ACCOUNT);
      }
      return latest;
    }
    if (practisedAt(current) < practisedAt(before)) backup = latest;
  }
  // The first start of this version, or the older page goes on: its records are
  // taken over. After a sign-out there nothing of this version stays.
  const signedOut = !!latest && (!current || !before);
  const records: [string, Stored | undefined][] = [
    [LATEST, undefined],
    [OLDER, undefined],
    [BACKUP, backup ?? (signedOut ? undefined : ownBackup)],
    [ACCOUNT, account ?? (signedOut ? undefined : ownAccount)],
  ];
  for (const [key, value] of records)
    await (value ? store.put(value, key) : store.delete(key));
  return current;
}
export function loadState(): Promise<AppState | undefined> {
  return write(newestState);
}
// loadState() comes first: it decides whose account goes on.
export function loadAccount(): Promise<AccountRecord | undefined> {
  return enqueue(async () => (await db()).get("state", ACCOUNT));
}
export function saveAccount(record: AccountRecord) {
  const snapshot = structuredClone(record);
  return write(async (store) => {
    await refuseAfterSignOut(store);
    await store.put(snapshot, ACCOUNT);
  });
}
// Sign-out removes every local trace of the account and its progress.
export function clearDevice() {
  return write(async (store) => {
    for (const key of ["current", "backup", "account", BEFORE])
      await store.delete(key);
    for (const key of [LATEST, BACKUP, ACCOUNT, OLDER]) await store.delete(key);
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
// One change of the stored records: all of it, or nothing when it throws.
function write<T>(operation: (store: Store) => Promise<T>): Promise<T> {
  return enqueue(async () => {
    const tx = (await db()).transaction("state", "readwrite");
    let result: T;
    try {
      result = await operation(tx.store);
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
export function commitMigration(
  before: AppState,
  after: AppState,
  formatUpgrade: boolean,
) {
  return write(async (store) => {
    const original = await store.get(BEFORE);
    if (formatUpgrade || original === undefined || isOlder(before, after))
      await store.put(before, BEFORE);
    await putState(store, after);
  });
}
export function saveState(s: AppState) {
  const snapshot = structuredClone(s);
  return write(async (store) => {
    await refuseAfterSignOut(store);
    const current = await stateIn(store, "current"),
      before = await stateIn(store, BEFORE);
    // This page was not used, so the practice of the older page stays for the next start.
    if (
      current &&
      before &&
      isOlder(current, snapshot) &&
      (await olderPageGoesOn(store, current, before, snapshot))
    )
      return;
    await putState(store, snapshot);
  });
}
// The conflict prompt keeps the copy that loses as the backup.
export function saveBackup(p: PortableProgress) {
  const { exportedAt, ...progress } = p;
  const snapshot: AppState = { version: 1, progress };
  return write(async (store) => {
    await store.put(snapshot, BACKUP);
  });
}
// `keepBackup` false: the replaced state is already online (or empty), so the
// existing backup, which may hold a copy the student chose against, stays.
export function replaceState(
  p: PortableProgress,
  id: string,
  keepBackup = true,
): Promise<AppState> {
  return write(async (store) => {
    await refuseAfterSignOut(store);
    const old = await ownState(store);
    const { exportedAt, ...progress } = p;
    if (
      old?.lastImportedId === id &&
      !old.session &&
      !old.parked &&
      JSON.stringify(old.progress) === JSON.stringify(progress)
    )
      return old;
    const next: AppState = { version: 1, progress, lastImportedId: id };
    await replaceWith(store, next, keepBackup);
    return next;
  });
}
export function restoreBackup(): Promise<AppState> {
  return write(async (store) => {
    await refuseAfterSignOut(store);
    const backup = await stateIn(store, BACKUP);
    if (!backup) throw Error("There is no saved backup to restore.");
    const restored = validateLocalState(backup).state;
    await replaceWith(store, restored);
    return restored;
  });
}
export function resetState(s: AppState) {
  const snapshot = structuredClone(s);
  return write(async (store) => {
    await refuseAfterSignOut(store);
    await replaceWith(store, snapshot);
  });
}
