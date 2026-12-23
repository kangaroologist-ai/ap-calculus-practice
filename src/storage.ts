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
// Every save writes the state twice, under "current" and "latest". A page of an
// older version that is still open in another tab knows only "current" and saves
// its own state there. Then "latest" still holds the newer progress, and the next
// start decides which of the two goes on (newestState).
const LATEST = "latest";
// The state from before the last update, or the first saved state of a new
// device. Every page clears it at sign-out, so without it "latest" is a leftover.
const BEFORE = "pre-migration";
type Store = {
  get(key: string): Promise<unknown>;
  put(value: AppState | AccountRecord, key: string): Promise<unknown>;
  delete(key: string): Promise<unknown>;
};
const stateIn = async (store: Store, key: string) =>
  (await store.get(key)) as AppState | undefined;
const practisedAt = (s: AppState | undefined) => s?.progress?.updatedAt;
// Written by an older version: a lower format, or the same format with fewer skills.
function isOlder(a: AppState, b: AppState): boolean {
  const format = (s: AppState) => s.progress?.formatVersion ?? 0,
    skills = (s: AppState) => s.progress?.skillCount ?? 0;
  return (
    format(a) < format(b) || (format(a) === format(b) && skills(a) < skills(b))
  );
}
// Practice on an older page after the update stays as the backup. An empty state
// does not: that page has put what it replaced there itself.
async function backUpOlderPage(store: Store, current: AppState) {
  if (
    practisedAt(current) !== practisedAt(await stateIn(store, BEFORE)) &&
    current.progress &&
    hasLearningProgress(current.progress)
  )
    await store.put(current, "backup");
}
async function putState(store: Store, s: AppState) {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, LATEST);
  if (current && isOlder(current, s)) await backUpOlderPage(store, current);
  if (!(await store.get(BEFORE))) await store.put(s, BEFORE);
  await store.put(s, "current");
  // This page can be the older one, after a later update.
  if (!latest || !isOlder(s, latest)) await store.put(s, LATEST);
}
async function newestState(store: Store): Promise<AppState | undefined> {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, LATEST),
    before = await stateIn(store, BEFORE);
  if (!latest) return current;
  // An older page signed out here; it does not know "latest".
  if (!current || !before) {
    await store.delete(LATEST);
    return current;
  }
  if (!isOlder(current, latest)) return current;
  const updated = practisedAt(before) ?? 0;
  // Only the older page was used after the update, so its state goes on.
  if (
    isOlder(before, latest) &&
    practisedAt(latest) === updated &&
    (practisedAt(current) ?? 0) > updated
  )
    return current;
  await backUpOlderPage(store, current);
  if (practisedAt(current) !== updated) {
    // The older page can have saved its practice online. The mark then speaks of
    // that copy, and `latest` would replace it without a question.
    const account = (await store.get("account")) as AccountRecord | undefined;
    if (account?.mark && account.mark.updatedAt !== practisedAt(latest)) {
      const { mark: _, ...unmarked } = account;
      await store.put(unmarked, "account");
    }
  }
  await store.put(latest, "current");
  return latest;
}
export function loadState(): Promise<AppState | undefined> {
  return enqueue(async () => {
    const tx = (await db()).transaction("state", "readwrite");
    const state = await newestState(tx.store);
    await tx.done;
    return state;
  });
}
export function loadAccount(): Promise<AccountRecord | undefined> {
  return enqueue(async () => (await db()).get("state", "account"));
}
export function saveAccount(record: AccountRecord) {
  const snapshot = structuredClone(record);
  return enqueue(async () => {
    await (await db()).put("state", snapshot, "account");
  });
}
// Sign-out removes every local trace of the account and its progress.
export function clearDevice() {
  return enqueue(async () => {
    const d = await db(),
      tx = d.transaction("state", "readwrite");
    for (const key of ["current", LATEST, "backup", BEFORE, "account"])
      await tx.store.delete(key);
    await tx.done;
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
  return enqueue(async () => {
    const tx = (await db()).transaction("state", "readwrite");
    const original = await tx.store.get(BEFORE);
    if (formatUpgrade || original === undefined || isOlder(before, after))
      await tx.store.put(before, BEFORE);
    await putState(tx.store, after);
    await tx.done;
  });
}
export function saveState(s: AppState) {
  const snapshot = structuredClone(s);
  return enqueue(async () => {
    const tx = (await db()).transaction("state", "readwrite");
    await putState(tx.store, snapshot);
    await tx.done;
  });
}
// The conflict prompt keeps the copy that loses in `backup`.
export function saveBackup(p: PortableProgress) {
  const { exportedAt, ...progress } = p;
  const snapshot: AppState = { version: 1, progress };
  return enqueue(async () => {
    await (await db()).put("state", snapshot, "backup");
  });
}
// `keepBackup` false: the replaced state is already online (or empty), so the
// existing backup, which may hold a copy the student chose against, stays.
export function replaceState(
  p: PortableProgress,
  id: string,
  keepBackup = true,
): Promise<AppState> {
  return enqueue(async () => {
    const d = await db(),
      tx = d.transaction("state", "readwrite"),
      old = (await tx.store.get("current")) as AppState | undefined;
    const { exportedAt, ...progress } = p;
    if (
      old?.lastImportedId === id &&
      !old.session &&
      !old.parked &&
      JSON.stringify(old.progress) === JSON.stringify(progress)
    ) {
      await tx.done;
      return old;
    }
    const next: AppState = { version: 1, progress, lastImportedId: id };
    if (old && keepBackup) await tx.store.put(old, "backup");
    await putState(tx.store, next);
    await tx.done;
    return next;
  });
}
export function restoreBackup(): Promise<AppState> {
  return enqueue(async () => {
    const d = await db(),
      tx = d.transaction("state", "readwrite"),
      backup = (await tx.store.get("backup")) as AppState | undefined;
    if (!backup) {
      await tx.done;
      throw Error("There is no saved backup to restore.");
    }
    let restored: AppState;
    try {
      restored = validateLocalState(backup).state;
    } catch (error) {
      tx.abort();
      await tx.done.catch(() => {});
      throw error;
    }
    const current = await tx.store.get("current");
    await putState(tx.store, restored);
    if (current) await tx.store.put(current, "backup");
    await tx.done;
    return restored;
  });
}
export function resetState(s: AppState) {
  const snapshot = structuredClone(s);
  return enqueue(async () => {
    const d = await db(),
      tx = d.transaction("state", "readwrite"),
      old = await tx.store.get("current");
    if (old) await tx.store.put(old, "backup");
    await putState(tx.store, snapshot);
    await tx.done;
  });
}
