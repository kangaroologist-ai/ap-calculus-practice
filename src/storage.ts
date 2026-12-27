import { openDB } from "idb";
import type { AccountRecord } from "./account";
import type { AppState, Progress, Session } from "./progress";
import { migrateProgress, LATEST_FORMAT, NewerProgressError } from "./migrate";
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
// changed. A page of 1.5.0 reads and writes "current", "backup", "pre-migration" and
// "account". Each later version has records of its own, whose names an older page does
// not know. This version writes "current" too, so that an older page that starts later
// refuses it; a state of 1.5.0 in "current" is therefore news from that page.
type Records = Record<
  "state" | "backup" | "account" | "older" | "signedOut" | "before",
  string
>;
// Versions 1.6.0 to 1.10.0, with 48 skills.
const VERSION_48: Records = {
  state: "latest",
  backup: "latest-backup",
  account: "user",
  older: "older-page",
  signedOut: "signed-out",
  before: "before-update",
};
// A version with a new format or more skills gets new names.
function recordsOf(format = 0, skills = 0): Records {
  if (format < 4 || (format === 4 && skills <= 48)) return VERSION_48;
  const version = `f${format}-s${skills}`;
  return {
    state: `state-${version}`,
    backup: `backup-${version}`,
    account: `account-${version}`,
    older: `older-page-${version}`,
    signedOut: `signed-out-${version}`,
    before: `before-update-${version}`,
  };
}
// The account record of 1.6.x, which signed in with a login code. This version never reads it.
const CODE_ACCOUNT = "latest-account";
const OWN = recordsOf(LATEST_FORMAT, SKILLS.length);
// Empty, but there, when there is no progress.
const LATEST = OWN.state;
const BACKUP = OWN.backup;
const ACCOUNT = OWN.account;
// The last state that a page of 1.5.0 shared with a later one: the one from before the
// update, or the first saved state on a new device.
const BEFORE = OWN.before;
// The last state of a page of 1.5.0 that was dealt with.
const OLDER = OWN.older;
// Set by a sign-out, because a page of 1.5.0 can still hold what was cleared:
// everything it saves when it was signed in too, else its state until then.
const SIGNED_OUT = OWN.signedOut;
// The next three belong to an account and not to a version, so their names stay.
// Practice that left the page before it was saved online, one copy for each account.
const ASIDE = "aside:";
// The copy that a student chose against before the sign-in was complete, one for each account.
// It is offered to that account only and goes when the account leaves.
const KEPT = "kept:";
// The account whose session ended last, for the other tabs: they say so too.
const ENDED = "ended";
const ASIDE_MS = 180 * 24 * 60 * 60 * 1000;
interface SignOut {
  at: number;
  olderPageToo: boolean;
}
const EMPTY = {};
// Which version the device belongs to. A page of 1.6.0 to 1.10.0 saves nothing and asks
// for a reload when "latest" holds progress and "pre-migration" has no value, and so
// does this version when the mark is not its own. Each of these pages takes the mark
// away when it signs out.
const MARK = "latest";
const VERSION = {
  version: 1,
  progress: { formatVersion: LATEST_FORMAT, skillCount: SKILLS.length },
};
// Both are there, but without a value, unless a page of 1.5.0 saved a backup. Every
// older page deletes them when it signs out, and it writes at most one of them again.
const NO_SIGN_OUT = "pre-migration";
const NO_SIGN_OUT_TOO = "backup";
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
type Stored =
  | AppState
  | AccountRecord
  | AsideCopy
  | KeptCopy
  | { id: number }
  | SignOut
  | typeof EMPTY
  | typeof VERSION
  | undefined;
type Store = {
  get(key: string): Promise<unknown>;
  put(value: Stored, key: string): Promise<unknown>;
  delete(key: string): Promise<unknown>;
  count(key: string): Promise<number>;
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
const formatOf = (s: AppState | undefined) => s?.progress?.formatVersion ?? 0;
const skillsOf = (s: AppState | undefined) => s?.progress?.skillCount ?? 0;
const isOwn = (s: AppState | undefined) =>
  formatOf(s) === LATEST_FORMAT && skillsOf(s) === SKILLS.length;
const isLater = (s: AppState | undefined) =>
  formatOf(s) > LATEST_FORMAT ||
  (formatOf(s) === LATEST_FORMAT && skillsOf(s) > SKILLS.length);
// Written by a page of 1.5.0 or before, which nothing stops. The pages between that
// version and this one save nothing any more.
const isOlderPage = (s: AppState) => formatOf(s) < 4;
const practisedAt = (s: AppState | undefined) => s?.progress?.updatedAt ?? 0;
const hasLearned = (s: AppState) =>
  !!s.progress && hasLearningProgress(s.progress);
/** Whether `state` has all the practice of `other`: a page that went on from it, not one that began again. */
const holds = (state: AppState | undefined, other: AppState | undefined) =>
  Object.entries(other?.progress.skills ?? {}).every(
    ([id, skill]) =>
      (state?.progress?.skills?.[id]?.lastSeen ?? -1) >= skill.lastSeen,
  );
async function markVersion(store: Store) {
  await store.put(VERSION, MARK);
  await store.put(undefined, NO_SIGN_OUT);
  if (!(await store.count(NO_SIGN_OUT_TOO)))
    await store.put(undefined, NO_SIGN_OUT_TOO);
}
// LATEST is there from the first start of this version.
const olderPageSignedOut = async (store: Store) =>
  !(await store.count(NO_SIGN_OUT)) ||
  (!!(await store.count(LATEST)) && !(await store.count(NO_SIGN_OUT_TOO)));
// Every sign-out deletes "current", so nobody signed out since this version saved it.
const isCurrentOwn = async (store: Store) =>
  isOwn(await stateIn(store, "current"));
// The practice in this version, when the student is that of the records `former` too.
async function sharedPractice(store: Store, former: Records) {
  const state = await latestIn(store),
    ours = await accountIn(store),
    theirs = (await store.get(former.account)) as AccountRecord | undefined;
  return state && hasLearned(state) && (!ours || !theirs || ours.id === theirs.id)
    ? state
    : undefined;
}
// The records of the version before this one get the names of this version, as they
// are: at the first start, and when a page of that version goes on after its sign-out,
// or because the site went back to that version for a time.
async function takeRecordsOver(store: Store) {
  const mark = await stateIn(store, MARK);
  if (isLater(mark))
    throw new NewerProgressError(
      "A newer version of this page has saved the progress. It has not been changed.",
    );
  const former = isOwn(mark)
      ? VERSION_48
      : recordsOf(formatOf(mark), skillsOf(mark)),
    formerState = await stateIn(store, former.state),
    formerSignOut = (await store.get(former.signedOut)) as SignOut | undefined,
    ownSignOut = (await store.get(SIGNED_OUT)) as SignOut | undefined,
    olderSignedOut = await olderPageSignedOut(store),
    // A page that signs out leaves the time or deletes NO_SIGN_OUT. Without a sign-out
    // the site went back, and the newer practice of the two goes on.
    shared =
      formerSignOut || olderSignedOut
        ? undefined
        : await sharedPractice(store, former),
    goesOn =
      isOwn(mark) ||
      (await isCurrentOwn(store)) ||
      (!!shared &&
        !(
          formerState &&
          hasLearned(formerState) &&
          practisedAt(formerState) > practisedAt(shared)
        ));
  // Version 1.6.0 keeps the state itself in NO_SIGN_OUT.
  const before = (
    goesOn ? olderSignedOut : !(await store.count(NO_SIGN_OUT))
  )
    ? undefined
    : (await stateIn(store, NO_SIGN_OUT)) ||
      (await stateIn(store, goesOn ? BEFORE : former.before));
  if (!goesOn) {
    // Without a change since the update there is nothing to keep, when the state there has it all.
    const first = await stateIn(store, BEFORE),
      used =
        isOwn(first) ||
        practisedAt(shared) !== practisedAt(first) ||
        !holds(formerState, shared),
      own = await latestIn(store),
      ours = await accountIn(store),
      theirs = (await store.get(former.account)) as AccountRecord | undefined,
      sameStudent = ours?.id === theirs?.id;
    // Without the account the practice is for nobody else; what is not online waits for its next sign-in.
    if (
      ours &&
      !sameStudent &&
      !ours.question &&
      own &&
      hasLearned(own) &&
      ours.mark?.updatedAt !== practisedAt(own)
    )
      await store.put(
        {
          progress: own.progress,
          ...(ours.mark ? { mark: ours.mark } : {}),
          at: serverTime(),
        },
        ASIDE + ours.id,
      );
    for (const key of Object.keys(OWN) as (keyof Records)[])
      await putOrDelete(store, OWN[key], await stateIn(store, former[key]));
    if (shared && used && (!ours || sameStudent))
      await store.put(shared, BACKUP);
  }
  // newestState() sees a sign-out by the progress; this student had none.
  else if (
    olderSignedOut &&
    !(await latestIn(store)) &&
    !(await isCurrentOwn(store))
  )
    await store.delete(ACCOUNT);
  for (const key of Object.values(former)) await store.delete(key);
  await putOrDelete(store, BEFORE, before);
  // Both times speak of what a page of 1.5.0 can still hold.
  const signOuts = [ownSignOut, formerSignOut].filter((signOut) => !!signOut);
  await putOrDelete(
    store,
    SIGNED_OUT,
    signOuts.length
      ? {
          at: Math.max(...signOuts.map(({ at }) => at)),
          olderPageToo: signOuts.some(({ olderPageToo }) => olderPageToo),
        }
      : undefined,
  );
  await markVersion(store);
}
async function putOrDelete(store: Store, key: string, value: Stored) {
  await (value ? store.put(value, key) : store.delete(key));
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
  if (!isOlderPage(before))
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
// An older page signed out, or another version has the device now.
async function leftElsewhere(store: Store): Promise<boolean> {
  const mark = await stateIn(store, MARK);
  if (isLater(mark)) return true;
  if (await isCurrentOwn(store)) return false;
  if (isOwn(mark) && !(await olderPageSignedOut(store))) return false;
  return !(
    (isOwn(mark) || !mark?.progress) &&
    !(await latestIn(store)) &&
    !(await accountIn(store))
  );
}
async function refuseAfterSignOut(store: Store) {
  if (await leftElsewhere(store)) throw new SignedOutElsewhereError();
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
    account = await accountIn(store);
  return textOf(state) === tab.state &&
    signInOf(account) === signInOf(tab.account) &&
    !!account?.question === !!tab.account?.question
    ? undefined
    : { state, account };
}
async function refuseWhenNotNewest(store: Store, tab: Known) {
  await refuseAfterSignOut(store);
  if (await newerIn(store, tab)) throw new OtherTabError();
}
async function putState(store: Store, s: AppState) {
  const current = await stateIn(store, "current");
  if (current && isOlderPage(current)) {
    await keepOlderPage(store, current, s);
    // Both pages hold the same practice, for example after a download: the older
    // page can go on from here, as after an update.
    if (practisedAt(current) === practisedAt(s))
      await store.put(current, BEFORE);
  }
  if (!(await stateIn(store, BEFORE))) await store.put(s, BEFORE);
  await store.put(s, "current");
  await store.put(s, LATEST);
  await markVersion(store);
}
// The state that this version saved last; an older page can have replaced "current".
const ownState = async (store: Store) =>
  (await latestIn(store)) ?? (await stateIn(store, "current"));
// Puts `next` in the place of this version's state, which becomes the backup. An
// empty state does not take the place of a backup that is there.
async function replaceWith(store: Store, next: AppState, backUp = true) {
  const own = await ownState(store),
    current = await stateIn(store, "current"),
    before = await stateIn(store, BEFORE);
  let replaced = own;
  if (current && own && before && isOlderPage(current)) {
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
    before = await stateIn(store, BEFORE),
    ownBackup = await stateIn(store, BACKUP),
    // The older page signed out: what it saved after that is new.
    signedOutThere = !!latest && (!current || !before),
    // This version signed out, and the older page still holds that student.
    signedOutHere =
      !signedOutThere && !!current && (await clearedHere(store, current));
  let backup = signedOutHere ? undefined : await stateIn(store, "backup");
  if (latest && current && before) {
    // A page of 1.6.x that was just starting can have put its state there.
    if (!isOlderPage(current)) return isOwn(current) ? current : latest;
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
      [BEFORE, undefined],
    );
  for (const [key, value] of records) await putOrDelete(store, key, value);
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
    await takeRecordsOver(store);
    const state = await newestState(store);
    if (!(await store.get(LATEST))) await store.put(EMPTY, LATEST);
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
    await markVersion(store);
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
    if (await leftElsewhere(store)) {
      // The other records can be those of the next student already.
      for (const key of [LATEST, BACKUP, ACCOUNT, OLDER, BEFORE])
        await store.delete(key);
      await learn(store, tab);
      return { state: undefined, aside };
    }
    const last = (await store.get(SIGNED_OUT)) as SignOut | undefined;
    const signOut: SignOut = {
      at: Date.now(),
      olderPageToo: !!last?.olderPageToo || !!(await store.get("account")),
    };
    for (const key of [
      ...["current", "backup", "account", CODE_ACCOUNT],
      ...Object.values(VERSION_48),
      ...Object.values(OWN),
    ])
      await store.delete(key);
    await store.put(EMPTY, LATEST);
    await store.put(signOut, SIGNED_OUT);
    await markVersion(store);
    await learn(store, tab);
    return { state: undefined, aside };
  });
}
export function readAside(
  id: number,
  serverNow?: number,
): Promise<AsideCopy | undefined> {
  return write(async (store) => {
    const copy = await copyIn<AsideCopy>(store, ASIDE + id, serverNow);
    // A page with fewer skills can have set it aside.
    return copy && { ...copy, progress: migrateProgress(copy.progress).progress };
  });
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
    const own = await ownState(store);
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
): Promise<AppState | undefined> {
  return write(async (store, tab) => {
    await refuseAfterSignOut(store);
    const newer = await newerIn(store, tab);
    // A page of 1.5.0 has signed out since loadState(): no account here says so, because
    // the login code of that page is never taken over.
    if (!newer && isOlderPage(before) && (await olderPageSignedOut(store)))
      throw new SignedOutElsewhereError();
    await learn(store, tab);
    if (newer) return newer.state;
    // A page of 1.5.0 does not share the state of a version after it.
    if (isOlderPage(before) || !(await stateIn(store, BEFORE)))
      await store.put(before, BEFORE);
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
    const newer = await newerIn(store, tab),
      { taken, save } = change(newer);
    if (taken) await learn(store, tab);
    if (!save) return;
    const next = structuredClone(save),
      current = await stateIn(store, "current");
    const before = (await stateIn(store, BEFORE)) ?? next;
    // This page was not used, so the practice of the older page stays for the next start.
    if (
      current &&
      isOlderPage(current) &&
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
    const old = await ownState(store);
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
