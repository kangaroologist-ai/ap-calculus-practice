// IndexedDB as the storage module uses it: one store, and transactions that keep all or nothing.
import { vi } from 'vitest';

export type StoreKey =
  | 'current' | 'backup' | 'pre-migration' | 'account'
  | 'latest' | 'latest-backup' | 'latest-account' | 'user' | 'older-page' | 'signed-out' | 'before-update'
  | `${'state' | 'backup' | 'account' | 'older-page' | 'signed-out' | 'before-update'}-f4-s${number}`
  | `aside:${number}` | `kept:${number}` | 'ended';

export const fakeIdb = (() => {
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
          async count(key: StoreKey) {
            return staged.has(key) ? 1 : 0;
          },
          async getAllKeys() {
            return [...staged.keys()];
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
})();
