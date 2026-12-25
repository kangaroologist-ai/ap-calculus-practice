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
  type AccountRecord,
  type ConflictCopy,
  type SyncController,
} from "./account";
import { keyOf, usernameOf } from "./key";
import type { AppState, Progress } from "./progress";
import type { AsideCopy, Left } from "./storage";
import { decideSync, hasLearningProgress, OtherTabError } from "./sync";
import { makePortableProgress, type PortableProgress } from "./transfer";

export interface AccountPage {
  getState(): AppState;
  // The account ID in the readable cookie `signed-in`.
  cookie(): number | undefined;
  clearCookie(): void;
  save(record: AccountRecord, signIn: boolean): Promise<unknown>;
  // The account leaves the device, and the page shows what is left.
  leave(record: AccountRecord): Promise<Left>;
  // The answer to the question; see answerQuestion() in storage.ts.
  answer(
    record: AccountRecord,
    instead?: { progress: PortableProgress; id: string; mark?: AccountRecord["mark"] },
  ): Promise<unknown>;
  aside(id: number): Promise<AsideCopy | undefined>;
  dropAside(id: number): Promise<void>;
  backup(progress: PortableProgress): Promise<unknown>;
  // An empty progress, for "No" without an online copy.
  empty(): PortableProgress;
  // Another tab has changed what is stored: the page goes on from there.
  refresh(): Promise<unknown>;
  // A copy that was set aside and the online copy differ. "later": the sheet was closed.
  choose(
    online: ConflictCopy,
    device: PortableProgress,
  ): Promise<"online" | "device" | "later">;
  signedOut(aside: boolean): void;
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
  end(v?: string): Promise<void>;
}

export type SignOutOutcome =
  // Nobody is signed in here any more.
  | "out"
  // The value from the home does not count: ask with a button.
  | "confirm"
  // Two copies differ; the student chooses, then signs out again.
  | "conflict"
  // An answer came during the save; sign out again.
  | "changed"
  // No answer from the server: nothing has been cleared.
  | "blocked";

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
  let signingOut = false;

  /** The step "401": the session has ended, so the copy of the account leaves the page. */
  async function ended() {
    page.clearCookie();
    const record = sync.account;
    const left = record ? await page.leave(record) : undefined;
    page.signedOut(left?.aside ?? false);
    page.render();
  }

  async function otherAccount() {
    const record = sync.account;
    if (!record) return;
    await page.leave(record);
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
    page.render();
    return false;
  }

  // At the start and when the page comes to the front.
  function check(): Promise<void> {
    return (checking ??= run().finally(() => (checking = undefined)));
  }

  async function run() {
    if (signingOut || (await dropIfGone())) return;
    if (sync.account) return sync.syncNow();
    if (page.cookie() === undefined) return;
    arriving = true;
    page.showAccount();
    try {
      await arrive(await api.me());
    } catch (error) {
      if (isKind(error, "signed-out")) await ended();
      // No answer: the page goes on as it is, and asks again when it is online.
    } finally {
      arriving = false;
      page.showAccount();
    }
  }

  /** Signed in as `me`: by the start of the page, or by the form. */
  async function arrive(me: Me) {
    const record = sync.account;
    if (record && record.id !== me.account.id) await page.leave(record);
    if (sync.account) return sync.syncNow();
    const { id, name, username, classes } = me.account;
    let online: OnlineCopy = me;
    const aside = await page.aside(id);
    if (aside) {
      const merged = await mergeAside(id, aside, online);
      if (!merged) return;
      online = merged;
    }
    // Practice that is here already belongs to nobody, so the page asks.
    const next: AccountRecord = {
      id,
      name,
      username,
      classes,
      signedInAt: now(),
      ...(hasLearningProgress(page.getState().progress)
        ? { question: true }
        : {}),
    };
    try {
      await page.save(next, true);
    } catch (error) {
      // Another tab was first. Any other failure leaves the record to this tab only.
      if (error instanceof OtherTabError) {
        await page.refresh();
        return;
      }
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
    aside: AsideCopy,
    first: OnlineCopy,
  ): Promise<OnlineCopy | undefined> {
    let online = first;
    const device = () => makePortableProgress(aside.progress);
    for (;;) {
      let action = decideSync(aside.mark, aside.progress, online);
      if (action === "prompt" && online.progress) {
        const chosen = await page.choose(
          { ...online, progress: online.progress },
          device(),
        );
        if (chosen === "later") return;
        try {
          await page.backup(chosen === "online" ? device() : online.progress);
        } catch {
          return;
        }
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
    const name = usernameOf(username);
    const me = await api.signIn(name, await keyOf(name, password), place);
    accepted();
    await checking;
    await (checking = arrive(me)
      .catch((error) => {
        if (isKind(error, "signed-out")) return ended();
      })
      .finally(() => (checking = undefined)));
    page.showAccount();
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
    let record = sync.account;
    const id = page.cookie();
    if (record && id === undefined) {
      await page.leave(record);
      return "out";
    }
    if (record && id !== record.id) {
      await page.leave(record);
      record = undefined;
    }
    if (!record && id === undefined) return "out";
    signingOut = true;
    let resave = false;
    try {
      await sync.hold();
      if (sync.account && !sync.account.question) {
        const saved = await sync.saveNow(quiet);
        if (saved === "ended") {
          page.clearCookie();
          if (sync.account) await page.leave(sync.account);
          return "out";
        }
        if (saved === "other" && sync.account) await page.leave(sync.account);
        else if (!quiet) {
          resave = saved === "changed";
          if (saved === "prompt") return "conflict";
          if (saved === "changed") return "changed";
          if (saved === "blocked") return "blocked";
        }
      }
      try {
        await api.end(v);
      } catch (error) {
        resave = true;
        if (isKind(error, "confirm")) return "confirm";
        if (!isKind(error, "signed-out")) return "blocked";
      }
      page.clearCookie();
      // Practice that another tab saved after the online save is set aside, not lost.
      if (sync.account) await page.leave(sync.account);
      return "out";
    } finally {
      signingOut = false;
      sync.release(resave);
    }
  }

  return {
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
