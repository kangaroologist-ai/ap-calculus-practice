// Every step of the account on a device, through the real storage, API client and sync, against
// the stand-in service. A "tab" is its own copy of the modules; a reload is a new tab.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountRecord, ConflictCopy } from '../src/account';
import { freshProgress, stateFor, type AppState, type Progress } from '../src/progress';
import type { Newer } from '../src/storage';
import { decodeProgress, encodeProgress, makePortableProgress } from '../src/transfer';
import type { Config } from '../src/types';
import { Service } from './helpers/service';

// One database for every tab: resetting the modules must not make a new one.
const { fakeIdb } = await vi.hoisted(() => import('./helpers/fake-idb'));
vi.mock('idb', () => ({ openDB: fakeIdb.openDB }));

const NOW = Date.now() - 100_000;
const config: Config = {
  schemaVersion: 1, revision: 'account-state-test', initialUnlockedLevel: 1,
  disabledFamilies: [], sessionLength: 12,
};
const ADA = 11, BEN = 12;
const PASSWORD = 'correct horse';

/** Progress with `answers` answers; the number also tells copies apart. */
function practised(answers: number, at = NOW + answers * 100): Progress {
  const p = freshProgress(config, NOW - 60_000);
  stateFor(p, 'power', NOW - 60_000).basic.streak = 1;
  stateFor(p, 'power', NOW - 60_000).lastSeen = answers;
  p.sequence = answers;
  p.updatedAt = at;
  return p;
}

let service: Service;
// The cookies of the one browser that all tabs are in.
let jar: Map<string, string>;
const takeCookies = (lines: string[]) => {
  for (const line of lines) {
    const [pair = ''] = line.split(';'), at = pair.indexOf('=');
    if (/Max-Age=0/.test(line)) jar.delete(pair.slice(0, at));
    else jar.set(pair.slice(0, at), pair.slice(at + 1));
  }
};

beforeEach(async () => {
  fakeIdb.records.clear();
  fakeIdb.options.failPuts.clear();
  jar = new Map();
  service = new Service();
  for (const [id, name, username] of [[ADA, 'Ada Test', 'ada1'], [BEN, 'Ben Test', 'ben1']] as const)
    await service.add(
      { id, group: 'student', name, username, classes: [{ prefix: 'TEST', name: 'Test class', own: true }] },
      PASSWORD,
    );
  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('Cookie', [...jar].map(([name, value]) => `${name}=${value}`).join('; '));
    headers.set('Origin', service.practiceOrigin);
    const response = await service.handle(new Request(service.practiceOrigin + path, { ...init, headers }));
    takeCookies(response.headers.getSetCookie());
    return response;
  });
  vi.stubGlobal('document', {
    get cookie() {
      return [...jar].filter(([name]) => !name.startsWith('__Host')).map(([n, v]) => `${n}=${v}`).join('; ');
    },
    set cookie(line: string) {
      takeCookies([line]);
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

/** The ticket flow, or the home signing somebody in: the browser has the cookies after it. */
const signInBrowser = (account: number) => takeCookies(service.open(account).cookies);
const online = (account: number, p: Progress, revision = 1) =>
  service.progress.set(account, {
    revision, progress: encodeProgress(makePortableProgress(p)), updatedAt: p.updatedAt, savedAt: Date.now(),
  });
const onlineAnswers = (account: number) => {
  const saved = service.progress.get(account)?.progress;
  return saved ? decodeProgress(saved).sequence : undefined;
};
const asked = (route: string) => service.log.filter((entry) => entry === route).length;
const writes = () => asked('PUT /api/progress');

const record = () => fakeIdb.records.get('account-f4-s64') as AccountRecord | undefined;
const local = () => (fakeIdb.records.get('state-f4-s64') as AppState | undefined)?.progress;
const backup = () => (fakeIdb.records.get('backup-f4-s64') as AppState | undefined)?.progress;
const aside = (account: number) =>
  fakeIdb.records.get(`aside:${account}`) as { progress: Progress; mark?: unknown } | undefined;

/** A page that has loaded, as main.ts puts it together, without the DOM. */
async function openTab() {
  vi.resetModules();
  const storage = await import('../src/storage');
  const { createSyncController } = await import('../src/account');
  const { createAccountState } = await import('../src/account-state');
  const { accountStorage, emptyState } = await import('../src/account-page');

  let state = (await storage.loadState()) ?? emptyState(config);
  let due: (() => void) | undefined;
  const seen = {
    panels: [] as boolean[],
    conflicts: [] as ConflictCopy[],
    choices: [] as { online: number; device: number }[],
    status: '',
    failures: [] as unknown[],
    unstored: [] as (number | undefined)[],
  };
  const tab = {
    choice: 'later' as 'online' | 'device' | 'later',
    // What happens while the window with the choice is open.
    duringChoice: () => {},
    held: false,
    // The page is busy with an answer: it takes nothing over now.
    busy: false,
    // The storage was refused: nothing is written.
    temporary: false,
  };
  const takeOver = ({ state: newest, account }: Newer) => {
    state = newest ?? emptyState(config);
    sync.takeAccount(account);
  };
  const refresh = async () => {
    if (tab.busy || tab.temporary) return;
    await storage.updateState((newer) => {
      if (!newer) return {};
      takeOver(newer);
      return { taken: true };
    });
  };
  const stored = accountStorage(
    {
      sync: () => sync,
      state: () => state,
      config: () => config,
      temporary: () => tab.temporary,
      stopStoring: () => (tab.temporary = true),
      goOnWith: (next) => (state = next),
      takeOver,
      hold: () => {
        tab.held = true;
        return () => (tab.held = false);
      },
    },
    1000,
  );
  const sync = createSyncController({
    host: {
      getState: () => state,
      async refresh() {
        if (tab.temporary) return true;
        const account = await storage.accountOfNewest();
        if (account) sync.takeAccount(account);
        return !!account;
      },
      replaceState: async (snapshot, id, keepBackup, stillRight) => {
        if (!tab.temporary) return (state = await storage.replaceState(snapshot, id, keepBackup, stillRight));
        const { exportedAt, ...progress } = snapshot;
        return (state = { version: 1, progress, lastImportedId: id });
      },
      saveAccount: stored.save,
      setStatus: (status) => (seen.status = status),
      openConflict: (copy) => seen.conflicts.push(copy),
      ended: () => accounts.ended(),
      otherAccount: () => accounts.otherAccount(),
      render() {},
    },
    initialAccount: await storage.loadAccount(),
    timer: {
      setTimeout: (run) => (due = run),
      clearTimeout: () => (due = undefined),
      now: () => Date.now(),
    },
  });
  const accounts = createAccountState({
    sync,
    page: {
      ...stored,
      refresh,
      async choose(copy, device) {
        seen.choices.push({ online: copy.progress.sequence, device: device.sequence });
        const { choice } = tab;
        tab.duringChoice();
        return choice;
      },
      signedOut: (kept, unstored) => {
        seen.panels.push(kept);
        seen.unstored.push(unstored?.sequence);
      },
      failed: (error) => seen.failures.push(error),
      render() {},
      showAccount() {},
    },
  });
  return Object.defineProperty(Object.assign(tab, {
    accounts,
    sync,
    storage,
    seen,
    refresh,
    /** As the page does at its start: what needs no network first. */
    async start() {
      await accounts.dropIfGone();
      await accounts.check();
    },
    async practise(answers: number) {
      state = { version: 1, progress: practised(answers) };
      if (!tab.temporary) await storage.saveState(state);
      sync.localSaved();
    },
    /** A question that was only skipped: nothing was answered. */
    async skip() {
      const progress = practised(1);
      progress.skills.power!.lastSeen = 0;
      progress.skills.power!.basic.streak = 0;
      state = { version: 1, progress };
      await storage.saveState(state);
    },
    /** The 5 s wait of a save ends. */
    async wait() {
      const run = due;
      due = undefined;
      run?.();
      await new Promise((resolve) => setTimeout(resolve, 20));
    },
  }), 'state', { get: () => state }) as typeof tab & {
    accounts: typeof accounts;
    sync: typeof sync;
    storage: typeof storage;
    seen: typeof seen;
    refresh: typeof refresh;
    readonly state: AppState;
    start(): Promise<void>;
    practise(answers: number): Promise<void>;
    skip(): Promise<void>;
    wait(): Promise<void>;
  };
}

/** A signed-in device whose practice (`answers`) is saved online. */
async function signedIn(answers = 3, account = ADA) {
  online(account, practised(answers));
  signInBrowser(account);
  const tab = await openTab();
  await tab.start();
  expect(record()?.id).toBe(account);
  return tab;
}

describe('the start of the page', () => {
  it('asks nothing without a record and without the cookie', async () => {
    const tab = await openTab();
    await tab.start();
    expect(service.log).toEqual([]);
    expect(record()).toBeUndefined();
    expect(tab.seen.panels).toEqual([]);
  });

  it('keeps what an account needs, and no password or key', async () => {
    const tab = await signedIn();
    expect(Object.keys(record()!).sort()).toEqual(['classes', 'id', 'mark', 'name', 'signedInAt', 'username']);
    expect(tab.sync.account?.name).toBe('Ada Test');
    expect(JSON.stringify([...fakeIdb.records])).not.toContain(PASSWORD);
  });

  it('takes the newer online copy of the same account', async () => {
    await signedIn(3);
    online(ADA, practised(9), 2);
    const tab = await openTab();
    await tab.start();
    expect(tab.state.progress.sequence).toBe(9);
    expect(record()?.mark?.revision).toBe(2);
  });

  it('goes on with the device copy without a connection, and syncs when it is back', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    const tab = await openTab();
    await tab.start();
    expect(tab.seen.status).toBe('offline');
    expect(tab.state.progress.sequence).toBe(5);
    expect(record()?.id).toBe(ADA);
    service.offline = false;
    await tab.accounts.check(); // the "online" event
    expect(tab.seen.status).toBe('saved');
    expect(onlineAnswers(ADA)).toBe(5);
  });

  it('finishes a first sign-in later when there is no connection at the start', async () => {
    online(ADA, practised(7));
    signInBrowser(ADA);
    service.offline = true;
    const tab = await openTab();
    await tab.start();
    expect(record()).toBeUndefined();
    expect(tab.accounts.arriving).toBe(false);
    expect(tab.seen.panels).toEqual([]);
    service.offline = false;
    await tab.accounts.check();
    expect(record()?.id).toBe(ADA);
    expect(tab.state.progress.sequence).toBe(7);
  });

  it('loads the online copy onto a device without practice', async () => {
    online(ADA, practised(7));
    signInBrowser(ADA);
    const tab = await openTab();
    await tab.start();
    expect(tab.state.progress.sequence).toBe(7);
    expect(record()?.question).toBeUndefined();
    expect(writes()).toBe(0);
  });
});

describe('a session that has ended', () => {
  it('removes a saved copy at once without the cookie, also without a network', async () => {
    await signedIn(3);
    jar.delete('signed-in');
    service.offline = true;
    const before = service.log.length;
    const tab = await openTab();
    await tab.accounts.dropIfGone(); // before the first screen
    expect(tab.state.progress.sequence).toBe(0);
    expect(tab.sync.account).toBeUndefined();
    expect(record()).toBeUndefined();
    expect(local()).toBeUndefined();
    expect(backup()).toBeUndefined();
    expect(aside(ADA)).toBeUndefined();
    expect(tab.seen.panels).toEqual([false]);
    expect(service.log.length).toBe(before);
  });

  it('sets unsaved practice aside and says so', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    jar.delete('signed-in');
    const tab = await openTab();
    await tab.start();
    expect(tab.seen.panels).toEqual([true]);
    expect(aside(ADA)?.progress.sequence).toBe(5);
    expect(local()).toBeUndefined();
    expect(onlineAnswers(ADA)).toBe(3);
  });

  it('leaves the page at a 401, and shows the panel once', async () => {
    const tab = await signedIn(3);
    service.end(ADA);
    await tab.accounts.check();
    expect(record()).toBeUndefined();
    expect(tab.state.progress.sequence).toBe(0);
    expect(jar.has('signed-in')).toBe(false);
    await tab.accounts.check();
    expect(tab.seen.panels).toEqual([false]);
  });

  it('leaves the page at a 401 on a save', async () => {
    const tab = await signedIn(3);
    service.end(ADA);
    await tab.practise(4);
    await tab.wait();
    expect(record()).toBeUndefined();
    expect(aside(ADA)?.progress.sequence).toBe(4);
    expect(tab.seen.panels).toEqual([true]);
  });

  it('shows the panel once when only the cookie was there', async () => {
    signInBrowser(ADA);
    service.end(ADA);
    const tab = await openTab();
    await tab.start();
    await tab.accounts.check();
    expect(tab.seen.panels).toEqual([false]);
    expect(asked('GET /api/me')).toBe(1);
  });
});

describe('another account', () => {
  it('sets the unsaved work of the old account aside before the new one shows', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    service.offline = false;
    online(BEN, practised(8));
    signInBrowser(BEN);
    const tab = await openTab();
    await tab.accounts.dropIfGone();
    expect(tab.state.progress.sequence).toBe(0); // before any request
    expect(aside(ADA)?.progress.sequence).toBe(5);
    await tab.accounts.check();
    expect(record()?.id).toBe(BEN);
    expect(tab.state.progress.sequence).toBe(8);
    expect(tab.seen.panels).toEqual([]);
    expect(onlineAnswers(ADA)).toBe(3);
    expect(onlineAnswers(BEN)).toBe(8);
  });

  it('removes a saved copy of the old account', async () => {
    await signedIn(3);
    signInBrowser(BEN);
    const tab = await openTab();
    await tab.start();
    expect(record()?.id).toBe(BEN);
    expect(aside(ADA)).toBeUndefined();
    expect(backup()).toBeUndefined();
    expect(tab.state.progress.sequence).toBe(0);
  });

  it('does not save over the new account from a tab that still shows the old one', async () => {
    const tab = await signedIn(3);
    online(BEN, practised(8));
    signInBrowser(BEN); // another tab signs Ben in
    await tab.practise(4);
    await tab.wait();
    await tab.accounts.check();
    expect(onlineAnswers(BEN)).toBe(8);
    expect(aside(ADA)?.progress.sequence).toBe(4);
    expect(record()?.id).toBe(BEN);
    expect(tab.sync.account?.id).toBe(BEN);
    expect(tab.state.progress.sequence).toBe(8);
  });
});

describe('a copy that was set aside', () => {
  /** Ada practised on to `device` offline, the session ended, and the online copy is as given. */
  async function setAside(device: number, then?: () => void) {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(device);
    service.offline = false;
    jar.delete('signed-in');
    const tab = await openTab();
    await tab.start();
    then?.();
    signInBrowser(ADA);
    return openTab();
  }

  it('goes online when the online copy is still the one it came from', async () => {
    const tab = await setAside(5);
    await tab.start();
    expect(onlineAnswers(ADA)).toBe(5);
    expect(tab.state.progress.sequence).toBe(5);
    expect(aside(ADA)).toBeUndefined();
    expect(record()?.question).toBeUndefined();
  });

  it('asks when both copies changed, and keeps the other one as the backup', async () => {
    for (const choice of ['device', 'online'] as const) {
      fakeIdb.records.clear();
      const tab = await setAside(5, () => online(ADA, practised(9), 2));
      tab.choice = choice;
      await tab.start();
      expect(tab.seen.choices).toEqual([{ online: 9, device: 5 }]);
      expect(tab.state.progress.sequence).toBe(choice === 'device' ? 5 : 9);
      expect(onlineAnswers(ADA)).toBe(choice === 'device' ? 5 : 9);
      expect(kept(ADA)?.progress.sequence).toBe(choice === 'device' ? 9 : 5);
      expect(aside(ADA)).toBeUndefined();
    }
  });

  it('stays, and nothing is signed in on the page, until the choice is made', async () => {
    const tab = await setAside(5, () => online(ADA, practised(9), 2));
    await tab.start();
    expect(aside(ADA)?.progress.sequence).toBe(5);
    expect(record()).toBeUndefined();
    expect(onlineAnswers(ADA)).toBe(9);
    // The page knows whose session it is, and a look at the page asks nothing again.
    expect(tab.accounts.postponed).toEqual({ id: ADA, name: 'Ada Test' });
    await tab.accounts.check();
    expect(tab.seen.choices).toHaveLength(1);
    // Without a connection the button leaves the choice open.
    service.offline = true;
    expect(await tab.accounts.choose()).toMatchObject({ kind: 'offline' });
    expect(tab.accounts.postponed?.id).toBe(ADA);
    service.offline = false;
    tab.choice = 'device';
    // Nor when the service does not take the copy that was chosen.
    service.failing = 'PUT /api/progress';
    expect(await tab.accounts.choose()).toMatchObject({ kind: 'unavailable' });
    expect(tab.accounts.postponed?.id).toBe(ADA);
    expect(tab.seen.failures).toEqual([]);
    expect(aside(ADA)?.progress.sequence).toBe(5);
    service.failing = false;
    expect(await tab.accounts.choose()).toBeUndefined();
    expect(tab.accounts.postponed).toBeUndefined();
    expect(onlineAnswers(ADA)).toBe(5);
    expect(record()?.id).toBe(ADA);
  });

  it('opens nothing when the session ends, or changes, while the choice is open', async () => {
    for (const choice of ['online', 'later'] as const)
      for (const next of [undefined, BEN]) {
        fakeIdb.records.clear();
        const tab = await setAside(5, () => online(ADA, practised(9), 2));
        tab.choice = choice;
        tab.duringChoice = () => {
          tab.choice = 'later';
          if (next) signInBrowser(next);
          else jar.delete('signed-in');
        };
        await tab.start();
        await vi.waitFor(() => expect(tab.accounts.arriving).toBe(false));
        expect(tab.accounts.postponed).toBeUndefined();
        await vi.waitFor(() => expect(record()?.id).toBe(next));
        expect(aside(ADA)?.progress.sequence).toBe(5);
      }
  });

  it('is not asked about any more when the session of the open choice is gone', async () => {
    const tab = await setAside(5, () => online(ADA, practised(9), 2));
    await tab.start();
    expect(tab.accounts.postponed?.id).toBe(ADA);
    jar.delete('signed-in');
    await tab.accounts.check();
    expect(tab.accounts.postponed).toBeUndefined();
    expect(aside(ADA)?.progress.sequence).toBe(5);
    expect(record()).toBeUndefined();
  });

  it('is compared first, and then the practice on the device is asked about', async () => {
    const tab = await setAside(5);
    // Practice without an account after the session ended.
    await tab.practise(2);
    await tab.start();
    expect(onlineAnswers(ADA)).toBe(5);
    expect(aside(ADA)).toBeUndefined();
    expect(record()?.question).toBe(true);
    expect(tab.state.progress.sequence).toBe(2);
  });
});

describe('"Is this practice yours?"', () => {
  async function question(copy?: Progress) {
    const anonymous = await openTab();
    await anonymous.practise(2);
    if (copy) online(ADA, copy);
    signInBrowser(ADA);
    const tab = await openTab();
    await tab.start();
    expect(record()?.question).toBe(true);
    return tab;
  }

  it('saves and loads nothing while it is open, in no tab, also after a reload', async () => {
    const first = await question(practised(9));
    const second = await openTab();
    await second.start();
    await first.practise(3);
    await first.wait();
    await first.accounts.check();
    const reloaded = await openTab();
    await reloaded.start();
    expect(writes()).toBe(0);
    expect(onlineAnswers(ADA)).toBe(9);
    expect(local()?.sequence).toBe(3);
    for (const tab of [first, second, reloaded]) {
      expect(tab.sync.account?.question).toBe(true);
      expect(tab.sync.status).toBe('waiting');
    }
  });

  it('saves the practice to an empty account after "Yes"', async () => {
    const tab = await question();
    await tab.accounts.answer(true);
    expect(record()?.question).toBeUndefined();
    expect(onlineAnswers(ADA)).toBe(2);
    expect(tab.sync.status).toBe('saved');
  });

  it('asks which copy to keep after "Yes" when there is an online one', async () => {
    const tab = await question(practised(9));
    await tab.accounts.answer(true);
    expect(tab.seen.conflicts.map((c) => c.progress.sequence)).toEqual([9]);
    expect(onlineAnswers(ADA)).toBe(9);
    expect(local()?.sequence).toBe(2);
  });

  it('makes the practice the backup after "No", and loads the online copy', async () => {
    const tab = await question(practised(9));
    await tab.accounts.answer(false);
    expect(tab.state.progress.sequence).toBe(9);
    expect(backup()?.sequence).toBe(2);
    expect(writes()).toBe(0);
    expect(record()?.question).toBeUndefined();
  });

  it('starts empty after "No" when the account has no copy', async () => {
    const tab = await question();
    await tab.accounts.answer(false);
    expect(tab.state.progress.sequence).toBe(0);
    expect(backup()?.sequence).toBe(2);
    expect(onlineAnswers(ADA)).toBeUndefined();
  });

  it('takes "No" without a connection, and loads the online copy when it is back', async () => {
    const tab = await question(practised(9));
    service.offline = true;
    await tab.accounts.answer(false);
    expect(tab.state.progress.sequence).toBe(0);
    service.offline = false;
    await tab.accounts.check();
    expect(tab.state.progress.sequence).toBe(9);
    expect(onlineAnswers(ADA)).toBe(9);
    expect(backup()?.sequence).toBe(2);
  });

  it('is answered once: the other tab goes on with the answer', async () => {
    const first = await question();
    const second = await openTab();
    await first.accounts.answer(true);
    await second.accounts.answer(false); // a press on the dialog that was still there
    expect(second.sync.account?.question).toBeUndefined();
    expect(second.state.progress.sequence).toBe(2);
    expect(onlineAnswers(ADA)).toBe(2);
  });

  it('closes without an answer when the session ends, and the practice stays', async () => {
    const tab = await question(practised(9));
    service.end(ADA);
    await tab.accounts.check();
    expect(record()).toBeUndefined();
    expect(tab.state.progress.sequence).toBe(2);
    expect(aside(ADA)).toBeUndefined();
    expect(tab.seen.panels).toEqual([false]);
  });
});

describe('the form in the page', () => {
  it('signs in with the key, never with the password', async () => {
    online(ADA, practised(7));
    const tab = await openTab();
    let accepted = false;
    await tab.accounts.signIn(' Ada1 ', PASSWORD, { touch: true, icon: true }, () => (accepted = true));
    expect(accepted).toBe(true);
    expect(record()?.id).toBe(ADA);
    expect(tab.state.progress.sequence).toBe(7);
    expect(JSON.stringify([...fakeIdb.records])).not.toContain(PASSWORD);
  });

  it('changes nothing with a wrong password', async () => {
    const tab = await openTab();
    await expect(
      tab.accounts.signIn('ada1', 'wrong password', { touch: true, icon: true }, () => {
        throw new Error('accepted');
      }),
    ).rejects.toMatchObject({ kind: 'wrong-password' });
    expect(record()).toBeUndefined();
    expect(jar.has('signed-in')).toBe(false);
    expect(tab.seen.panels).toEqual([]);
  });
});

describe('sign-out', () => {
  it('saves, ends the session, then clears the device', async () => {
    const tab = await signedIn(3);
    await tab.practise(4);
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(service.log.slice(-2)).toEqual(['PUT /api/progress', 'POST /api/signout']);
    expect(onlineAnswers(ADA)).toBe(4);
    expect(record()).toBeUndefined();
    expect(local()).toBeUndefined();
    expect(aside(ADA)).toBeUndefined();
    expect(jar.has('signed-in')).toBe(false);
    expect(service.sessions.size).toBe(0);
    expect(tab.seen.panels).toEqual([]);
    expect(tab.held).toBe(false);
  });

  it('clears nothing without a network', async () => {
    const tab = await signedIn(3);
    service.offline = true;
    await tab.practise(4);
    for (const options of [{}, { quiet: true }, { v: 'from-home' }]) {
      await expect(tab.accounts.signOut(options)).resolves.toBe('blocked');
      expect(record()?.id).toBe(ADA);
      expect(local()?.sequence).toBe(4);
    }
    expect(jar.has('signed-in')).toBe(true);
    service.offline = false;
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(onlineAnswers(ADA)).toBe(4);
  });

  it('takes the value of the home once, and asks with a button for any other', async () => {
    const tab = await signedIn(3);
    await expect(tab.accounts.signOut({ v: 'not-from-home' })).resolves.toBe('confirm');
    expect(record()?.id).toBe(ADA);
    await expect(tab.accounts.signOut({ v: service.signOutValue(ADA) })).resolves.toBe('out');
    expect(record()).toBeUndefined();
  });

  it('sets aside what it cannot save when it may ask nothing', async () => {
    const tab = await signedIn(3);
    service.offline = true;
    await tab.practise(5);
    service.offline = false;
    online(ADA, practised(9), 2);
    await expect(tab.accounts.signOut({ quiet: true, v: service.signOutValue(ADA) })).resolves.toBe('out');
    expect(tab.seen.conflicts).toEqual([]);
    expect(aside(ADA)?.progress.sequence).toBe(5);
    expect(onlineAnswers(ADA)).toBe(9);
    expect(record()).toBeUndefined();
  });

  it('asks which copy to keep first when it may ask', async () => {
    const tab = await signedIn(3);
    service.offline = true;
    await tab.practise(5);
    service.offline = false;
    online(ADA, practised(9), 2);
    await expect(tab.accounts.signOut()).resolves.toBe('conflict');
    expect(tab.seen.conflicts).toHaveLength(1);
    expect(record()?.id).toBe(ADA);
    expect(service.sessions.size).toBe(1);
  });

  it('ends the session of a device with an open question and leaves its practice', async () => {
    const anonymous = await openTab();
    await anonymous.practise(2);
    signInBrowser(ADA);
    const tab = await openTab();
    await tab.start();
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(writes()).toBe(0);
    expect(local()?.sequence).toBe(2);
    expect(record()).toBeUndefined();
    expect(service.sessions.size).toBe(0);
  });

  it('asks the service nothing when nobody is signed in', async () => {
    const tab = await openTab();
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(service.log).toEqual([]);
  });

  it('ends the session when the page has only the cookie', async () => {
    signInBrowser(ADA);
    const tab = await openTab();
    await expect(tab.accounts.signOut({ v: service.signOutValue(ADA) })).resolves.toBe('out');
    expect(service.log).toEqual(['POST /api/signout']);
    expect(service.sessions.size).toBe(0);
  });

  it('clears the device when the session had ended already', async () => {
    const tab = await signedIn(3);
    service.end(ADA);
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(record()).toBeUndefined();
    expect(local()).toBeUndefined();
  });

  it('sets aside what another tab saved after the online save', async () => {
    const tab = await signedIn(3);
    const other = await openTab();
    const handle = service.handle.bind(service);
    service.handle = async (request) => {
      // The other tab records an answer while the sign-out request is on its way.
      if (request.url.endsWith('/api/signout')) await other.practise(6);
      return handle(request);
    };
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(aside(ADA)?.progress.sequence).toBe(6);
    expect(local()).toBeUndefined();
  });

  it('takes the other tabs along', async () => {
    const first = await signedIn(3);
    const second = await openTab();
    await second.start();
    await first.accounts.signOut();
    await second.refresh();
    await second.accounts.check();
    expect(second.sync.account).toBeUndefined();
    expect(second.state.progress.sequence).toBe(0);
  });
});

const kept = (account: number) =>
  fakeIdb.records.get(`kept:${account}`) as { progress: Progress; at: number } | undefined;
const sessionsOf = (account: number) =>
  [...service.sessions.values()].filter((s) => s.account === account).length;
/** Runs `during` before the service answers `route`, once. */
function meanwhile(route: string, during: () => unknown) {
  const handle = service.handle.bind(service);
  let done = false;
  service.handle = async (request) => {
    if (!done && `${request.method} ${new URL(request.url).pathname}` === route) {
      done = true;
      await during();
    }
    return handle(request);
  };
}

describe('practice of nobody and another window', () => {
  it('asks before it takes what another window saved while this one had no network', async () => {
    signInBrowser(ADA);
    service.offline = true;
    const a = await openTab();
    await a.start();
    const b = await openTab();
    await b.start();
    await b.practise(2);
    service.offline = false;
    await a.accounts.check(); // the "online" event
    expect(record()?.question).toBe(true);
    expect(a.state.progress.sequence).toBe(2);
    await b.refresh();
    await b.accounts.check();
    expect(writes()).toBe(0);
    expect(onlineAnswers(ADA)).toBeUndefined();
  });

  it('asks before it takes what was saved while the answer about who is signed in was on its way', async () => {
    signInBrowser(ADA);
    const a = await openTab();
    const b = await openTab();
    meanwhile('GET /api/me', () => b.practise(2));
    await a.start();
    expect(record()?.question).toBe(true);
    expect(writes()).toBe(0);
  });

  it('does not go round in circles when the page cannot take the newer state over', async () => {
    signInBrowser(ADA);
    const a = await openTab();
    const b = await openTab();
    await b.practise(2);
    a.busy = true;
    await a.accounts.check();
    expect(record()).toBeUndefined();
    expect(asked('GET /api/me')).toBe(1);
    a.busy = false;
    await a.accounts.check();
    expect(record()?.question).toBe(true);
    expect(writes()).toBe(0);
  });

  it('asks nothing about practice in which no question was answered', async () => {
    const anonymous = await openTab();
    await anonymous.skip();
    online(ADA, practised(9));
    signInBrowser(ADA);
    const tab = await openTab();
    await tab.start();
    expect(record()?.question).toBeUndefined();
    expect(tab.seen.conflicts).toEqual([]);
    expect(tab.state.progress.sequence).toBe(9);
    expect(writes()).toBe(0);
  });
});

describe('storage that was refused, then an ended session', () => {
  it('keeps unsaved practice in memory for the same account, and offers it', async () => {
    const tab = await signedIn(3);
    tab.temporary = true;
    service.offline = true;
    await tab.practise(5);
    service.offline = false;
    jar.delete('signed-in');
    await tab.accounts.check();
    expect(tab.state.progress.sequence).toBe(0);
    expect(tab.seen.panels).toEqual([true]);
    expect(tab.seen.unstored).toEqual([5]);
    // Another account gets nothing of it.
    signInBrowser(BEN);
    await tab.accounts.check();
    expect(tab.state.progress.sequence).toBe(0);
    expect(onlineAnswers(BEN)).toBeUndefined();
    await tab.accounts.signOut();
    signInBrowser(ADA);
    await tab.accounts.check();
    expect(onlineAnswers(ADA)).toBe(5);
    expect(tab.state.progress.sequence).toBe(5);
  });

  it('keeps the unsaved practice too when the store is too full for the copy', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    jar.delete('signed-in');
    fakeIdb.options.failPuts.add(`aside:${ADA}`);
    const before = structuredClone([...fakeIdb.records]);
    const tab = await openTab();
    await expect(tab.accounts.dropIfGone()).resolves.toBe(true);
    // The page opens with nothing of the account, and the store is as it was.
    expect(tab.temporary).toBe(true);
    expect(tab.sync.account).toBeUndefined();
    expect(tab.state.progress.sequence).toBe(0);
    expect(new Map(fakeIdb.records)).toEqual(new Map(before));
    expect(tab.seen.panels).toEqual([true]);
    expect(tab.seen.unstored).toEqual([5]);
  });
});

describe('a copy that the student chose against', () => {
  /** Ada's session ended with 5 answers that are not online, which now has 9; two more without an account. */
  async function twoCopies() {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    service.offline = false;
    jar.delete('signed-in');
    const gone = await openTab();
    await gone.start();
    await gone.practise(2);
    online(ADA, practised(9), 2);
    signInBrowser(ADA);
    const tab = await openTab();
    tab.choice = 'online';
    return tab;
  }

  it('is not overwritten by "No"', async () => {
    const tab = await twoCopies();
    await tab.start();
    expect(kept(ADA)?.progress.sequence).toBe(5);
    await tab.accounts.answer(false);
    expect(backup()?.sequence).toBe(2);
    expect(kept(ADA)?.progress.sequence).toBe(5);
    // The two change places, so nothing is lost.
    const restored = await tab.storage.restoreKept(ADA);
    expect(restored.progress.sequence).toBe(5);
    expect(kept(ADA)?.progress.sequence).toBe(9);
    expect(backup()?.sequence).toBe(2);
  });

  it('goes when that account leaves', async () => {
    const tab = await twoCopies();
    await tab.start();
    await tab.accounts.answer(false);
    await tab.accounts.signOut();
    expect(kept(ADA)).toBeUndefined();
    expect(backup()).toBeUndefined();
  });

  it('goes when the account leaves while the question is open', async () => {
    const tab = await twoCopies();
    await tab.start();
    await tab.accounts.signOut();
    expect(kept(ADA)).toBeUndefined();
    expect(local()?.sequence).toBe(2);
  });

  it('is offered to nobody else when the sign-in did not finish, and goes with the sign-out', async () => {
    const tab = await twoCopies();
    tab.choice = 'device';
    service.failing = 'PUT /api/progress';
    await tab.start();
    expect(record()).toBeUndefined();
    expect(backup()).toBeUndefined();
    expect(kept(ADA)?.progress.sequence).toBe(9);
    service.failing = false;
    await expect(tab.storage.restoreKept(BEN)).rejects.toThrow();
    await expect(tab.storage.restoreKept(ADA)).rejects.toThrow();
    await tab.accounts.signOut();
    expect(kept(ADA)).toBeUndefined();
  });
});

describe('a kept copy of a sign-in that never finished', () => {
  it('goes when the session ends', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    service.offline = false;
    jar.delete('signed-in');
    const gone = await openTab();
    await gone.start();
    online(ADA, practised(9), 2);
    signInBrowser(ADA);
    const tab = await openTab();
    tab.choice = 'device';
    service.failing = 'PUT /api/progress';
    await tab.start();
    expect(kept(ADA)).toBeDefined();
    service.end(ADA);
    await tab.accounts.check();
    expect(jar.has('signed-in')).toBe(false);
    expect(kept(ADA)).toBeUndefined();
  });
});

describe('sign-out, more', () => {
  it('from a tab that still shows another account ends no session', async () => {
    const tab = await signedIn(3);
    signInBrowser(BEN);
    await expect(tab.accounts.signOut()).resolves.toBe('other');
    expect(asked('POST /api/signout')).toBe(0);
    expect(sessionsOf(BEN)).toBe(1);
    await tab.accounts.check();
    expect(record()?.id).toBe(BEN);
  });

  it('ends no session of an account that signed in during the save', async () => {
    const tab = await signedIn(3);
    await tab.practise(4);
    meanwhile('PUT /api/progress', () => signInBrowser(BEN));
    await expect(tab.accounts.signOut()).resolves.toBe('other');
    expect(asked('POST /api/signout')).toBe(0);
    expect(sessionsOf(BEN)).toBe(1);
  });

  it('sends no save when nothing changed', async () => {
    const tab = await signedIn(3);
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(writes()).toBe(0);
  });

  it('tells too many saves and a failing service apart from no network', async () => {
    const tab = await signedIn(3);
    await tab.practise(4);
    service.tooMany = true;
    await expect(tab.accounts.signOut()).resolves.toBe('too-many');
    service.tooMany = false;
    service.failing = 'PUT /api/progress';
    await expect(tab.accounts.signOut()).resolves.toBe('unavailable');
    expect(record()?.id).toBe(ADA);
    expect(local()?.sequence).toBe(4);
  });

  it('says that the session has ended when only the clearing failed', async () => {
    const tab = await signedIn(3);
    fakeIdb.options.failPuts.add('signed-out-f4-s64');
    await expect(tab.accounts.signOut()).resolves.toBe('uncleared');
    expect(service.sessions.size).toBe(0);
    expect(tab.temporary).toBe(true);
    expect(tab.state.progress.sequence).toBe(0);
  });
});

describe('a sign-in that fails after the answer about who is signed in', () => {
  it('says why at the start of the page', async () => {
    signInBrowser(ADA);
    service.failing = 'GET /api/me';
    const tab = await openTab();
    await tab.start();
    expect(tab.seen.failures).toMatchObject([{ kind: 'unavailable' }]);
  });

  it('says nothing when there is only no connection', async () => {
    signInBrowser(ADA);
    service.offline = true;
    const tab = await openTab();
    await tab.start();
    expect(tab.seen.failures).toEqual([]);
  });

  it('says why after the form', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    service.offline = false;
    jar.delete('signed-in');
    const tab = await openTab();
    await tab.start();
    service.failing = 'PUT /api/progress';
    await tab.accounts.signIn('ada1', PASSWORD, { touch: true, icon: true }, () => {});
    expect(record()).toBeUndefined();
    expect(tab.seen.failures).toMatchObject([{ kind: 'unavailable' }]);
  });
});

describe('"Saved online"', () => {
  it('is not said after a reload while the last practice is not online', async () => {
    const first = await signedIn(3);
    service.offline = true;
    await first.practise(5);
    const tab = await openTab();
    expect(tab.sync.status).not.toBe('saved');
  });

  it('is not said when another tab takes over practice that was not saved', async () => {
    const first = await signedIn(3);
    const second = await openTab();
    await second.start();
    service.offline = true;
    await first.practise(5);
    await first.wait();
    await second.refresh();
    expect(second.sync.status).not.toBe('saved');
  });

  it('is not said after a conflict that this tab could not decide', async () => {
    const tab = await signedIn(3);
    const other = await openTab();
    await tab.practise(4);
    online(ADA, practised(9), 2);
    meanwhile('PUT /api/progress', () => other.storage.updateState(() => ({ taken: true, save: { version: 1, progress: practised(6) } })));
    await tab.wait();
    expect(tab.sync.status).not.toBe('saved');
  });
});

describe('a second tab whose session has ended', () => {
  async function twoTabs(answers = 3) {
    const first = await signedIn(answers);
    const second = await openTab();
    await second.start();
    return { first, second };
  }

  it('shows the panel too', async () => {
    const { first, second } = await twoTabs();
    service.end(ADA);
    await first.accounts.check();
    await second.refresh();
    await second.accounts.check();
    await second.accounts.check();
    expect(second.seen.panels).toEqual([false]);
  });

  it('says that the newest practice is kept', async () => {
    const { first, second } = await twoTabs();
    service.offline = true;
    await first.practise(5);
    jar.delete('signed-in');
    await first.accounts.check();
    await second.refresh();
    await second.accounts.check();
    expect(second.seen.panels).toEqual([true]);
  });

  it('knows the way over the second address only from the last sign-out here', async () => {
    const { first } = await twoTabs();
    service.second = 'https://second.test';
    await first.accounts.signOut();
    expect(first.accounts.wayOver).toMatch(/^https:\/\/second\.test\/api\/out\?/);
    await first.accounts.signOut();
    expect(first.accounts.wayOver).toBeUndefined();
  });

  it('shows no panel after a sign-out', async () => {
    const { first, second } = await twoTabs();
    await first.accounts.signOut();
    await second.refresh();
    await second.accounts.check();
    expect(second.seen.panels).toEqual([]);
  });
});

describe('late answers', () => {
  it('of a session before the last sign-in of this page clear nothing', async () => {
    const { getMe, signInWithKey } = await import('../src/account-api');
    signInBrowser(ADA);
    service.end(ADA);
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const handle = service.handle.bind(service);
    service.handle = async (request) => {
      const response = await handle(request);
      if (request.url.endsWith('/api/me')) await held;
      return response;
    };
    const old = getMe().then(() => 'answered', (error: { kind: string }) => error.kind);
    const { keyOf } = await import('../src/key');
    await signInWithKey('ada1', await keyOf('ada1', PASSWORD), { touch: true, icon: true });
    release();
    await expect(old).resolves.toBe('stale');
  });

  it('about an account that another tab has replaced do not sign the new one out', async () => {
    const tab = await signedIn(3);
    service.end(ADA);
    const answered = vi.mocked(globalThis.fetch);
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      const response = await answered(path, init);
      // Ben signs in, in another tab, while this answer is on its way.
      if (path === '/api/me' && response.status === 401) signInBrowser(BEN);
      return response;
    });
    await tab.accounts.check();
    expect(jar.get('signed-in')).toBe(String(BEN));
    expect(tab.seen.panels).toEqual([]);
  });

  it('about an earlier sign-in of the same account leave the new one alone', async () => {
    const tab = await signedIn(3);
    const fresh = { ...record()!, signedInAt: record()!.signedInAt + 1 };
    fakeIdb.records.set('account-f4-s64', fresh);
    service.end(ADA);
    tab.busy = true; // the page has not taken it over yet
    await tab.accounts.ended();
    expect(record()).toEqual(fresh);
    expect(tab.seen.panels).toEqual([]);
  });
});

describe('sign-out in a session that stores nothing', () => {
  it('still removes what the store holds of the account', async () => {
    const tab = await signedIn(3);
    tab.temporary = true;
    await expect(tab.accounts.signOut()).resolves.toBe('out');
    expect(record()).toBeUndefined();
    expect(local()).toBeUndefined();
  });

  it('says so when the store cannot be cleared', async () => {
    const tab = await signedIn(3);
    tab.temporary = true;
    fakeIdb.options.failPuts.add('signed-out-f4-s64');
    await expect(tab.accounts.signOut()).resolves.toBe('uncleared');
    expect(service.sessions.size).toBe(0);
    expect(tab.state.progress.sequence).toBe(0);
  });
});

describe('a look while the request of the form is under way', () => {
  it('waits for it, so that no 401 for the old cookies ends the new session', async () => {
    // The cookies of a session that is gone, and no record.
    signInBrowser(ADA);
    service.end(ADA);
    const tab = await openTab();
    const answer = globalThis.fetch;
    let release!: () => void, sent!: () => void;
    const slow = new Promise<void>((resolve) => (release = resolve)),
      underWay = new Promise<void>((resolve) => (sent = resolve));
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path === '/api/session') {
        sent();
        await slow;
      }
      return answer(path, init);
    });
    const form = tab.accounts.signIn('ada1', PASSWORD, { touch: true, icon: true }, () => {});
    await underWay;
    await tab.accounts.check();
    expect(asked('GET /api/me')).toBe(0);
    release();
    await form;
    // What was due is asked now, with the new cookies.
    await vi.waitFor(() => expect(asked('GET /api/me')).toBe(1));
    expect(record()?.id).toBe(ADA);
    expect(jar.get('signed-in')).toBe(String(ADA));
    expect(tab.seen.panels).toEqual([]);
  });
});

describe('a sign-in whose account record cannot be written', () => {
  it('stores no practice, which would be nobody’s after a reload', async () => {
    signInBrowser(ADA);
    fakeIdb.options.failPuts.add('account-f4-s64');
    const tab = await openTab();
    await tab.start();
    expect(tab.temporary).toBe(true);
    expect(tab.sync.account?.id).toBe(ADA);
    await tab.practise(4);
    expect(local()?.sequence ?? 0).toBe(0);
  });
});

describe('a copy set aside on a device whose clock is years behind', () => {
  it('counts its 180 days by the time of the server', async () => {
    const tab = await signedIn(3);
    service.offline = true;
    await tab.practise(5);
    service.offline = false;
    service.end(ADA);
    const real = Date.now();
    service.now = () => real;
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2020-01-01'));
      await tab.accounts.check();
      expect(aside(ADA)).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
    // The clock is right again.
    await tab.storage.sweepCopies(Date.now());
    expect(aside(ADA)?.progress.sequence).toBe(5);
  });
});
