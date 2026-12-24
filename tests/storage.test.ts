import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { freshProgress } from '../src/progress';
import { validateLocalState } from '../src/storage';
import { makePortableProgress } from '../src/transfer';
import type { AppState, Progress } from '../src/progress';
import type { Config } from '../src/types';

type StoreKey =
  | 'current' | 'backup' | 'pre-migration' | 'account'
  | 'latest' | 'latest-backup' | 'latest-account' | 'older-page' | 'signed-out' | 'before-update';

const fakeIdb = vi.hoisted(() => {
  const records = new Map<StoreKey, unknown>();
  const options = { failPuts: new Set<StoreKey>() };
  const clone = <T>(value: T): T =>
    value === undefined ? value : structuredClone(value);

  const db = {
    async get(_store: string, key: StoreKey) {
      return clone(records.get(key));
    },
    async put(_store: string, value: unknown, key: StoreKey) {
      if (options.failPuts.has(key)) throw new Error(`injected put failure: ${key}`);
      records.set(key, clone(value));
      return key;
    },
    transaction(_store: string, _mode: string) {
      const staged = new Map<StoreKey, unknown>();
      for (const [key, value] of records) staged.set(key, clone(value));
      let aborted = false;
      let donePromise: Promise<void> | undefined;
      const tx = {
        store: {
          async get(key: StoreKey) {
            return clone(staged.get(key));
          },
          async put(value: unknown, key: StoreKey) {
            if (options.failPuts.has(key)) {
              aborted = true;
              throw new Error(`injected put failure: ${key}`);
            }
            staged.set(key, clone(value));
            return key;
          },
          async delete(key: StoreKey) {
            staged.delete(key);
          },
        },
        abort() {
          aborted = true;
        },
        get done() {
          donePromise ??= Promise.resolve().then(() => {
            if (!aborted) {
              records.clear();
              for (const [key, value] of staged) records.set(key, clone(value));
            }
          });
          return donePromise;
        },
      };
      return tx;
    },
  };

  const openDB = vi.fn(async (_name: string, _version: number, opts?: { upgrade?: (db: unknown) => void }) => {
    opts?.upgrade?.({ createObjectStore() {} });
    return db;
  });
  return { db, openDB, options, records };
});

vi.mock('idb', () => ({ openDB: fakeIdb.openDB }));

const storage = await import('../src/storage');

const NOW = Date.now();
const config: Config = {
  schemaVersion: 1,
  revision: 'storage-test',
  initialUnlockedLevel: 1,
  disabledFamilies: [],
  sessionLength: 12,
};

function appState(progress: Progress, lastImportedId?: string): AppState {
  return {
    version: 1,
    progress,
    ...(lastImportedId === undefined ? {} : { lastImportedId }),
  };
}

function snapshot(progress: Progress, exportedAt = NOW) {
  return makePortableProgress(progress, exportedAt);
}

beforeEach(async () => {
  fakeIdb.records.clear();
  fakeIdb.options.failPuts.clear();
  // Let the previous test's queued operation settle before the next test starts.
  await Promise.resolve();
  // Each test is a new tab: a tab starts with a load, which is how it knows what is stored.
  await storage.loadState();
});

describe('serialized local persistence and backup replacement', () => {
  it('saves and loads the current state through the storage adapter', async () => {
    const progress = freshProgress(config, NOW);
    const state = appState(progress);
    await storage.saveState(state);
    expect(await storage.loadState()).toEqual(state);
  });

  it('keeps the first pre-migration state across normalization-only commits', async () => {
    const backup = appState(freshProgress(config, NOW - 1), 'manual-backup');
    const before = appState(freshProgress(config, NOW));
    const firstAfter = appState(freshProgress(config, NOW + 1));
    const laterBefore = appState(freshProgress(config, NOW + 1));
    const laterAfter = appState(freshProgress(config, NOW + 2));
    fakeIdb.records.set('latest-backup', backup);

    await storage.commitMigration(before, firstAfter, false);
    await storage.commitMigration(laterBefore, laterAfter, false);

    expect(fakeIdb.records.get('before-update')).toEqual(before);
    expect(await storage.loadState()).toEqual(laterAfter);
    expect(fakeIdb.records.get('latest-backup')).toEqual(backup);
  });

  it('replaces pre-migration only for a format upgrade and leaves backup alone', async () => {
    const oldPreMigration = appState(freshProgress(config, NOW - 2));
    const backup = appState(freshProgress(config, NOW - 1), 'manual-backup');
    const before = JSON.parse(
      readFileSync(new URL('./fixtures/local-state-v1.json', import.meta.url), 'utf8'),
    ) as AppState;
    const after = validateLocalState(before).state;
    fakeIdb.records.set('pre-migration', oldPreMigration);
    fakeIdb.records.set('latest-backup', backup);

    await storage.commitMigration(before, after, true);

    expect(fakeIdb.records.get('before-update')).toEqual(before);
    expect(await storage.loadState()).toEqual(after);
    expect(after.progress.formatVersion).toBe(4);
    expect(after.session).toBeUndefined();
    expect(fakeIdb.records.get('latest-backup')).toEqual(backup);
  });

  it('serializes save, replace, and later save calls in order', async () => {
    const first = appState(freshProgress(config, NOW));
    await storage.saveState(first);

    const importedProgress = freshProgress(config, NOW + 1);
    const imported = await storage.replaceState(snapshot(importedProgress), 'import-a');
    expect(imported.progress.updatedAt).toBe(NOW + 1);
    expect(await storage.loadState()).toEqual(imported);

    const practicedProgress = freshProgress(config, NOW + 2);
    const practiced = appState(practicedProgress, 'import-a');
    await storage.saveState(practiced);
    expect(await storage.loadState()).toEqual(practiced);
    expect(fakeIdb.records.get('latest-backup')).toEqual(first);
  });

  it('keeps the parked session of another strand, and drops it when progress is replaced', async () => {
    const session = (strand: 'derivatives' | 'integrals') => ({
      strand, config, completed: 0, independent: 0, assisted: 0, skipped: 0, finished: false,
    });
    const state: AppState = {
      ...appState(freshProgress(config, NOW)),
      session: session('integrals'),
      parked: { derivatives: session('derivatives') },
    };
    await storage.saveState(state);
    const loaded = validateLocalState((await storage.loadState())!);
    expect(loaded.migrated).toBe(false);
    expect(loaded.state).toEqual(state);

    const same = snapshot(freshProgress(config, NOW));
    const replaced = await storage.replaceState(same, 'import-parked');
    expect(replaced.session).toBeUndefined();
    expect(replaced.parked).toBeUndefined();

    // The same import again, with only a parked session left.
    const { exportedAt: _, ...progress } = same;
    await storage.saveState({
      version: 1, progress, lastImportedId: 'import-parked', parked: { derivatives: session('derivatives') },
    });
    expect((await storage.replaceState(same, 'import-parked')).parked).toBeUndefined();
  });

  describe('a tab of version 1.5.0 that is still open', () => {
    const format3 = () =>
      JSON.parse(readFileSync(new URL('./fixtures/local-state-v3.json', import.meta.url), 'utf8')) as AppState;
    async function upgradeAndPractise() {
      const old = format3();
      fakeIdb.records.set('current', old);
      const { state } = validateLocalState((await storage.loadState())!);
      await storage.commitMigration(old, state, true);
      state.progress.unlocked.integrals = 3;
      state.progress.updatedAt += 60_000;
      await storage.saveState(state);
      return state;
    }

    it('cannot replace the newer progress when it saves its old state', async () => {
      const state = await upgradeAndPractise();
      fakeIdb.records.set('current', format3());
      expect(await storage.loadState()).toEqual(state);
      expect(fakeIdb.records.get('current')).toEqual(state);
      expect(fakeIdb.records.get('latest-backup')).toBeUndefined();
    });

    it('leaves its later practice as the backup', async () => {
      const state = await upgradeAndPractise();
      const later = format3();
      later.progress.updatedAt = state.progress.updatedAt + 1;
      fakeIdb.records.set('current', later);
      expect(await storage.loadState()).toEqual(state);
      expect(fakeIdb.records.get('latest-backup')).toEqual(later);
    });

    // 1.5.0 clears the records that it knows.
    const signOutOnOldPage = () => {
      for (const key of ['current', 'backup', 'pre-migration', 'account'] as const) fakeIdb.records.delete(key);
    };
    const practisedOnOldPage = (ms: number, extra: Partial<AppState> = {}) => {
      const later = { ...format3(), ...extra };
      later.progress.sequence += 20;
      later.progress.updatedAt += ms;
      return later;
    };
    const account = (updatedAt: number, code = 'TESTK7QM4ZX9B2') => ({
      code, name: 'Ada Test', className: 'Test', classPrefix: 'TEST', mark: { revision: 6, updatedAt },
    });
    const own = (key: 'latest-backup' | 'latest-account' | 'latest') => fakeIdb.records.get(key);

    it('clears the device when it signs out', async () => {
      await upgradeAndPractise();
      signOutOnOldPage();
      expect(await storage.loadState()).toBeUndefined();
      expect([...fakeIdb.records]).toEqual([['latest', {}]]);
    });

    it('does not bring the signed-out student back when it saves the state of the next one', async () => {
      const state = await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      signOutOnOldPage();
      // The open page of this version still holds the first student.
      await expect(storage.saveState(state)).rejects.toThrow('You signed out in another tab. Reload this page.');
      await expect(storage.saveAccount(account(1))).rejects.toThrow('signed out');
      await expect(storage.resetState(state)).rejects.toThrow('signed out');
      const other = practisedOnOldPage(5_000);
      const theirs = account(other.progress.updatedAt, 'TESTB7QM4ZX9B2');
      fakeIdb.records.set('current', other);
      fakeIdb.records.set('account', theirs);
      expect(await storage.loadState()).toEqual(other);
      expect(await storage.loadAccount()).toEqual(theirs);
      expect(own('latest')).toEqual({});
    });

    it('goes on with its practice when this version was not used after the update', async () => {
      const old = format3();
      fakeIdb.records.set('current', old);
      fakeIdb.records.set('account', account(old.progress.updatedAt));
      await storage.loadState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, true);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', account(later.progress.updatedAt));
      // The open page of this version is hidden: it must not write its older state.
      await storage.saveState(state);
      expect(fakeIdb.records.get('current')).toEqual(later);
      expect(await storage.loadState()).toEqual(later);
      expect(await storage.loadAccount()).toEqual(account(later.progress.updatedAt));
    });

    it('goes on with an older copy that the student imported there, and keeps the other one', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, true);
      const imported = practisedOnOldPage(-9_000, { lastImportedId: 'imported-there' });
      fakeIdb.records.set('current', imported);
      expect(await storage.loadState()).toEqual(imported);
      expect(own('latest-backup')).toEqual(state);
    });

    it('goes on with its practice when this version only saved an empty state first', async () => {
      const empty = appState(freshProgress(config, NOW));
      await storage.saveState(empty);
      const later = practisedOnOldPage(0);
      fakeIdb.records.set('current', later);
      await storage.saveState(empty);
      expect(await storage.loadState()).toEqual(later);
    });

    it('keeps the account and the sync mark of this version when both were used', async () => {
      const state = await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', account(later.progress.updatedAt));
      expect(await storage.loadState()).toEqual(state);
      expect(own('latest-backup')).toEqual(later);
      expect(await storage.loadAccount()).toEqual(account(1));
    });

    it('takes a sign-in on the old page over without its mark when both were used', async () => {
      await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', account(later.progress.updatedAt));
      await storage.loadState();
      const { mark: _, ...unmarked } = account(0);
      expect(await storage.loadAccount()).toEqual(unmarked);
    });

    it('leaves its practice as the backup once, and never an empty state', async () => {
      const state = await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      await storage.saveState(state);
      expect(fakeIdb.records.get('current')).toEqual(state);
      expect(own('latest-backup')).toEqual(later);

      // The student starts over here; the same old state is saved again.
      const fresh = appState(freshProgress(config, NOW));
      fakeIdb.records.set('current', later);
      await storage.resetState(fresh);
      expect(own('latest-backup')).toEqual(state);
      fakeIdb.records.set('current', later);
      await storage.saveState(appState({ ...fresh.progress, sequence: 1, updatedAt: NOW + 1 }));
      expect(own('latest-backup')).toEqual(state);

      const empty = practisedOnOldPage(3_000);
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      fakeIdb.records.set('current', empty);
      await storage.loadState();
      expect(own('latest-backup')).toEqual(state);
    });

    it('gives its practice to the backup when the unused page starts over', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, true);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      await storage.saveState(state);
      await storage.resetState(appState(freshProgress(config, NOW)));
      expect(own('latest-backup')).toEqual(later);
      expect((await storage.restoreBackup()).progress.sequence).toBe(later.progress.sequence);
    });

    it('gives its practice to the backup when an empty page imports a copy as its first change', async () => {
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      await storage.saveState(appState(freshProgress(config, NOW)));
      await storage.replaceState(snapshot({ ...freshProgress(config, NOW), sequence: 3 }), 'first-import');
      expect(own('latest-backup')).toEqual(later);
    });

    it('keeps the backup that an import on the old page made', async () => {
      const old = format3();
      await storage.commitMigration(old, validateLocalState(old).state, true);
      const replaced = practisedOnOldPage(2_000);
      fakeIdb.records.set('backup', replaced);
      fakeIdb.records.set('current', practisedOnOldPage(-9_000, { lastImportedId: 'imported-there' }));
      await storage.loadState();
      expect(own('latest-backup')).toEqual(replaced);
    });

    it('goes on with an older state that was restored there, but not with one that another old tab still had', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, true);
      const stale = practisedOnOldPage(-9_000);
      fakeIdb.records.set('current', stale);
      expect(await storage.loadState()).toEqual(state);
      expect(own('latest-backup')).toEqual(stale);

      fakeIdb.records.clear();
      await storage.commitMigration(old, state, true);
      fakeIdb.records.set('backup', old);
      fakeIdb.records.set('current', stale);
      expect(await storage.loadState()).toEqual(stale);
    });

    it('goes on again after both pages came to the same state, as after a download', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, true);
      const online = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', online);
      await storage.replaceState(snapshot(validateLocalState(online).state.progress), 'online-7', false);
      const later = practisedOnOldPage(4_000);
      fakeIdb.records.set('current', later);
      expect(await storage.loadState()).toEqual(later);
    });

    it('does not undo a new start with a state that was dealt with', async () => {
      await storage.saveState(appState(freshProgress(config, NOW)));
      const practised = practisedOnOldPage(0);
      const here = appState({ ...freshProgress(config, NOW + 1), sequence: 2 });
      fakeIdb.records.set('current', practised);
      await storage.saveState(here);
      const fresh = appState(freshProgress(config, NOW + 2));
      await storage.resetState(fresh);
      fakeIdb.records.set('current', practised);
      expect(await storage.loadState()).toEqual(fresh);
      expect(own('latest-backup')).toEqual(here);
    });

    it('does not bring a student back who signed out here', async () => {
      await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      await storage.clearDevice();
      // The old page still holds the student, and saves on its own.
      const theirs = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', theirs);
      fakeIdb.records.set('account', account(theirs.progress.updatedAt));
      expect(await storage.loadState()).toBeUndefined();
      expect(await storage.loadAccount()).toBeUndefined();

      const next = appState({ ...freshProgress(config, NOW), sequence: 1 });
      await storage.saveState(next);
      await storage.saveAccount(account(NOW, 'TESTB7QM4ZX9B2'), true);
      fakeIdb.records.set('current', practisedOnOldPage(3_000));
      fakeIdb.records.delete('account');
      expect(await storage.loadState()).toEqual(next);
      expect(own('latest-backup')).toBeUndefined();
      expect((await storage.loadAccount())?.code).toBe('TESTB7QM4ZX9B2');
    });

    it('goes on without an account after a sign-out here, when it was never signed in', async () => {
      await storage.saveState(appState(freshProgress(config, NOW)));
      await storage.saveAccount(account(1), true);
      await storage.clearDevice();
      const signedOutAt = Date.now();
      await storage.saveState(appState(freshProgress(config, NOW)));
      // What it held until the sign-out stays away; what it does after that counts.
      const held = practisedOnOldPage(0);
      held.progress.updatedAt = signedOutAt - 60_000;
      fakeIdb.records.set('current', held);
      expect((await storage.loadState())!.progress.sequence).toBe(0);
      expect(own('latest-backup')).toBeUndefined();
      const later = practisedOnOldPage(0);
      later.progress.updatedAt = signedOutAt + 60_000;
      fakeIdb.records.set('current', later);
      expect(await storage.loadState()).toEqual(later);
    });

    it('leaves the state of the unused page as the backup when the older page is empty', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, true);
      const empty = practisedOnOldPage(2_000);
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      fakeIdb.records.set('backup', old);
      fakeIdb.records.set('current', empty);
      await storage.saveState(state);
      await storage.replaceState(snapshot({ ...freshProgress(config, NOW), sequence: 3 }), 'imported-here');
      expect(own('latest-backup')).toEqual(state);
    });

    it('takes its practice out of the backup when another student signs in here', async () => {
      const state = await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', account(later.progress.updatedAt));
      await storage.saveState(state);
      expect(own('latest-backup')).toEqual(later);
      await storage.saveAccount(account(1, 'TESTB7QM4ZX9B2'), true);
      expect(own('latest-backup')).toBeUndefined();
    });

    it("does not offer another student's practice as the backup", async () => {
      await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', account(later.progress.updatedAt, 'TESTB7QM4ZX9B2'));
      await storage.loadState();
      expect(own('latest-backup')).toBeUndefined();
      expect(fakeIdb.records.get('older-page')).toEqual(later);
    });

    it('takes the backup of the old page over at the first start', async () => {
      const backup = appState(freshProgress(config, NOW - 5));
      fakeIdb.records.set('current', format3());
      fakeIdb.records.set('backup', backup);
      await storage.loadState();
      expect(own('latest-backup')).toEqual(backup);
    });

    it('cannot replace the first progress of a new device', async () => {
      const state = appState({ ...freshProgress(config, NOW), sequence: 9 });
      await storage.saveState(state);
      const empty = format3();
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      fakeIdb.records.set('current', empty);
      expect(await storage.loadState()).toEqual(state);
      fakeIdb.records.set('current', practisedOnOldPage(0));
      expect(await storage.loadState()).toEqual(state);
    });
  });

  it('keeps the backup when an empty state is replaced, and still changes places on a restore', async () => {
    const practised = appState({ ...freshProgress(config, NOW), sequence: 4 });
    const empty = (at: number) => appState(freshProgress(config, at));
    await storage.saveState(practised);
    await storage.resetState(empty(NOW + 1));
    await storage.resetState(empty(NOW + 2));
    expect(fakeIdb.records.get('latest-backup')).toEqual(practised);
    expect((await storage.restoreBackup()).progress.sequence).toBe(4);
    expect((await storage.restoreBackup()).progress).toEqual(empty(NOW + 2).progress);
  });

  it('keeps the backup of this page when it is the older one', async () => {
    const state = appState(freshProgress(config, NOW));
    const later = appState({ ...freshProgress(config, NOW), skillCount: state.progress.skillCount + 1 });
    await storage.saveState(state);
    await storage.commitMigration(state, later, false);
    const practised = appState({ ...freshProgress(config, NOW + 5), sequence: 5 });
    await storage.saveState(practised);
    await storage.resetState(appState(freshProgress(config, NOW + 6)));
    expect(fakeIdb.records.get('latest-backup')).toEqual(practised);
    expect(fakeIdb.records.get('latest')).toEqual(later);
  });

  it('has record names that belong to format 4 with 48 skills', () => {
    // An open page of this version writes "latest", "latest-backup", "latest-account", "older-page" and
    // "signed-out". A version with a new format or more skills needs new names for them, and has to take the
    // old ones over at its first start, as newestState() does with the names of 1.5.0 (S22).
    const { formatVersion, skillCount } = freshProgress(config, NOW);
    expect({ formatVersion, skillCount }).toEqual({ formatVersion: 4, skillCount: 48 });
  });

  it('does not write over the progress of a later page that has more skills', async () => {
    const state = appState(freshProgress(config, NOW));
    const later = appState({ ...freshProgress(config, NOW + 9), skillCount: state.progress.skillCount + 1 });
    await storage.saveState(state);
    await storage.commitMigration(state, later, false);
    expect(fakeIdb.records.get('before-update')).toEqual(state);
    await storage.saveState(state);
    expect(fakeIdb.records.get('latest')).toEqual(later);
    expect(await storage.loadState()).toEqual(later);
  });

  it('can replace the current state without touching the backup', async () => {
    const first = appState(freshProgress(config, NOW));
    await storage.saveState(first);
    await storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'chosen');
    expect(fakeIdb.records.get('latest-backup')).toEqual(first);
    await storage.replaceState(snapshot(freshProgress(config, NOW + 2)), 'silent', false);
    expect(fakeIdb.records.get('latest-backup')).toEqual(first);
    expect((await storage.loadState())?.lastImportedId).toBe('silent');
  });

  it('keeps the complete progress object when an imported snapshot is installed', async () => {
    const progress = freshProgress(config, NOW);
    progress.sequence = 7;
    progress.recentQuestionSignatures = ['q-a', 'q-b'];
    const portable = snapshot(progress);
    const result = await storage.replaceState(portable, 'full-id');
    const { exportedAt, ...expected } = portable;
    expect(result.progress).toEqual(expected);
    expect(result).not.toHaveProperty('exportedAt');
    expect(result.lastImportedId).toBe('full-id');
  });

  it('uses full progress equality in addition to the import id, avoiding FNV collision false idempotence', async () => {
    const firstProgress = freshProgress(config, NOW);
    firstProgress.sequence = 1;
    const secondProgress = freshProgress(config, NOW + 1);
    secondProgress.sequence = 2;

    await storage.replaceState(snapshot(firstProgress), 'same-fnv-id');
    const second = await storage.replaceState(snapshot(secondProgress), 'same-fnv-id');
    expect(second.progress).toEqual(secondProgress);
    expect(fakeIdb.records.get('latest-backup')).toEqual(appState(firstProgress, 'same-fnv-id'));
  });

  it('treats an identical explicit snapshot as idempotent after a prior import', async () => {
    const progress = freshProgress(config, NOW);
    const portable = snapshot(progress);
    const first = await storage.replaceState(portable, 'snapshot-id');
    const backupAfterFirst = structuredClone(fakeIdb.records.get('latest-backup'));
    const second = await storage.replaceState(portable, 'snapshot-id');
    expect(second).toEqual(first);
    expect(fakeIdb.records.get('latest-backup')).toEqual(backupAfterFirst);
  });

  it('does not treat the same snapshot id as idempotent after local practice changed progress', async () => {
    const importedProgress = freshProgress(config, NOW);
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    const practicedProgress = freshProgress(config, NOW + 1);
    practicedProgress.sequence = 9;
    await storage.saveState(appState(practicedProgress, 'snapshot-id'));

    const restoredImport = await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    expect(restoredImport.progress).toEqual(importedProgress);
    expect(fakeIdb.records.get('latest-backup')).toEqual(appState(practicedProgress, 'snapshot-id'));
  });

  it('restores the exact local practice state saved before an explicit re-import', async () => {
    const importedProgress = freshProgress(config, NOW);
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    const practicedProgress = freshProgress(config, NOW + 1);
    practicedProgress.sequence = 12;
    await storage.saveState(appState(practicedProgress, 'snapshot-id'));
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');

    const restored = await storage.restoreBackup();
    expect(restored.progress).toEqual(practicedProgress);
    expect(await storage.loadState()).toEqual(restored);
  });

  it('preserves current and backup when restore rejects an invalid backup', async () => {
    const currentProgress = freshProgress(config, NOW);
    const current = appState(currentProgress, 'current-id');
    await storage.saveState(current);
    const invalidBackup = { version: 1, progress: { formatVersion: 999 } } as unknown as AppState;
    fakeIdb.records.set('latest-backup', invalidBackup);

    await expect(storage.restoreBackup()).rejects.toThrow(/version|supported/i);
    expect(await storage.loadState()).toEqual(current);
    expect(fakeIdb.records.get('latest-backup')).toEqual(invalidBackup);
  });

  it('does not change current state when replacing fails while writing the backup', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(current);
    fakeIdb.options.failPuts.add('latest-backup');

    await expect(
      storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'new-id'),
    ).rejects.toThrow(/injected put failure/);
    expect(await storage.loadState()).toEqual(current);
  });

  it('does not change current state when replacing fails while writing the new current value', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(current);
    fakeIdb.options.failPuts.add('current');

    await expect(
      storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'new-id'),
    ).rejects.toThrow(/injected put failure/);
    expect(await storage.loadState()).toEqual(current);
  });

  it('does not restore when no backup exists and leaves current untouched', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(current);
    await expect(storage.restoreBackup()).rejects.toThrow(/no saved backup/i);
    expect(await storage.loadState()).toEqual(current);
  });

  it('swaps current and backup atomically on restore', async () => {
    const first = appState(freshProgress(config, NOW), 'first-id');
    const secondProgress = freshProgress(config, NOW + 1);
    secondProgress.sequence = 4;
    const second = appState(secondProgress, 'second-id');
    await storage.saveState(first);
    await storage.resetState(second);

    expect(await storage.restoreBackup()).toEqual(first);
    expect(await storage.loadState()).toEqual(first);
    expect(fakeIdb.records.get('latest-backup')).toEqual(second);
  });

  it('restores the validated, migrated backup and saves the old current in backup', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    const backup = JSON.parse(
      readFileSync(
        new URL('./fixtures/local-state-v1.json', import.meta.url),
        'utf8',
      ),
    ) as AppState;
    await storage.saveState(current);
    fakeIdb.records.set('latest-backup', backup);
    const expected = storage.validateLocalState(backup).state;

    const restored = await storage.restoreBackup();

    expect(restored).toEqual(expected);
    expect(await storage.loadState()).toEqual(expected);
    expect(fakeIdb.records.get('latest-backup')).toEqual(current);
  });

  it('serializes a failed write before a following valid write', async () => {
    const first = appState(freshProgress(config, NOW), 'first-id');
    await storage.saveState(first);
    fakeIdb.options.failPuts.add('current');
    await expect(storage.saveState(appState(freshProgress(config, NOW + 1), 'failed-id'))).rejects.toThrow();
    fakeIdb.options.failPuts.clear();
    const valid = appState(freshProgress(config, NOW + 2), 'valid-id');
    await storage.saveState(valid);
    expect(await storage.loadState()).toEqual(valid);
  });
});

describe('account record and sign-out clearing', () => {
  const account = {
    code: 'TEST-AAAA-BBBB-CC',
    name: 'Test Student',
    className: 'Test class',
    classPrefix: 'TEST',
    mark: { revision: 4, updatedAt: NOW },
  };

  it('saves and loads the account record', async () => {
    await storage.saveAccount(account, true);
    expect(await storage.loadAccount()).toEqual(account);
  });

  it('clears current, backup, pre-migration, and account on sign out', async () => {
    await storage.saveState(appState(freshProgress(config, NOW)));
    fakeIdb.records.set('latest-backup', appState(freshProgress(config, NOW - 1)));
    fakeIdb.records.set('pre-migration', appState(freshProgress(config, NOW - 2)));
    await storage.saveAccount(account, true);

    await storage.clearDevice();

    // The time says that an older page can still hold the student (S22 of 1.6.0); "latest" is an empty mark.
    expect([...fakeIdb.records.keys()].sort()).toEqual(['latest', 'signed-out']);
    expect(fakeIdb.records.get('latest')).toEqual({});
    expect(await storage.loadState()).toBeUndefined();
    expect(await storage.loadAccount()).toBeUndefined();
  });

  it('keeps the losing online copy in backup without changing current', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(current);
    const online = snapshot(freshProgress(config, NOW + 1), NOW + 2);
    const { exportedAt, ...onlineProgress } = online;

    await storage.saveBackup(online);

    expect(fakeIdb.records.get('latest-backup')).toEqual({
      version: 1,
      progress: onlineProgress,
    });
    expect(await storage.loadState()).toEqual(current);
    expect(await storage.restoreBackup()).toEqual({
      version: 1,
      progress: onlineProgress,
    });
  });
});

describe('two tabs of this version', () => {
  type Storage = typeof storage;
  const at = (sequence: number, extra: Partial<AppState> = {}): AppState => ({
    ...appState({ ...freshProgress(config, NOW + sequence), sequence }),
    ...extra,
  });
  const record = (code: string, revision: number) => ({
    code, name: 'Ada Test', className: 'Test', classPrefix: 'TEST', mark: { revision, updatedAt: NOW + revision },
  });
  const stored = () => fakeIdb.records.get('latest') as AppState;
  // Each call is a tab of its own: the module holds what the tab knows.
  async function openTab(): Promise<Storage> {
    vi.resetModules();
    const tab = await import('../src/storage');
    await tab.loadState();
    return tab;
  }
  // What the page does with an answer: it adds it to the newest state.
  async function answer(tab: Storage, own: AppState): Promise<AppState> {
    let state = own;
    await tab.updateState((newer) => {
      state = structuredClone(newer ? newer.state! : state);
      state.progress.sequence++;
      return { taken: true, save: state };
    });
    return state;
  }

  it('does not replace what the other tab saved when it is hidden', async () => {
    const a = await openTab();
    await a.saveState(at(0));
    const b = await openTab();
    await a.saveState(at(5));
    await b.saveState(at(0));
    expect(stored().progress.sequence).toBe(5);
    expect((fakeIdb.records.get('current') as AppState).progress.sequence).toBe(5);
  });

  it('adds an answer to the newest progress', async () => {
    const a = await openTab();
    await a.saveState(at(0));
    const b = await openTab();
    await a.saveState(at(5));
    expect((await answer(b, at(0))).progress.sequence).toBe(6);
    expect((await answer(a, at(5))).progress.sequence).toBe(7);
    expect((await answer(b, at(6))).progress.sequence).toBe(8);
    expect(stored().progress.sequence).toBe(8);
  });

  it('goes on from the newer state only when the page takes it', async () => {
    const a = await openTab();
    await a.saveState(at(0));
    const b = await openTab();
    await a.saveState(at(5));
    const seen: (number | undefined)[] = [];
    // A busy page leaves it for later.
    await b.updateState((newer) => {
      seen.push(newer?.state?.progress.sequence);
      return {};
    });
    await b.updateState((newer) => {
      seen.push(newer?.state?.progress.sequence);
      return { taken: true };
    });
    await b.updateState((newer) => {
      seen.push(newer?.state?.progress.sequence);
      return {};
    });
    expect(seen).toEqual([5, 5, undefined]);
  });

  it('sees a change of the open question or the draft too', async () => {
    const session = (strand: 'derivatives' | 'integrals') => ({
      strand, config, completed: 0, independent: 0, assisted: 0, skipped: 0, finished: false,
    });
    const a = await openTab();
    await a.saveState(at(3, { session: session('derivatives') }));
    const b = await openTab();
    const changed = at(3, { session: session('integrals'), parked: { derivatives: session('derivatives') } });
    await a.saveState(changed);
    await b.saveState(at(3, { session: session('derivatives') }));
    expect(stored()).toEqual(changed);
  });

  it('refuses to replace all progress on a tab that is not up to date', async () => {
    const a = await openTab();
    await a.saveState(at(1));
    await a.resetState(at(2));
    const b = await openTab();
    await a.saveState(at(5));
    const message = 'Your progress changed in another tab. Try again.';
    await expect(b.resetState(at(0))).rejects.toThrow(message);
    await expect(b.restoreBackup()).rejects.toThrow(message);
    await expect(b.replaceState(snapshot(at(3).progress), 'x')).rejects.toThrow(message);
    await expect(b.clearDevice()).rejects.toThrow(message);
    expect(stored().progress.sequence).toBe(5);
  });

  it('gives the state and the account after a sign-in and a sign-out in the other tab', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    const b = await openTab();
    await a.saveAccount(record('TESTK7QM4ZX9B2', 1), true);
    // No other account can take its place without a look, and no answer goes to it.
    await expect(b.saveAccount(record('TESTB7QM4ZX9B2', 1), true)).rejects.toThrow('another tab');
    expect(await b.accountOfNewest()).toBeUndefined();
    await b.updateState((newer) => {
      expect(newer).toEqual({ state: at(4), account: record('TESTK7QM4ZX9B2', 1) });
      return { taken: true };
    });
    expect((await b.accountOfNewest())?.code).toBe('TESTK7QM4ZX9B2');

    await b.clearDevice();
    await a.saveState(at(5));
    await expect(a.saveAccount(record('TESTK7QM4ZX9B2', 2))).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('latest-account')).toBeUndefined();
    expect(stored()).toEqual({});
    await a.updateState((newer) => {
      expect(newer).toEqual({ state: undefined, account: undefined });
      return {};
    });
  });

  it('keeps the mark of the latest online save', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(record('TESTK7QM4ZX9B2', 1), true);
    const b = await openTab();
    await a.saveAccount(record('TESTK7QM4ZX9B2', 3));
    await b.saveAccount(record('TESTK7QM4ZX9B2', 2));
    expect((await b.accountOfNewest())?.mark?.revision).toBe(3);
  });

  it('does not bring a student back, or an old mark, with a late save of the account', async () => {
    const signedIn = (signedInAt: number, revision?: number) => ({
      code: 'TESTK7QM4ZX9B2', name: 'Ada Test', className: 'Test', classPrefix: 'TEST', signedInAt,
      ...(revision === undefined ? {} : { mark: { revision, updatedAt: NOW } }),
    });
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(signedIn(1), true);
    const b = await openTab();
    await b.clearDevice();
    // The tab that took the sign-out over has a save on its way.
    await a.updateState(() => ({ taken: true }));
    await expect(a.saveAccount(signedIn(1, 5))).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('latest-account')).toBeUndefined();
    // The same code again is a new sign-in: its first sync compares the two copies.
    await b.saveState(at(1));
    await b.saveAccount(signedIn(2), true);
    await expect(a.saveAccount(signedIn(1, 5))).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('latest-account')).toEqual(signedIn(2));
    expect(await a.accountOfNewest()).toBeUndefined();
  });

  it('starts with a state and an account that belong together', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(record('TESTK7QM4ZX9B2', 1), true);
    // The student changes in the other tab between the two reads of the start.
    const b = await openTab();
    await a.clearDevice();
    await a.saveState(at(9));
    await a.saveAccount(record('TESTB7QM4ZX9B2', 1), true);
    expect((await b.loadAccount())?.code).toBe('TESTK7QM4ZX9B2');
    await b.updateState((newer) => {
      expect(newer).toEqual({ state: at(9), account: record('TESTB7QM4ZX9B2', 1) });
      return { taken: true };
    });
    expect((await b.loadAccount())?.code).toBe('TESTB7QM4ZX9B2');
  });

  it('keeps no copy as the backup when the student has changed', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await expect(a.saveBackup(snapshot(at(2).progress), () => false)).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('latest-backup')).toBeUndefined();
  });

  it('goes on with the state of the tab that upgraded first', async () => {
    const old = JSON.parse(readFileSync(new URL('./fixtures/local-state-v3.json', import.meta.url), 'utf8')) as AppState;
    fakeIdb.records.set('current', old);
    const a = await openTab();
    const b = await openTab();
    const { state } = validateLocalState(old);
    expect(await a.commitMigration(old, state, true)).toEqual(state);
    const later = await answer(a, state);
    expect(await b.commitMigration(old, state, true)).toEqual(later);
    expect(stored()).toEqual(later);
  });

  it('does not bring a student back who signed out while this tab was upgrading', async () => {
    const old = JSON.parse(readFileSync(new URL('./fixtures/local-state-v3.json', import.meta.url), 'utf8')) as AppState;
    fakeIdb.records.set('current', old);
    fakeIdb.records.set('account', record('TESTK7QM4ZX9B2', 1));
    const a = await openTab();
    const b = await openTab();
    const { state } = validateLocalState(old);
    await a.commitMigration(old, state, true);
    await a.clearDevice();
    expect(await b.commitMigration(old, state, true)).toBeUndefined();
    expect(stored()).toEqual({});
  });

  it('asks the page inside the change whether its decision still holds', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await expect(a.replaceState(snapshot(at(2).progress), 'online:3', false, () => false)).rejects.toThrow('another tab');
    expect(stored()).toEqual(at(4));
    expect((await a.replaceState(snapshot(at(2).progress), 'online:3', false, () => true)).progress.sequence).toBe(2);
  });

  it('stops an open page of 1.6.0', async () => {
    // The check that 1.6.0 makes before each save: refuseAfterSignOut() in its src/storage.ts (e4966de).
    const refused = () => !!fakeIdb.records.get('latest') && !fakeIdb.records.get('pre-migration');
    expect(refused()).toBe(true);
    // A state that 1.6.0 left: the first start of this version closes it, without a change to the state.
    fakeIdb.records.clear();
    const state = at(4), before = at(2);
    for (const key of ['current', 'latest'] as const) fakeIdb.records.set(key, state);
    fakeIdb.records.set('pre-migration', before);
    expect(refused()).toBe(false);
    const tab = await openTab();
    expect(refused()).toBe(true);
    expect(fakeIdb.records.get('before-update')).toEqual(before);
    expect(await tab.loadState()).toEqual(state);
    await tab.saveState(at(5));
    expect(refused()).toBe(true);
    await tab.saveAccount(record('TESTK7QM4ZX9B2', 1), true);
    await tab.clearDevice();
    expect(refused()).toBe(true);
    expect(fakeIdb.records.get('before-update')).toBeUndefined();
    // This version itself goes on after its sign-out.
    await tab.saveState(at(1));
    expect(await tab.loadState()).toEqual(at(1));
    expect(refused()).toBe(true);
  });
});

describe('persistent storage request', () => {
  it('does not ask again when the browser already persists storage', async () => {
    const persist = vi.fn(async () => true);
    const nav = { storage: { persisted: async () => true, persist } };

    await expect(storage.requestPersistentStorage(nav)).resolves.toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it('returns true when the browser grants persistence', async () => {
    const persisted = vi.fn(async () => false);
    const persist = vi.fn(async () => true);
    const nav = { storage: { persisted, persist } };

    await expect(storage.requestPersistentStorage(nav)).resolves.toBe(true);
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('returns false when the browser denies persistence', async () => {
    const nav = { storage: { persisted: async () => false, persist: async () => false } };

    await expect(storage.requestPersistentStorage(nav)).resolves.toBe(false);
  });

  it('returns false when the navigator has no storage object', async () => {
    await expect(storage.requestPersistentStorage({})).resolves.toBe(false);
  });

  it('returns false instead of throwing when persist rejects', async () => {
    const nav = {
      storage: {
        persisted: async () => false,
        persist: async () => {
          throw new Error('persistence denied');
        },
      },
    };

    await expect(storage.requestPersistentStorage(nav)).resolves.toBe(false);
  });
});
