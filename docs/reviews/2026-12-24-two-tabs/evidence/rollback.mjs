// What 1.6.0 does with the records that this build has written (a rollback of the site), and this build after that.
// OLD=<checkout of 1.6.0> node docs/reviews/2026-12-24-two-tabs/evidence/rollback.mjs   (from the repository root)
import { createRequire } from "node:module"; import { mkdtempSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, resolve } from "node:path"; import { pathToFileURL } from "node:url";
const root = process.cwd(), { buildSync } = createRequire(root + "/node_modules/vite/package.json")("esbuild"), out = mkdtempSync(join(tmpdir(), "rollback-"));
writeFileSync(join(out, "idb.js"), `const R = (globalThis.__R ??= new Map()), copy = (v) => structuredClone(v);
export const openDB = async () => ({ get: async (_, k) => copy(R.get(k)), transaction() { const s = new Map(R); return { store: { get: async (k) => copy(s.get(k)), put: async (v, k) => void s.set(k, copy(v)), delete: async (k) => void s.delete(k) },
  abort() {}, get done() { return (async () => { R.clear(); for (const [k, v] of s) R.set(k, v); })(); } }; } });`);
const load = async (dir, name) => { buildSync({ stdin: { contents: 'export * from "./src/storage"; export * from "./src/progress";', resolveDir: dir, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: join(out, name), alias: { idb: join(out, "idb.js") }, logLevel: "error", banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' } }); return import(pathToFileURL(join(out, name)).href); };
const N = await load(root, "new.mjs"), O = await load(resolve(process.env.OLD), "old.mjs"), R = globalThis.__R ?? (globalThis.__R = new Map());
const cfg = { schemaVersion: 1, revision: "x", initialUnlockedLevel: 1, disabledFamilies: [], sessionLength: 12 };
const at = (sequence) => ({ version: 1, progress: { ...N.freshProgress(cfg, 1000 + sequence), sequence } });
await N.loadState(); await N.saveState(at(3)); await N.resetState(at(5)); await N.saveAccount({ code: "TESTK7QM4ZX9B2", name: "Ada", className: "c", classPrefix: "TEST", signedInAt: 1, mark: { revision: 2, updatedAt: 1005 } }, true);
const say = async (who, state, account) => console.log(who, "| progress", state?.progress.sequence, "| account", account?.code ?? "none", "| backup", R.get("latest-backup")?.progress.sequence ?? "none");
await say("1.6.1 wrote           ", await N.loadState(), await N.loadAccount());
await say("1.6.0 after a rollback", await O.loadState(), await O.loadAccount());
await O.saveState(at(6));
await say("1.6.0 goes on         ", await O.loadState(), await O.loadAccount());
await say("1.6.1 again           ", await N.loadState(), await N.loadAccount());
