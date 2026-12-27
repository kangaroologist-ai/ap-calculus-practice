import {
  AccountError,
  getMe,
  putProgress,
  type ClassRef,
  type Me,
  type OnlineCopy,
  type PutResult,
} from "./account-api";
import { NewerProgressError } from "./migrate";
import { totalsOf, type AppState, type Progress } from "./progress";
import {
  createSaveScheduler,
  decideSync,
  OtherTabError,
  sameProgress,
  signInOf,
  type SaveTimer,
  type SyncAction,
  type SyncMark,
} from "./sync";
import {
  encodeProgress,
  makePortableProgress,
  type PortableProgress,
} from "./transfer";

// The sync of the signed-in account (S4, S5). This module owns the decisions; the page
// owns the state, storage, and all DOM. Sign-in and sign-out are in account-state.ts.

// What the device keeps about the account. No password, no key, no session.
export interface AccountRecord {
  id: number;
  name: string;
  username: string;
  classes: ClassRef[];
  mark?: SyncMark;
  // Set while "Is this practice yours?" is open: nothing is saved or loaded then.
  question?: true;
  // Tells two sign-ins of one account apart.
  signedInAt: number;
}

export interface ConflictCopy {
  revision: number;
  progress: PortableProgress;
  updatedAt: number | null;
}

// "waiting": the server does not have what the page shows, and no save is on its way: the
// question is open, or the last save was not taken.
export type AccountStatus =
  | "saved"
  | "saving"
  | "offline"
  | "waiting"
  | "stopped";

export const WRONG_PASSWORD_MESSAGE =
  "The username or password is not right.";
export const TOO_MANY_ATTEMPTS_MESSAGE =
  "Too many tries. Wait 10 minutes, then try again.";
export const NO_CONNECTION_MESSAGE = "No connection. Try again.";
export const UNAVAILABLE_MESSAGE =
  "Online saving is unavailable right now. Try again later.";
export const RELOAD_MESSAGE = "Reload the page to update.";
export const SIGN_OUT_OFFLINE_MESSAGE =
  "You are still signed in. Connect to the internet, then sign out.";
export const SIGN_OUT_UNSAVED_MESSAGE =
  "Your progress changed while signing out, so it's still on this device. Sign out again to finish.";

export function statusLabel(status: AccountStatus, message?: string) {
  switch (status) {
    case "saving":
      return "Saving…";
    case "offline":
      return "Offline: saved on this device";
    case "waiting":
      return "Not saved online yet";
    case "stopped":
      return message || RELOAD_MESSAGE;
    default:
      return "Saved online";
  }
}

export function signInFailureMessage(error: unknown) {
  if (error instanceof NewerProgressError) return RELOAD_MESSAGE;
  if (error instanceof AccountError) {
    if (error.kind === "wrong-password") return WRONG_PASSWORD_MESSAGE;
    if (error.kind === "too-many-attempts") return TOO_MANY_ATTEMPTS_MESSAGE;
    if (error.kind === "offline") return NO_CONNECTION_MESSAGE;
  }
  return UNAVAILABLE_MESSAGE;
}

export function saveProgress(
  account: AccountRecord,
  progress: Progress,
  keepalive = false,
): Promise<PutResult> {
  const snapshot = makePortableProgress(progress);
  return putProgress(
    {
      account: account.id,
      baseRevision: account.mark?.revision ?? 0,
      progress: encodeProgress(snapshot),
      updatedAt: snapshot.updatedAt,
      totals: totalsOf(progress),
    },
    keepalive,
  );
}

export interface SyncHost {
  getState(): AppState;
  // Brings in the mark that another tab saved. False when this tab does not have the
  // newest progress or the account of the device: then it decides nothing.
  refresh(): Promise<boolean>;
  replaceState(
    snapshot: PortableProgress,
    id: string,
    keepBackup: boolean,
    // Asked at the moment of the change; the host refuses with an OtherTabError when it says no.
    stillRight: () => boolean,
  ): Promise<AppState>;
  // Refused with an OtherTabError when the account of the device is another one.
  saveAccount(record: AccountRecord, signIn: boolean): Promise<unknown>;
  setStatus(status: AccountStatus, message?: string): void;
  openConflict(online: ConflictCopy): void;
  // The server has ended the session: the copy of the account leaves the page.
  ended(): Promise<void>;
  // Another account is signed in here than the one of the record.
  otherAccount(): Promise<void>;
  render(): void;
}

export interface AccountApi {
  me(): Promise<Me>;
  save(
    account: AccountRecord,
    progress: Progress,
    keepalive: boolean,
  ): Promise<PutResult>;
}

export interface SyncControllerOptions {
  host: SyncHost;
  initialAccount?: AccountRecord;
  api?: AccountApi;
  timer?: SaveTimer;
}

// What the save before a sign-out ended with.
export type SignOutSave =
  | "saved"
  // An answer came while the save was on its way.
  | "changed"
  // Two copies differ; the student chooses one first.
  | "prompt"
  | "ended"
  | "other"
  // No connection.
  | "blocked"
  | "too-many"
  // The service failed.
  | "unavailable";

/** Why a sign-out could not reach the server. */
export const signOutFailure = (error: unknown) => {
  const kind = error instanceof AccountError ? error.kind : undefined;
  if (kind === "offline") return "blocked" as const;
  if (kind === "too-many-attempts") return "too-many" as const;
  return "unavailable" as const;
};

const defaultApi: AccountApi = { me: getMe, save: saveProgress };

export function createSyncController({
  host,
  initialAccount,
  api = defaultApi,
  timer,
}: SyncControllerOptions) {
  let account = initialAccount ? structuredClone(initialAccount) : undefined;
  // The account that this tab showed last, until the page has said that it is gone.
  let held = account?.id;
  let stopped = false;
  let signingOut = false;
  let status: AccountStatus =
    initialAccount &&
    (initialAccount.question ||
      host.getState().progress.updatedAt !== initialAccount.mark?.updatedAt)
      ? "waiting"
      : "saved";
  let statusMessage: string | undefined;
  let inflight: Promise<void> | undefined;
  // Every server call runs alone. Two saves from one base revision would make
  // the second one a conflict with this device's own copy.
  let queue: Promise<unknown> = Promise.resolve();
  const exclusive = <T>(operation: () => Promise<T>): Promise<T> => {
    const run = queue.then(operation, operation);
    queue = run.catch(() => {});
    return run;
  };
  const sendNow = (record: AccountRecord, progress: Progress) =>
    api.save(record, progress, false);

  const changed = () =>
    !!account && host.getState().progress.updatedAt !== account.mark?.updatedAt;
  // Nothing is saved or loaded without an account, or while its question is open.
  const resting = () =>
    !account || !!account.question || stopped || signingOut;

  const publish = (next: AccountStatus, message?: string) => {
    // "Saved online" only when the server has what the page shows.
    if (next === "saved" && !account?.question && changed())
      next = scheduler.waiting ? "saving" : "waiting";
    status = next;
    statusMessage = message;
    if (next === "stopped") stopped = true;
    host.setStatus(next, message);
  };

  const remember = async () => {
    if (!account) return;
    try {
      await host.saveAccount(structuredClone(account), false);
    } catch {
      // The record and its mark still work in this tab.
    }
  };

  const failSync = async (error: unknown) => {
    // The page goes on from the other tab's progress and syncs again.
    if (error instanceof OtherTabError) return publish("saved");
    if (error instanceof NewerProgressError)
      return publish("stopped", RELOAD_MESSAGE);
    if (error instanceof AccountError) {
      if (error.kind === "stale") return;
      if (error.kind === "signed-out") return host.ended();
      if (error.kind === "other-account") return host.otherAccount();
      if (error.kind === "offline") return publish("offline");
      // The service refused. What the page shows can be online all the same.
      return publish(changed() ? "waiting" : "saved");
    }
    publish("stopped", (error as Error)?.message || RELOAD_MESSAGE);
  };

  // Only a download that the student chose (the conflict prompt) keeps the
  // replaced copy as the backup; the silent rows replace a copy that is
  // already online or empty.
  async function download(
    online: { revision: number; progress: PortableProgress | undefined },
    keepBackup = false,
  ) {
    const record = account;
    const snapshot = online.progress;
    if (!record || !snapshot) return;
    publish("saving");
    const local = host.getState(),
      { updatedAt } = local.progress;
    await host.replaceState(
      snapshot,
      `online:${online.revision}`,
      keepBackup,
      () =>
        account === record &&
        host.getState() === local &&
        local.progress.updatedAt === updatedAt,
    );
    if (account !== record) return;
    record.mark = { revision: online.revision, updatedAt: snapshot.updatedAt };
    await remember();
    publish("saved");
    host.render();
  }

  async function upload(baseRevision: number) {
    const record = account;
    if (!record || stopped) return;
    const progress = host.getState().progress;
    const sentAt = progress.updatedAt;
    const previous = record.mark;
    // putProgress reads the base revision from the mark.
    record.mark = { revision: baseRevision, updatedAt: previous?.updatedAt ?? 0 };
    publish("saving");
    let result: PutResult;
    try {
      result = await sendNow(record, progress);
    } catch (error) {
      record.mark = previous;
      if (account === record) await failSync(error);
      return;
    }
    // Another tab changed the account while the request was pending.
    if (account !== record) return;
    if (result.status === "saved") {
      record.mark = { revision: result.revision, updatedAt: sentAt };
      await remember();
      publish("saved");
      return;
    }
    record.mark = previous;
    await conflict(record, result);
  }

  /** Nothing is saved until the student has chosen, also when the window is closed. */
  function ask({ revision, progress, updatedAt }: ConflictCopy) {
    publish("waiting");
    host.openConflict({ revision, progress, updatedAt });
  }

  async function apply(action: SyncAction, online: OnlineCopy) {
    const record = account;
    if (!record) return;
    switch (action) {
      // "none" on an empty account records the baseline too, so starting an
      // untouched session is not mistaken for a change worth uploading.
      case "none":
      case "adopt":
        record.mark = {
          revision: online.revision,
          updatedAt: host.getState().progress.updatedAt,
        };
        await remember();
        publish("saved");
        return;
      case "upload":
        await upload(online.revision);
        return;
      case "download":
        await download(online);
        return;
      case "prompt":
        if (online.progress) ask({ ...online, progress: online.progress });
        else await upload(online.revision);
        return;
    }
  }

  // `record` is the account that got this answer.
  async function conflict(record: AccountRecord, online: OnlineCopy) {
    if (account !== record) return "resolved" as const;
    // The other copy can be the one that another tab of this device has saved.
    if (!(await host.refresh())) {
      publish("saved");
      return "resolved" as const;
    }
    if (account !== record) return "resolved" as const;
    // Another tab has saved after the server gave this answer.
    if (record.mark && record.mark.revision > online.revision) {
      if (changed()) await upload(record.mark.revision);
      else publish("saved");
      return "resolved" as const;
    }
    const action = decideSync(record.mark, host.getState().progress, {
      revision: online.revision,
      progress: online.progress,
    });
    if (action === "prompt" && online.progress) {
      ask({ ...online, progress: online.progress });
      return "prompt" as const;
    }
    await apply(action, online);
    return "resolved" as const;
  }

  const saveWaiting = async (keepalive: boolean) => {
    const record = account;
    if (!record || record.question || stopped) return;
    const progress = host.getState().progress;
    if (progress.updatedAt === record.mark?.updatedAt) return;
    const sentAt = progress.updatedAt;
    publish("saving");
    let result: PutResult;
    try {
      result = await api.save(record, progress, keepalive);
    } catch (error) {
      if (account === record) await failSync(error);
      return;
    }
    if (account !== record) return;
    if (result.status === "conflict") {
      try {
        await conflict(record, result);
      } catch (error) {
        await failSync(error);
      }
      return;
    }
    record.mark = { revision: result.revision, updatedAt: sentAt };
    await remember();
    publish("saved");
  };

  // A page-hide request may start before scheduler.flush() can mark it urgent,
  // so carry keepalive across the scheduler's own start path.
  let keepaliveNext = false;
  const scheduler = createSaveScheduler((keepalive) => {
    const urgent = keepalive || keepaliveNext;
    keepaliveNext = false;
    const running = exclusive(() => saveWaiting(urgent));
    inflight = running;
    void running.finally(() => {
      if (inflight === running) inflight = undefined;
    });
    return running;
  }, timer);

  function localSaved() {
    if (resting() || !changed()) return;
    // The newest answer is only on this device until the waiting save runs.
    publish(globalThis.navigator?.onLine === false ? "offline" : "saving");
    scheduler.request();
  }

  function retry() {
    if (resting()) return;
    if (changed()) scheduler.request();
    else void syncNow();
  }

  function flush() {
    if (resting() || !changed()) return;
    keepaliveNext = true;
    scheduler.request();
    scheduler.flush();
  }

  function syncNow() {
    return exclusive(syncOnce);
  }

  async function syncOnce() {
    const record = account;
    if (!record || stopped || signingOut) return;
    // A look with nothing to save leaves "Saved online" as it is.
    if (record.question) publish("waiting");
    else if (changed()) publish("saving");
    while (account === record && !stopped && !signingOut) {
      const mark = record.mark;
      const asked = structuredClone(host.getState().progress);
      let answer: Me;
      try {
        answer = await api.me();
      } catch (error) {
        if (account !== record) return;
        // An open question needs no connection, but an ended session closes it.
        if (record.question && !isEnded(error)) publish("waiting");
        else await failSync(error);
        return;
      }
      if (account !== record || stopped || signingOut) return;
      if (answer.account.id !== record.id) return host.otherAccount();
      record.name = answer.account.name;
      record.username = answer.account.username;
      record.classes = answer.account.classes;
      await remember();
      if (account !== record || stopped || signingOut) return;
      if (!(await host.refresh())) {
        publish("saved");
        return;
      }
      if (account !== record || stopped || signingOut) return;
      if (record.question) return publish("waiting");
      // A save that finished while this response was pending moved the mark
      // forward, so the response describes an older copy. Ask again rather
      // than applying it over newer progress.
      if (record.mark !== mark) continue;
      // The student went on while the request was pending: an online copy equal to
      // what this device had then is no second copy.
      if (
        answer.progress &&
        answer.revision !== mark?.revision &&
        sameProgress(asked, answer.progress)
      )
        record.mark = { revision: answer.revision, updatedAt: asked.updatedAt };
      try {
        await apply(
          decideSync(record.mark, host.getState().progress, answer),
          answer,
        );
      } catch (error) {
        await failSync(error);
      }
      return;
    }
  }

  // The first sync of a sign-in, with the answer that the sign-in brought.
  function applyOnline(online: OnlineCopy) {
    const record = account;
    return exclusive(async () => {
      if (!record || account !== record || record.question) return;
      publish("saving");
      try {
        if (!(await host.refresh())) throw new OtherTabError();
        if (account !== record) return;
        // Another tab has the same sign-in and has synced it.
        if (record.mark) return await syncOnce();
        await apply(
          decideSync(record.mark, host.getState().progress, online),
          online,
        );
      } catch (error) {
        await failSync(error);
      }
    });
  }

  // A choice waits for the open request, and the student can change meanwhile.
  function useOnlineCopy(online: ConflictCopy) {
    const record = account;
    return exclusive(() => downloadChosen(record, online));
  }

  async function downloadChosen(
    record: AccountRecord | undefined,
    online: ConflictCopy,
  ) {
    if (account !== record) return;
    try {
      await download(online, true);
    } catch (error) {
      await failSync(error);
      throw error;
    }
  }

  function keepLocalCopy(online: ConflictCopy) {
    const record = account;
    return exclusive(() => uploadChosen(record, online));
  }

  async function uploadChosen(
    record: AccountRecord | undefined,
    online: ConflictCopy,
  ) {
    if (!record || account !== record || stopped) return;
    const progress = host.getState().progress;
    const sentAt = progress.updatedAt;
    const previous = record.mark;
    record.mark = { revision: online.revision, updatedAt: previous?.updatedAt ?? 0 };
    publish("saving");
    let result: PutResult;
    try {
      result = await sendNow(record, progress);
    } catch (error) {
      record.mark = previous;
      if (account !== record) return;
      await failSync(error);
      throw error;
    }
    if (result.status === "conflict") {
      record.mark = previous;
      await conflict(record, result);
      return;
    }
    if (account !== record) return;
    record.mark = { revision: result.revision, updatedAt: sentAt };
    await remember();
    publish("saved");
  }

  // `quiet`: nobody is asked, so two copies that differ are not resolved here.
  async function saveForSignOut(quiet: boolean): Promise<SignOutSave> {
    const record = account;
    if (!record || record.question) return "saved";
    const progress = host.getState().progress;
    const sentAt = progress.updatedAt;
    // Nothing has changed since the last save: there is nothing to send.
    if (sentAt === record.mark?.updatedAt) return "saved";
    publish("saving");
    let result: PutResult;
    try {
      result = await sendNow(record, progress);
    } catch (error) {
      if (isEnded(error)) return "ended";
      if (error instanceof AccountError && error.kind === "other-account")
        return "other";
      await failSync(error);
      return signOutFailure(error);
    }
    if (result.status === "conflict") {
      if (quiet) {
        publish("waiting");
        return "blocked";
      }
      try {
        const outcome = await conflict(record, result);
        if (outcome === "prompt") return "prompt";
        // A choice that did not save this device's copy leaves it changed;
        // clearing now would lose it.
        if (stopped || account !== record) return "blocked";
        if (changed()) {
          publish("saving");
          return "changed";
        }
        return "saved";
      } catch (error) {
        await failSync(error);
        return "blocked";
      }
    }
    record.mark = { revision: result.revision, updatedAt: sentAt };
    await remember();
    if (account !== record) return "blocked";
    // An answer graded while the request was pending is not in the uploaded
    // snapshot, so clearing now would erase it (and its backup).
    if (changed()) {
      publish("saving");
      return "changed";
    }
    publish("saved");
    return "saved";
  }

  // No save starts and none runs from here until release().
  async function hold() {
    signingOut = true;
    scheduler.cancel();
    keepaliveNext = false;
    if (inflight) await inflight.catch(() => {});
  }

  // `resave`: the account stays, and something waits to go online.
  function release(resave = false) {
    signingOut = false;
    if (resave && !resting()) scheduler.request();
  }

  function saveNow(quiet = false) {
    return exclusive(() => saveForSignOut(quiet));
  }

  // A sign-in, or another tab has signed in, signed out, answered or synced: this tab
  // goes on with that record.
  function takeAccount(next: AccountRecord | undefined) {
    if (account && next && signInOf(next) === signInOf(account)) {
      const { mark } = next,
        own = account.mark,
        asked = account.question;
      if (
        mark &&
        (!own ||
          mark.revision > own.revision ||
          (mark.revision === own.revision && mark.updatedAt !== own.updatedAt))
      )
        account.mark = { ...mark };
      if (next.question) account.question = true;
      else delete account.question;
      if (asked !== account.question)
        publish(account.question ? "waiting" : "saved");
      // Another tab's progress can be on the page now, without its save.
      else if (status === "saved") publish("saved");
      return;
    }
    if (!account && !next) return;
    scheduler.cancel();
    keepaliveNext = false;
    account = next && structuredClone(next);
    if (account) held = account.id;
    stopped = false;
    publish(account?.question ? "waiting" : "saved");
  }

  return {
    get account() {
      return account;
    },
    get status() {
      return status;
    },
    get statusMessage() {
      return statusMessage;
    },
    takeAccount,
    get held() {
      return held;
    },
    forget() {
      held = account?.id;
    },
    applyOnline,
    syncNow,
    localSaved,
    retry,
    flush,
    hold,
    release,
    saveNow,
    useOnlineCopy,
    keepLocalCopy,
  };
}

const isEnded = (error: unknown) =>
  error instanceof AccountError && error.kind === "signed-out";

export type SyncController = ReturnType<typeof createSyncController>;
