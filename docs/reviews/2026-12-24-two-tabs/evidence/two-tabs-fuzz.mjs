// Random histories on one device: two tabs of the new build and one open page of 1.6.0. The storage, account, sync, progress
// and question code of both versions is real; only IndexedDB, the server, the clock and the page (src/main.ts) are models.
// Run from the repository root; OLD is a checkout of 1.6.0 (e4966de) with node_modules:
//   [NET=fast] [ACCOUNTS=busy, a shared computer with many sign-ins] OLD=../v160 node docs/reviews/2026-12-24-two-tabs/evidence/two-tabs-fuzz.mjs <seed> <histories> [new|old] [history to trace]
// "old" puts the code of 1.6.0 into the two tabs as well: the test must find faults there.
// Every answer, skip and first hint is an event. `ideal` holds the events that the device must have; it changes only when the
// student records something or replaces the progress. After every step the stored progress must hold exactly these events.
import { createRequire } from "node:module";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root = process.cwd(), OLD = resolve(process.env.OLD ?? "../v160");
const { buildSync } = createRequire(root + "/node_modules/vite/package.json")("esbuild");
const [seed, runs, mode, trace] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 200), process.argv[4] ?? "new", process.argv[5]];
const out = mkdtempSync(join(tmpdir(), "two-tabs-"));
writeFileSync(join(out, "idb.js"), "export const openDB = async () => globalThis.__db;");
const bundle = (dir, name) => {
  buildSync({ stdin: { contents: ["storage", "account", "sync", "progress", "transfer", "migrate"].map((m) => `export * from "./src/${m}";`).join("\n"), resolveDir: dir, loader: "ts" },
    bundle: true, format: "esm", platform: "node", outfile: join(out, name), alias: { idb: join(out, "idb.js") }, define: { __APP_VERSION__: '"x"' }, logLevel: "error",
    banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' } });
  return pathToFileURL(join(out, name)).href;
};
const files = { new: bundle(root, "new.mjs"), old: bundle(OLD, "old.mjs") };
let copies = 0;
// A tab has its own copy of the module, which holds what the tab knows.
const moduleOf = (version) => import(`${files[version]}?tab=${copies++ % 40}`);

let s = seed;
const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)], between = (a, b) => a + rnd() * (b - a);
// IndexedDB: one transaction at a time over all tabs, all of it or nothing.
const R = new Map(); let lock = Promise.resolve(), open = 0;
const tick = () => new Promise((r) => setImmediate(r));
globalThis.__db = {
  async get(_, key) { await tick(); return structuredClone(R.get(key)); },
  transaction() {
    let release, staged, ended = false, error; open++;
    const before = lock; lock = new Promise((r) => (release = r));
    const ready = before.then(() => (staged = new Map(R))), end = () => { if (!ended) { ended = true; open--; release(); } };
    return {
      store: {
        async get(key) { await ready; await tick(); return structuredClone(staged.get(key)); },
        async put(value, key) { await ready; staged.set(key, structuredClone(value)); },
        async delete(key) { await ready; staged.delete(key); },
      },
      abort() { error = Error("aborted"); void ready.then(end); },
      get done() { return ready.then(() => { if (error) throw error; if (!ended) { R.clear(); for (const [k, v] of staged) R.set(k, v); } end(); }); },
    };
  },
};
const settle = async () => { for (let quiet = 0; quiet < 4; quiet = open ? 0 : quiet + 1) await tick(); };
// Virtual time for the 5 s save delay, the requests, the grader and the 150 ms draft delay.
let now = 0, timers = [];
const at = (ms, run) => { const t = { at: now + ms, run }; timers.push(t); return t; }, sleep = (ms) => new Promise((r) => at(ms, r));
async function advance(ms) {
  const end = now + ms;
  for (;;) { const t = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; timers = timers.filter((x) => x !== t); now = t.at; t.run(); await settle(); }
  now = end;
}
const SLOW = process.env.NET !== "fast", BUSY = process.env.ACCOUNTS === "busy", TODAY = Date.now(); let clock = 0; Date.now = () => ++clock;
const cfg = { schemaVersion: 1, revision: "x", initialUnlockedLevel: 1, disabledFamilies: [], sessionLength: 12 };
const CODES = ["TESTK7QM4ZX9B2", "TESTB7QM4ZX9B2"], minus = (a, ...b) => [...a].filter((e) => !b.some((x) => x.has(e)));
const counts = {}, examples = {}, seen = {}, tally = (k) => (seen[k] = (seen[k] ?? 0) + 1);

for (let run = 0; run < runs; run++) {
  R.clear(); timers = []; now = 0; clock = TODAY; lock = Promise.resolve(); open = 0;
  const log = [], lineage = new Map(), owner = new Map(); let events = 0, ideal = new Set(), online = true, tabs = [], active, imports = 0, blocked = false;
  const show = (x) => `{${[...x]}}`;
  const of = (p) => { if (!p) return { has: new Set(), knows: new Set() }; let l = lineage.get(p.updatedAt); if (!l) lineage.set(p.updatedAt, (l = { has: new Set(), knows: new Set() })); return l; };
  const say = (x) => { log.push(x); if (trace == run) console.log(`${(now / 1000).toFixed(1)}s ${x} | ideal ${show(ideal)} latest ${show(of(R.get("latest")?.progress).has)} acc ${R.get("latest-account")?.code?.[4] ?? "-"}:${R.get("latest-account")?.mark?.revision ?? "-"} server ${CODES.map((c) => c[4] + server[c].revision + show(of(server[c].p).has)).join(" ")}`); };
  const bad = (kind, info) => { counts[kind] = (counts[kind] ?? 0) + 1; examples[kind] ??= `history ${run}: ${info}\n      ${log.slice(-16).join(" > ")}`; if (trace == run) console.log("  FAULT", kind, info); };
  const knowing = (next, old) => { const n = of(next), o = of(old); for (const x of [o.has, o.knows]) x.forEach((e) => n.knows.add(e)); };
  const server = Object.fromEntries(CODES.map((c) => [c, { revision: 0, code: null, p: undefined }]));
  const apiFor = (t) => {
    const M = t.M, answer = async (make) => {
      const up = online; await sleep(between(40, SLOW ? 2500 : 300)); if (!up) throw new M.AccountError("offline");
      const reply = make(); await sleep(between(20, SLOW ? 1200 : 300)); return t.dead ? new Promise(() => {}) : reply();
    };
    return {
      session: (code) => answer(() => { const { revision, code: c } = server[code]; return () => ({ name: "S" + code[4], className: "c", classPrefix: "TEST", revision, progress: c ? M.decodeProgress(c) : undefined, updatedAt: 0 }); }),
      save: (account, progress) => { const p = structuredClone(progress), code = account.code, base = account.mark?.revision ?? 0; return answer(() => {
        const x = server[code];
        if (base !== x.revision) { const { revision, code: c } = x; return () => ({ status: "conflict", revision, progress: c ? M.decodeProgress(c) : undefined, updatedAt: 0 }); }
        const mine = of(p), lost = minus(of(x.p).has, mine.has, mine.knows); if (lost.length) bad(`${t.kind}: replaces the online copy without a question`, `${t.name} drops ${lost}`);
        const foreign = [...mine.has].filter((e) => owner.get(e) !== undefined && owner.get(e) !== code); if (foreign.length) bad(`${t.kind}: uploads the practice of another student`, `${t.name}: ${foreign}`);
        x.revision++; x.p = p; x.code = M.encodeProgress(M.makePortableProgress(p)); const revision = x.revision; tally("uploads"); return () => ({ status: "saved", revision });
      }); },
    };
  };

  // The page: src/main.ts without its screen. `kind` new: this version; old: 1.6.0.
  class Tab {
    constructor(M, kind, name) { Object.assign(this, { M, kind, name, busy: false, replacing: false, temporary: false, unsaved: false }); }
    fresh() { return { version: 1, progress: this.M.freshProgress(cfg) }; }
    goOnWith(next) { this.state = next; this.unsaved = false; }
    async load() {
      const { M } = this, saved = await M.loadState();
      if (saved) { const r = M.validateLocalState(saved); this.state = r.state; if (r.migrated) { const next = await M.commitMigration(saved, r.state, r.from < 4); this.state = this.kind === "old" ? r.state : (next ?? this.fresh()); } } else this.state = this.fresh();
      const account = await M.loadAccount();
      this.sync = M.createSyncController({ initialAccount: account, api: apiFor(this), timer: { setTimeout: (f, ms) => at(ms, () => this.dead || f()), clearTimeout: (h) => (timers = timers.filter((x) => x !== h)), now: () => now }, host: {
        getState: () => this.state, setStatus() {}, reportError() {}, render: () => { this.prompt = undefined; }, clearLocal: () => (this.temporary ? Promise.resolve() : M.clearDevice()),
        saveAccount: async (r, signIn) => { if (!this.temporary) await M.saveAccount(r, signIn); },
        refresh: async () => { if (this.temporary) return true; try { const a = await M.accountOfNewest(); if (a) this.sync.takeAccount(a); return !!a; } catch { return false; } },
        openConflict: (o) => { if (this.dead) return; this.prompt = o; this.promptFor = this.sync.account; const mine = of(this.state.progress), on = of(o.progress); tally("prompts"); if (!minus(on.has, mine.has, mine.knows).length || !minus(mine.has, on.has, on.knows).length) { tally(`needless prompts, ${this.kind}`); examples[`(no fault) needless prompt, ${this.kind}`] ??= `history ${run}: ${this.name}\n      ${log.slice(-16).join(" > ")}`; } },
        replaceState: async (p, id, keep, stillRight) => { const old = this.state.progress, { exportedAt, ...progress } = p;
          if (this.temporary) return (this.state = { version: 1, progress, lastImportedId: id });
          try { this.goOnWith(await M.replaceState(p, id, keep, stillRight)); } catch (e) { if (/another tab. Try/.test(e.message)) void this.catchUp().then((taken) => taken || this.dead || this.sync.syncNow()); throw e; }
          const lost = keep ? [] : minus(ideal, of(p).has, of(p).knows); if (lost.length) bad(`${this.kind}: a download drops practice`, `${this.name}: ${lost}`);
          knowing(p, old); ideal = new Set(of(p).has); return this.state; },
      } });
      if (account) void this.sync.syncNow().then(() => this.catchUp()); tabs.push(this);
    }
    // persist(), goOnFrom(), catchUp(), showNewest() and upToDate() of src/main.ts.
    async persist(record) {
      if (this.replacing) return false;
      if (this.temporary) { record?.(); this.sync.localSaved(); return true; }
      if (this.kind === "old") { record?.(); const was = { updatedAt: this.state.progress.updatedAt }; try { await this.M.saveState(this.state); this.wrote(was); } catch (e) { this.failed(e); return true; } this.sync.localSaved(); return true; }
      let kept;
      if (record || this.unsaved) try {
        await this.M.updateState((newer) => {
          if (!record && newer) return {};
          this.unsaved = false; if (!record) return { save: this.state };
          kept = !newer || this.goOnFrom(newer); if (newer) tally(kept ? "recorded on newer progress" : "not recorded, newest shown"); if (kept) record();
          return { taken: true, save: kept ? this.state : undefined };
        });
      } catch (e) { this.failed(e); if (kept === undefined) record?.(); return true; }
      this.sync.localSaved(); return kept ?? true;
    }
    failed(e) { this.temporary = true; if (!/signed out in another tab/.test(e.message)) bad(`${this.kind}: storage error`, e.stack); else if (this.kind === "new") bad("new: says that the student signed out", e.message); }
    // What a page of 1.6.0 writes is the progress of the device when nothing else was there.
    wrote(p) { const lost = minus(ideal, of(p).has, of(p).knows); if (lost.length && this !== oldPage) return; if (lost.length) bad("1.6.0 replaces the progress of the new version", `${lost}`); ideal = new Set(of(p).has); }
    takeOver({ state, account }) { this.goOnWith(state ?? this.fresh()); this.sync.takeAccount(account); }
    goOnFrom(newer) { const own = this.state.session, code = this.sync.account?.code; this.takeOver(newer); return !!own && !!newer.state && (!code || newer.account?.code === code) && this.M.bringQuestion(this.state, own); }
    async catchUp() {
      if (this.busy || this.replacing) this.lookAgain = true; if (this.kind === "old" || this.dead || this.busy || this.replacing || this.temporary) return false; let taken = false;
      try { await this.M.updateState((newer) => { if (!newer) return {}; if (this.busy || this.replacing) { this.lookAgain = true; return {}; } this.takeOver(newer); taken = true; return { taken }; }); } catch (e) { if (/signed out/.test(e.message)) this.failed(e); }
      if (!this.busy && !this.replacing && !this.signing) { const l = R.get("latest")?.progress; if (l ? this.state.progress.updatedAt !== l.updatedAt : this.state.progress.sequence) bad("the tab in front does not show the newest progress", this.name); if (this.sync.account?.code !== R.get("latest-account")?.code) bad("the tab in front shows another account", this.name); }
      if (taken) { tally("came to newer progress"); this.showNewest(); } return taken;
    }
    showNewest() { this.prompt = undefined; void this.sync.syncNow(); }
    async upToDate() { return this.kind === "old" ? !this.replacing : !this.replacing && !(await this.catchUp()) && !this.replacing; }
    // What the student does.
    record(change) { // one event on the state of the page, inside the save
      return () => { const l = of(this.state.progress); if (!change()) { of(this.state.progress); lineage.set(this.state.progress.updatedAt, l); return; }
        const e = ++events; owner.set(e, this.sync.account?.code); lineage.set(this.state.progress.updatedAt, { has: new Set([...l.has, e]), knows: new Set(l.knows) }); tally("events"); if (this.kind === "new" && !this.temporary) ideal = new Set([...ideal, e]); else if (this !== oldPage && !this.temporary) ideal = new Set([...ideal, e]); };
    }
    setNext(session) { const M = this.M; try { const q = M.chooseNext(this.state.progress, session.config, session.strand); session.current = { ...q, draft: q.question.answers.map(() => ""), hintsUsed: 0, recorded: false, closed: false }; } catch (e) { if (e.message !== "PRACTICE_PAUSE") throw e; session.finished = true; session.current = undefined; } }
    async start(strand) {
      if (this.busy || this.replacing) return; const M = this.M, was = M.openSession(this.state, strand);
      if (was) M.showSession(this.state, was); else { this.busy = true; await sleep(between(0, 900)); if (this.dead) return; const session = { strand, config: structuredClone(cfg), completed: 0, independent: 0, assisted: 0, skipped: 0, finished: false }; this.setNext(session); M.showSession(this.state, session); }
      this.unsaved = true; await this.persist(); this.busy = false; this.ended();
    }
    async check() {
      const ses = this.state.session, c = ses?.current; if (!c || this.busy || this.replacing || c.verdict?.status === "correct") return this.start(pick(["derivatives", "integrals"]));
      this.busy = true; try { await sleep(between(0, 1800)); if (this.dead || this.state.session?.current !== c) return; const v = rnd() < 0.6 ? { status: "correct", evidence: "numeric" } : { status: "incorrect", feedbackCode: "x" };
        if (!(await this.persist(this.record(() => { c.verdict = v; return this.M.recordOutcome(this.state.progress, c, ses.config, v); })))) this.showNewest(); } finally { this.busy = false; this.ended(); }
    }
    async hint() {
      const ses = this.state.session, c = ses?.current; if (!c || this.busy || this.replacing || c.hintsUsed >= 3 || c.verdict?.status === "correct") return; this.busy = true;
      try { if (!(await this.persist(this.record(() => { const first = !c.recorded; this.M.recordHint(this.state.progress, c, ses.config); return first; })))) this.showNewest(); } finally { this.busy = false; this.ended(); }
    }
    async next() {
      if (this.busy || this.replacing || !this.state.session?.current || this.state.session.finished) return; this.busy = true;
      try { if (!(await this.persist(this.record(() => { const skipped = !this.state.session.current.recorded; this.M.finishQuestion(this.state, true); if (!this.state.session.finished) this.setNext(this.state.session); return skipped; })))) this.showNewest(); } finally { this.busy = false; this.ended(); }
    }
    async draft() { const c = this.state.session?.current; if (!c || this.busy || this.replacing) return; c.draft[0] = String(Math.floor(rnd() * 99)); this.unsaved = true; at(150, () => this.dead || this.persist()); }
    // The end of a busy phase, as in updateControls().
    ended() { if (this.lookAgain && !this.busy && !this.replacing) { this.lookAgain = false; void this.catchUp(); } }
    hide() { void this.persist(); this.sync.flush(); }
    async replace(make) {
      if (this.busy || !(await this.upToDate())) return; this.replacing = true; const old = this.state.progress;
      try { if (this.temporary) return; await this.M.saveState(this.state); if (this.kind === "old") this.wrote(old); const next = await make(); if (!next) return; knowing(next.progress, old); this.goOnWith(next); ideal = new Set(of(next.progress).has); this.sync.localSaved(); tally("replaced by the student"); return true; }
      catch (e) { if (this.kind === "old" && /signed out/.test(e.message)) return; if (!/another tab|no saved backup/.test(e.message)) bad(`${this.kind}: error while replacing`, e.stack); } finally { this.replacing = false; this.ended(); }
    }
    reset() { return this.replace(async () => { const f = this.fresh(); await this.M.resetState(f); return f; }); }
    restore() { return this.replace(() => this.M.restoreBackup()); }
    import() { return this.replace(() => { const p = structuredClone(this.M.makePortableProgress(this.state.progress)), l = of(this.state.progress); p.updatedAt = TODAY - 1e6 - ++imports; lineage.set(p.updatedAt, { has: new Set([...l.has].slice(0, 2)), knows: new Set() }); return this.M.replaceState(p, "import" + imports); }); }
    async signIn() {
      if (this.busy || this.replacing || this.signing || this.sync.account || !(await this.upToDate())) return;
      this.signing = true; try { const a = await this.sync.signIn(pick(CODES)); void this.sync.afterSignIn(a).then(() => this.kind === "new" && this.catchUp()); tally("sign-ins"); } catch (e) { if (/another tab. Try/.test(e.message)) void this.catchUp(); else if (e.kind !== "offline") throw e; } finally { this.signing = false; }
    }
    async signOut() {
      if (this.busy || this.replacing || !this.sync.account || !(await this.upToDate())) return; this.replacing = true; const code = this.sync.account.code, temporary = this.temporary; let r;
      try { r = await this.sync.signOut(false); } finally { this.replacing = false; this.ended(); } if (!r.ok) return tally("sign-out refused");
      if (!temporary) { const lost = minus(ideal, of(server[code].p).has, of(server[code].p).knows); if (lost.length) { if (this === oldPage) tally("1.6.0 signs out over practice that is not online (accepted)"); else bad(`${this.kind}: a sign-out drops practice`, `${this.name}: ${lost}`); } ideal = new Set(); }
      this.goOnWith(this.fresh()); tally("sign-outs");
    }
    async answerPrompt() {
      const o = this.prompt, student = this.promptFor, same = () => this.sync.account === student; this.prompt = undefined; if (!(await this.upToDate()) || !same()) return; const p = o.progress;
      try { if (rnd() < 0.5) await this.sync.useOnlineCopy(o); else { knowing(this.state.progress, p); if (!this.temporary) await this.M.saveBackup(p, same); if (!same()) return; await this.sync.keepLocalCopy(o); } } catch { /* shown to the student */ }
    }
  }

  let oldPage; const openNew = async (name) => { const kind = mode === "old" ? "old" : "new", t = new Tab(await moduleOf(kind), kind, name); await t.load(); if (kind === "new") blocked = true; await settle(); return t; };
  try {
    oldPage = new Tab(await moduleOf("old"), "old", "O"); await oldPage.load(); active = oldPage;
    if (rnd() < 0.6) { if (rnd() < 0.4) { void oldPage.signIn(); await advance(9000); } const opening = oldPage.start("derivatives"); await advance(1000); await opening; for (let i = Math.floor(rnd() * 4); i--; ) { await oldPage.next(); await settle(); } } oldPage.hide(); await settle(); say("O was open");
    active = await openNew("A"); say("A opens"); await openNew("B"); say("B opens");
    for (let step = 0; step < 34; step++) {
      const x = rnd(); let what;
      if (x < 0.3) { const to = pick(tabs.filter((t) => t !== active)); if (rnd() < 0.9) active.hide(); if (rnd() < 0.3) await settle(); active = to; const looks = rnd() < 0.92; if (looks) void to.catchUp(); what = `to ${to.name}${looks ? "" : " (no event)"}`; }
      else if (x < 0.34 && active !== oldPage) { active.hide(); if (rnd() < 0.5) await settle(); active.dead = true; tabs = tabs.filter((t) => t !== active); const name = active.name; await settle(); active = await openNew(name); what = `${name} closes and opens again`; }
      else if (x < 0.38) { online = !online; if (online) tabs.forEach((t) => t.sync.retry()); what = online ? "online" : "offline"; }
      else {
        const t = rnd() < 0.1 ? pick(tabs) : active, y = BUSY && rnd() < 0.35 ? 0.99 : rnd(), act = t.prompt && y < 0.6 ? "answerPrompt" : y < 0.36 ? "check" : y < 0.6 ? "next" : y < 0.67 ? "hint" : y < 0.74 ? "draft" : y < 0.8 ? "start" : y < 0.83 ? "reset" : y < 0.86 ? "import" : y < 0.89 ? "restore" : t.sync.account ? "signOut" : "signIn";
        void t[act](act === "start" ? pick(["derivatives", "integrals"]) : undefined)?.catch((e) => bad(`${t.kind}: error in ${act}`, e.stack)); what = `${t.name} ${act}`;
      }
      if (rnd() < 0.85) await settle(); await advance(pick([0, 100, 700, 2500, 7000])); await settle(); say(what);
      const latest = R.get("latest")?.progress, has = of(latest).has;
      if (minus(ideal, has).length) { bad(`practice is lost on the device (${mode})`, `${minus(ideal, has)} after "${what}"`); ideal = new Set(has); }
      else if (minus(has, ideal).length) { bad(`replaced progress comes back (${mode})`, `${minus(has, ideal)} after "${what}"`); ideal = new Set(has); }
      if (blocked && mode === "new" && !(R.get("latest") && !R.get("pre-migration")) && !log.some((l) => l === "O signOut")) bad("a page of 1.6.0 can save", what);
    }
    // In the end every tab comes to the front once, and the device and the account agree.
    online = true; for (const t of tabs) if (t !== oldPage) { await t.catchUp(); t.sync.retry(); await advance(20000); } const front = tabs.find((t) => t !== oldPage); await front.catchUp(); await advance(20000); await settle();
    const code = R.get("latest-account")?.code; if (code && mode === "new" && !tabs.some((t) => t.prompt)) { const off = minus(ideal, of(server[code].p).has); if (off.length) { counts["not online in the end"] = (counts["not online in the end"] ?? 0) + 1; examples["not online in the end"] ??= `history ${run}: ${off}\n      ${log.slice(-16).join(" > ")}`; } }
  } catch (e) { bad("exception", e.stack); }
}
console.log(JSON.stringify({ seed, runs, mode, seen, faults: counts }));
for (const k in examples) console.log("*", k, "\n     ", examples[k]);
