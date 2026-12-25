// The half of AccountPage that is storage and the cookie. main.ts adds what the student sees.
import type { AccountRecord, SyncController } from "./account";
import type { AccountPage } from "./account-state";
import { freshProgress, type AppState } from "./progress";
import {
  answerQuestion,
  dropAside,
  leaveAccount,
  readAside,
  saveAccount,
  saveBackup,
  updateState,
  type Left,
  type Newer,
} from "./storage";
import { OtherTabError, signInOf } from "./sync";
import { makePortableProgress } from "./transfer";
import type { Config } from "./types";

export interface PageState {
  sync(): SyncController;
  state(): AppState;
  config(): Config;
  // A temporary session writes nothing: its account is in memory only.
  temporary(): boolean;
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
  /** The account leaves the device, and the page shows what is left. */
  async function leave(record: AccountRecord): Promise<Left> {
    // No answer may go from the old state into the new one.
    const release = page.hold();
    try {
      let left: Left = {
        state: record.question ? page.state() : undefined,
        aside: false,
      };
      if (!page.temporary())
        try {
          left = await withinTime(leaveAccount(record), timeoutMs);
        } catch (error) {
          if (!(error instanceof OtherTabError)) throw error;
          // Another tab has done this already: this page goes on from there.
          await updateState((newer) => {
            if (!newer) return {};
            page.takeOver(newer);
            return { taken: true };
          });
          if (signInOf(page.sync().account) !== signInOf(record))
            return { state: page.state(), aside: false };
          left = { state: undefined, aside: false };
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
    answer: async (record, instead) => {
      let next: AppState | undefined;
      if (!page.temporary()) next = await answerQuestion(record, instead);
      else if (instead) {
        const { exportedAt, ...progress } = instead.progress;
        next = { version: 1, progress };
      }
      if (next) page.goOnWith(next);
    },
    aside: async (id) => (page.temporary() ? undefined : readAside(id)),
    dropAside: async (id) => {
      if (!page.temporary()) await dropAside(id);
    },
    backup: async (progress) => {
      if (!page.temporary()) await saveBackup(progress);
    },
    empty: () => makePortableProgress(freshProgress(page.config())),
  } satisfies Partial<AccountPage>;
}
