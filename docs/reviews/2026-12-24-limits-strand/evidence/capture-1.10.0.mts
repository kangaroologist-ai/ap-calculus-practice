// Practice on the released code of 1.10.0, frozen as fixtures: a saved state (format 4, 48 skills) and its progress code (profile 6, with check-ins and the week).
// Run once, from a checkout of 680a7a7: node --import tsx capture-1.10.0.mts <that checkout> <folder for the fixtures>
import { writeFileSync } from "node:fs";
const [root, out] = process.argv.slice(2);
const load = (name: string) => import(`${root}/src/${name}.ts`);
const { chooseNext, finishQuestion, freshProgress, recordHint, recordOutcome, showSession } = await load("progress");
const { encodeProgress, makePortableProgress } = await load("transfer");
let clock = Date.UTC(2026, 11, 7, 1, 0, 0), seed = 11;
Date.now = () => clock;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
Math.random = random;
const config = { schemaVersion: 1, revision: "2026-10-21-1", initialUnlockedLevel: 1, disabledFamilies: ["parametric", "vector", "polar"], sessionLength: 12 };
const session = (strand: string) => ({ strand, config: structuredClone(config), completed: 0, independent: 0, assisted: 0, skipped: 0, finished: false }) as any;
const state: any = { version: 1, progress: freshProgress(config, clock) };
const pick = (s: any) => { const next = chooseNext(state.progress, s.config, s.strand); s.current = { ...next, draft: next.question.answers.map(() => ""), hintsUsed: 0, recorded: false, closed: false }; };
const sessions: any = { derivatives: session("derivatives"), integrals: session("integrals") };
for (const s of Object.values(sessions)) pick(s);
for (let i = 0; i < 260; i++) {
  const s = sessions[Math.floor(i / 13) % 2 ? "integrals" : "derivatives"];
  showSession(state, s);
  clock += 45_000 + Math.floor(random() * 60_000) + (i % 40 === 39 ? 15 * 3_600_000 : 0);
  const kind = random();
  if (kind < 0.05) finishQuestion(state, true);
  else {
    if (kind < 0.12) recordHint(state.progress, s.current, config, clock);
    recordOutcome(state.progress, s.current, config, kind < 0.24 ? { status: "incorrect", feedbackCode: "different" } : { status: "correct", evidence: "numeric" }, clock);
    s.current.verdict = { status: "correct", evidence: "numeric" };
    finishQuestion(state, true);
  }
  if (s.finished) throw Error("practice paused");
  try { pick(s); } catch { clock += 26 * 3_600_000; pick(s); }
}
state.session.current.draft = ["x^2"];
const p = state.progress;
console.log({ format: p.formatVersion, skillCount: p.skillCount, unlocked: p.unlocked, started: Object.keys(p.skills).length, passed: Object.values<any>(p.skills).filter((s) => s.basic.passed).length, repair: Object.values<any>(p.skills).filter((s) => s.basic.repair).length, sequence: p.sequence, open: state.session.strand, parked: Object.keys(state.parked), checkIns: p.checkIns, week: p.week });
writeFileSync(`${out}/local-state-1.10.0.json`, `${JSON.stringify(state, null, 2)}\n`);
writeFileSync(`${out}/dsp2-profile6-48.txt`, `${encodeProgress(makePortableProgress(p, clock))}\n`);
