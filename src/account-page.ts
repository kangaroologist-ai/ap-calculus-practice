// The half of AccountPage that is storage and the cookie. main.ts adds what the student sees.
import type { AccountRecord, SyncController } from "./account";
import { serverTime } from "./account-api";
import type { AccountPage } from "./account-state";
import { freshProgress, type AppState } from "./progress";
import {
  answerQuestion,
  dropAside,
  endedElsewhere,
  forgetKeptCopy,
  keepCopy,
  leaveAccount,
  readAside,
  saveAccount,
  storedSignIn,
  sweepCopies,
  updateState,
  type AsideCopy,
  type Left,
  type Newer,
} from "./storage";
import { hasLearningProgress, OtherTabError, signInOf } from "./sync";
import { makePortableProgress } from "./transfer";
import type { Config } from "./types";

export interface PageState {
  sync(): SyncController;
  state(): AppState;
  config(): Config;
  // A temporary session writes nothing: its account is in memory only.
  temporary(): boolean;
  // The store refused to clear an account: from now on the session is temporary, and the page
  // says why.
  stopStoring(): void;
  goOnWith(next: AppState): void;
  // Another tab has saved: the page takes its state and account.
  takeOver(newer: Newer): void;
  // Practice waits until the returned function is called.
  hold(): () => void;
}

export const emptyState = (config: Config): AppState => ({
  version: 1,
  progress: freshProgress(config),
});

export function signedInCookie(): number | undefined {
  const value = document.cookie.match(/(?:^|;\s*)signed-in=(\d+)/)?.[1];
  return value === undefined ? undefined : Number(value);
}

/** A hanging store must not keep practice blocked. */
function withinTime<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    work,
    new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(Error("Could not clear this device. Try again.")),
        ms,
      );
    }),
  ]).finally(() => clearTimeout(timer));
}

export function accountStorage(page: PageState, timeoutMs: number) {
  // Practice that left the page while nothing could be stored, one copy for each account,
  // for as long as this page is open.
  const memory = new Map<number, AsideCopy>();

  function leaveInMemory(record: AccountRecord): Left {
    // While the question is open the practice belongs to nobody, so it stays.
    if (record.question) return { state: page.state(), aside: false };
    const { progress } = page.state();
    if (
      !hasLearningProgress(progress) ||
      record.mark?.updatedAt === progress.updatedAt
    )
      return {
        state: undefined,
        aside: memory.has(record.id),
        unstored: memory.get(record.id)?.progress,
      };
    memory.set(record.id, {
      progress,
      ...(record.mark ? { mark: record.mark } : {}),
      at: Date.now(),
    });
    return { state: undefined, aside: true, unstored: progress };
  }

  /** The account leaves the device, and the page shows what is left. */
  async function leave(record: AccountRecord, ended = false): Promise<Left> {
    // No answer may go from the old state into the new one.
    const release = page.hold();
    try {
      const couldNotClear = (memory: Left): Left => {
        page.stopStoring();
        return { ...memory, stuck: true };
      };
      let left: Left;
      if (page.temporary()) {
        // The page keeps its own practice; what the store still holds of the account goes too.
        left = leaveInMemory(record);
        try {
          await withinTime(leaveAccount(record, ended), timeoutMs);
        } catch (error) {
          if (!(error instanceof OtherTabError)) left = couldNotClear(left);
        }
      } else
        try {
          left = await withinTime(leaveAccount(record, ended), timeoutMs);
        } catch (error) {
          if (error instanceof OtherTabError) {
            // Another tab has done this already: this page goes on from there.
            await updateState((newer) => {
              if (!newer) return {};
              page.takeOver(newer);
              return { taken: true };
            });
            // A copy that this version cannot read is there too.
            const aside = await readAside(record.id).then(Boolean, () => true);
            if (signInOf(page.sync().account) !== signInOf(record))
              return { state: page.state(), aside };
            left = { state: undefined, aside };
          } else {
            // The store is full or refused. It stays as it is, and the page goes on without it.
            left = couldNotClear(leaveInMemory(record));
          }
        }
      page.sync().takeAccount(undefined);
      page.goOnWith(left.state ?? emptyState(page.config()));
      return left;
    } finally {
      release();
    }
  }

  return {
    getState: () => page.state(),
    cookie: signedInCookie,
    clearCookie: () => {
      document.cookie = "signed-in=; Path=/; Max-Age=0; Secure; SameSite=Lax";
    },
    save: async (record, signIn) => {
      if (!page.temporary()) await saveAccount(record, signIn);
    },
    leave,
    stopStoring: () => page.stopStoring(),
    answer: async (record, instead) => {
      let next: AppState | undefined;
      if (!page.temporary()) next = await answerQuestion(record, instead);
      else if (instead) {
        const { exportedAt, ...progress } = instead.progress;
        next = { version: 1, progress };
      }
      if (next) page.goOnWith(next);
    },
    aside: async (id) =>
      memory.get(id) ??
      (page.temporary() ? undefined : readAside(id, serverTime())),
    dropAside: async (id) => {
      memory.delete(id);
      if (!page.temporary()) await dropAside(id);
    },
    backup: async (progress, id) => {
      if (!page.temporary()) await keepCopy(id, progress);
    },
    superseded: async (record) => {
      if (page.temporary()) return false;
      const stored = await storedSignIn().catch(() => undefined);
      return stored !== undefined && stored !== signInOf(record);
    },
    endedElsewhere: async (id) =>
      page.temporary() ? undefined : endedElsewhere(id),
    forgetKept: async (id) => {
      // A copy that stays is offered to nobody else.
      if (!page.temporary()) await forgetKeptCopy(id).catch(() => {});
    },
    sweep: async () => {
      const now = serverTime();
      if (now !== undefined && !page.temporary())
        await sweepCopies(now).catch(() => {});
    },
    empty: () => makePortableProgress(freshProgress(page.config())),
  } satisfies Partial<AccountPage>;
}
