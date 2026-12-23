import { readFileSync, writeFileSync } from "node:fs";
import { strToU8, zlibSync } from "fflate";
import { skillsOf } from "../src/catalog";
import { generateQuestion } from "../src/questions";
import {
  checksum,
  encodeProgress,
  makePortableProgress,
  type PortableProgress,
} from "../src/transfer";
import { migrateProgress } from "../src/migrate";
import { questionFingerprint } from "../src/question-identity";
import type { Question } from "../src/types";

const SKILLS = skillsOf("derivatives");

/**
 * Runs once, by hand, to freeze samples of formats the CURRENT code produces.
 * The four files this writes are committed fixtures, not generated output:
 * every later step must keep reading them. Do not rerun this script to
 * "refresh" them — that would defeat the point of freezing a legacy format.
 */

const FIXTURES = (name: string) => new URL(`../tests/fixtures/${name}`, import.meta.url);
const raw = JSON.parse(
  readFileSync(FIXTURES("compact-full-snapshot.json"), "utf8"),
) as PortableProgress;

// Profile 3 and the format-2 local state are the last samples of the formats
// before the mastery fields. Captured together so this command exits before
// the original frozen-fixture block below can rewrite any of its four outputs.
if (process.argv.includes("--profile3-only")) {
  // The compact-full-snapshot fixture is format 1, so the current encoder
  // receives it after the registered v1 → v2 migration, like every import.
  const snapshot = migrateProgress(raw).progress;
  writeFileSync(
    FIXTURES("dsp2-profile3.txt"),
    `${encodeProgress(makePortableProgress(snapshot, raw.exportedAt))}\n`,
  );

  const state = JSON.parse(
    readFileSync(FIXTURES("local-state-v1-q2.json"), "utf8"),
  ) as { progress: Record<string, any> };
  const progress = migrateProgress(state.progress).progress as Record<string, any>;
  // The v1 source seeds every skill as Basic passed and none Ready or in
  // repair, so set the two missing kinds explicitly on named skills.
  progress.skills.power.basic = { streak: 2, passed: true, repair: false };
  progress.skills.power.mix = { streak: 2, passed: true, repair: false };
  progress.skills.sum.basic = { streak: 0, passed: false, repair: true };
  progress.skills.sum.mix = { streak: 0, passed: false, repair: false };
  writeFileSync(
    FIXTURES("local-state-v2.json"),
    `${JSON.stringify({ version: 1, progress }, null, 2)}\n`,
  );

  console.log(
    "Captured tests/fixtures/dsp2-profile3.txt and tests/fixtures/local-state-v2.json",
  );
  process.exit(0);
}

// Phase 2 fixtures are captured separately so this command exits before the
// original frozen-fixture block below can rewrite any of its four outputs.
if (process.argv.includes("--phase2-only")) {
  writeFileSync(
    FIXTURES("dsp2-profile2.txt"),
    `${encodeProgress(makePortableProgress(raw, raw.exportedAt))}\n`,
  );

  function normalizeQ2(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(normalizeQ2);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        key === "q" && typeof child === "string"
          ? questionFingerprint(child)
          : normalizeQ2(child),
      ]),
    );
  }

  const state = JSON.parse(
    readFileSync(FIXTURES("local-state-v1.json"), "utf8"),
  ) as { progress: Record<string, any>; session?: { current?: { question: Question } } };
  state.progress = normalizeQ2(state.progress) as Record<string, any>;
  state.progress.formatVersion = 1;
  if (!state.session?.current)
    throw Error("The frozen local-state fixture has no current question.");
  state.session.current.question = generateQuestion("implicit", "fixture", 0);
  writeFileSync(
    FIXTURES("local-state-v1-q2.json"),
    `${JSON.stringify(state, null, 2)}\n`,
  );

  console.log(
    "Captured tests/fixtures/dsp2-profile2.txt and tests/fixtures/local-state-v1-q2.json",
  );
  process.exit(0);
}

// DSP2, compact profile 1: today's export format for the frozen snapshot.
writeFileSync(
  FIXTURES("dsp2-profile1.txt"),
  `${encodeProgress(makePortableProgress(raw, raw.exportedAt))}\n`,
);

// DSP1: the legacy zlib(JSON(full snapshot)) format DSP2 replaced. DSP1 never
// fingerprinted evidence, so this keeps all 5 raw question signatures per
// skill, exactly as an old export would have.
function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const n of bytes) s += String.fromCharCode(n);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const dsp1Body = base64url(zlibSync(strToU8(JSON.stringify(raw)), { level: 9 }));
writeFileSync(FIXTURES("dsp1.txt"), `DSP1.${checksum(dsp1Body)}.${dsp1Body}\n`);

// A formatVersion-1 IndexedDB record, as an app running the current code
// would have saved it mid-session: the portable snapshot minus exportedAt,
// plus a question in progress.
const { exportedAt: _exportedAt, ...progress } = raw;
const config = JSON.parse(
  readFileSync(new URL("../public/practice-config.json", import.meta.url), "utf8"),
);
writeFileSync(
  FIXTURES("local-state-v1.json"),
  `${JSON.stringify(
    {
      version: 1,
      progress,
      session: {
        config,
        completed: 3,
        independent: 2,
        assisted: 1,
        skipped: 0,
        finished: false,
        current: {
          question: generateQuestion("implicit", "fixture", 0),
          draft: [""],
          hintsUsed: 0,
          recorded: false,
          closed: false,
          reason: "New skill",
        },
      },
    },
    null,
    2,
  )}\n`,
);

// Golden generator output: every skill x template 0/1 x 20 seeds, trimmed to
// the fields a later step compares against. Steps, hints, and the generator
// version string are left out on purpose — later steps legitimately change
// notation there, and this fixture must not force them to stay byte-identical.
function pickGolden(q: Question) {
  return {
    id: q.id,
    seed: q.seed,
    template: q.template,
    family: q.family,
    level: q.level,
    primarySkill: q.primarySkill,
    supportingSkills: q.supportingSkills,
    title: q.title,
    prompt: q.prompt,
    source: q.source,
    answers: q.answers,
    labels: q.labels,
    domain: q.domain,
    domainText: q.domainText,
    hintMath: q.hintMath,
    signature: q.signature,
  };
}
const golden = SKILLS.flatMap((s) =>
  [0, 1].flatMap((t) =>
    Array.from({ length: 20 }, (_, i) =>
      pickGolden(generateQuestion(s.id, `golden:${s.id}:${t}:${i}`, t)),
    ),
  ),
);
writeFileSync(FIXTURES("generator-1.1.0.json"), `${JSON.stringify(golden)}\n`);

console.log(
  "Captured tests/fixtures/dsp2-profile1.txt, dsp1.txt, local-state-v1.json, generator-1.1.0.json",
);
