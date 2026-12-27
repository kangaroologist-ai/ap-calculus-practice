import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { freshProgress } from '../src/progress';
import { validateLocalState } from '../src/storage';
import { makePortableProgress } from '../src/transfer';
import type { AppState, Progress } from '../src/progress';
import type { Config } from '../src/types';
import type { AccountRecord } from '../src/account';

// One database for every tab: resetting the modules must not make a new one.
import type { StoreKey } from './helpers/fake-idb';
const { fakeIdb } = await vi.hoisted(() => import('./helpers/fake-idb'));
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

// What stops the pages of 1.6.0 and 1.6.1, and tells this version that no older page signed out.
const marks = { latest: { version: 1, progress: { formatVersion: 4, skillCount: 64 } }, 'pre-migration': undefined, backup: undefined };

// Invented students. `record` is what this version keeps about an account.
const ADA = 11, BEN = 12;
const record = (id: number, extra: Partial<AccountRecord> = {}): AccountRecord => ({
  id, name: id === ADA ? 'Ada Test' : 'Ben Test', username: id === ADA ? 'ada1' : 'ben1',
  classes: [{ prefix: 'TEST', name: 'Test class', own: true }], signedInAt: 1, ...extra,
});
/** The account of this tab leaves, as at a sign-out. */
const signOut = async (tab: typeof storage = storage) => tab.leaveAccount((await tab.loadAccount())!);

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
    fakeIdb.records.set('backup-f4-s64', backup);

    await storage.commitMigration(before, firstAfter);
    await storage.commitMigration(laterBefore, laterAfter);

    expect(fakeIdb.records.get('before-update-f4-s64')).toEqual(before);
    expect(await storage.loadState()).toEqual(laterAfter);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(backup);
  });

  it('replaces pre-migration only for a format upgrade and leaves backup alone', async () => {
    const oldPreMigration = appState(freshProgress(config, NOW - 2));
    const backup = appState(freshProgress(config, NOW - 1), 'manual-backup');
    const before = JSON.parse(
      readFileSync(new URL('./fixtures/local-state-v1.json', import.meta.url), 'utf8'),
    ) as AppState;
    const after = validateLocalState(before).state;
    fakeIdb.records.set('pre-migration', oldPreMigration);
    fakeIdb.records.set('backup-f4-s64', backup);

    await storage.commitMigration(before, after);

    expect(fakeIdb.records.get('before-update-f4-s64')).toEqual(before);
    expect(await storage.loadState()).toEqual(after);
    expect(after.progress.formatVersion).toBe(4);
    expect(after.session).toBeUndefined();
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(backup);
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
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(first);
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
      await storage.commitMigration(old, state);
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
      expect(fakeIdb.records.get('backup-f4-s64')).toBeUndefined();
    });

    it('leaves its later practice as the backup', async () => {
      const state = await upgradeAndPractise();
      const later = format3();
      later.progress.updatedAt = state.progress.updatedAt + 1;
      fakeIdb.records.set('current', later);
      expect(await storage.loadState()).toEqual(state);
      expect(fakeIdb.records.get('backup-f4-s64')).toEqual(later);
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
    // The record of a page up to 1.6.0, with its login code.
    const olderAccount = (updatedAt: number, code = 'TESTK7QM4ZX9B2') => ({
      code, name: 'Ada Test', className: 'Test', classPrefix: 'TEST', mark: { revision: 6, updatedAt },
    });
    const account = (updatedAt: number, id = ADA) => record(id, { mark: { revision: 6, updatedAt } });
    const own = (key: 'backup-f4-s64' | 'account-f4-s64' | 'state-f4-s64') => fakeIdb.records.get(key);

    it('clears the device when it signs out', async () => {
      await upgradeAndPractise();
      signOutOnOldPage();
      expect(await storage.loadState()).toBeUndefined();
      expect(Object.fromEntries(fakeIdb.records)).toEqual({ 'state-f4-s64': {}, ...marks });
    });

    it('does not get its sign-out undone by an update that was under way', async () => {
      const old = format3();
      fakeIdb.records.set('current', old);
      fakeIdb.records.set('account', account(1));
      await storage.loadState();
      signOutOnOldPage();
      await expect(storage.commitMigration(old, validateLocalState(old).state)).rejects.toThrow('signed out');
      expect(await storage.loadState()).toBeUndefined();
      expect(await storage.loadAccount()).toBeUndefined();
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
      const theirs = olderAccount(other.progress.updatedAt, 'TESTB7QM4ZX9B2');
      fakeIdb.records.set('current', other);
      fakeIdb.records.set('account', theirs);
      expect(await storage.loadState()).toEqual(other);
      // Its login code is of no use here, so no account comes with the practice.
      expect(await storage.loadAccount()).toBeUndefined();
      expect(own('state-f4-s64')).toEqual({});
    });

    it('goes on with its practice when this version was not used after the update', async () => {
      const old = format3();
      fakeIdb.records.set('current', old);
      fakeIdb.records.set('account', olderAccount(old.progress.updatedAt));
      await storage.loadState();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', olderAccount(later.progress.updatedAt));
      // The open page of this version is hidden: it must not write its older state.
      await storage.saveState(state);
      expect(fakeIdb.records.get('current')).toEqual(later);
      expect(await storage.loadState()).toEqual(later);
      expect(await storage.loadAccount()).toBeUndefined();
    });

    it('goes on with an older copy that the student imported there, and keeps the other one', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state);
      const imported = practisedOnOldPage(-9_000, { lastImportedId: 'imported-there' });
      fakeIdb.records.set('current', imported);
      expect(await storage.loadState()).toEqual(imported);
      expect(own('backup-f4-s64')).toEqual(state);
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
      fakeIdb.records.set('account', olderAccount(later.progress.updatedAt));
      expect(await storage.loadState()).toEqual(state);
      // Nothing says that the student of the login code is the one signed in here.
      expect(own('backup-f4-s64')).toBeUndefined();
      expect(fakeIdb.records.get('older-page-f4-s64')).toEqual(later);
      expect(await storage.loadAccount()).toEqual(account(1));
    });

    it('never takes over the login code of the old page', async () => {
      await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', olderAccount(later.progress.updatedAt));
      await storage.loadState();
      expect(await storage.loadAccount()).toBeUndefined();
      expect(fakeIdb.records.get('account-f4-s64')).toBeUndefined();
    });

    it('leaves its practice as the backup once, and never an empty state', async () => {
      const state = await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      await storage.saveState(state);
      expect(fakeIdb.records.get('current')).toEqual(state);
      expect(own('backup-f4-s64')).toEqual(later);

      // The student starts over here; the same old state is saved again.
      const fresh = appState(freshProgress(config, NOW));
      fakeIdb.records.set('current', later);
      await storage.resetState(fresh);
      expect(own('backup-f4-s64')).toEqual(state);
      fakeIdb.records.set('current', later);
      await storage.saveState(appState({ ...fresh.progress, sequence: 1, updatedAt: NOW + 1 }));
      expect(own('backup-f4-s64')).toEqual(state);

      const empty = practisedOnOldPage(3_000);
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      fakeIdb.records.set('current', empty);
      await storage.loadState();
      expect(own('backup-f4-s64')).toEqual(state);
    });

    it('gives its practice to the backup when the unused page starts over', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      await storage.saveState(state);
      await storage.resetState(appState(freshProgress(config, NOW)));
      expect(own('backup-f4-s64')).toEqual(later);
      expect((await storage.restoreBackup()).progress.sequence).toBe(later.progress.sequence);
    });

    it('gives its practice to the backup when an empty page imports a copy as its first change', async () => {
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      await storage.saveState(appState(freshProgress(config, NOW)));
      await storage.replaceState(snapshot({ ...freshProgress(config, NOW), sequence: 3 }), 'first-import');
      expect(own('backup-f4-s64')).toEqual(later);
    });

    it('keeps the backup that an import on the old page made', async () => {
      const old = format3();
      await storage.commitMigration(old, validateLocalState(old).state);
      const replaced = practisedOnOldPage(2_000);
      fakeIdb.records.set('backup', replaced);
      fakeIdb.records.set('current', practisedOnOldPage(-9_000, { lastImportedId: 'imported-there' }));
      await storage.loadState();
      expect(own('backup-f4-s64')).toEqual(replaced);
    });

    it('goes on with an older state that was restored there, but not with one that another old tab still had', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state);
      const stale = practisedOnOldPage(-9_000);
      fakeIdb.records.set('current', stale);
      expect(await storage.loadState()).toEqual(state);
      expect(own('backup-f4-s64')).toEqual(stale);

      fakeIdb.records.clear();
      await storage.loadState();
      await storage.commitMigration(old, state);
      fakeIdb.records.set('backup', old);
      fakeIdb.records.set('current', stale);
      expect(await storage.loadState()).toEqual(stale);
    });

    it('goes on again after both pages came to the same state, as after a download', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state);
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
      expect(own('backup-f4-s64')).toEqual(here);
    });

    it('does not bring a student back who signed out here', async () => {
      await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      await signOut();
      // The old page still holds the student, and saves on its own.
      const theirs = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', theirs);
      fakeIdb.records.set('account', olderAccount(theirs.progress.updatedAt));
      expect(await storage.loadState()).toBeUndefined();
      expect(await storage.loadAccount()).toBeUndefined();

      const next = appState({ ...freshProgress(config, NOW), sequence: 1 });
      await storage.saveState(next);
      await storage.saveAccount(account(NOW, BEN), true);
      fakeIdb.records.set('current', practisedOnOldPage(3_000));
      fakeIdb.records.delete('account');
      expect(await storage.loadState()).toEqual(next);
      expect(own('backup-f4-s64')).toBeUndefined();
      expect((await storage.loadAccount())?.id).toBe(BEN);
    });

    it('goes on without an account after a sign-out here, when it was never signed in', async () => {
      await storage.saveState(appState(freshProgress(config, NOW)));
      await storage.saveAccount(account(1), true);
      await signOut();
      const signedOutAt = Date.now();
      await storage.saveState(appState(freshProgress(config, NOW)));
      // What it held until the sign-out stays away; what it does after that counts.
      const held = practisedOnOldPage(0);
      held.progress.updatedAt = signedOutAt - 60_000;
      fakeIdb.records.set('current', held);
      expect((await storage.loadState())!.progress.sequence).toBe(0);
      expect(own('backup-f4-s64')).toBeUndefined();
      const later = practisedOnOldPage(0);
      later.progress.updatedAt = signedOutAt + 60_000;
      fakeIdb.records.set('current', later);
      expect(await storage.loadState()).toEqual(later);
    });

    it('leaves the state of the unused page as the backup when the older page is empty', async () => {
      const old = format3();
      const { state } = validateLocalState(old);
      await storage.commitMigration(old, state);
      const empty = practisedOnOldPage(2_000);
      empty.progress.sequence = 0;
      empty.progress.skills = {};
      fakeIdb.records.set('backup', old);
      fakeIdb.records.set('current', empty);
      await storage.saveState(state);
      await storage.replaceState(snapshot({ ...freshProgress(config, NOW), sequence: 3 }), 'imported-here');
      expect(own('backup-f4-s64')).toEqual(state);
    });

    it('takes its practice out of the backup when another student signs in here', async () => {
      const state = await upgradeAndPractise();
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', olderAccount(later.progress.updatedAt));
      await storage.saveState(state);
      expect(own('backup-f4-s64')).toEqual(later);
      await storage.saveAccount(account(1, BEN), true);
      expect(own('backup-f4-s64')).toBeUndefined();
    });

    it("does not offer another student's practice as the backup", async () => {
      await upgradeAndPractise();
      await storage.saveAccount(account(1), true);
      const later = practisedOnOldPage(2_000);
      fakeIdb.records.set('current', later);
      fakeIdb.records.set('account', olderAccount(later.progress.updatedAt, 'TESTB7QM4ZX9B2'));
      await storage.loadState();
      expect(own('backup-f4-s64')).toBeUndefined();
      expect(fakeIdb.records.get('older-page-f4-s64')).toEqual(later);
    });

    it('takes the backup of the old page over at the first start', async () => {
      const backup = appState(freshProgress(config, NOW - 5));
      fakeIdb.records.set('current', format3());
      fakeIdb.records.set('backup', backup);
      await storage.loadState();
      expect(own('backup-f4-s64')).toEqual(backup);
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
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(practised);
    expect((await storage.restoreBackup()).progress.sequence).toBe(4);
    expect((await storage.restoreBackup()).progress).toEqual(empty(NOW + 2).progress);
  });

  it('saves nothing and changes nothing after a later version', async () => {
    const state = appState(freshProgress(config, NOW));
    await storage.saveState(state);
    // A version with more skills has the device: it wrote its mark and its own state.
    const later = appState({ ...freshProgress(config, NOW + 9), skillCount: state.progress.skillCount + 1 });
    fakeIdb.records.set('latest', { version: 1, progress: { formatVersion: 4, skillCount: later.progress.skillCount } });
    fakeIdb.records.set('current', later);
    const left = structuredClone([...fakeIdb.records]);
    await expect(storage.saveState(state)).rejects.toThrow('Reload this page');
    await expect(storage.resetState(state)).rejects.toThrow('Reload this page');
    await expect(storage.loadState()).rejects.toThrow('A newer version of this page');
    expect([...fakeIdb.records]).toEqual(left);
  });

  it('can replace the current state without touching the backup', async () => {
    const first = appState(freshProgress(config, NOW));
    await storage.saveState(first);
    await storage.replaceState(snapshot(freshProgress(config, NOW + 1)), 'chosen');
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(first);
    await storage.replaceState(snapshot(freshProgress(config, NOW + 2)), 'silent', false);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(first);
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
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(appState(firstProgress, 'same-fnv-id'));
  });

  it('treats an identical explicit snapshot as idempotent after a prior import', async () => {
    const progress = freshProgress(config, NOW);
    const portable = snapshot(progress);
    const first = await storage.replaceState(portable, 'snapshot-id');
    const backupAfterFirst = structuredClone(fakeIdb.records.get('backup-f4-s64'));
    const second = await storage.replaceState(portable, 'snapshot-id');
    expect(second).toEqual(first);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(backupAfterFirst);
  });

  it('does not treat the same snapshot id as idempotent after local practice changed progress', async () => {
    const importedProgress = freshProgress(config, NOW);
    await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    const practicedProgress = freshProgress(config, NOW + 1);
    practicedProgress.sequence = 9;
    await storage.saveState(appState(practicedProgress, 'snapshot-id'));

    const restoredImport = await storage.replaceState(snapshot(importedProgress), 'snapshot-id');
    expect(restoredImport.progress).toEqual(importedProgress);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(appState(practicedProgress, 'snapshot-id'));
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
    fakeIdb.records.set('backup-f4-s64', invalidBackup);

    await expect(storage.restoreBackup()).rejects.toThrow(/version|supported/i);
    expect(await storage.loadState()).toEqual(current);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(invalidBackup);
  });

  it('does not change current state when replacing fails while writing the backup', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(current);
    fakeIdb.options.failPuts.add('backup-f4-s64');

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
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(second);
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
    fakeIdb.records.set('backup-f4-s64', backup);
    const expected = storage.validateLocalState(backup).state;

    const restored = await storage.restoreBackup();

    expect(restored).toEqual(expected);
    expect(await storage.loadState()).toEqual(expected);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(current);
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
  // Saved online: the mark is of the practice at NOW.
  const account = record(ADA, { mark: { revision: 4, updatedAt: NOW } });
  const practice = (sequence: number) => appState({ ...freshProgress(config, NOW), sequence });

  it('saves and loads the account record', async () => {
    await storage.saveAccount(account, true);
    expect(await storage.loadAccount()).toEqual(account);
  });

  it('clears current, backup, pre-migration, and account on sign out', async () => {
    await storage.saveState(appState(freshProgress(config, NOW)));
    fakeIdb.records.set('backup-f4-s64', appState(freshProgress(config, NOW - 1)));
    fakeIdb.records.set('pre-migration', appState(freshProgress(config, NOW - 2)));
    await storage.saveAccount(account, true);

    expect(await signOut()).toEqual({ state: undefined, aside: false });

    // The time says that an older page can still hold the student (S22 of 1.6.0).
    expect([...fakeIdb.records.keys()].sort()).toEqual(['backup', 'latest', 'pre-migration', 'signed-out-f4-s64', 'state-f4-s64']);
    expect(Object.fromEntries(fakeIdb.records)).toMatchObject(marks);
    expect(fakeIdb.records.get('state-f4-s64')).toEqual({});
    expect(await storage.loadState()).toBeUndefined();
    expect(await storage.loadAccount()).toBeUndefined();
  });

  it('keeps the losing online copy in backup without changing current', async () => {
    const current = appState(freshProgress(config, NOW), 'current-id');
    await storage.saveState(current);
    const online = snapshot(freshProgress(config, NOW + 1), NOW + 2);
    const { exportedAt, ...onlineProgress } = online;

    await storage.saveBackup(online);

    expect(fakeIdb.records.get('backup-f4-s64')).toEqual({
      version: 1,
      progress: onlineProgress,
    });
    expect(await storage.loadState()).toEqual(current);
    expect(await storage.restoreBackup()).toEqual({
      version: 1,
      progress: onlineProgress,
    });
  });

  it('sets practice that is not online aside, without a name, one copy for each account', async () => {
    await storage.saveState(practice(3));
    await storage.saveAccount(record(ADA), true);
    expect(await signOut()).toEqual({ state: undefined, aside: true });
    expect([...fakeIdb.records.keys()].sort()).toEqual(['aside:11', 'backup', 'latest', 'pre-migration', 'signed-out-f4-s64', 'state-f4-s64']);
    const copy = await storage.readAside(ADA);
    expect(Object.keys(copy!).sort()).toEqual(['at', 'progress']);
    expect(copy!.progress.sequence).toBe(3);

    // The sign-out of somebody else does not touch it.
    await storage.saveState(practice(1));
    await storage.saveAccount(record(BEN, { mark: { revision: 1, updatedAt: NOW } }), true);
    await signOut();
    expect((await storage.readAside(ADA))!.progress.sequence).toBe(3);
    expect(await storage.readAside(BEN)).toBeUndefined();

    // A newer copy of the same account takes its place, with its mark.
    await storage.saveState(practice(5));
    await storage.saveAccount(record(ADA, { mark: { revision: 2, updatedAt: NOW - 1 } }), true);
    await signOut();
    expect(await storage.readAside(ADA)).toMatchObject({ progress: { sequence: 5 }, mark: { revision: 2 } });
    await storage.dropAside(ADA);
    expect(await storage.readAside(ADA)).toBeUndefined();
  });

  it('removes a copy that was set aside after 180 days, when the time of the server agrees', async () => {
    const day = 24 * 60 * 60 * 1000;
    const progress = practice(2).progress;
    const keys = ['aside:11', 'aside:12', 'kept:13'] as const;
    const fill = () => {
      fakeIdb.records.set('aside:11', { progress, at: Date.now() - 179 * day });
      fakeIdb.records.set('aside:12', { progress, at: Date.now() - 181 * day });
      fakeIdb.records.set('kept:13', { progress, at: Date.now() - 181 * day });
    };
    const there = () => keys.filter((key) => fakeIdb.records.has(key));
    fill();
    // The clock of this device alone decides nothing: it can be far ahead.
    await storage.loadState();
    expect(await storage.readAside(12)).toBeDefined();
    await storage.sweepCopies(undefined);
    expect(there()).toEqual(keys);
    await storage.sweepCopies(Date.now() - 100 * day);
    expect(there()).toEqual(keys);
    expect(await storage.readAside(12, Date.now() - 100 * day)).toBeDefined();
    await storage.sweepCopies(Date.now());
    expect(there()).toEqual(['aside:11']);
    fill();
    expect(await storage.readAside(12, Date.now())).toBeUndefined();
    expect(fakeIdb.records.has('aside:12')).toBe(false);
  });

  it('starts the 180 days at the first time of the server for a copy that was made without it', async () => {
    const day = 24 * 60 * 60 * 1000;
    await storage.saveState(practice(3));
    await storage.saveAccount(record(ADA), true);
    await signOut();
    const copy = () => fakeIdb.records.get('aside:11') as { at?: number } | undefined;
    expect(copy()!.at).toBeUndefined();
    await storage.sweepCopies(undefined);
    expect(copy()!.at).toBeUndefined();
    const heard = Date.now() - 200 * day;
    await storage.sweepCopies(heard);
    expect(copy()!.at).toBe(heard);
    await storage.sweepCopies(Date.now());
    expect(copy()).toBeUndefined();
  });

  it('keeps the practice while the question is open, because it belongs to nobody', async () => {
    await storage.saveState(practice(3));
    await storage.saveAccount(record(ADA, { question: true }), true);
    expect(await signOut()).toEqual({ state: practice(3), aside: false });
    expect(await storage.loadState()).toEqual(practice(3));
    expect(await storage.loadAccount()).toBeUndefined();
    expect(fakeIdb.records.has('aside:11')).toBe(false);
  });

  it('ends the question only by an answer, not by a late save of the account', async () => {
    await storage.saveState(practice(3));
    const asked = record(ADA, { question: true });
    await storage.saveAccount(asked, true);
    await storage.saveAccount(record(ADA));
    expect(fakeIdb.records.get('account-f4-s64')).toMatchObject({ question: true });
    await storage.answerQuestion(asked);
    await storage.saveAccount(asked);
    expect(fakeIdb.records.get('account-f4-s64')).not.toHaveProperty('question');
    await expect(storage.answerQuestion(asked)).rejects.toThrow('another tab');
  });

  it('replaces the practice and ends the question in one step for "No"', async () => {
    await storage.saveState(practice(3));
    const asked = record(ADA, { question: true });
    await storage.saveAccount(asked, true);
    const online = snapshot({ ...freshProgress(config, NOW + 5), sequence: 7 });
    fakeIdb.options.failPuts.add('account-f4-s64');
    await expect(storage.answerQuestion(asked, { progress: online, id: 'answer:1' })).rejects.toThrow('injected');
    fakeIdb.options.failPuts.clear();
    // Nothing of it happened: the practice and the question are both as before.
    expect(fakeIdb.records.get('state-f4-s64')).toEqual(practice(3));
    expect(fakeIdb.records.get('account-f4-s64')).toEqual(asked);

    const mark = { revision: 9, updatedAt: online.updatedAt };
    const next = await storage.answerQuestion(asked, { progress: online, id: 'answer:2', mark });
    expect(next!.progress.sequence).toBe(7);
    expect(fakeIdb.records.get('backup-f4-s64')).toEqual(practice(3));
    expect(fakeIdb.records.get('account-f4-s64')).toEqual(record(ADA, { mark }));
  });

  it('removes the account record of 1.6.1, which holds a login code', async () => {
    fakeIdb.records.set('latest-account', { code: 'TESTK7QM4ZX9B2', name: 'Ada Test' });
    await storage.loadState();
    expect(fakeIdb.records.has('account-f4-s64')).toBe(false);
    expect(await storage.loadAccount()).toBeUndefined();
  });
});

describe('two tabs of this version', () => {
  type Storage = typeof storage;
  const at = (sequence: number, extra: Partial<AppState> = {}): AppState => ({
    ...appState({ ...freshProgress(config, NOW + sequence), sequence }),
    ...extra,
  });
  const marked = (id: number, revision: number) => record(id, { mark: { revision, updatedAt: NOW + revision } });
  const stored = () => fakeIdb.records.get('state-f4-s64') as AppState;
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
    await expect(b.leaveAccount(marked(ADA, 1))).rejects.toThrow(message);
    expect(stored().progress.sequence).toBe(5);
  });

  it('gives the state and the account after a sign-in and a sign-out in the other tab', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    const b = await openTab();
    await a.saveAccount(marked(ADA, 1), true);
    // No other account can take its place without a look, and no answer goes to it.
    await expect(b.saveAccount(marked(BEN, 1), true)).rejects.toThrow('another tab');
    expect(await b.accountOfNewest()).toBeUndefined();
    await b.updateState((newer) => {
      expect(newer).toEqual({ state: at(4), account: marked(ADA, 1) });
      return { taken: true };
    });
    expect((await b.accountOfNewest())?.id).toBe(ADA);

    await signOut(b);
    await a.saveState(at(5));
    await expect(a.saveAccount(marked(ADA, 2))).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('account-f4-s64')).toBeUndefined();
    expect(stored()).toEqual({});
    await a.updateState((newer) => {
      expect(newer).toEqual({ state: undefined, account: undefined });
      return {};
    });
  });

  it('keeps the mark of the latest online save', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(marked(ADA, 1), true);
    const b = await openTab();
    await a.saveAccount(marked(ADA, 3));
    await b.saveAccount(marked(ADA, 2));
    expect((await b.accountOfNewest())?.mark?.revision).toBe(3);
  });

  it('does not bring a student back, or an old mark, with a late save of the account', async () => {
    const signedIn = (signedInAt: number, revision?: number) =>
      record(ADA, { signedInAt, ...(revision === undefined ? {} : { mark: { revision, updatedAt: NOW } }) });
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(signedIn(1), true);
    const b = await openTab();
    await signOut(b);
    // The tab that took the sign-out over has a save on its way.
    await a.updateState(() => ({ taken: true }));
    await expect(a.saveAccount(signedIn(1, 5))).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('account-f4-s64')).toBeUndefined();
    // The same account again is a new sign-in: its first sync compares the two copies.
    await b.saveState(at(1));
    await b.saveAccount(signedIn(2), true);
    await expect(a.saveAccount(signedIn(1, 5))).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('account-f4-s64')).toEqual(signedIn(2));
    expect(await a.accountOfNewest()).toBeUndefined();
  });

  it('starts with a state and an account that belong together', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(marked(ADA, 1), true);
    // The student changes in the other tab between the two reads of the start.
    const b = await openTab();
    await signOut(a);
    await a.saveState(at(9));
    await a.saveAccount(marked(BEN, 1), true);
    expect((await b.loadAccount())?.id).toBe(ADA);
    await b.updateState((newer) => {
      expect(newer).toEqual({ state: at(9), account: marked(BEN, 1) });
      return { taken: true };
    });
    expect((await b.loadAccount())?.id).toBe(BEN);
  });

  it('tells the other tab that the question is answered', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await a.saveAccount(record(ADA, { question: true }), true);
    const b = await openTab();
    await a.answerQuestion(record(ADA, { question: true }));
    expect(await b.accountOfNewest()).toBeUndefined();
    await b.updateState((newer) => {
      expect(newer?.account).toEqual(record(ADA));
      return { taken: true };
    });
    expect(await b.accountOfNewest()).toEqual(record(ADA));
  });

  it('keeps no copy as the backup when the student has changed', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await expect(a.saveBackup(snapshot(at(2).progress), () => false)).rejects.toThrow('another tab');
    expect(fakeIdb.records.get('backup-f4-s64')).toBeUndefined();
  });

  it('goes on with the state of the tab that upgraded first', async () => {
    const old = JSON.parse(readFileSync(new URL('./fixtures/local-state-v3.json', import.meta.url), 'utf8')) as AppState;
    fakeIdb.records.set('current', old);
    const a = await openTab();
    const b = await openTab();
    const { state } = validateLocalState(old);
    expect(await a.commitMigration(old, state)).toEqual(state);
    const later = await answer(a, state);
    expect(await b.commitMigration(old, state)).toEqual(later);
    expect(stored()).toEqual(later);
  });

  it('does not bring a student back who signed out while this tab was upgrading', async () => {
    const old = JSON.parse(readFileSync(new URL('./fixtures/local-state-v3.json', import.meta.url), 'utf8')) as AppState;
    fakeIdb.records.set('current', old);
    fakeIdb.records.set('account', { code: 'TESTK7QM4ZX9B2' });
    const a = await openTab();
    await a.saveAccount(marked(ADA, 1), true);
    const b = await openTab();
    const { state } = validateLocalState(old);
    await a.commitMigration(old, state);
    await signOut(a);
    expect(await b.commitMigration(old, state)).toBeUndefined();
    expect(stored()).toEqual({});
  });

  it('asks the page inside the change whether its decision still holds', async () => {
    const a = await openTab();
    await a.saveState(at(4));
    await expect(a.replaceState(snapshot(at(2).progress), 'online:3', false, () => false)).rejects.toThrow('another tab');
    expect(stored()).toEqual(at(4));
    expect((await a.replaceState(snapshot(at(2).progress), 'online:3', false, () => true)).progress.sequence).toBe(2);
  });
});

describe.each(['1.6.0', '1.6.1', '1.10.0'])('the records of version %s', (version) => {
  const fixture = (name: string) =>
    JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as AppState;
  const format3 = () => fixture('local-state-v3');
  // A state of that version: 48 skills.
  const at = (ms: number, extra: Partial<AppState> = {}): AppState => {
    const state = { ...fixture('local-state-v4-48'), ...extra };
    state.progress.updatedAt += ms;
    return state;
  };
  const atThisVersion = (ms: number) => validateLocalState(at(ms)).state;
  const A = record(ADA, { mark: { revision: 6, updatedAt: NOW } }), B = record(BEN, { mark: { revision: 6, updatedAt: NOW } });
  // The account record of that version. Up to 1.6.1 it holds a login code, which this version never reads.
  const signedIn = (account: AccountRecord): Partial<Record<StoreKey, unknown>> =>
    version === '1.10.0' ? { user: account } : { 'latest-account': { code: `TEST-${account.id}`, name: account.name } };
  const taken = (account: AccountRecord) => (version === '1.10.0' ? account : undefined);
  const get = (key: StoreKey) => fakeIdb.records.get(key);
  const set = (records: Partial<Record<StoreKey, unknown>>) => {
    for (const [key, value] of Object.entries(records)) fakeIdb.records.set(key as StoreKey, value);
  };
  // Where the version keeps the last state that it shared with a page of 1.5.0.
  const before = (state: AppState) =>
    version === '1.6.0' ? { 'pre-migration': state } : { 'pre-migration': false, 'before-update': state };
  const left = (state: AppState, shared: AppState) => ({ current: state, latest: state, ...before(shared) });
  // The check that the version makes before each save: refuseAfterSignOut() in its src/storage.ts.
  const refused = () =>
    version === '1.6.0'
      ? !!get('latest') && !get('pre-migration')
      : !!(get('latest') as AppState | undefined)?.progress && get('pre-migration') === undefined;
  // The records after a sign-out in that version.
  const signOut = (olderPageToo = false) => {
    for (const key of ['current', 'backup', 'pre-migration', 'account', 'latest', 'latest-backup', 'latest-account', 'user',
      'older-page', 'before-update'] as const) fakeIdb.records.delete(key);
    set({ 'signed-out': { at: NOW, olderPageToo } });
    if (version !== '1.6.0') set({ latest: {} });
  };
  // A sign-out in this version, of a student who came with the records or signs in first.
  const signOutHere = async (student: AccountRecord) => {
    if (!taken(student)) await storage.saveAccount(student, true);
    return storage.leaveAccount(student);
  };
  // Starts this version as the page does.
  async function start(): Promise<AppState | undefined> {
    const saved = await storage.loadState();
    if (!saved) return undefined;
    const { state, migrated } = validateLocalState(saved);
    return migrated ? storage.commitMigration(saved, state) : state;
  }

  it('get the names of this version at the first start, and its open page saves nothing more', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), 'latest-backup': at(-5), ...signedIn(A) });
    expect(refused()).toBe(false);
    expect(await start()).toEqual(atThisVersion(0));
    expect(await storage.loadAccount()).toEqual(taken(A));
    expect(Object.fromEntries(fakeIdb.records)).toEqual({
      current: atThisVersion(0), 'state-f4-s64': atThisVersion(0), 'backup-f4-s64': at(-5), ...(taken(A) && { 'account-f4-s64': A }),
      'before-update-f4-s64': at(-9), ...marks,
    });
    expect(refused()).toBe(true);
    await storage.saveState(atThisVersion(5));
    expect(refused()).toBe(true);
    expect((await storage.restoreBackup()).progress.updatedAt).toBe(at(-5).progress.updatedAt);
    await signOutHere(A);
    expect(refused()).toBe(true);
    expect(await start()).toBeUndefined();
  });

  it('keep the practice, the account and the backup from after a sign-out there', async () => {
    // The mark speaks of what a page of 1.5.0 can still hold, not of this progress.
    fakeIdb.records.clear();
    signOut(true);
    set({ ...left(at(0), at(-9)), 'latest-backup': at(-5), ...signedIn(A) });
    expect(await start()).toEqual(atThisVersion(0));
    expect(await storage.loadAccount()).toEqual(taken(A));
    expect(get('backup-f4-s64')).toEqual(at(-5));
    expect(await start()).toEqual(atThisVersion(0));
    // And it still speaks of that page.
    const signedOutThere = format3();
    signedOutThere.progress.updatedAt = NOW + 60_000;
    set({ current: signedOutThere });
    expect(await start()).toEqual(atThisVersion(0));
    expect(get('backup-f4-s64')).toEqual(at(-5));
  });

  it('take the place of this version when its open page signs out and goes on', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), ...signedIn(A) });
    const state = (await start())!;
    signOut();
    await expect(storage.saveState(state)).rejects.toThrow('You signed out in another tab. Reload this page.');
    await expect(storage.saveAccount(A)).rejects.toThrow('signed out');
    expect(get('current')).toBeUndefined();
    set({ ...left(at(70), at(60)), ...signedIn(B) });
    await expect(storage.saveState(state)).rejects.toThrow('signed out');
    expect(await start()).toEqual(atThisVersion(70));
    expect(await storage.loadAccount()).toEqual(taken(B));
    expect(get('backup-f4-s64')).toBeUndefined();
    expect(refused()).toBe(true);
  });

  it('go on after a sign-out there, also when the practice of this version is newer', async () => {
    // An import on a page of 1.5.0 after that writes "backup" again.
    for (const backup of [undefined, format3()]) {
      fakeIdb.records.clear();
      set(left(at(0), at(-9)));
      await start();
      await storage.saveState(atThisVersion(9_000));
      signOut();
      set({ ...left(at(70), at(60)), ...(backup && { backup }) });
      expect(await start()).toEqual(atThisVersion(70));
      expect(get('backup-f4-s64')).toBeUndefined();
    }
  });

  it('leave nothing after a sign-out on its open page', async () => {
    fakeIdb.records.clear();
    const saved = { ...A, mark: { revision: 6, updatedAt: at(0).progress.updatedAt } };
    set({ ...left(at(0), at(-9)), 'latest-backup': at(-5), ...signedIn(saved) });
    await start();
    signOut();
    expect(await start()).toBeUndefined();
    expect(await storage.loadAccount()).toBeUndefined();
    expect([...fakeIdb.records.keys()].sort()).toEqual(['backup', 'latest', 'pre-migration', 'signed-out-f4-s64', 'state-f4-s64']);
  });

  it('stay the newer progress when a page of 1.5.0 goes on after both updates', async () => {
    fakeIdb.records.clear();
    const shared = format3();
    const used = at(0);
    used.progress.updatedAt = shared.progress.updatedAt + 1_000;
    set(left(used, shared));
    const state = (await start())!;
    const later = format3();
    later.progress.updatedAt += 5_000;
    later.progress.sequence += 3;
    set({ current: later });
    expect(await start()).toEqual(state);
    expect(get('backup-f4-s64')).toEqual(later);
  });

  it('give way to a page of 1.5.0 when no later version was used', async () => {
    fakeIdb.records.clear();
    const shared = format3();
    const unused = at(0);
    unused.progress.updatedAt = shared.progress.updatedAt;
    set(left(unused, shared));
    await start();
    const later = format3();
    later.progress.updatedAt += 5_000;
    later.progress.sequence += 3;
    set({ current: later });
    expect(await start()).toEqual(validateLocalState(later).state);
  });

  it('are gone after a sign-out on a page of 1.5.0', async () => {
    const signOut150 = () => {
      for (const key of ['current', 'backup', 'pre-migration', 'account'] as const) fakeIdb.records.delete(key);
    };
    for (const started of [true, false]) {
      fakeIdb.records.clear();
      set({ ...left(at(0), format3()), 'latest-backup': at(-5), ...signedIn(A) });
      if (started) await start();
      signOut150();
      expect(await start()).toBeUndefined();
      expect(await storage.loadAccount()).toBeUndefined();
      expect(get('backup-f4-s64')).toBeUndefined();
    }
  });

  // A page of that version starts while this version has the device: the site went back to it.
  const startThere = () => {
    fakeIdb.records.delete('latest');
    if (version !== '1.6.0') set({ latest: {} });
  };

  it('give the backup the practice of this version when the site went back and that version went on', async () => {
    fakeIdb.records.clear();
    set(left(at(0), format3()));
    await start();
    const used = atThisVersion(9_000);
    await storage.saveState(used);
    // A page of 1.5.0 saves, and a page of 1.6.x goes on from there.
    set({ current: format3() });
    startThere();
    set(left(at(20_000), format3()));
    expect(await start()).toEqual(atThisVersion(20_000));
    expect(get('backup-f4-s64')).toEqual(used);
    // It is not for another student.
    await storage.saveAccount(A, true);
    startThere();
    set({ ...left(at(30_000), format3()), ...signedIn(B) });
    await start();
    expect(await storage.loadAccount()).toEqual(taken(B));
    // A login code says nothing here. The site cannot go back to a version with login codes any more: the service refuses them.
    if (taken(B)) expect(get('backup-f4-s64')).toBeUndefined();
  });

  it('keep the practice of an account for that account only when the site went back and somebody else went on', async () => {
    // Nobody, or another student. Without an answer that is not online, nothing is kept.
    for (const [next, unsaved] of [[{}, true], [signedIn(B), true], [{}, false]] as const) {
      fakeIdb.records.clear();
      set(left(at(0), format3()));
      await start();
      const used = atThisVersion(9_000), mark = { revision: 6, updatedAt: used.progress.updatedAt - (unsaved ? 1 : 0) };
      await storage.saveState(used);
      await storage.saveAccount({ ...A, mark }, true);
      startThere();
      fakeIdb.records.delete('user');
      set({ ...left(at(20_000), format3()), ...next });
      expect(await start()).toEqual(atThisVersion(20_000));
      expect(get('backup-f4-s64')).toBeUndefined();
      expect((await storage.readAside(ADA))?.progress).toEqual(unsaved ? used.progress : undefined);
      expect(await storage.readAside(BEN)).toBeUndefined();
    }
  });

  it('give the backup practice without a change since the update when that version began again', async () => {
    fakeIdb.records.clear();
    set(left(at(0), at(0)));
    const used = (await start())!;
    startThere();
    const again = at(20_000);
    const [first] = Object.keys(again.progress.skills);
    again.progress = { ...again.progress, sequence: 1, skills: { [first]: { ...again.progress.skills[first], lastSeen: 1 } } };
    set(left(again, at(0)));
    expect((await start())?.progress.sequence).toBe(1);
    expect(get('backup-f4-s64')).toEqual(used);
  });

  it('leave the newer progress alone when the site went back and an open page only saved its old state', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), 'latest-backup': at(-5), ...signedIn(A) });
    await start();
    const used = atThisVersion(9_000);
    await storage.saveState(used);
    startThere();
    // The same student, whose sign-in that page still knows or has lost; or an empty state.
    const empty = at(20_000);
    empty.progress = { ...empty.progress, sequence: 0, skills: {} };
    for (const saved of [{ ...left(at(0), at(0)), ...signedIn(A) }, left(at(0), at(0)), left(empty, empty)]) {
      set(saved);
      expect(await start()).toEqual(used);
      expect(await storage.loadAccount()).toEqual(taken(A));
      expect(get('backup-f4-s64')).toEqual(at(-5));
      startThere();
      fakeIdb.records.delete('user');
    }
  });

  it('do not bring a student back who signed out on a page of 1.5.0 before the site went back', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), format3()), ...signedIn(A) });
    await start();
    await storage.saveState(atThisVersion(9_000));
    for (const key of ['current', 'backup', 'pre-migration', 'account'] as const) fakeIdb.records.delete(key);
    startThere();
    const empty = at(20_000);
    empty.progress = { ...empty.progress, sequence: 0, skills: {} };
    set(left(empty, empty));
    expect((await start())?.progress.skills).toEqual({});
    expect(await storage.loadAccount()).toBeUndefined();
    expect(get('backup-f4-s64')).toBeUndefined();

    // The next student has practised in that version.
    fakeIdb.records.clear();
    set(left(at(0), format3()));
    await start();
    await storage.saveState(atThisVersion(9_000));
    for (const key of ['current', 'backup', 'pre-migration', 'account'] as const) fakeIdb.records.delete(key);
    startThere();
    set(left(at(20_000), at(20_000)));
    expect(await start()).toEqual(atThisVersion(20_000));
    expect(get('backup-f4-s64')).toBeUndefined();
  });

  it('give the backup a copy that was imported here first, when the site went back', async () => {
    const imported = await storage.replaceState(snapshot(atThisVersion(0).progress), 'import');
    set({ current: format3() });
    startThere();
    set(left(at(20_000), format3()));
    expect(await start()).toEqual(atThisVersion(20_000));
    expect(get('backup-f4-s64')).toEqual(imported);
  });

  it('keep the backup of that version when this one had no practice of its own', async () => {
    fakeIdb.records.clear();
    set(left(at(0), at(0)));
    await start();
    set({ current: format3() });
    startThere();
    set({ ...left(at(20_000), format3()), 'latest-backup': at(-5) });
    expect(await start()).toEqual(atThisVersion(20_000));
    expect(get('backup-f4-s64')).toEqual(at(-5));
  });

  it('do not sign a student without progress out when the site went back', async () => {
    await storage.saveState(appState(freshProgress(config, NOW)));
    await storage.saveAccount(A, true);
    startThere();
    await start();
    expect(await storage.loadAccount()).toEqual(A);
  });

  it('let an open page of this version go on after the site went back', async () => {
    const state = appState({ ...freshProgress(config, NOW), sequence: 3 });
    await storage.saveState(state);
    startThere();
    state.progress.sequence = 4;
    await storage.saveState(state);
    expect(refused()).toBe(true);
    expect(await start()).toEqual(state);
  });

  it('keep a student of a page of 1.5.0 away after every later sign-out', async () => {
    // A signed out there while a page of 1.5.0 held A, B signed in, and then B signed out on the page of that version.
    for (const saved of [false, true]) {
      fakeIdb.records.clear();
      signOut(true);
      set({ ...left(at(0), at(0)), ...signedIn(B) });
      const state = (await start())!;
      if (saved) await signOutHere(B);
      signOut();
      if (saved) await storage.saveState({ version: 1, progress: { ...state.progress, sequence: 0, skills: {} } });
      const older = format3();
      older.progress.updatedAt = Date.now() + 60_000;
      set({ current: older, account: A });
      expect((await start())?.progress.sequence ?? 0).toBe(0);
      expect(await storage.loadAccount()).toBeUndefined();
      expect(get('backup-f4-s64')).toBeUndefined();
    }
  });

  it('sign a student without progress out in this version too', async () => {
    const signOut150 = () => {
      for (const key of ['current', 'backup', 'pre-migration', 'account'] as const) fakeIdb.records.delete(key);
    };
    for (const leave of [signOut, signOut150]) {
      fakeIdb.records.clear();
      if (version !== '1.6.0') set({ latest: {} });
      set({ ...signedIn(A) });
      expect(await start()).toBeUndefined();
      expect(await storage.loadAccount()).toEqual(taken(A));
      if (!taken(A)) await storage.saveAccount(A, true);
      // The sign-in itself is no reason to say that the student signed out.
      await storage.saveAccount(A);
      leave();
      await expect(storage.saveState(appState(freshProgress(config, NOW)))).rejects.toThrow('signed out');
      expect(await start()).toBeUndefined();
      expect(await storage.loadAccount()).toBeUndefined();
      // The next sign-in holds.
      await storage.saveAccount(B, true);
      await storage.saveState(appState(freshProgress(config, NOW)));
      await start();
      expect(await storage.loadAccount()).toEqual(B);
    }
  });

  it('keep the sign-in that follows a sign-out on its open page', async () => {
    fakeIdb.records.clear();
    if (version !== '1.6.0') set({ latest: {} });
    await start();
    signOut();
    await storage.saveAccount(A, true);
    await start();
    expect(await storage.loadAccount()).toEqual(A);
  });

  it('do not take the place of this version when its page was just starting', async () => {
    fakeIdb.records.clear();
    set({ current: format3() });
    await start();
    const used = appState({ ...atThisVersion(60_000).progress });
    await storage.saveState(used);
    // commitMigration() of that version looks at no mark.
    set({ current: at(0), ...before(format3()), 'latest-backup': at(-5) });
    expect(await start()).toEqual(used);
    expect(refused()).toBe(true);
    expect(get('latest-backup')).toBeUndefined();
  });

  it('do not get a sign-out undone by an update that was under way', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), ...signedIn(A) });
    const saved = (await storage.loadState())!;
    signOut();
    await expect(storage.commitMigration(saved, validateLocalState(saved).state)).rejects.toThrow('signed out');
    expect(await start()).toBeUndefined();
  });

  it('are not cleared by a sign-out here when the next student is there already', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), ...signedIn(A) });
    await start();
    if (!taken(A)) await storage.saveAccount(A, true);
    signOut();
    set({ ...left(at(70), at(60)), ...signedIn(B) });
    expect(await storage.leaveAccount(A)).toEqual({ state: undefined, aside: true });
    expect((await storage.readAside(ADA))!.progress).toEqual(atThisVersion(0).progress);
    await expect(storage.saveState(atThisVersion(80))).rejects.toThrow('Reload this page');
    expect(await start()).toEqual(atThisVersion(70));
    expect(await storage.loadAccount()).toEqual(taken(B));
  });

  it('leave a copy of practice that was set aside there, and one that the student chose against', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), ...signedIn(A), 'aside:12': { progress: at(3).progress, at: NOW }, 'kept:11': { progress: at(4).progress, at: NOW } });
    await start();
    if (!taken(A)) await storage.saveAccount(A, true);
    // Both can be compared with an online copy and shown: they have the skills of this version.
    expect((await storage.readAside(BEN))!.progress).toEqual(atThisVersion(3).progress);
    expect((await storage.restoreKept(ADA)).progress).toEqual(atThisVersion(4).progress);
    expect(refused()).toBe(true);
  });

  it('do not count when that version starts once more after this one', async () => {
    fakeIdb.records.clear();
    set({ ...left(at(0), at(-9)), ...signedIn(A) });
    const state = await start();
    // It cannot read the progress of this version, but its start takes the mark away.
    startThere();
    expect(await start()).toEqual(state);
    expect(await storage.loadAccount()).toEqual(taken(A));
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
