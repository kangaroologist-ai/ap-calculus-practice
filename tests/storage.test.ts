import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { freshProgress } from '../src/progress';
import { validateLocalState } from '../src/storage';
import { makePortableProgress } from '../src/transfer';
import type { AppState, Progress } from '../src/progress';
import type { News } from '../src/storage';
import type { Config } from '../src/types';

type StoreKey = string;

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
const { OWN } = storage;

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
  // This page opens the empty store, so it knows of no other tab.
  await storage.loadState();
});

describe('serialized local persistence and backup replacement', () => {
  it('saves and loads the current state through the storage adapter', async () => {
    const progress = freshProgress(config, NOW);
    const state = appState(progress);
    await storage.saveState(() => state);
    expect(await storage.loadState()).toEqual(state);
  });

  it('keeps the first pre-migration state across normalization-only commits', async () => {
    const backup = appState(freshProgress(config, NOW - 1), 'manual-backup');
    const before = appState(freshProgress(config, NOW));
    const firstAfter = appState(freshProgress(config, NOW + 1));
    const laterBefore = appState(freshProgress(config, NOW + 1));
    const laterAfter = appState(freshProgress(config, NOW + 2));
    fakeIdb.records.set(OWN.backup, backup);

    await storage.commitMigration(before, firstAfter, false);
    await storage.commitMigration(laterBefore, laterAfter, false);

    expect(fakeIdb.records.get('pre-migration')).toEqual(before);
    expect(await storage.loadState()).toEqual(laterAfter);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(backup);
  });

  it('replaces pre-migration only for a format upgrade and leaves backup alone', async () => {
    const oldPreMigration = appState(freshProgress(config, NOW - 2));
    const backup = appState(freshProgress(config, NOW - 1), 'manual-backup');
    const before = JSON.parse(
      readFileSync(new URL('./fixtures/local-state-v1.json', import.meta.url), 'utf8'),
    ) as AppState;
    const after = validateLocalState(before).state;
    fakeIdb.records.set('pre-migration', oldPreMigration);
    fakeIdb.records.set(OWN.backup, backup);

    await storage.commitMigration(before, after, true);

    expect(fakeIdb.records.get('pre-migration')).toEqual(before);
    expect(await storage.loadState()).toEqual(after);
    expect(after.progress.formatVersion).toBe(4);
    expect(after.session).toBeUndefined();
    expect(fakeIdb.records.get(OWN.backup)).toEqual(backup);
  });

  it('serializes save, replace, and later save calls in order', async () => {
    const first = appState(freshProgress(config, NOW));
    await storage.saveState(() => first);

    const importedProgress = freshProgress(config, NOW + 1);
    const imported = await storage.replaceState(snapshot(importedProgress), 'import-a');
    expect(imported.progress.updatedAt).toBe(NOW + 1);
    expect(await storage.loadState()).toEqual(imported);

    const practicedProgress = freshProgress(config, NOW + 2);
    const practiced = appState(practicedProgress, 'import-a');
    await storage.saveState(() => practiced);
    expect(await storage.loadState()).toEqual(practiced);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(first);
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
    await storage.saveState(() => state);
    const loaded = validateLocalState((await storage.loadState())!);
    expect(loaded.migrated).toBe(false);
    expect(loaded.state).toEqual(state);

    const same = snapshot(freshProgress(config, NOW));
    const replaced = await storage.replaceState(same, 'import-parked');
    expect(replaced.session).toBeUndefined();
    expect(replaced.parked).toBeUndefined();

    // The same import again, with only a parked session left.
    const { exportedAt: _, ...progress } = same;
    await storage.saveState(() => ({
      version: 1, progress, lastImportedId: 'import-parked', parked: { derivatives: session('derivatives') },
    }));
    expect((await storage.replaceState(same, 'import-parked')).parked).toBeUndefined();
  });

  // What each older version writes and clears; 1.6.0 writes its state under two names.
  const OLDER_VERSIONS = [
    { version: '1.5.0', file: 'local-state-v3.json', state: ['current'], backup: 'backup', account: 'account', clears: ['current', 'backup', 'pre-migration', 'account'] },
    {
      version: '1.6.0', file: 'local-state-v4-48.json', state: ['current', 'latest'], backup: 'latest-backup', account: 'latest-account',
      clears: ['current', 'backup', 'pre-migration', 'account', 'latest', 'latest-backup', 'latest-account', 'older-page'],
    },
  ];
  describe.each(OLDER_VERSIONS)('a tab of version $version that is still open', (there) => {
    const oldState = () =>
      JSON.parse(readFileSync(new URL(`./fixtures/${there.file}`, import.meta.url), 'utf8')) as AppState;
    const formatChanges = there.version === '1.5.0';
    const savesThere = (state: AppState) => {
      for (const key of there.state) fakeIdb.records.set(key, state);
    };
    async function upgradeAndPractise() {
      const old = oldState();
      savesThere(old);
      const { state } = validateLocalState((await storage.loadState())!);
      await storage.commitMigration(old, state, formatChanges);
      state.progress.unlocked.integrals = 3;
      state.progress.updatedAt += 60_000;
      await storage.saveState(() => state);
      return state;
    }

    it('cannot replace the newer progress when it saves its old state', async () => {
      const state = await upgradeAndPractise();
      savesThere(oldState());
      expect(await storage.loadState()).toEqual(state);
      expect(fakeIdb.records.get('current')).toEqual(state);
      expect(fakeIdb.records.get(OWN.backup)).toBeUndefined();
    });

    it('leaves its later practice as the backup', async () => {
      const state = await upgradeAndPractise();
      const later = oldState();
      later.progress.updatedAt = state.progress.updatedAt + 1;
      savesThere(later);
      expect(await storage.loadState()).toEqual(state);
      expect(fakeIdb.records.get(OWN.backup)).toEqual(later);
    });

    // The old page clears the records that it knows.
    const signOutOnOldPage = () => {
      for (const key of there.clears) fakeIdb.records.delete(key);
    };
    const practisedOnOldPage = (ms: number, extra: Partial<AppState> = {}) => {
      const later = { ...oldState(), ...extra };
      later.progress.sequence += 20;
      later.progress.updatedAt += ms;
      return later;
    };
    const account = (updatedAt: number, code = 'TESTK7QM4ZX9B2') => ({
      code, name: 'Ada Test', className: 'Test', classPrefix: 'TEST', mark: { revision: 6, updatedAt },
    });
    const own = (key: string) => fakeIdb.records.get(key);

    it('clears the device when it signs out', async () => {
      await upgradeAndPractise();
      signOutOnOldPage();
      expect(await storage.loadState()).toBeUndefined();
      // What stays holds only new ids for the other tabs of this version.
      expect([...fakeIdb.records.keys()]).toEqual(['tabs-f4-s64']);
    });

    it('stays signed out here when the older page has saved again since', async () => {
      const state = await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      signOutOnOldPage();
      const next = practisedOnOldPage(5_000);
      savesThere(next);
      if (there.version === '1.6.0') {
        // 1.6.0 leaves a mark at its sign-out, and writes "pre-migration" with its next save.
        fakeIdb.records.set('signed-out', { at: NOW, olderPageToo: false });
        fakeIdb.records.set('pre-migration', next);
      }
      await expect(storage.saveState(() => state)).rejects.toThrow('signed out');
      await expect(storage.saveAccount(account(2), false)).rejects.toThrow('signed out');
      expect(await storage.loadState()).toEqual(next);
      expect(await storage.loadAccount()).toBeUndefined();
      expect(own(OWN.backup)).toBeUndefined();
      // From here on both pages go on as after an update.
      const { state: here } = validateLocalState(next);
      await storage.commitMigration(next, here, formatChanges);
      await storage.saveState(() => here);
      expect(await storage.loadState()).toEqual(here);
    });

    it('does not bring the signed-out student back when it saves the state of the next one', async () => {
      const state = await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      signOutOnOldPage();
      // The open page of this version still holds the first student.
      await expect(storage.saveState(() => state)).rejects.toThrow('You signed out in another tab. Reload this page.');
      await expect(storage.saveAccount(account(1), true)).rejects.toThrow('signed out');
      await expect(storage.resetState(state)).rejects.toThrow('signed out');
      const other = practisedOnOldPage(5_000);
      const theirs = account(other.progress.updatedAt, 'TESTB7QM4ZX9B2');
      savesThere(other);
      fakeIdb.records.set(there.account, theirs);
      expect(await storage.loadState()).toEqual(other);
      expect(await storage.loadAccount()).toEqual(theirs);
      expect(own(OWN.state)).toBeUndefined();
    });

    it('goes on with its practice when this version was not used after the update', async () => {
      const old = oldState();
      savesThere(old);
      fakeIdb.records.set(there.account, account(old.progress.updatedAt));
      await storage.loadState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, formatChanges);
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      fakeIdb.records.set(there.account, account(later.progress.updatedAt));
      // The open page of this version is hidden: it must not write its older state.
      await storage.saveState(() => state);
      expect(fakeIdb.records.get('current')).toEqual(later);
      expect(await storage.loadState()).toEqual(later);
      expect(await storage.loadAccount()).toEqual(account(later.progress.updatedAt));
    });

    it('goes on with an older copy that the student imported there, and keeps the other one', async () => {
      const old = oldState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, formatChanges);
      const imported = practisedOnOldPage(-9_000, { lastImportedId: 'imported-there' });
      savesThere(imported);
      expect(await storage.loadState()).toEqual(imported);
      expect(own(OWN.backup)).toEqual(state);
    });

    it('goes on with its practice when this version only saved an empty state first', async () => {
      const empty = appState(freshProgress(config, NOW));
      await storage.saveState(() => empty);
      const later = practisedOnOldPage(0);
      savesThere(later);
      await storage.saveState(() => empty);
      expect(await storage.loadState()).toEqual(later);
    });

    it('keeps the account and the sync mark of this version when both were used', async () => {
      const state = await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      fakeIdb.records.set(there.account, account(later.progress.updatedAt));
      expect(await storage.loadState()).toEqual(state);
      expect(own(OWN.backup)).toEqual(later);
      expect(await storage.loadAccount()).toEqual(account(1));
    });

    it('takes a sign-in on the old page over without its mark when both were used', async () => {
      await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      fakeIdb.records.set(there.account, account(later.progress.updatedAt));
      await storage.loadState();
      const { mark: _, ...unmarked } = account(0);
      expect(await storage.loadAccount()).toEqual(unmarked);
    });

    it('leaves its practice as the backup once, and never an empty state', async () => {
      const state = await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      await storage.saveState(() => state);
      expect(fakeIdb.records.get('current')).toEqual(state);
      expect(own(OWN.backup)).toEqual(later);

      // The student starts over here; the same old state is saved again.
      const fresh = appState(freshProgress(config, NOW));
      savesThere(later);
      await storage.resetState(fresh);
      expect(own(OWN.backup)).toEqual(state);
      savesThere(later);
      await storage.saveState(() => appState({ ...fresh.progress, sequence: 1, updatedAt: NOW + 1 }));
      expect(own(OWN.backup)).toEqual(state);

      const empty = practisedOnOldPage(3_000);
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      savesThere(empty);
      await storage.loadState();
      expect(own(OWN.backup)).toEqual(state);
    });

    it('gives its practice to the backup when the unused page starts over', async () => {
      const old = oldState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, formatChanges);
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      await storage.saveState(() => state);
      await storage.resetState(appState(freshProgress(config, NOW)));
      expect(own(OWN.backup)).toEqual(later);
      expect((await storage.restoreBackup()).progress.sequence).toBe(later.progress.sequence);
    });

    it('gives its practice to the backup when an empty page imports a copy as its first change', async () => {
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      await storage.saveState(() => appState(freshProgress(config, NOW)));
      await storage.replaceState(snapshot({ ...freshProgress(config, NOW), sequence: 3 }), 'first-import');
      expect(own(OWN.backup)).toEqual(later);
    });

    it('keeps the backup that an import on the old page made', async () => {
      const old = oldState();
      await storage.commitMigration(old, validateLocalState(old).state, formatChanges);
      const replaced = practisedOnOldPage(2_000);
      fakeIdb.records.set(there.backup, replaced);
      savesThere(practisedOnOldPage(-9_000, { lastImportedId: 'imported-there' }));
      await storage.loadState();
      expect(own(OWN.backup)).toEqual(replaced);
    });

    it('goes on with an older state that was restored there, but not with one that another old tab still had', async () => {
      const old = oldState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, formatChanges);
      const stale = practisedOnOldPage(-9_000);
      savesThere(stale);
      expect(await storage.loadState()).toEqual(state);
      expect(own(OWN.backup)).toEqual(stale);

      fakeIdb.records.clear();
      await storage.commitMigration(old, state, formatChanges);
      fakeIdb.records.set(there.backup, old);
      savesThere(stale);
      expect(await storage.loadState()).toEqual(stale);
    });

    it('goes on again after both pages came to the same state, as after a download', async () => {
      const old = oldState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, formatChanges);
      const online = practisedOnOldPage(2_000);
      savesThere(online);
      await storage.replaceState(snapshot(validateLocalState(online).state.progress), 'online-7', false);
      const later = practisedOnOldPage(4_000);
      savesThere(later);
      expect(await storage.loadState()).toEqual(later);
    });

    it('does not undo a new start with a state that was dealt with', async () => {
      await storage.saveState(() => appState(freshProgress(config, NOW)));
      const practised = practisedOnOldPage(0);
      const here = appState({ ...freshProgress(config, NOW + 1), sequence: 2 });
      savesThere(practised);
      await storage.saveState(() => here);
      const fresh = appState(freshProgress(config, NOW + 2));
      await storage.resetState(fresh);
      savesThere(practised);
      expect(await storage.loadState()).toEqual(fresh);
      expect(own(OWN.backup)).toEqual(here);
    });

    it('does not bring a student back who signed out here', async () => {
      await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      await storage.clearDevice();
      // The old page still holds the student, and saves on its own.
      const theirs = practisedOnOldPage(2_000);
      savesThere(theirs);
      fakeIdb.records.set(there.account, account(theirs.progress.updatedAt));
      expect(await storage.loadState()).toBeUndefined();
      expect(await storage.loadAccount()).toBeUndefined();

      const next = appState({ ...freshProgress(config, NOW), sequence: 1 });
      await storage.saveState(() => next);
      await storage.saveAccount(account(NOW, 'TESTB7QM4ZX9B2'), true);
      savesThere(practisedOnOldPage(3_000));
      fakeIdb.records.delete(there.account);
      expect(await storage.loadState()).toEqual(next);
      expect(own(OWN.backup)).toBeUndefined();
      expect((await storage.loadAccount())?.code).toBe('TESTB7QM4ZX9B2');
    });

    it('goes on without an account after a sign-out here, when it was never signed in', async () => {
      await storage.saveState(() => appState(freshProgress(config, NOW)));
      await storage.saveAccount(account(1), true);
      await storage.clearDevice();
      const signedOutAt = Date.now();
      await storage.saveState(() => appState(freshProgress(config, NOW)));
      // What it held until the sign-out stays away; what it does after that counts.
      const held = practisedOnOldPage(0);
      held.progress.updatedAt = signedOutAt - 60_000;
      savesThere(held);
      expect((await storage.loadState())!.progress.sequence).toBe(0);
      expect(own(OWN.backup)).toBeUndefined();
      const later = practisedOnOldPage(0);
      later.progress.updatedAt = signedOutAt + 60_000;
      savesThere(later);
      expect(await storage.loadState()).toEqual(later);
    });

    it('leaves the state of the unused page as the backup when the older page is empty', async () => {
      const old = oldState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state, formatChanges);
      const empty = practisedOnOldPage(2_000);
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      fakeIdb.records.set(there.backup, old);
      savesThere(empty);
      await storage.saveState(() => state);
      await storage.replaceState(snapshot({ ...freshProgress(config, NOW), sequence: 3 }), 'imported-here');
      expect(own(OWN.backup)).toEqual(state);
    });

    it('takes its practice out of the backup when another student signs in here', async () => {
      const state = await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      fakeIdb.records.set(there.account, account(later.progress.updatedAt));
      await storage.saveState(() => state);
      expect(own(OWN.backup)).toEqual(later);
      await storage.saveAccount(account(1, 'TESTB7QM4ZX9B2'), true);
      expect(own(OWN.backup)).toBeUndefined();
    });

    it("does not offer another student's practice as the backup", async () => {
      await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      const later = practisedOnOldPage(2_000);
      savesThere(later);
      fakeIdb.records.set(there.account, account(later.progress.updatedAt, 'TESTB7QM4ZX9B2'));
      await storage.loadState();
      expect(own(OWN.backup)).toBeUndefined();
      expect(fakeIdb.records.get(OWN.older)).toEqual(later);
    });

    it('takes the backup of the old page over at the first start', async () => {
      const backup = appState(freshProgress(config, NOW - 5));
      savesThere(oldState());
      fakeIdb.records.set(there.backup, backup);
      await storage.loadState();
      expect(own(OWN.backup)).toEqual(backup);
    });

    it('keeps its first practice on a new device when this page was open and empty', async () => {
      const first = practisedOnOldPage(0);
      savesThere(first);
      if (there.version === '1.6.0') fakeIdb.records.set('pre-migration', first);
      // This page has saved nothing yet; it is hidden.
      await storage.saveState(() => appState(freshProgress(config, NOW)));
      expect(fakeIdb.records.get('current')).toEqual(first);
      // Practice here makes the first practice there the backup.
      const here = appState({ ...freshProgress(config, NOW + 1), sequence: 1 });
      await storage.saveState(() => here);
      expect(own(OWN.backup)).toEqual(first);
      expect(await storage.loadState()).toEqual(here);
    });

    it('cannot replace the first progress of a new device', async () => {
      const state = appState({ ...freshProgress(config, NOW), sequence: 9 });
      await storage.saveState(() => state);
      const empty = oldState();
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      savesThere(empty);
      expect(await storage.loadState()).toEqual(state);
      savesThere(practisedOnOldPage(0));
      expect(await storage.loadState()).toEqual(state);
    });
  });

  it('keeps the backup when an empty state is replaced, and still changes places on a restore', async () => {
    const practised = appState({ ...freshProgress(config, NOW), sequence: 4 });
    const empty = (at: number) => appState(freshProgress(config, at));
    await storage.saveState(() => practised);
    await storage.resetState(empty(NOW + 1));
    await storage.resetState(empty(NOW + 2));
    expect(fakeIdb.records.get(OWN.backup)).toEqual(practised);
    expect((await storage.restoreBackup()).progress.sequence).toBe(4);
    expect((await storage.restoreBackup()).progress).toEqual(empty(NOW + 2).progress);
  });

  // A later version writes "current" and records of its own.
  const laterPage = (state: AppState) =>
    appState({ ...freshProgress(config, NOW + 9), skillCount: state.progress.skillCount + 1 });

  it('keeps the backup of this page when it is the older one', async () => {
    const state = appState(freshProgress(config, NOW));
    await storage.saveState(() => state);
    fakeIdb.records.set('current', laterPage(state));
    const practised = appState({ ...freshProgress(config, NOW + 5), sequence: 5 });
    await storage.saveState(() => practised);
    await storage.resetState(appState(freshProgress(config, NOW + 6)));
    expect(fakeIdb.records.get(OWN.backup)).toEqual(practised);
  });

  it('has record names that hold the format and the number of skills', () => {
    // So a version with a new format or more skills has names of its own. It also has to know the names of
    // this version, as `V160` in src/storage.ts does for 1.6.0: then change the two numbers here.
    const { formatVersion, skillCount } = freshProgress(config, NOW);
    expect({ formatVersion, skillCount }).toEqual({ formatVersion: 4, skillCount: 64 });
    expect(new Set(Object.values(OWN)).size).toBe(5);
    for (const name of Object.values(OWN)) expect(name).toMatch(/-f4-s64$/);
  });

  it('does not start with its own older state after a later page', async () => {
    const state = appState(freshProgress(config, NOW));
    await storage.saveState(() => state);
    const later = laterPage(state);
    fakeIdb.records.set('current', later);
    const found = (await storage.loadState())!;
    expect(found).toEqual(later);
    expect(() => validateLocalState(found)).toThrow('Reload the page to update');
    expect(fakeIdb.records.get(OWN.state)).toEqual(state);
  });

  describe('two tabs of this version', () => {
    const progressAt = (sequence: number) => appState({ ...freshProgress(config, NOW + sequence), sequence });
    const account = (revision: number, code = 'TESTK7QM4ZX9B2') => ({
      code, name: 'Ada Test', className: 'Test', classPrefix: 'TEST', mark: { revision, updatedAt: NOW },
    });
    // A second copy of the module is a second tab: it remembers on its own what it has read.
    async function twoTabs(first: AppState) {
      vi.resetModules();
      const other = await import('../src/storage');
      await storage.saveState(() => first);
      expect(await other.loadState()).toEqual(first);
      return other;
    }
    // What the page does: it takes the newest state over and keeps its own only without news.
    const following = (own: AppState, seen: News[] = []) => (news?: News) => {
      if (news) seen.push(news);
      return news?.state && news.state !== 'none' ? news.state : own;
    };

    it('gives the newest state to a tab that still has an older one', async () => {
      const other = await twoTabs(progressAt(1));
      await storage.saveState(() => progressAt(6));
      const news: News[] = [];
      await other.saveState(following(progressAt(1), news));
      expect(news).toEqual([{ state: progressAt(6), replaced: false }]);
      expect(fakeIdb.records.get(OWN.state)).toEqual(progressAt(6));
      expect(fakeIdb.records.get('current')).toEqual(progressAt(6));
      // It has it now, so the next answer there goes on from it.
      await other.saveState(following(progressAt(7), news));
      expect(news).toHaveLength(1);
      expect(fakeIdb.records.get(OWN.state)).toEqual(progressAt(7));
    });

    it('writes nothing and tells nothing when a tab has nothing new', async () => {
      const other = await twoTabs(progressAt(1));
      const before = structuredClone(fakeIdb.records.get('tabs-f4-s64'));
      await other.saveState(following(progressAt(1)));
      await storage.saveState(() => progressAt(1));
      expect(fakeIdb.records.get('tabs-f4-s64')).toEqual(before);
    });

    it('says when the progress was replaced, not continued', async () => {
      const other = await twoTabs(progressAt(3));
      const news: News[] = [];
      await storage.resetState(progressAt(0));
      await other.saveState(following(progressAt(3), news));
      expect(news.pop()).toMatchObject({ replaced: true, state: progressAt(0) });
      await storage.saveState(following(progressAt(0)));
      await storage.replaceState(snapshot(progressAt(9).progress), 'imported');
      await other.saveState(following(progressAt(0), news));
      expect(news.pop()?.replaced).toBe(true);
      await storage.restoreBackup();
      await other.saveState(following(progressAt(9), news));
      expect(news.pop()?.replaced).toBe(true);
      await storage.saveState(() => progressAt(4));
      await other.saveState(following(progressAt(0), news));
      expect(news.pop()?.replaced).toBe(false);
    });

    it('refuses to replace progress that it has not seen', async () => {
      const other = await twoTabs(progressAt(1));
      await storage.saveState(() => progressAt(5));
      const online = snapshot(progressAt(2).progress);
      await expect(other.replaceState(online, 'online:7', false)).rejects.toThrow('changed in another tab');
      await expect(other.resetState(progressAt(0))).rejects.toThrow('changed in another tab');
      await expect(other.restoreBackup()).rejects.toThrow('changed in another tab');
      expect(fakeIdb.records.get(OWN.state)).toEqual(progressAt(5));
      await other.saveState(following(progressAt(1)));
      await other.replaceState(online, 'online:7', false);
      expect((fakeIdb.records.get(OWN.state) as AppState).lastImportedId).toBe('online:7');
    });

    it('does not bring a student back who signed out in the other tab', async () => {
      const other = await twoTabs(progressAt(5));
      await storage.saveAccount(account(4), true);
      const news: News[] = [];
      await other.saveState(following(progressAt(5), news));
      expect(news.pop()).toEqual({ replaced: false, account: account(4) });
      await storage.clearDevice();
      // The answer to its last online save comes only now.
      await other.saveAccount(account(5), false);
      expect(fakeIdb.records.get(OWN.account)).toBeUndefined();
      await other.saveState((found) => {
        news.push(found!);
        return progressAt(0);
      });
      expect(news.pop()).toEqual({ state: 'none', account: 'none', replaced: true });
      expect(fakeIdb.records.get(OWN.state)).toEqual(progressAt(0));
    });

    it('tells an open tab when this version starts again without the student of the older page', async () => {
      const other = await twoTabs(progressAt(5));
      for (const key of ['current', 'latest', 'pre-migration']) fakeIdb.records.delete(key);
      await expect(other.saveState(following(progressAt(5)))).rejects.toThrow('signed out');
      expect(await storage.loadState()).toBeUndefined();
      const news: News[] = [];
      await other.saveState(following(progressAt(0), news));
      expect(news.pop()).toMatchObject({ state: 'none', replaced: true });
    });

    it('keeps the newer sync mark, and a sign-in always counts', async () => {
      const other = await twoTabs(progressAt(5));
      await storage.saveAccount(account(4), true);
      await other.saveState(following(progressAt(5)));
      await storage.saveAccount(account(6), false);
      await other.saveAccount(account(5), false);
      expect(fakeIdb.records.get(OWN.account)).toEqual(account(6));
      await other.saveAccount(account(7), false);
      expect(fakeIdb.records.get(OWN.account)).toEqual(account(7));
      await other.saveAccount(account(1, 'TESTB7QM4ZX9B2'), true);
      await storage.saveAccount(account(8), false);
      expect(fakeIdb.records.get(OWN.account)).toEqual(account(1, 'TESTB7QM4ZX9B2'));
    });

    it('gives the news again after a save that failed', async () => {
      const other = await twoTabs(progressAt(1));
      await storage.saveState(() => progressAt(2));
      fakeIdb.options.failPuts.add(OWN.state);
      const news: News[] = [];
      await expect(other.saveState((found) => {
        news.push(found!);
        return progressAt(3);
      })).rejects.toThrow('injected');
      fakeIdb.options.failPuts.clear();
      await other.saveState(following(progressAt(1), news));
      expect(news.map(({ state }) => state)).toEqual([progressAt(2), progressAt(2)]);
    });
  });

  it('can replace the current state without touching the backup', async () => {
    const first = appState(freshProgress(config, NOW));
    await storage.saveState(() => first);
    await storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'chosen');
    expect(fakeIdb.records.get(OWN.backup)).toEqual(first);
    await storage.replaceState(snapshot(freshProgress(config, NOW + 2)), 'silent', false);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(first);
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
    expect(fakeIdb.records.get(OWN.backup)).toEqual(appState(firstProgress, 'same-fnv-id'));
  });

  it('treats an identical explicit snapshot as idempotent after a prior import', async () => {
    const progress = freshProgress(config, NOW);
    const portable = snapshot(progress);
    const first = await storage.replaceState(portable, 'snapshot-id');
    const backupAfterFirst = structuredClone(fakeIdb.records.get(OWN.backup));
    const second = await storage.replaceState(portable, 'snapshot-id');
    expect(second).toEqual(first);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(backupAfterFirst);
  });

  it('does not treat the same snapshot id as idempotent after local practice changed progress', async () => {
    const importedProgress = freshProgress(config, NOW);
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    const practicedProgress = freshProgress(config, NOW + 1);
    practicedProgress.sequence = 9;
    await storage.saveState(() => appState(practicedProgress, 'snapshot-id'));

    const restoredImport = await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    expect(restoredImport.progress).toEqual(importedProgress);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(appState(practicedProgress, 'snapshot-id'));
  });

  it('restores the exact local practice state saved before an explicit re-import', async () => {
    const importedProgress = freshProgress(config, NOW);
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    const practicedProgress = freshProgress(config, NOW + 1);
    practicedProgress.sequence = 12;
    await storage.saveState(() => appState(practicedProgress, 'snapshot-id'));
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');

    const restored = await storage.restoreBackup();
    expect(restored.progress).toEqual(practicedProgress);
    expect(await storage.loadState()).toEqual(restored);
  });

  it('preserves current and backup when restore rejects an invalid backup', async () => {
    const currentProgress = freshProgress(config, NOW);
    const current = appState(currentProgress, 'current-id');
    await storage.saveState(() => current);
    const invalidBackup = { version: 1, progress: { formatVersion: 999 } } as unknown as AppState;
    fakeIdb.records.set(OWN.backup, invalidBackup);

    await expect(storage.restoreBackup()).rejects.toThrow(/version|supported/i);
    expect(await storage.loadState()).toEqual(current);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(invalidBackup);
  });

  it('does not change current state when replacing fails while writing the backup', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(() => current);
    fakeIdb.options.failPuts.add(OWN.backup);

    await expect(
      storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'new-id'),
    ).rejects.toThrow(/injected put failure/);
    expect(await storage.loadState()).toEqual(current);
  });

  it('does not change current state when replacing fails while writing the new current value', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(() => current);
    fakeIdb.options.failPuts.add('current');

    await expect(
      storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'new-id'),
    ).rejects.toThrow(/injected put failure/);
    expect(await storage.loadState()).toEqual(current);
  });

  it('does not restore when no backup exists and leaves current untouched', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(() => current);
    await expect(storage.restoreBackup()).rejects.toThrow(/no saved backup/i);
    expect(await storage.loadState()).toEqual(current);
  });

  it('swaps current and backup atomically on restore', async () => {
    const first = appState(freshProgress(config, NOW), 'first-id');
    const secondProgress = freshProgress(config, NOW + 1);
    secondProgress.sequence = 4;
    const second = appState(secondProgress, 'second-id');
    await storage.saveState(() => first);
    await storage.resetState(second);

    expect(await storage.restoreBackup()).toEqual(first);
    expect(await storage.loadState()).toEqual(first);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(second);
  });

  it('restores the validated, migrated backup and saves the old current in backup', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    const backup = JSON.parse(
      readFileSync(
        new URL('./fixtures/local-state-v1.json', import.meta.url),
        'utf8',
      ),
    ) as AppState;
    await storage.saveState(() => current);
    fakeIdb.records.set(OWN.backup, backup);
    const expected = storage.validateLocalState(backup).state;

    const restored = await storage.restoreBackup();

    expect(restored).toEqual(expected);
    expect(await storage.loadState()).toEqual(expected);
    expect(fakeIdb.records.get(OWN.backup)).toEqual(current);
  });

  it('serializes a failed write before a following valid write', async () => {
    const first = appState(freshProgress(config, NOW), 'first-id');
    await storage.saveState(() => first);
    fakeIdb.options.failPuts.add('current');
    await expect(storage.saveState(() => appState(freshProgress(config, NOW + 1), 'failed-id'))).rejects.toThrow();
    fakeIdb.options.failPuts.clear();
    const valid = appState(freshProgress(config, NOW + 2), 'valid-id');
    await storage.saveState(() => valid);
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
    await storage.saveState(() => appState(freshProgress(config, NOW)));
    fakeIdb.records.set(OWN.backup, appState(freshProgress(config, NOW - 1)));
    fakeIdb.records.set('pre-migration', appState(freshProgress(config, NOW - 2)));
    await storage.saveAccount(account, true);

    await storage.clearDevice();

    // The mark says that an older page can still hold the student (S22).
    expect([...fakeIdb.records.keys()].sort()).toEqual([OWN.signedOut, 'tabs-f4-s64'].sort());
    // The second record tells the other tabs of this version; it holds only new ids.
    expect(Object.keys(fakeIdb.records.get('tabs-f4-s64') as object).sort()).toEqual(['account', 'line', 'save']);
    expect(await storage.loadState()).toBeUndefined();
    expect(await storage.loadAccount()).toBeUndefined();
  });

  it('keeps the losing online copy in backup without changing current', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(() => current);
    const online = snapshot(freshProgress(config, NOW + 1), NOW + 2);
    const { exportedAt, ...onlineProgress } = online;

    await storage.saveBackup(online);

    expect(fakeIdb.records.get(OWN.backup)).toEqual({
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
