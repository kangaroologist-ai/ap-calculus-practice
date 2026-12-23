import { openDB } from "idb";
import type { AccountRecord } from "./account";
import type { AppState, Session } from "./progress";
import { migrateProgress, LATEST_FORMAT } from "./migrate";
import type { PortableProgress } from "./transfer";
let dbPromise: ReturnType<typeof openDB> | undefined;
const db = () =>
  (dbPromise ??= openDB("derivative-studio", 1, {
    upgrade(db) {
      db.createObjectStore("state");
    },
  }));
// Every save writes the state twice, under "current" and "latest". A page of an
// older version that is still open in another tab knows only "current", and
// saves its old state there when it is hidden. Then "latest" still holds the
// newer format, and the next start takes it back.
const LATEST = "latest";
const formatOf = (s: AppState) => s.progress?.formatVersion ?? 0;
type StateStore = {
  put(value: AppState, key: string): Promise<unknown>;
};
async function putState(store: StateStore, s: AppState) {
  await store.put(s, "current");
  await store.put(s, LATEST);
}
export async function loadState(): Promise<AppState | undefined> {
  const d = await db();
  const current: AppState | undefined = await d.get("state", "current");
  const latest: AppState | undefined = await d.get("state", LATEST);
  // Without "current" an older page signed out and cleared the device.
  if (!current || !latest || formatOf(current) >= formatOf(latest))
    return current;
  await enqueue(async () => {
    const tx = d.transaction("state", "readwrite");
    // Practice done on the old page after the update stays as the backup.
    if (current.progress.updatedAt > latest.progress.updatedAt)
      await tx.store.put(current, "backup");
    await tx.store.put(latest, "current");
    await tx.done;
  });
  return latest;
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
    for (const key of ["current", LATEST, "backup", "pre-migration", "account"])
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
    const original = await tx.store.get("pre-migration");
    if (formatUpgrade || original === undefined)
      await tx.store.put(before, "pre-migration");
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
