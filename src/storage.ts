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
// The last state that both pages shared: the one from before the update, or the
// first saved state on a new device.
const BEFORE = "pre-migration";
// The last state of an older page that this version has dealt with.
const OLDER = "older-page";
// Set by a sign-out in this version, because an older page can still hold what was
// cleared: everything it saves when it was signed in too, else its state until then.
const SIGNED_OUT = "signed-out";
interface SignOut {
  at: number;
  olderPageToo: boolean;
}
// A later version with a new format or more skills has to take new names for its
// state, backup and account; then a page of this version is the older page.
type Stored = AppState | AccountRecord | SignOut;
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
    await stateIn(store, BEFORE),
    await stateIn(store, OLDER),
  ])
    if (known && practisedAt(known) === practisedAt(older)) return false;
  await store.put(older, OLDER);
  // "Restore backup" is for the student of this page, not for another one who is
  // signed in on the older page (that practice is online) or who signed out here.
  const theirs = (await store.get("account")) as AccountRecord | undefined,
    ours = (await store.get(ACCOUNT)) as AccountRecord | undefined;
  const allowed =
    theirs && ours
      ? theirs.code === ours.code
      : !(await clearedHere(store, older));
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
  if ((await store.get(LATEST)) && !(await store.get(BEFORE)))
    throw new SignedOutElsewhereError();
}
async function putState(store: Store, s: AppState) {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, LATEST);
  if (current && isOlder(current, s)) {
    await keepOlderPage(store, current, s);
    // Both pages hold the same practice, for example after a download: the older
    // page can go on from here, as after an update.
    if (practisedAt(current) === practisedAt(s))
      await store.put(current, BEFORE);
  }
  if (!(await store.get(BEFORE))) await store.put(s, BEFORE);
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
    latest = await stateIn(store, LATEST);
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
    before = await stateIn(store, BEFORE);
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
    latest = await stateIn(store, LATEST),
    before = await stateIn(store, BEFORE),
    ownBackup = await stateIn(store, BACKUP),
    ownAccount = (await store.get(ACCOUNT)) as AccountRecord | undefined,
    // The older page signed out: what it saved after that is new.
    signedOutThere = !!latest && (!current || !before),
    // This version signed out, and the older page still holds that student.
    signedOutHere =
      !signedOutThere && !!current && (await clearedHere(store, current));
  const account = signedOutHere
    ? undefined
    : ((await store.get("account")) as AccountRecord | undefined);
  let backup = signedOutHere ? undefined : await stateIn(store, "backup");
  if (latest && current && before) {
    if (!isOlder(current, latest)) return current;
    if (!(await olderPageGoesOn(store, current, before, latest))) {
      // A sign-in on the older page holds here too. Its mark speaks of the older
      // page's progress, so the first sync compares the two copies.
      if (!ownAccount && account) {
        const { mark: _, ...unmarked } = account;
        await store.put(unmarked, ACCOUNT);
      }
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
    [ACCOUNT, account ?? (signedOutThere ? undefined : ownAccount)],
  ];
  if (signedOutThere) records.push([SIGNED_OUT, undefined]);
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
    // Before this sign-in the practice of a student who is signed in on the older
    // page could become the backup here; it is not for another student.
    const theirs = (await store.get("account")) as AccountRecord | undefined,
      older = await stateIn(store, OLDER);
    if (
      older &&
      theirs &&
      theirs.code !== snapshot.code &&
      practisedAt(older) === practisedAt(await stateIn(store, BACKUP))
    )
      await store.delete(BACKUP);
    await store.put(snapshot, ACCOUNT);
  });
}
// Sign-out removes every local trace of the account and its progress.
export function clearDevice() {
  return write(async (store) => {
    const last = (await store.get(SIGNED_OUT)) as SignOut | undefined;
    const signOut: SignOut = {
      at: Date.now(),
      olderPageToo: !!last?.olderPageToo || !!(await store.get("account")),
    };
    for (const key of ["current", "backup", "account", BEFORE])
      await store.delete(key);
    for (const key of [LATEST, BACKUP, ACCOUNT, OLDER]) await store.delete(key);
    await store.put(signOut, SIGNED_OUT);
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
      before = (await stateIn(store, BEFORE)) ?? snapshot;
    // This page was not used, so the practice of the older page stays for the next start.
    if (
      current &&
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
    return next;
  });
}
export function restoreBackup(): Promise<AppState> {
  return write(async (store) => {
    await refuseAfterSignOut(store);
    const backup = await stateIn(store, BACKUP);
    if (!backup) throw Error("There is no saved backup to restore.");
    const restored = validateLocalState(backup).state;
    // The two states change places, also when this page's state is empty.
    await store.delete(BACKUP);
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
