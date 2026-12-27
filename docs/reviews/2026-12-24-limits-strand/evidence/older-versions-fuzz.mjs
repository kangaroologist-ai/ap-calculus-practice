// Random histories of this version (1.7.0) beside pages of released versions that are still open. The storage, account, sync
// and progress code of every version is real. The two scripts of the tasks before this one are read and adapted, not copied;
// a change that no longer fits stops the run.
//   node docs/reviews/2026-12-24-limits-strand/evidence/older-versions-fuzz.mjs <mode> <seed> <histories> [history to trace]
// Modes: page   one tab of this version beside an open page of 1.5.0;
//        chain  the same, but the tab starts as 1.6.0 or 1.6.1 and gets this version at a later reload;
//        back   as chain, and the site also goes back to 1.6.0 or 1.6.1 for a time;
//        tabs   two tabs of this version beside an open page of 1.6.0 or 1.6.1 (OLD_VERSION); [ACCOUNTS=busy] [NET=fast].
// Mode back finds a few histories of 2,500 that are accepted: a page of 1.5.0 still holds a student who signed out, and the
// released code of 1.6.x takes that state when the site goes back; or the student signs out there and then imports a copy; or that
// page takes the one place for a backup. "a state that was dealt with comes back" can also be a state that the student restored.
// V150, V160 and V161 are checkouts of the released versions (62c3e99, e4966de, 078a204) with node_modules.
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd(), [mode, seed = "1", runs = "300", trace] = process.argv.slice(2);
const { buildSync } = createRequire(root + "/node_modules/vite/package.json")("esbuild");
const out = mkdtempSync(join(tmpdir(), "older-versions-"));
const checkout = (name) => { if (!process.env[name]) throw Error(`Set ${name} to a checkout.`); return resolve(process.env[name]); };
const bundle = (dir, name) =>
  buildSync({ stdin: { contents: ["storage", "account", "sync", "progress", "transfer", "migrate"].map((m) => `export * from "./src/${m}";`).join("\n"), resolveDir: dir, loader: "ts" },
    bundle: true, format: "esm", platform: "node", outfile: join(out, name), alias: { idb: join(out, "idb.js") }, define: { __APP_VERSION__: '"x"' }, logLevel: "error",
    banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' } });
let text;
const change = (from, to, times = 1) => {
  const parts = text.split(from);
  if (parts.length !== times + 1) throw Error(`found ${parts.length - 1} times, not ${times}: ${from}`);
  text = parts.join(to);
};
// This version has the device when the mark is its own; else the records of 1.6.x count.
const names = `const OWN = () => globalThis.__R.get("latest")?.progress?.skillCount === 64;
const at = (k) => (OWN() ? { latest: "state-f4-s64", "latest-backup": "backup-f4-s64", "latest-account": "account-f4-s64", "older-page": "older-page-f4-s64" }[k] : k);
const shared = () => (OWN() ? globalThis.__R.get("before-update-f4-s64") : globalThis.__R.get("pre-migration") || globalThis.__R.get("before-update"));
`;

if (mode === "tabs") {
  const old = process.env.OLD_VERSION ?? "1.6.1";
  text = readFileSync(join(root, "docs/reviews/2026-12-24-two-tabs/evidence/two-tabs-fuzz.mjs"), "utf8");
  change("async delete(key) { await ready; staged.delete(key); },", "async delete(key) { await ready; staged.delete(key); }, async count(key) { await ready; return staged.has(key) ? 1 : 0; },");
  change('R.get("latest")?.progress', 'R.get(own("latest"))?.progress', 3);
  change('R.get("latest-account")', 'R.get(own("latest-account"))', 4);
  // A page of 1.6.1 works as this version does; the script knows the page of 1.6.0.
  if (old === "1.6.1") {
    change('this.kind === "old"', 'this.kind === "1.6.0"', 6);
    change('if (this.kind === "new" && !this.temporary) ideal', "if (!this.temporary) ideal");
    change('void this.sync.afterSignIn(a).then(() => this.kind === "new" && this.catchUp())', "void this.sync.afterSignIn(a).then(() => this.catchUp())");
  }
  // An older page refuses a copy with more skills and asks for a reload.
  change('else if (e.kind !== "offline") throw e;', 'else if (this === oldPage && e.name === "NewerProgressError") tally("the older page refuses a newer copy"); else if (e.kind !== "offline") throw e;');
  // After a sign-out on the older page the tabs of this version say so and save nothing more.
  change('else if (this.kind === "new") bad(', 'else if (this.kind === "new" && !oldLeft) bad(');
  change("if (!this.busy && !this.replacing && !this.signing) { const l", "if (!this.busy && !this.replacing && !this.signing && !this.temporary) { const l");
  change('ideal = new Set(); }\n      this.goOnWith(this.fresh()); tally("sign-outs");', 'ideal = new Set(); if (this === oldPage && blocked) oldLeft = true; }\n      this.goOnWith(this.fresh()); tally(this.kind + " signs out" + (temporary ? ", temporary" : ""));');
  // Then the older page has the device, and nothing brings it online before the next start.
  change('if (code && mode === "new" && !tabs', 'if (code && OWN() && mode === "new" && !tabs');
  change("let oldPage; const openNew", "let oldPage; oldLeft = false; const openNew");
  change("const R = new Map();", `const R = (globalThis.__R = new Map());\n${names.replace("const at =", "const own =")}let oldLeft = false;`);
  change('"../v160"', JSON.stringify(checkout(old === "1.6.1" ? "V161" : "V160")));
  process.argv.splice(2, 4, seed, runs, "new", ...(trace ? [trace] : []));
  delete process.env.OLD;
} else {
  writeFileSync(join(out, "idb.js"), `const R = (globalThis.__R ??= new Map()), copy = (v) => structuredClone(v);
export const openDB = async () => ({ get: async (_, k) => copy(R.get(k)), put: async (_, v, k) => void R.set(k, copy(v)),
  transaction() { const s = new Map(R); let error; return { store: { get: async (k) => copy(s.get(k)), put: async (v, k) => void s.set(k, copy(v)), delete: async (k) => void s.delete(k), count: async (k) => (s.has(k) ? 1 : 0) },
    abort() { error = Error("aborted"); }, get done() { return (async () => { if (error) throw error; R.clear(); for (const [k, v] of s) R.set(k, v); })(); } }; } });`);
  bundle(root, "new.mjs");
  bundle(checkout("V150"), "old.mjs");
  text = readFileSync(join(root, "docs/reviews/2026-12-23-integrals-strand/evidence/two-versions-fuzz.mjs"), "utf8");
  change('"/Users/kangaroologist/Developer/ap-calculus-practice-integrals/tests/fixtures/local-state-v3.json"', JSON.stringify(join(root, "tests/fixtures/local-state-v3.json")));
  change('[R.get("older-page"), R.get("pre-migration")]', '[R.get(at("older-page")), shared()]');
  change('if (R.get("latest")) of(R.get("latest")', 'if (R.get(at("latest"))?.progress) of(R.get(at("latest"))');
  change("(v.progress ? [", "(v?.progress ? [");
  change("saveAccount: V.saveAccount,", "saveAccount: V.saveAccount, refresh: async () => { if (!V.accountOfNewest) return true; try { const a = await V.accountOfNewest(); if (a) t.sync.takeAccount(a); return !!a; } catch { return false; } },");
  change('R.get("latest")', 'R.get(at("latest"))', text.split('R.get("latest")').length - 1);
  change('R.get("latest-backup")', 'R.get(at("latest-backup"))', text.split('R.get("latest-backup")').length - 1);
  change('R.get("older-page")', 'R.get(at("older-page"))', text.split('R.get("older-page")').length - 1);
  change('const B = t === n ? "latest-backup"', 'const B = t === n ? at("latest-backup")');
  change('["current", "latest", "latest-backup"]) if', '["current", at("latest"), at("latest-backup")]) if');
  change("const R = globalThis.__R;", `const R = globalThis.__R;\n${names}`);
  if (mode === "back") {
    // The start of the older version cannot open the newer progress, unless a page of 1.5.0 has saved since.
    change('n = await open(N, "new"); boots++; say("N loads");', 'if (ran && rnd() < 0.35) { ran = false; N = pick([V160, V161]); say("SITE BACK"); try { n = await open(N, "new"); backs++; return; } catch (e) { if (!/newer version/.test(e.message)) throw e; say("cannot open"); N = NEWEST; } } n = await open(N, "new"); boots++; say("N loads"); ran = N === NEWEST;');
    change('["current", at("latest"), at("latest-backup")]) if', '["current", "latest", "latest-backup", "state-f4-s64", "backup-f4-s64"]) if');
    change("prompts, needless, counts }", "prompts, needless, backs, counts }");
  }
  if (mode === "chain" || mode === "back") {
    bundle(checkout("V160"), "v160.mjs");
    bundle(checkout("V161"), "v161.mjs");
    change('import * as N from "./new.mjs";', 'import * as NEWEST from "./new.mjs"; import * as V160 from "./v160.mjs"; import * as V161 from "./v161.mjs"; let N, updated = 0, backs = 0, ran = false;');
    change("  R.clear(); const T0", "  R.clear(); N = pick([V160, V161]); const T0");
    change('n = await open(N, "new"); boots++; say("N loads");', 'if (N !== NEWEST && rnd() < 0.5) { N = NEWEST; updated++; say("UPDATE"); } n = await open(N, "new"); boots++; say("N loads");');
    change("await save(n); await boot(); } catch", "await save(n); await boot(); if (N !== NEWEST) { await save(n); N = NEWEST; updated++; say(\"UPDATE\"); await boot(); } } catch");
    if (mode === "back") change("  R.clear(); N = pick([V160, V161]);", "  R.clear(); ran = false; N = pick([V160, V161]);");
    change("needless, ", "needless, updated, ", text.split("needless, ").length - 1);
  }
  process.argv.splice(2, 4, seed, runs, ...(trace ? [trace] : []));
}
writeFileSync(join(out, "run.mjs"), text);
await import(pathToFileURL(join(out, "run.mjs")).href);
