import { openDB } from "idb";
import type { AccountRecord } from "./account";
import { SKILLS } from "./catalog";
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
// changed. Every version writes its state to "current" too, so that an older page
// that starts later refuses it; an older state in "current" is therefore news from
// an older page. Everything else a version keeps under names of its own.
interface Records {
  state: string;
  backup: string;
  account: string;
  // The last state of an older page that this version has dealt with.
  older: string;
  // Set by a sign-out in this version, because an older page can still hold what was
  // cleared: everything it saves when it was signed in too, else its state until then.
  signedOut: string;
}
// The names hold the format and the length of the skill list, so a later version
// with a new format or more skills has new ones without a change here.
const named = (name: string) => `${name}-f${LATEST_FORMAT}-s${SKILLS.length}`;
export const OWN: Records = {
  state: named("state"),
  backup: named("backup"),
  account: named("account"),
  older: named("older-page"),
  signedOut: named("signed-out"),
};
// The names of version 1.6.0 (format 4, 48 skills).
const V160: Records = {
  state: "latest",
  backup: "latest-backup",
  account: "latest-account",
  older: "older-page",
  signedOut: "signed-out",
};
// Up to version 1.5.0 (format 3) the state was only in "current".
const V150 = { backup: "backup", account: "account" };
// Where the older page that wrote this state keeps its backup and its account.
const recordsOf = (older: AppState | undefined) =>
  (older?.progress?.formatVersion ?? 0) < 4 ? V150 : V160;
const ACCOUNTS = [V150.account, V160.account];
// The last state that both pages shared: the one from before the update, or the
// first saved state on a new device.
const BEFORE = "pre-migration";
// Two tabs of this version share all records. This one has a new id for each kind
// of change, and each tab remembers the ids that it knows (S20).
const TABS = named("tabs");
interface Tabs {
  // Any saved state.
  save?: string;
  // Progress that was replaced, not continued: an import, a reset, a restored
  // backup, a download or a sign-out.
  line?: string;
  account?: string;
}
// The time of the last sign-out on a page of 1.6.0 that this version knows of. That
// page writes BEFORE again with its next save, so BEFORE alone does not tell.
const KNOWN_SIGN_OUT = named("known-sign-out");
interface SignOut {
  at: number;
  olderPageToo: boolean;
}
type Stored = AppState | AccountRecord | SignOut | Tabs | number;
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
async function clearedHere(
  store: Store,
  own: Records,
  older: AppState,
): Promise<boolean> {
  const signOut = (await store.get(own.signedOut)) as SignOut | undefined;
  return (
    !!signOut && (signOut.olderPageToo || practisedAt(older) <= signOut.at)
  );
}
// Whether only the older page was used since the update, so that its state goes on.
async function olderPageGoesOn(
  store: Store,
  names: Records,
  older: AppState,
  before: AppState,
  own: AppState,
): Promise<boolean> {
  if (
    (await clearedHere(store, names, older)) ||
    practisedAt(older) === practisedAt(await stateIn(store, names.older))
  )
    return false;
  // This version was the first one to save something here.
  if (!isOlder(before, own))
    return !hasLearned(own) && hasLearned(older) && !(await store.get(names.account));
  if (practisedAt(own) !== practisedAt(before)) return false;
  // One of several older pages can save progress from before the update. An older
  // copy goes on only when the student put it there: a download or an import has
  // its own id, and an import, a restore and a new start leave a backup.
  return (
    practisedAt(older) > practisedAt(before) ||
    (practisedAt(older) < practisedAt(before) &&
      ((!!older.lastImportedId &&
        older.lastImportedId !== before.lastImportedId) ||
        practisedAt(await stateIn(store, recordsOf(older).backup)) >=
          practisedAt(before)))
  );
}
// New practice on an older page becomes the backup, once. Says whether it did now.
async function keepOlderPage(
  store: Store,
  names: Records,
  older: AppState,
  own: AppState,
): Promise<boolean> {
  // Before this version has saved anything, BEFORE is the older page's own first state.
  const shared = (await store.get(names.state))
    ? await stateIn(store, BEFORE)
    : undefined;
  for (const known of [own, shared, await stateIn(store, names.older)])
    if (known && practisedAt(known) === practisedAt(older)) return false;
  await store.put(older, names.older);
  // "Restore backup" is for the student of this page, not for another one who is
  // signed in on the older page (that practice is online) or who signed out here.
  const theirs = (await store.get(recordsOf(older).account)) as
      | AccountRecord
      | undefined,
    ours = (await store.get(names.account)) as AccountRecord | undefined;
  const allowed =
    theirs && ours
      ? theirs.code === ours.code
      : !(await clearedHere(store, names, older));
  if (!hasLearned(older) || !allowed) return false;
  await store.put(older, names.backup);
  return true;
}
export class SignedOutElsewhereError extends Error {
  constructor() {
    super("You signed out in another tab. Reload this page.");
    this.name = "SignedOutElsewhereError";
  }
}
const signOutOf160 = async (store: Store) =>
  ((await store.get(V160.signedOut)) as SignOut | undefined)?.at;
// Whether an older page signed out after this version saved its state. Every page
// clears BEFORE at sign-out, and an older page leaves OWN.state behind.
async function signedOutOnOlderPage(store: Store): Promise<boolean> {
  if (!(await store.get(OWN.state))) return false;
  const at = await signOutOf160(store);
  return (
    !(await store.get(BEFORE)) ||
    (at !== undefined && at !== (await store.get(KNOWN_SIGN_OUT)))
  );
}
async function refuseAfterSignOut(store: Store) {
  if (await signedOutOnOlderPage(store)) throw new SignedOutElsewhereError();
}
// What this tab knows of the shared records; set when the change is complete.
let seen: Tabs = {};
const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
// Tells the other tabs of this version what changed. This tab knows its own change,
// and nothing more than before of a change that another tab made.
async function tellTabs(store: Store, ...changes: (keyof Tabs)[]) {
  const tabs = { ...((await store.get(TABS)) as Tabs | undefined) };
  for (const change of changes) tabs[change] = seen[change] = newId();
  await store.put(tabs, TABS);
}
async function putState(store: Store, s: AppState) {
  const current = await stateIn(store, "current");
  if (current && isOlder(current, s)) {
    await keepOlderPage(store, OWN, current, s);
    // Both pages hold the same practice, for example after a download: the older
    // page can go on from here, as after an update.
    if (practisedAt(current) === practisedAt(s))
      await store.put(current, BEFORE);
  }
  if (!(await store.get(BEFORE))) await store.put(s, BEFORE);
  await store.put(s, "current");
  if (!(await store.get(OWN.state))) {
    const at = await signOutOf160(store);
    if (at !== undefined) await store.put(at, KNOWN_SIGN_OUT);
  }
  await store.put(s, OWN.state);
  await tellTabs(store, "save");
}
// The state that this version saved last; an older page can have replaced "current".
const ownState = async (store: Store) =>
  (await stateIn(store, OWN.state)) ?? (await stateIn(store, "current"));
// Puts `next` in the place of this version's state, which becomes the backup. An
// empty state does not take the place of a backup that is there.
async function replaceWith(store: Store, next: AppState, backUp = true) {
  const own = await ownState(store),
    current = await stateIn(store, "current"),
    before = await stateIn(store, BEFORE);
  let replaced = own;
  if (current && own && before && isOlder(current, own)) {
    // An unused page replaces what the student did on the older page.
    const goesOn = await olderPageGoesOn(store, OWN, current, before, own);
    if ((await keepOlderPage(store, OWN, current, own)) && goesOn)
      replaced = undefined;
  }
  if (
    replaced &&
    backUp &&
    (hasLearned(replaced) || !(await store.get(OWN.backup)))
  )
    await store.put(replaced, OWN.backup);
  await putState(store, next);
  await tellTabs(store, "line");
}
// The state that a page of the version `names` starts with.
async function newestState(
  store: Store,
  names: Records,
): Promise<AppState | undefined> {
  const current = await stateIn(store, "current"),
    latest = await stateIn(store, names.state),
    before = await stateIn(store, BEFORE),
    ownBackup = await stateIn(store, names.backup),
    ownAccount = (await store.get(names.account)) as AccountRecord | undefined,
    // The older page signed out: what it saved after that is new.
    signedOutThere =
      !!latest &&
      (!current ||
        !before ||
        (names === OWN && (await signedOutOnOlderPage(store)))),
    // This version signed out, and the older page still holds that student.
    signedOutHere =
      !signedOutThere && !!current && (await clearedHere(store, names, current));
  const account = signedOutHere
    ? undefined
    : ((await store.get(recordsOf(current).account)) as
        | AccountRecord
        | undefined);
  let backup = signedOutHere
    ? undefined
    : await stateIn(store, recordsOf(current).backup);
  if (latest && current && before && !signedOutThere) {
    if (!isOlder(current, latest)) return current;
    if (!(await olderPageGoesOn(store, names, current, before, latest))) {
      // A sign-in on the older page holds here too. Its mark speaks of the older
      // page's progress, so the first sync compares the two copies.
      if (!ownAccount && account) {
        const { mark: _, ...unmarked } = account;
        await store.put(unmarked, names.account);
        if (names === OWN) await tellTabs(store, "account");
      }
      await keepOlderPage(store, names, current, latest);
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
    await store.put(current, names.older);
    await store.delete("current");
    return undefined;
  }
  // The first start of this version, or the older page goes on: its records are
  // taken over. After a sign-out there nothing of this version stays.
  const records: [string, Stored | undefined][] = [
    [names.state, undefined],
    [names.older, undefined],
    [names.backup, backup ?? (signedOutThere ? undefined : ownBackup)],
    [names.account, account ?? (signedOutThere ? undefined : ownAccount)],
  ];
  if (signedOutThere) records.push([names.signedOut, undefined]);
  for (const [key, value] of records)
    await (value ? store.put(value, key) : store.delete(key));
  // Another open tab of this version still has what was here.
  if (names === OWN && latest) await tellTabs(store, "save", "line", "account");
  return current;
}
// The first start of this version on a device that 1.6.0 used. A page of 1.5.0 can
// have saved after it, so what 1.6.0 would show is settled first, and what 1.6.0
// knew of such a page holds here too.
async function firstState(store: Store): Promise<AppState | undefined> {
  const used = async (names: Records) =>
    !!((await store.get(names.state)) || (await store.get(names.signedOut)));
  if ((await used(OWN)) || !(await used(V160))) return newestState(store, OWN);
  await newestState(store, V160);
  const signedOut = (await store.get(V160.signedOut)) as SignOut | undefined;
  if (signedOut) await store.put(signedOut, OWN.signedOut);
  const older = await stateIn(store, V160.older),
    state = await newestState(store, OWN);
  if (older) await store.put(older, OWN.older);
  return state;
}
export function loadState(): Promise<AppState | undefined> {
  return write(async (store) => {
    const state = await firstState(store);
    seen = { ...((await store.get(TABS)) as Tabs | undefined) };
    return state;
  });
}
// loadState() comes first: it decides whose account goes on.
export function loadAccount(): Promise<AccountRecord | undefined> {
  return enqueue(async () => (await db()).get("state", OWN.account));
}
/**
 * Saves the account record. `signIn` false: only its sync mark is new. Then another tab
 * can have signed out, signed in or saved online since, and its record stays.
 */
export function saveAccount(record: AccountRecord, signIn: boolean) {
  const snapshot = structuredClone(record);
  return write(async (store) => {
    await refuseAfterSignOut(store);
    const tabs = (await store.get(TABS)) as Tabs | undefined;
    if (!signIn && tabs?.account !== seen.account) {
      const theirs = (await store.get(OWN.account)) as AccountRecord | undefined;
      if (
        theirs?.code !== snapshot.code ||
        (theirs.mark?.revision ?? 0) >= (snapshot.mark?.revision ?? 0)
      )
        return;
    }
    // Before this sign-in the practice of a student who is signed in on the older
    // page could become the backup here; it is not for another student.
    const older = await stateIn(store, OWN.older),
      theirs = (await store.get(recordsOf(older).account)) as
        | AccountRecord
        | undefined;
    if (
      older &&
      theirs &&
      theirs.code !== snapshot.code &&
      practisedAt(older) === practisedAt(await stateIn(store, OWN.backup))
    )
      await store.delete(OWN.backup);
    await store.put(snapshot, OWN.account);
    await tellTabs(store, "account");
  });
}
// Sign-out removes every local trace of the account and its progress.
export function clearDevice() {
  return write(async (store) => {
    const last = ((await store.get(OWN.signedOut)) ??
      (await store.get(V160.signedOut))) as SignOut | undefined;
    let olderPageToo = !!last?.olderPageToo;
    for (const key of ACCOUNTS) olderPageToo ||= !!(await store.get(key));
    const signOut: SignOut = { at: Date.now(), olderPageToo };
    for (const key of [
      "current",
      BEFORE,
      ...Object.values(V150),
      ...Object.values(V160),
      ...Object.values(OWN),
    ])
      await store.delete(key);
    await store.delete(KNOWN_SIGN_OUT);
    await store.put(signOut, OWN.signedOut);
    await tellTabs(store, "save", "line", "account");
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
    const tx = (await db()).transaction("state", "readwrite"),
      known = { ...seen };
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
      seen = known;
      throw error;
    }
    try {
      await tx.done;
    } catch (error) {
      seen = known;
      throw error;
    }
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
/** What another tab of this version has done since this tab last read or saved. */
export interface News {
  // Its state, when it saved one; "none" after a sign-out that nothing followed.
  state?: AppState | "none";
  // The progress was replaced, so the question of this tab belongs to nothing now.
  replaced: boolean;
  // Its account record, when that changed; "none" after a sign-out.
  account?: AccountRecord | "none";
}
async function newsForThisTab(store: Store): Promise<News | undefined> {
  const tabs = ((await store.get(TABS)) as Tabs | undefined) ?? {};
  const saved = tabs.save !== seen.save,
    account = tabs.account !== seen.account;
  if (!saved && !account) return undefined;
  const news: News = { replaced: tabs.line !== seen.line };
  if (saved) news.state = (await stateIn(store, OWN.state)) ?? "none";
  if (account)
    news.account =
      ((await store.get(OWN.account)) as AccountRecord | undefined) ?? "none";
  seen = tabs;
  return news;
}
/**
 * Saves the state of this tab. `next` gives it, inside the change of the stored records:
 * it gets the news of another tab first, so that nothing newer is replaced (S20).
 */
export function saveState(next: (news?: News) => AppState) {
  return write(async (store) => {
    await refuseAfterSignOut(store);
    const snapshot = structuredClone(next(await newsForThisTab(store)));
    const current = await stateIn(store, "current"),
      own = await stateIn(store, OWN.state),
      before = (own && (await stateIn(store, BEFORE))) ?? snapshot;
    // This page was not used, so the practice of the older page stays for the next start.
    if (
      current &&
      isOlder(current, snapshot) &&
      (await olderPageGoesOn(store, OWN, current, before, snapshot))
    )
      return;
    // A tab with nothing new writes nothing.
    const text = JSON.stringify(snapshot);
    if (JSON.stringify(own) === text && JSON.stringify(current) === text) return;
    await putState(store, snapshot);
  });
}
/** Another tab was faster than a change that replaces the whole progress. */
export class OtherTabError extends Error {
  constructor() {
    super("Your progress changed in another tab. Please try again.");
    this.name = "OtherTabError";
  }
}
async function refuseWhenBehind(store: Store) {
  const tabs = (await store.get(TABS)) as Tabs | undefined;
  if (tabs?.save !== seen.save) throw new OtherTabError();
}
// The conflict prompt keeps the copy that loses as the backup.
export function saveBackup(p: PortableProgress) {
  const { exportedAt, ...progress } = p;
  const snapshot: AppState = { version: 1, progress };
  return write(async (store) => {
    await store.put(snapshot, OWN.backup);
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
    await refuseWhenBehind(store);
    const { exportedAt, ...progress } = p;
    const next: AppState = { version: 1, progress, lastImportedId: id };
    const old = await ownState(store);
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
    await refuseWhenBehind(store);
    const backup = await stateIn(store, OWN.backup);
    if (!backup) throw Error("There is no saved backup to restore.");
    const restored = validateLocalState(backup).state;
    // The two states change places, also when this page's state is empty.
    await store.delete(OWN.backup);
    await replaceWith(store, restored);
    return restored;
  });
}
export function resetState(s: AppState) {
  const snapshot = structuredClone(s);
  return write(async (store) => {
    await refuseAfterSignOut(store);
    await refuseWhenBehind(store);
    await replaceWith(store, snapshot);
  });
}
