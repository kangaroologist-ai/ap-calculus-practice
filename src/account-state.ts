// What the device keeps about an account, and every step that changes it: the start of the page,
// the first sign-in, "Is this practice yours?", an ended session, another account and sign-out.
// The page gives the storage and the DOM; the sync of a signed-in account is in account.ts.
import {
  AccountError,
  endSession,
  getMe,
  signInWithKey,
  type Me,
  type OnlineCopy,
  type PutResult,
} from "./account-api";
import {
  saveProgress,
  signOutFailure,
  type AccountRecord,
  type ConflictCopy,
  type SyncController,
} from "./account";
import { keyOf, usernameOf } from "./key";
import type { AppState, Progress } from "./progress";
import type { AsideCopy, Left } from "./storage";
import { decideSync, hasAnswers, OtherTabError } from "./sync";
import { makePortableProgress, type PortableProgress } from "./transfer";

export interface AccountPage {
  getState(): AppState;
  // The account ID in the readable cookie `signed-in`.
  cookie(): number | undefined;
  clearCookie(): void;
  save(record: AccountRecord, signIn: boolean): Promise<unknown>;
  // The account leaves the device, and the page shows what is left. `ended`: its session has
  // ended by itself.
  leave(record: AccountRecord, ended?: boolean): Promise<Left>;
  // Another tab has stored a newer sign-in than this one.
  superseded(record: AccountRecord): Promise<boolean>;
  // Whether another tab saw the session of this account end.
  endedElsewhere(id: number): Promise<{ aside: boolean } | undefined>;
  // The account leaves and this device has no record of it: its kept copy goes.
  forgetKept(id: number): Promise<void>;
  // Removes copies that are too old, after the server has given its time.
  sweep(): Promise<unknown>;
  // The store refused a change of the account: from now on the page writes nothing.
  stopStoring(): void;
  // The answer to the question; see answerQuestion() in storage.ts.
  answer(
    record: AccountRecord,
    instead?: { progress: PortableProgress; id: string; mark?: AccountRecord["mark"] },
  ): Promise<unknown>;
  aside(id: number): Promise<AsideCopy | undefined>;
  dropAside(id: number): Promise<void>;
  // The copy that the student of this account chose against.
  backup(progress: PortableProgress, id: number): Promise<unknown>;
  // An empty progress, for "No" without an online copy.
  empty(): PortableProgress;
  // Another tab has changed what is stored: the page goes on from there.
  refresh(): Promise<unknown>;
  // A copy that was set aside and the online copy differ. "later": the sheet was closed.
  choose(
    online: ConflictCopy,
    device: PortableProgress,
    name: string,
  ): Promise<"online" | "device" | "later">;
  // `unstored`: practice that only this open page still has.
  signedOut(aside: boolean, unstored?: Progress): void;
  // A sign-in did not finish, and why.
  failed(error: unknown): void;
  // The practice on the page has changed.
  render(): void;
  // Only who is signed in has changed: an answer being typed stays as it is.
  showAccount(): void;
}

export interface AccountServer {
  me(): Promise<Me>;
  save(record: AccountRecord, progress: Progress): Promise<PutResult>;
  signIn(
    username: string,
    key: string,
    place: { touch: boolean; icon: boolean },
  ): Promise<Me>;
  end(v?: string): Promise<string | undefined>;
}

export type SignOutOutcome =
  // Nobody is signed in here any more.
  | "out"
  // The value from the home does not count: ask with a button.
  | "confirm"
  // Another account is signed in here now: nothing was ended, and the page goes to it.
  | "other"
  // The session has ended, and the device could not be cleared.
  | "uncleared"
  // Two copies differ; the student chooses, then signs out again.
  | "conflict"
  // An answer came during the save; sign out again.
  | "changed"
  // No answer from the server: nothing has been cleared. The last two: it answered, but did not
  // take the save or the sign-out.
  | "blocked"
  | "too-many"
  | "unavailable";

const server: AccountServer = {
  me: getMe,
  save: saveProgress,
  signIn: signInWithKey,
  end: endSession,
};

const isKind = (error: unknown, kind: AccountError["kind"]) =>
  error instanceof AccountError && error.kind === kind;

export function createAccountState({
  sync,
  page,
  api = server,
  now = () => Date.now(),
}: {
  sync: SyncController;
  page: AccountPage;
  api?: AccountServer;
  now?: () => number;
}) {
  let checking: Promise<void> | undefined;
  // A sign-in that the page has not finished: the cookie is there, the record is not.
  let arriving = false;
  // The student closed the choice between two copies. The session is there, and nothing of the
  // account opens on the page until the choice is made: at a button, or at the next load.
  let postponed: { id: number; name: string } | undefined;
  let signingOut = false;
  // The way over the second address of the home, from the last sign-out.
  let wayOver: string | undefined;
  // The request of the form is under way. A look now would ask with the cookies from before it,
  // and its 401 would end the new session; `due` remembers that somebody wanted one.
  let signingIn = false,
    due = false;

  /** The step "401": the session has ended, so the copy of the account leaves the page. */
  // `id` is from before the request: the 401 itself deletes the cookie.
  async function ended(id = page.cookie()): Promise<void> {
    postponed = undefined;
    const record = sync.account;
    if (record) {
      // The answer can be about a sign-in that another tab has replaced: the new one stays.
      if (await page.superseded(record)) return void (await page.refresh());
      const now = page.cookie();
      if (now !== undefined && now !== record.id) return otherAccount();
    }
    page.clearCookie();
    const left = record ? await page.leave(record, true) : undefined;
    if (!record && id !== undefined) await page.forgetKept(id);
    sync.forget();
    page.signedOut(left?.aside ?? false, left?.unstored);
    page.render();
  }

  async function otherAccount() {
    const record = sync.account;
    if (!record) return;
    await page.leave(record);
    sync.forget();
    page.render();
    // Not awaited: this can run inside a check or a sync.
    void (checking ?? Promise.resolve()).then(check);
  }

  /** Needs no network. True when the session of the record is gone, and so is its copy. */
  async function dropIfGone(): Promise<boolean> {
    const record = sync.account;
    if (!record) return false;
    const id = page.cookie();
    if (id === record.id) return false;
    if (id === undefined) {
      await ended();
      return true;
    }
    // Another account has signed in: this copy leaves before anything of it shows.
    await page.leave(record);
    sync.forget();
    page.render();
    return false;
  }

  /** Another tab saw the session end and has cleared the device: this tab says so too. */
  async function endedElsewhere(): Promise<boolean> {
    const id = sync.held;
    if (id === undefined || sync.account || page.cookie() !== undefined)
      return false;
    sync.forget();
    const end = await page.endedElsewhere(id);
    if (!end) return false;
    page.signedOut(end.aside);
    page.render();
    return true;
  }

  // At the start and when the page comes to the front.
  function check(): Promise<void> {
    return (checking ??= run().finally(() => (checking = undefined)));
  }

  async function run() {
    if (signingIn) return void (due = true);
    if (signingOut || (await dropIfGone()) || (await endedElsewhere())) return;
    if (sync.account) {
      postponed = undefined;
      await sync.syncNow();
      await page.sweep();
      return;
    }
    const id = page.cookie();
    if (postponed) {
      if (postponed.id === id) {
        // Does not open the window again; it only sees whether the session is still there.
        try {
          await api.me();
        } catch (error) {
          if (isKind(error, "signed-out")) await ended(id);
        }
        return;
      }
      postponed = undefined;
      page.showAccount();
    }
    if (id === undefined) return;
    await look(id);
  }

  /** Asks whose session it is and opens the account. Gives what stopped it. */
  async function look(id: number, quiet = false): Promise<unknown> {
    arriving = true;
    page.showAccount();
    let answered = false,
      failure: unknown;
    try {
      const me = await api.me();
      answered = true;
      await arrive(me);
      await page.sweep();
    } catch (error) {
      if (isKind(error, "signed-out")) await ended(id);
      // Without any answer the page goes on as it is, and asks again when it is online.
      else if (!isKind(error, "stale") && (answered || !isKind(error, "offline")))
        failure = error;
    } finally {
      arriving = false;
      page.showAccount();
    }
    if (failure && !sync.account && !quiet) page.failed(failure);
    return answered ? failure : (failure ?? new AccountError("offline"));
  }

  /** The button "Choose a copy". Gives what stopped it; the choice stays open then. */
  async function choose(): Promise<unknown> {
    const before = postponed;
    if (!before || checking) return;
    const id = page.cookie();
    if (id !== before.id) return check();
    let failure: unknown;
    checking = look(id, true).then((said) => void (failure = said));
    try {
      await checking;
    } finally {
      checking = undefined;
    }
    if (!failure || sync.account || page.cookie() !== id) return;
    postponed = before;
    page.showAccount();
    return failure;
  }

  /** Signed in as `me`: by the start of the page, or by the form. */
  async function arrive(me: Me, again = 2): Promise<void> {
    postponed = undefined;
    const record = sync.account;
    if (record && record.id !== me.account.id) await page.leave(record);
    if (sync.account) return sync.syncNow();
    const { id, name, username, classes } = me.account;
    let online: OnlineCopy = me;
    const aside = await page.aside(id);
    if (aside) {
      const open = () => {
        // While the window was open the session can have ended, or another account have come.
        if (page.cookie() === id) postponed = { id, name };
        else void (checking ?? Promise.resolve()).then(check).catch(() => {});
      };
      let asked = false;
      const merged = await mergeAside(id, name, aside, online, () => (asked = true)).catch(
        (error: unknown) => {
          // The student has chosen and the service did not take it: the choice stays open.
          if (asked && !isKind(error, "signed-out") && !isKind(error, "stale")) open();
          throw error;
        },
      );
      if (!merged) return open();
      online = merged;
    }
    // Practice that is here already belongs to nobody, so the page asks.
    const next: AccountRecord = {
      id,
      name,
      username,
      classes,
      signedInAt: now(),
      ...(hasAnswers(page.getState().progress)
        ? { question: true }
        : {}),
    };
    try {
      await page.save(next, true);
    } catch (error) {
      // Another tab was first, or has saved practice since this page looked.
      if (error instanceof OtherTabError) {
        await page.refresh();
        // With what is there now, it looks again. Only twice: a busy page takes nothing over,
        // and then the next look at the page does it.
        if (!sync.account && again > 0 && page.cookie() === id)
          await arrive({ ...me, ...online }, again - 1);
        return;
      }
      // The record stays in this tab only. Practice stored without it would be nobody's after
      // a reload.
      page.stopStoring();
    }
    sync.takeAccount(next);
    page.showAccount();
    if (!next.question) await sync.applyOnline(online);
  }

  /**
   * The copy that was set aside is compared with the online one by its own mark (F36.3, F37)
   * and is removed when it is merged. Gives the online copy after that; undefined to try again later.
   */
  async function mergeAside(
    id: number,
    name: string,
    aside: AsideCopy,
    first: OnlineCopy,
    asked: () => void,
  ): Promise<OnlineCopy | undefined> {
    let online = first;
    const device = () => makePortableProgress(aside.progress);
    for (;;) {
      let action = decideSync(aside.mark, aside.progress, online);
      if (action === "prompt" && online.progress) {
        const chosen = await page.choose(
          { ...online, progress: online.progress },
          device(),
          name,
        );
        // No look at the page has run while the window was open.
        if (chosen === "later" || page.cookie() !== id) return;
        asked();
        await page.backup(chosen === "online" ? device() : online.progress, id);
        action = chosen === "online" ? "none" : "upload";
      }
      if (action === "upload" || action === "prompt") {
        const result = await api.save(
          {
            id,
            name: "",
            username: "",
            classes: [],
            signedInAt: 0,
            mark: { revision: online.revision, updatedAt: 0 },
          },
          aside.progress,
        );
        if (result.status === "conflict") {
          online = result;
          continue;
        }
        online = {
          revision: result.revision,
          progress: device(),
          updatedAt: aside.progress.updatedAt,
        };
      }
      await page.dropAside(id);
      return online;
    }
  }

  /** The form in the page. `accepted` runs when the password was right, before anything opens. */
  async function signIn(
    username: string,
    password: string,
    place: { touch: boolean; icon: boolean },
    accepted: () => void,
  ) {
    const name = usernameOf(username),
      key = await keyOf(name, password);
    signingIn = true;
    try {
      const me = await api.signIn(name, key, place);
      signingIn = false;
      accepted();
      await checking;
      let failure: unknown;
      await (checking = arrive(me)
        .then(async () => void (await page.sweep()))
        .catch(async (error) => {
          if (isKind(error, "signed-out")) await ended(me.account.id);
          else if (!isKind(error, "stale")) failure = error;
        })
        .finally(() => (checking = undefined)));
      page.showAccount();
      if (failure && !sync.account) page.failed(failure);
    } finally {
      signingIn = false;
      if (due) {
        due = false;
        void check().catch(() => {});
      }
    }
  }

  /** "Is this practice yours?" */
  async function answer(yes: boolean) {
    const record = sync.account;
    if (!record?.question) return;
    let instead: Parameters<AccountPage["answer"]>[1];
    if (!yes) {
      let me: Me | undefined;
      try {
        me = await api.me();
      } catch (error) {
        if (isKind(error, "signed-out")) return ended();
        // Without a connection an empty copy takes the place; the first sync loads the online one.
      }
      if (me && me.account.id !== record.id) return otherAccount();
      const progress = me?.progress ?? page.empty();
      instead = {
        progress,
        id: `answer:${now()}`,
        ...(me
          ? { mark: { revision: me.revision, updatedAt: progress.updatedAt } }
          : {}),
      };
    }
    try {
      await page.answer(record, instead);
    } catch (error) {
      if (!(error instanceof OtherTabError)) throw error;
      await page.refresh();
      page.render();
      return;
    }
    const next = { ...record };
    delete next.question;
    if (instead?.mark) next.mark = instead.mark;
    sync.takeAccount(next);
    page.render();
    await sync.syncNow();
  }

  /**
   * Save online, end the session, clear the device: in this order, so that a lost network
   * clears nothing. The answer of the server is the only proof that the session has ended.
   * `v` is the value that the home made; `quiet` asks nothing and sets aside what it cannot save.
   */
  async function signOut({
    v,
    quiet = false,
  }: { v?: string; quiet?: boolean } = {}): Promise<SignOutOutcome> {
    wayOver = undefined;
    let record = sync.account,
      stuck = false;
    const id = page.cookie();
    const leave = async (gone: AccountRecord) => {
      if ((await page.leave(gone)).stuck) stuck = true;
      sync.forget();
    };
    const out = () => {
      postponed = undefined;
      return stuck ? "uncleared" : "out";
    };
    if (record && id === undefined) {
      await leave(record);
      return out();
    }
    if (record && id !== record.id) {
      // Without the value of the home, this is a tab that still shows the account from before.
      if (v === undefined) {
        await otherAccount();
        return "other";
      }
      await leave(record);
      record = undefined;
    }
    if (!record && id === undefined) return "out";
    // The value of the home is for one account, and the server checks it. Without one, only the
    // session that this tab shows may end.
    const replaced = () => {
      const now = page.cookie();
      return v === undefined && now !== undefined && now !== id;
    };
    signingOut = true;
    let resave = false,
      other = false;
    try {
      await sync.hold();
      if (sync.account && !sync.account.question) {
        const saved = await sync.saveNow(quiet);
        if (saved === "ended") {
          if (!replaced()) page.clearCookie();
          if (sync.account) await leave(sync.account);
          return out();
        }
        if (saved === "other") {
          if (v === undefined) {
            other = true;
            return "other";
          }
          if (sync.account) await leave(sync.account);
        } else if (!quiet) {
          resave = saved === "changed";
          if (saved === "prompt") return "conflict";
          if (saved !== "saved") return saved;
        }
      }
      if (replaced()) {
        other = true;
        return "other";
      }
      try {
        wayOver = await api.end(v);
      } catch (error) {
        resave = true;
        if (isKind(error, "confirm")) return "confirm";
        if (!isKind(error, "signed-out")) return signOutFailure(error);
      }
      page.clearCookie();
      // Practice that another tab saved after the online save is set aside, not lost.
      if (sync.account) await leave(sync.account);
      else if (id !== undefined) await page.forgetKept(id);
      return out();
    } finally {
      signingOut = false;
      sync.release(resave);
      if (other) await otherAccount();
    }
  }

  return {
    /** The account whose two copies wait for a choice. */
    get postponed() {
      return postponed;
    },
    get wayOver() {
      return wayOver;
    },
    choose,
    get arriving() {
      return arriving;
    },
    check,
    dropIfGone,
    signIn,
    answer,
    signOut,
    ended,
    otherAccount,
  };
}

export type AccountState = ReturnType<typeof createAccountState>;
