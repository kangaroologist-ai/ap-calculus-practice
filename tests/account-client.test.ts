import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSyncController,
  RELOAD_MESSAGE,
  saveProgress,
  type AccountApi,
  type AccountRecord,
  type AccountStatus,
  type ConflictCopy,
  type SyncController,
  type SyncHost,
} from '../src/account';
import {
  AccountError,
  endSession,
  getMe,
  signInWithKey,
  type Me,
  type PutResult,
} from '../src/account-api';
import { NewerProgressError } from '../src/migrate';
import {
  freshProgress,
  stateFor,
  type AppState,
  type Progress,
} from '../src/progress';
import { OtherTabError, sameProgress, type SaveTimer, type SyncMark } from '../src/sync';
import {
  decodeProgress,
  encodeProgress,
  makePortableProgress,
  type PortableProgress,
} from '../src/transfer';
import type { Config } from '../src/types';

const NOW = Date.now();
const config: Config = {
  schemaVersion: 1,
  revision: 'account-client-test',
  initialUnlockedLevel: 1,
  disabledFamilies: [],
  sessionLength: 12,
};

function practised(at = NOW, answers = 3): Progress {
  const p = freshProgress(config, at - 60_000);
  stateFor(p, 'power', at - 60_000).basic.streak = 1;
  stateFor(p, 'power', at - 60_000).lastSeen = answers;
  p.sequence = answers;
  p.updatedAt = at;
  return p;
}

const portable = (p: Progress, exportedAt = NOW + 5_000): PortableProgress =>
  decodeProgress(encodeProgress(makePortableProgress(p, exportedAt)));

// Invented students.
const ADA = 11, BEN = 12;
const account = (mark?: SyncMark, id = ADA): AccountRecord => ({
  id,
  name: id === ADA ? 'Ada Test' : 'Ben Test',
  username: id === ADA ? 'ada1' : 'ben1',
  classes: [{ prefix: 'TEST', name: 'Test class', own: true }],
  signedInAt: 1,
  ...(mark ? { mark } : {}),
});

const emptyAnswer = (id = ADA): Me => ({
  account: {
    id,
    group: 'student',
    name: 'Ada Test',
    username: 'ada1',
    classes: [{ prefix: 'TEST', name: 'Test class', own: true }],
  },
  revision: 0,
  progress: undefined,
  updatedAt: null,
});

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('account API client', () => {
  const answering = (body: unknown, status = 200) => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      status === 204 ? new Response(null, { status }) : jsonResponse(body, status),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const sent = (fetchMock: ReturnType<typeof answering>) => {
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    return { url, init, body: init.body === undefined ? undefined : JSON.parse(String(init.body)) };
  };
  const me = { ...emptyAnswer(), progress: null, home: 'https://home.test', form: false };
  const failure = (work: Promise<unknown>) => work.then(
    () => 'no error',
    (error: unknown) => (error instanceof AccountError ? error.kind : error),
  );

  it('asks who is signed in without a body', async () => {
    const fetchMock = answering(me);
    await expect(getMe()).resolves.toEqual(emptyAnswer());
    const { url, init, body } = sent(fetchMock);
    expect([url, init.method, init.cache, body]).toEqual(['/api/me', 'GET', 'no-store', undefined]);
  });

  it('decodes the online progress', async () => {
    const p = practised();
    answering({ ...me, revision: 3, progress: encodeProgress(makePortableProgress(p)), updatedAt: p.updatedAt });

    const answer = await getMe();
    const { exportedAt, ...decoded } = answer.progress!;
    // Export seeds the mastery fields, so compare with the portable form.
    const { exportedAt: _, ...expected } = makePortableProgress(p);
    expect(decoded).toEqual(expected);
    expect(exportedAt).toEqual(expect.any(Number));
    expect(answer.updatedAt).toBe(p.updatedAt);
  });

  it('refuses an answer without an account ID', async () => {
    answering({ ...me, account: { ...me.account, id: '11' } });
    await expect(failure(getMe())).resolves.toBe('unavailable');
  });

  it('sends the key of the form, never a password', async () => {
    const fetchMock = answering(me);
    await signInWithKey('ada1', 'a-key', { touch: true, icon: true });
    expect(sent(fetchMock).url).toBe('/api/session');
    expect(sent(fetchMock).body).toEqual({ username: 'ada1', key: 'a-key', place: { touch: true, icon: true } });
  });

  it('maps HTTP failures to typed errors', async () => {
    for (const [status, error, kind] of [
      [401, 'no_session', 'signed-out'],
      [401, 'bad_password', 'wrong-password'],
      [403, 'not_allowed', 'not-allowed'],
      [409, 'confirm', 'confirm'],
      [409, 'other_account', 'other-account'],
      [429, 'too_many', 'too-many-attempts'],
      [422, 'bad_message', 'bad-request'],
      [413, 'too_large', 'bad-request'],
      [503, 'unavailable', 'unavailable'],
    ] as const) {
      answering({ error, message: error }, status);
      await expect(failure(getMe())).resolves.toBe(kind);
    }
  });

  it('reports a network failure as offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('no network'); }));
    await expect(failure(getMe())).resolves.toBe('offline');
  });

  it('gives up a request without an answer, a save later than the others', async () => {
    vi.useFakeTimers();
    try {
      // As a hanging service: the request ends only when the page gives it up.
      vi.stubGlobal('fetch', (_url: string, { signal }: RequestInit) =>
        new Promise((_, reject) => signal!.addEventListener('abort', () => reject(signal!.reason))),
      );
      const kinds: Record<string, unknown> = {};
      void failure(endSession()).then((kind) => (kinds.out = kind));
      void failure(saveProgress(account(), practised())).then((kind) => (kinds.save = kind));
      await vi.advanceTimersByTimeAsync(14_999);
      expect(kinds).toEqual({});
      await vi.advanceTimersByTimeAsync(1);
      expect(kinds).toEqual({ out: 'offline' });
      await vi.advanceTimersByTimeAsync(14_999);
      expect(kinds).toEqual({ out: 'offline' });
      await vi.advanceTimersByTimeAsync(1);
      expect(kinds).toEqual({ out: 'offline', save: 'offline' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('saves with the account ID and the base revision, never in the URL', async () => {
    const fetchMock = answering({ revision: 4 });
    const local = practised();
    await expect(saveProgress(account({ revision: 3, updatedAt: NOW }), local)).resolves.toEqual({
      status: 'saved',
      revision: 4,
    });
    const { url, init, body } = sent(fetchMock);
    expect([url, init.method, init.keepalive]).toEqual(['/api/progress', 'PUT', undefined]);
    expect(body).toMatchObject({ account: ADA, baseRevision: 3, updatedAt: local.updatedAt });
    expect(Object.keys(body).sort()).toEqual(['account', 'baseRevision', 'progress', 'totals', 'updatedAt']);
    expect(body.progress).toMatch(/^DSP2\.[a-f0-9]{8}\./);

    await saveProgress(account(), local, true);
    expect(sent(fetchMock).init.keepalive).toBe(true);
    expect(sent(fetchMock).body.baseRevision).toBe(0);
  });

  it('returns the online copy on a conflict, and no data for another account', async () => {
    const p = practised();
    answering({ error: 'conflict', message: 'changed', revision: 7, progress: encodeProgress(makePortableProgress(p)), updatedAt: p.updatedAt }, 409);
    await expect(saveProgress(account(), p)).resolves.toMatchObject({ status: 'conflict', revision: 7 });
    answering({ error: 'other_account', message: 'another account is signed in here' }, 409);
    await expect(failure(saveProgress(account(), p))).resolves.toBe('other-account');
  });

  it('ends a session with an object, with the value of the home when there is one', async () => {
    const fetchMock = answering(undefined, 204);
    await endSession();
    expect(sent(fetchMock).body).toEqual({});
    await endSession('v-from-home');
    expect(sent(fetchMock).body).toEqual({ v: 'v-from-home' });
  });

  it('gives the way over the second address of the home, and nothing else that a body says', async () => {
    const url = 'https://second.test/api/out?at=practice.test&signout=x';
    answering({ url });
    await expect(endSession()).resolves.toBe(url);
    for (const body of [undefined, {}, { url: 1 }, { url: 'javascript:alert(1)' }, { url: '//second.test' }]) {
      answering(body, body ? 200 : 204);
      await expect(endSession()).resolves.toBeUndefined();
    }
  });
});

function fakeTimer() {
  let now = 0;
  let next = 1;
  const timers = new Map<number, { at: number; run: () => void }>();
  const timer: SaveTimer = {
    now: () => now,
    setTimeout(run, ms) {
      const id = next++;
      timers.set(id, { at: now + ms, run });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id as number);
    },
  };
  return {
    timer,
    async advance(ms: number) {
      now += ms;
      for (const [id, t] of [...timers].sort((a, b) => a[1].at - b[1].at))
        if (t.at <= now) {
          timers.delete(id);
          t.run();
        }
      await settle();
    },
  };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function makeHost(initial: Progress) {
  let current: AppState = { version: 1, progress: initial };
  const statuses: { status: AccountStatus; message?: string }[] = [];
  const conflicts: ConflictCopy[] = [];
  const accounts: AccountRecord[] = [];
  const backups: boolean[] = [];
  // What the controller handed to the page: an ended session, another account.
  const handed: ('ended' | 'other')[] = [];
  let renders = 0;
  // What another tab of this version left on the device; `newest` false: it saved other progress.
  const device: { newest: boolean; mark?: SyncMark } = { newest: true };
  let onMark: (mark: SyncMark) => void = () => {};
  const host: SyncHost = {
    getState: () => current,
    async refresh() {
      if (device.newest && device.mark) onMark(device.mark);
      return device.newest;
    },
    async replaceState(snapshot, id, keepBackup, stillRight) {
      if (!stillRight()) throw new OtherTabError();
      backups.push(keepBackup);
      const { exportedAt, ...progress } = snapshot;
      current = { version: 1, progress, lastImportedId: id };
      return current;
    },
    async saveAccount(record) {
      accounts.push(structuredClone(record));
    },
    setStatus(status, message) {
      statuses.push({ status, message });
    },
    openConflict(online) {
      conflicts.push(online);
    },
    async ended() {
      handed.push('ended');
    },
    async otherAccount() {
      handed.push('other');
    },
    render() {
      renders++;
    },
  };
  return {
    host,
    device,
    onMark(run: (mark: SyncMark) => void) {
      onMark = run;
    },
    statuses,
    conflicts,
    accounts,
    backups,
    handed,
    get current() {
      return current;
    },
    get renders() {
      return renders;
    },
    setProgress(p: Progress) {
      current = { ...current, progress: p };
    },
  };
}

function controllerFor(
  initial: Progress,
  initialAccount?: AccountRecord,
  overrides: Partial<AccountApi> = {},
) {
  const h = makeHost(initial);
  const t = fakeTimer();
  const calls = {
    me: 0,
    save: [] as { base: number; keepalive: boolean; progress: Progress }[],
  };
  const defaultMe = async (): Promise<Me> => ({
    ...emptyAnswer(),
    revision: initialAccount?.mark?.revision ?? 0,
    progress: nativeCopy(initial),
    updatedAt: initial.updatedAt,
  });
  const defaultSave = async (
    record: AccountRecord,
  ): Promise<{ status: 'saved'; revision: number }> => ({
    status: 'saved',
    revision: (record.mark?.revision ?? 0) + 1,
  });
  const api: AccountApi = {
    async me() {
      calls.me++;
      return (overrides.me ?? defaultMe)();
    },
    async save(record, progress, keepalive) {
      calls.save.push({
        base: record.mark?.revision ?? 0,
        keepalive,
        progress,
      });
      return (overrides.save ?? defaultSave)(record, progress, keepalive);
    },
  };
  const controller = createSyncController({
    host: h.host,
    initialAccount,
    api,
    timer: t.timer,
  });
  h.onMark((mark) =>
    controller.takeAccount({ ...controller.account!, mark }),
  );
  return {
    controller,
    h,
    t,
    calls,
  };
}

/** The save before a sign-out, as the page's account state calls it. */
async function beforeSignOut(controller: SyncController, quiet = false) {
  await controller.hold();
  const result = await controller.saveNow(quiet);
  controller.release(result === 'changed');
  return result;
}

function nativeCopy(p: Progress): PortableProgress | undefined {
  return makePortableProgress(p);
}

describe('sync controller', () => {
  it('does nothing when both copies match the last sync', async () => {
    const local = practised();
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt }));

    await c.controller.syncNow();

    expect(c.calls.save).toHaveLength(0);
    expect(c.h.renders).toBe(0);
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
    expect(c.calls.me).toBe(1);
  });

  it('adopts a newer revision when both sides hold the same progress', async () => {
    const local = practised(NOW + 20_000, 5);
    const mark = { revision: 3, updatedAt: NOW };
    const c = controllerFor(local, account(mark), {
      me: async () => ({
        ...emptyAnswer(),
        revision: 4,
        progress: portable(local),
        updatedAt: local.updatedAt,
      }),
    });

    await c.controller.syncNow();

    expect(c.calls.save).toHaveLength(0);
    expect(c.controller.account?.mark).toEqual({
      revision: 4,
      updatedAt: local.updatedAt,
    });
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
  });

  it('uploads this device copy when the online account is empty', async () => {
    const local = practised();
    const c = controllerFor(local, account(), {
      me: async () => emptyAnswer(),
    });

    await c.controller.syncNow();

    expect(c.calls.save).toHaveLength(1);
    expect(c.calls.save[0].base).toBe(0);
    expect(c.controller.account?.mark).toEqual({
      revision: 1,
      updatedAt: local.updatedAt,
    });
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
  });

  it('downloads a newer online copy without a prompt when this device did not change', async () => {
    const local = practised();
    const other = practised(NOW + 60_000, 8);
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt }), {
      me: async () => ({
        ...emptyAnswer(),
        revision: 4,
        progress: portable(other),
        updatedAt: other.updatedAt,
      }),
    });

    await c.controller.syncNow();

    expect(c.calls.save).toHaveLength(0);
    expect(sameProgress(c.h.current.progress, portable(other))).toBe(true);
    expect(c.controller.account?.mark).toEqual({
      revision: 4,
      updatedAt: other.updatedAt,
    });
    expect(c.h.renders).toBe(1);
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
  });

  it('opens the conflict prompt when both sides changed', async () => {
    const local = practised(NOW + 30_000, 6);
    const other = practised(NOW + 60_000, 8);
    const mark = { revision: 3, updatedAt: NOW };
    const c = controllerFor(local, account(mark), {
      me: async () => ({
        ...emptyAnswer(),
        revision: 4,
        progress: portable(other),
        updatedAt: other.updatedAt,
      }),
    });

    await c.controller.syncNow();

    expect(c.calls.save).toHaveLength(0);
    expect(c.h.conflicts).toHaveLength(1);
    expect(c.h.conflicts[0].revision).toBe(4);
    expect(c.h.conflicts[0].updatedAt).toBe(other.updatedAt);
    expect(c.h.renders).toBe(0);
  });

  it('runs one server call at a time: a save waits for the open sync', async () => {
    const local = practised();
    const newer = practised(NOW + 20_000, 6);
    const mark = { revision: 3, updatedAt: local.updatedAt };
    let release: ((answer: Me) => void) | undefined;
    const c = controllerFor(local, account(mark), {
      me: () =>
        new Promise<Me>((resolve) => {
          release = resolve;
        }),
    });

    const running = c.controller.syncNow();
    await settle();
    expect(c.calls.me).toBe(1);

    // An answer while the session request is open: its save must wait, or it
    // would race the sync from the same base revision.
    c.h.setProgress(newer);
    c.controller.localSaved();
    await settle();
    expect(c.calls.save).toHaveLength(0);
    expect(c.controller.status).toBe('saving');

    release!({
      ...emptyAnswer(),
      revision: 3,
      progress: portable(local),
      updatedAt: local.updatedAt,
    });
    await running;
    await settle();

    // The sync itself uploads the newer progress once; the waiting save then
    // finds nothing new to send.
    expect(c.calls.save).toHaveLength(1);
    expect(c.calls.save[0].base).toBe(3);
    expect(c.calls.save[0].progress.updatedAt).toBe(newer.updatedAt);
    expect(c.controller.account?.mark).toEqual({
      revision: 4,
      updatedAt: newer.updatedAt,
    });
    expect(c.h.conflicts).toHaveLength(0);
    expect(c.controller.status).toBe('saved');
  });

  it('shows Saving during the 5 s wait, then saves the question once', async () => {
    const local = practised();
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt }));
    c.h.setProgress(practised(NOW + 1_000, 4)); // the answer
    c.controller.localSaved();
    await c.t.advance(2_000);
    c.h.setProgress(practised(NOW + 3_000, 4)); // Next
    c.controller.localSaved();
    await settle();
    expect(c.calls.save).toHaveLength(0);
    expect(c.controller.status).toBe('saving');
    await c.t.advance(5_000);
    expect(c.calls.save).toHaveLength(1);
    expect(c.calls.save[0].progress.updatedAt).toBe(NOW + 3_000);
    expect(c.controller.status).toBe('saved');
  });

  it('turns a 409 answer into the conflict prompt', async () => {
    const local = practised(NOW + 30_000, 6);
    const other = practised(NOW + 60_000, 8);
    const mark = { revision: 3, updatedAt: NOW };
    const c = controllerFor(local, account(mark), {
      save: async () => ({
        status: 'conflict',
        revision: 4,
        progress: portable(other),
        updatedAt: other.updatedAt,
      }),
    });

    c.controller.localSaved();
    await c.t.advance(5_000);

    expect(c.calls.save).toHaveLength(1);
    expect(c.calls.save[0].base).toBe(3);
    expect(c.h.conflicts).toHaveLength(1);
    // Nothing is being saved while the choice is open, or after it was put off.
    expect(c.h.statuses.at(-1)?.status).toBe('waiting');
    expect(c.controller.account?.mark).toEqual(mark);
  });

  it('says that a save which was refused is not online yet, not that the page is offline', async () => {
    for (const kind of ['unavailable', 'too-many-attempts'] as const) {
      const c = controllerFor(practised(NOW + 30_000, 6), account({ revision: 3, updatedAt: NOW }), {
        save: async () => {
          throw new AccountError(kind);
        },
      });
      c.controller.localSaved();
      await c.t.advance(5_000);
      expect(c.h.statuses.at(-1)?.status, kind).toBe('waiting');
    }
  });

  it('keeps saying that all is online when only a look was refused', async () => {
    const c = controllerFor(practised(NOW, 6), account({ revision: 3, updatedAt: NOW }), {
      me: async () => {
        throw new AccountError('unavailable');
      },
    });
    await c.controller.syncNow();
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
  });

  it('goes offline and retries with the waiting change when the network returns', async () => {
    let offline = true;
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }), {
      save: async () => {
        if (offline) throw new AccountError('offline');
        return { status: 'saved', revision: 4 };
      },
    });

    c.controller.localSaved();
    await c.t.advance(5_000);
    expect(c.h.statuses.at(-1)?.status).toBe('offline');
    expect(c.calls.save).toHaveLength(1);

    offline = false;
    c.controller.retry();
    await c.t.advance(5_000);
    expect(c.calls.save).toHaveLength(2);
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
    expect(c.controller.account?.mark).toEqual({
      revision: 4,
      updatedAt: local.updatedAt,
    });
  });

  it('hands an ended session to the page, from a look and from a save', async () => {
    const local = practised(NOW + 30_000, 6);
    const gone = async (): Promise<never> => {
      throw new AccountError('signed-out');
    };
    const looked = controllerFor(local, account({ revision: 3, updatedAt: NOW }), { me: gone });
    await looked.controller.syncNow();
    expect(looked.h.handed).toEqual(['ended']);

    const saved = controllerFor(local, account({ revision: 3, updatedAt: NOW }), { save: gone });
    saved.controller.localSaved();
    await saved.t.advance(5_000);
    expect(saved.h.handed).toEqual(['ended']);
    expect(saved.h.current.progress).toEqual(local);
  });

  it('hands another account to the page, from a look and from a save', async () => {
    const local = practised(NOW + 30_000, 6);
    const looked = controllerFor(local, account({ revision: 3, updatedAt: NOW }), {
      me: async () => ({ ...emptyAnswer(BEN), revision: 9, progress: portable(practised(NOW, 40)) }),
    });
    await looked.controller.syncNow();
    expect(looked.h.handed).toEqual(['other']);
    // Nothing of the other account's answer is applied here.
    expect(looked.calls.save).toHaveLength(0);
    expect(looked.h.backups).toEqual([]);

    const saved = controllerFor(local, account({ revision: 3, updatedAt: NOW }), {
      save: async () => {
        throw new AccountError('other-account');
      },
    });
    saved.controller.localSaved();
    await saved.t.advance(5_000);
    expect(saved.h.handed).toEqual(['other']);
  });

  it('saves and loads nothing while the question is open', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, { ...account(), question: true }, {
      me: async () => ({ ...emptyAnswer(), revision: 4, progress: portable(practised(NOW, 8)) }),
    });
    expect(c.controller.status).toBe('waiting');
    await c.controller.syncNow();
    c.controller.localSaved();
    c.controller.retry();
    c.controller.flush();
    await c.t.advance(20_000);
    await c.controller.applyOnline({ revision: 4, progress: portable(practised(NOW, 8)), updatedAt: NOW });
    await expect(beforeSignOut(c.controller)).resolves.toBe('saved');
    expect(c.calls.save).toHaveLength(0);
    expect(c.h.backups).toEqual([]);
    expect(c.h.conflicts).toEqual([]);
    expect(c.controller.status).toBe('waiting');
  });

  it('saves again once another tab has answered the question', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, { ...account(), question: true }, {
      me: async () => emptyAnswer(),
    });
    c.controller.takeAccount(account());
    // Nothing has been sent yet.
    expect(c.controller.status).toBe('waiting');
    await c.controller.syncNow();
    expect(c.calls.save).toHaveLength(1);
    expect(c.controller.status).toBe('saved');
  });

  it('stops with a reload message for progress from a newer site version', async () => {
    const c = controllerFor(practised(), account({ revision: 3, updatedAt: NOW }), {
      me: async () => {
        throw new NewerProgressError(
          'This progress was saved by a newer version of the site.',
        );
      },
    });

    await c.controller.syncNow();

    expect(c.h.statuses.at(-1)).toEqual({
      status: 'stopped',
      message: RELOAD_MESSAGE,
    });
  });

  it('uploads local progress at the first sync of a sign-in', async () => {
    const local = practised();
    const c = controllerFor(local);

    c.controller.takeAccount(account());
    await c.controller.applyOnline(emptyAnswer());

    expect(c.calls.save).toHaveLength(1);
    expect(c.calls.save[0].base).toBe(0);
    expect(c.controller.account?.mark).toEqual({
      revision: 1,
      updatedAt: local.updatedAt,
    });
    expect(c.h.accounts.at(-1)?.id).toBe(ADA);
  });

  it('records an empty online copy as the baseline instead of uploading', async () => {
    const local = freshProgress(config, NOW);
    const c = controllerFor(local);

    c.controller.takeAccount(account());
    await c.controller.applyOnline(emptyAnswer());

    expect(c.calls.save).toHaveLength(0);
    expect(c.controller.account?.mark).toEqual({
      revision: 0,
      updatedAt: local.updatedAt,
    });
    expect(c.h.statuses.at(-1)?.status).toBe('saved');
  });

  it('sends a page-hide save with keepalive', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }));

    c.controller.localSaved();
    await c.t.advance(5_000);
    c.h.setProgress(practised(NOW + 40_000, 7));
    c.controller.flush();
    await settle();

    expect(c.calls.save).toHaveLength(2);
    expect(c.calls.save[0].keepalive).toBe(false);
    expect(c.calls.save[1].keepalive).toBe(true);
  });

  it('saves at page hide at once, without the 5 s wait', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }));

    c.controller.localSaved();
    await c.t.advance(5_000);
    expect(c.calls.save[0].keepalive).toBe(false);

    await c.t.advance(20_000);
    c.h.setProgress(practised(NOW + 40_000, 7));
    c.controller.flush();
    await settle();

    expect(c.calls.save).toHaveLength(2);
    expect(c.calls.save[1].keepalive).toBe(true);
  });

  it('blocks a sign-out while the latest change is not online', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }), {
      save: async () => {
        throw new AccountError('offline');
      },
    });

    await expect(beforeSignOut(c.controller)).resolves.toBe('blocked');
    expect(c.controller.account).toBeDefined();
  });

  it('saves a waiting change before a sign-out', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }));

    await expect(beforeSignOut(c.controller)).resolves.toBe('saved');

    expect(c.calls.save).toHaveLength(1);
    expect(c.calls.save[0].base).toBe(3);
  });

  it('sends no save before a sign-out when nothing changed', async () => {
    const local = practised();
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt }));

    await expect(beforeSignOut(c.controller)).resolves.toBe('saved');

    expect(c.calls.save).toHaveLength(0);
  });

  it('blocks a sign-out when the save gets no answer, too many tries or a failure', async () => {
    for (const [kind, result] of [['offline', 'blocked'], ['too-many-attempts', 'too-many'], ['unavailable', 'unavailable']] as const) {
      const c = controllerFor(practised(), account({ revision: 3, updatedAt: NOW - 1 }), {
        save: async () => {
          throw new AccountError(kind);
        },
      });
      await expect(beforeSignOut(c.controller)).resolves.toBe(result);
      expect(c.controller.status).not.toBe('saved');
    }
  });

  it('says that progress changed while the sign-out save was pending', async () => {
    const local = practised();
    const newer = practised(NOW + 30_000, 6);
    let release!: (answer: { status: 'saved'; revision: number }) => void;
    let saves = 0;
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt - 1 }), {
      save: () => {
        saves++;
        if (saves === 1)
          return new Promise<{ status: 'saved'; revision: number }>((resolve) => {
            release = resolve;
          });
        return Promise.resolve({ status: 'saved', revision: 5 });
      },
    });

    const running = beforeSignOut(c.controller);
    await settle();
    expect(c.calls.save).toHaveLength(1);

    c.h.setProgress(newer);
    c.controller.localSaved();
    expect(c.calls.save).toHaveLength(1);

    release({ status: 'saved', revision: 4 });
    await expect(running).resolves.toBe('changed');
    expect(c.controller.account).toBeDefined();

    // The new answer waits the usual 5 s after the sign-out save.
    await settle();
    expect(c.calls.save).toHaveLength(1);
    await c.t.advance(5_000);
    expect(c.calls.save).toHaveLength(2);
    expect(c.calls.save[1].progress.updatedAt).toBe(newer.updatedAt);
    expect(c.controller.account?.mark).toEqual({
      revision: 5,
      updatedAt: newer.updatedAt,
    });
  });

  it('blocks a sign-out while a stopped account is offline with a change to save', async () => {
    const local = practised();
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt - 1 }), {
      me: async () => {
        throw new NewerProgressError('newer');
      },
      save: async () => {
        throw new AccountError('offline');
      },
    });
    await c.controller.syncNow();
    expect(c.h.statuses.at(-1)?.status).toBe('stopped');

    await expect(beforeSignOut(c.controller)).resolves.toBe('blocked');
    expect(c.calls.save).toHaveLength(1);
  });

  it('tells a sign-out that the session is gone or another account is signed in', async () => {
    for (const [kind, result] of [['signed-out', 'ended'], ['other-account', 'other']] as const) {
      const c = controllerFor(practised(), account({ revision: 3, updatedAt: NOW - 1 }), {
        save: async () => {
          throw new AccountError(kind);
        },
      });
      await expect(beforeSignOut(c.controller)).resolves.toBe(result);
      expect(c.h.handed).toEqual([]);
    }
  });

  it('asks nobody about two copies when the sign-out is quiet', async () => {
    const local = practised(NOW + 30_000, 6);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }), {
      save: async () => ({ status: 'conflict', revision: 4, progress: portable(practised(NOW + 60_000, 8)), updatedAt: NOW }),
    });

    await expect(beforeSignOut(c.controller, true)).resolves.toBe('blocked');
    expect(c.h.conflicts).toEqual([]);
  });

  it('keeps the backup on a silent download and replaces it only on a chosen one', async () => {
    const local = practised();
    const other = practised(NOW + 60_000, 8);
    const c = controllerFor(local, account({ revision: 3, updatedAt: local.updatedAt }), {
      me: async () => ({
        ...emptyAnswer(),
        revision: 4,
        progress: portable(other),
        updatedAt: other.updatedAt,
      }),
    });
    await c.controller.syncNow();
    expect(c.h.backups).toEqual([false]);

    await c.controller.useOnlineCopy({
      revision: 5,
      progress: portable(practised(NOW + 90_000, 9)),
      updatedAt: NOW + 90_000,
    });
    expect(c.h.backups).toEqual([false, true]);
  });

  it('opens the conflict prompt when the sign-out save sees a newer copy', async () => {
    const local = practised(NOW + 30_000, 6);
    const other = practised(NOW + 60_000, 8);
    const c = controllerFor(local, account({ revision: 3, updatedAt: NOW }), {
      save: async () => ({
        status: 'conflict',
        revision: 4,
        progress: portable(other),
        updatedAt: other.updatedAt,
      }),
    });

    await expect(beforeSignOut(c.controller)).resolves.toBe('prompt');
    expect(c.h.conflicts).toHaveLength(1);
    expect(c.h.conflicts[0].revision).toBe(4);
    expect(c.controller.account).toBeDefined();
  });
});

describe('a tab that is not up to date', () => {
  const online = (p: Progress, revision: number): Me => ({
    ...emptyAnswer(), revision, progress: portable(p), updatedAt: p.updatedAt,
  });

  it('downloads nothing and asks nothing after a sync', async () => {
    for (const local of [practised(), practised(NOW + 1, 4)]) {
      const { controller, h } = controllerFor(local, account({ revision: 2, updatedAt: NOW }), {
        me: async () => online(practised(NOW + 9, 9), 3),
      });
      h.device.newest = false;
      await controller.syncNow();
      expect(h.backups).toEqual([]);
      expect(h.conflicts).toEqual([]);
      expect(controller.status).toBe(local.updatedAt === NOW ? 'saved' : 'waiting');
    }
  });

  it('opens no prompt when its save finds the copy of the other tab', async () => {
    const { controller, h, t } = controllerFor(practised(NOW + 1, 4), account({ revision: 2, updatedAt: NOW }), {
      save: async () => ({ status: 'conflict', ...online(practised(NOW + 9, 9), 3) }),
    });
    h.device.newest = false;
    controller.localSaved();
    await t.advance(5_000);
    expect(h.conflicts).toEqual([]);
    expect(controller.account?.mark?.revision).toBe(2);
  });

  it('saves on top of the online save of the other tab', async () => {
    let revision = 3;
    const { controller, h, t, calls } = controllerFor(practised(NOW + 9, 9), account({ revision: 2, updatedAt: NOW }), {
      save: async (record) =>
        record.mark?.revision === revision
          ? { status: 'saved', revision: ++revision }
          : { status: 'conflict', ...online(practised(NOW + 1, 4), revision) },
    });
    // The newest progress holds what the other tab sent, and the device has its mark.
    h.device.mark = { revision: 3, updatedAt: NOW + 1 };
    controller.localSaved();
    await t.advance(5_000);
    expect(calls.save.map((c) => c.base)).toEqual([2, 3]);
    expect(h.conflicts).toEqual([]);
    expect(controller.account?.mark).toEqual({ revision: 4, updatedAt: NOW + 9 });
  });

  it('does not go back to an answer from before the online save of the other tab', async () => {
    // The other tab sent this very progress as revision 4 after the server had answered with revision 3.
    const { controller, h, t, calls } = controllerFor(practised(NOW + 9, 9), account({ revision: 2, updatedAt: NOW }), {
      save: async () => ({ status: 'conflict', ...online(practised(NOW + 1, 4), 3) }),
    });
    h.device.mark = { revision: 4, updatedAt: NOW + 9 };
    controller.localSaved();
    await t.advance(5_000);
    expect(h.backups).toEqual([]);
    expect(h.current.progress.sequence).toBe(9);
    expect(calls.save).toHaveLength(1);
    expect(controller.account?.mark?.revision).toBe(4);
  });

  it('does not ask when the student went on while the sync was pending', async () => {
    const before = practised();
    const { controller, h, calls } = controllerFor(before, account({ revision: 2, updatedAt: NOW - 5 }), {
      me: async () => {
        h.setProgress(practised(NOW + 9, 9));
        return online(before, 3);
      },
    });
    await controller.syncNow();
    expect(h.conflicts).toEqual([]);
    expect(calls.save.map((c) => c.base)).toEqual([3]);
  });

  it('drops the answer to an account that is not here any more', async () => {
    const other = account({ revision: 1, updatedAt: NOW - 1 }, BEN);
    for (const status of ['saved', 'conflict', 'ended'] as const) {
      const c = controllerFor(practised(NOW + 1, 4), account({ revision: 2, updatedAt: NOW }), {
        save: async () => {
          c.controller.takeAccount(undefined);
          c.controller.takeAccount(other);
          if (status === 'ended') throw new AccountError('signed-out');
          return status === 'saved'
            ? { status, revision: 3 }
            : { status, ...online(practised(NOW + 9, 9), 3) };
        },
      });
      c.controller.localSaved();
      await c.t.advance(5_000);
      expect(c.controller.account).toEqual(other);
      // The other account's practice on this page is not online.
      expect(c.controller.status).toBe('waiting');
      expect(c.h.conflicts).toEqual([]);
      expect(c.h.current.progress.sequence).toBe(4);
      // The answer of a session that is not this tab's any more ends nothing.
      expect(c.h.handed).toEqual([]);
    }
  });

  it('drops a choice of a copy when the student changed before its turn', async () => {
    const other = account({ revision: 1, updatedAt: NOW }, BEN);
    const theirs = { ...online(practised(NOW + 9, 9), 3), progress: portable(practised(NOW + 9, 9)) };
    for (const choose of ['useOnlineCopy', 'keepLocalCopy'] as const) {
      let answer = () => {};
      const c = controllerFor(practised(NOW + 1, 4), account({ revision: 2, updatedAt: NOW }), {
        me: () => new Promise((resolve) => { answer = () => resolve(online(practised(NOW + 9, 9), 3)); }),
      });
      const open = c.controller.syncNow();
      await settle();
      const choice = c.controller[choose](theirs);
      c.controller.takeAccount(undefined);
      c.controller.takeAccount(other);
      answer();
      await Promise.all([open, choice]);
      expect(c.h.backups).toEqual([]);
      expect(c.calls.save).toEqual([]);
      expect(c.controller.account).toEqual(other);
    }
  });

  it('does not replace an answer that came after the decision to download', async () => {
    const c = controllerFor(practised(), account({ revision: 2, updatedAt: NOW }), {
      me: async () => online(practised(NOW + 9, 9), 3),
    });
    const replace = c.h.host.replaceState;
    c.h.host.replaceState = (snapshot, id, keep, stillRight) => {
      c.h.setProgress(practised(NOW + 5, 6));
      return replace(snapshot, id, keep, stillRight);
    };
    await c.controller.syncNow();
    expect(c.h.current.progress.sequence).toBe(6);
    expect(c.controller.account?.mark?.revision).toBe(2);
  });

  it('takes a new sign-in of the same account without the old mark', async () => {
    const { controller } = controllerFor(practised(), account({ revision: 5, updatedAt: NOW }));
    const again = { ...account(), signedInAt: NOW + 1 };
    controller.takeAccount(again);
    expect(controller.account).toEqual(again);
  });

  it('goes on with the account of the other tab', async () => {
    const { controller, h, t, calls } = controllerFor(practised(NOW + 1, 4), account({ revision: 2, updatedAt: NOW }));
    controller.localSaved();
    controller.takeAccount(undefined);
    await t.advance(5_000);
    expect(controller.account).toBeUndefined();
    expect(calls.save).toEqual([]);
    const other = account({ revision: 7, updatedAt: NOW }, BEN);
    controller.takeAccount(other);
    expect(controller.account).toEqual(other);
    // An older mark of the same account does not come back.
    controller.takeAccount({ ...other, mark: { revision: 6, updatedAt: NOW - 1 } });
    expect(controller.account?.mark?.revision).toBe(7);
    expect(h.conflicts).toEqual([]);
  });
});
