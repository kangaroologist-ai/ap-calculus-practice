// Runs the random histories of 1.6.0 (one tab of the new build beside an open page of 1.5.0, F30.8) against this build.
// The script of that task is read and adapted, not copied: the records moved, and the sync asks whether its tab is up to date.
//   OLD=<checkout of 1.5.0, 62c3e99, with node_modules> node docs/reviews/2026-12-24-two-tabs/evidence/older-page-fuzz.mjs <seed> <histories>
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root = process.cwd(), { buildSync } = createRequire(root + "/node_modules/vite/package.json")("esbuild");
const out = mkdtempSync(join(tmpdir(), "older-page-"));
writeFileSync(join(out, "idb.js"), `const R = (globalThis.__R ??= new Map()), copy = (v) => structuredClone(v);
export const openDB = async () => ({ get: async (_, k) => copy(R.get(k)), put: async (_, v, k) => void R.set(k, copy(v)),
  transaction() { const s = new Map(R); let error; return { store: { get: async (k) => copy(s.get(k)), put: async (v, k) => void s.set(k, copy(v)), delete: async (k) => void s.delete(k) },
    abort() { error = Error("aborted"); }, get done() { return (async () => { if (error) throw error; R.clear(); for (const [k, v] of s) R.set(k, v); })(); } }; } });`);
for (const [dir, name] of [[root, "new.mjs"], [resolve(process.env.OLD), "old.mjs"]])
  buildSync({ stdin: { contents: ["storage", "account", "sync", "progress", "transfer", "migrate"].map((m) => `export * from "./src/${m}";`).join("\n"), resolveDir: dir, loader: "ts" },
    bundle: true, format: "esm", platform: "node", outfile: join(out, name), alias: { idb: join(out, "idb.js") }, define: { __APP_VERSION__: '"x"' }, logLevel: "error",
    banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' } });
let text = readFileSync(join(root, "docs/reviews/2026-12-23-integrals-strand/evidence/two-versions-fuzz.mjs"), "utf8");
const change = (from, to) => { if (text.split(from).length !== 2) throw Error("not found once: " + from); text = text.replace(from, () => to); };
change('"/Users/kangaroologist/Developer/ap-calculus-practice-integrals/tests/fixtures/local-state-v3.json"', JSON.stringify(join(root, "tests/fixtures/local-state-v3.json")));
change('[R.get("older-page"), R.get("pre-migration")]', '[R.get("older-page"), R.get("before-update")]');
change('if (R.get("latest")) of(', 'if (R.get("latest")?.progress) of(');
change("saveAccount: V.saveAccount,", "saveAccount: V.saveAccount, refresh: async () => { if (!V.accountOfNewest) return true; try { const a = await V.accountOfNewest(); if (a) t.sync.takeAccount(a); return !!a; } catch { return false; } },");
writeFileSync(join(out, "run.mjs"), text);
await import(pathToFileURL(join(out, "run.mjs")).href);
