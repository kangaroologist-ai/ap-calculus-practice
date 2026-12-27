import { STRANDS, skillById } from "./catalog";
import { seedMastery } from "./mastery";
import { NewerProgressError } from "./migrate";
import { checkInsOf, lineReady, type LineState, type Progress, type SkillState } from "./progress";
import type { CheckIns, Week } from "./streak";
import type { PortableProgress } from "./transfer";

// Each tuple profile permanently owns its identity and skill-index order.
const CARD_KEYS = [
  "due",
  "stability",
  "difficulty",
  "elapsed_days",
  "scheduled_days",
  "reps",
  "lapses",
  "learning_steps",
  "state",
  "last_review",
] as const;
const STATE_KEYS = [
  "needsRemediation",
  "failureStreak",
  "lastFailureAt",
  "otherSinceFailure",
  "extraPracticeGiven",
  "lastSeen",
] as const;
const PROFILE1_SKILLS = Object.freeze([
  "constant",
  "power",
  "sum",
  "root",
  "exp",
  "log",
  "sin",
  "cos",
  "tan",
  "cot",
  "sec",
  "csc",
  "asin",
  "acos",
  "atan",
  "product",
  "quotient",
  "chain",
  "nested",
  "mixed",
  "implicit",
  "inverse",
  "higher",
  "parametric",
  "vector",
  "polar",
]);
const PROFILE2_SKILLS = Object.freeze([
  "constant",
  "power",
  "sum",
  "root",
  "exp",
  "log",
  "sin",
  "cos",
  "tan",
  "cot",
  "sec",
  "csc",
  "asin",
  "acos",
  "atan",
  "product",
  "quotient",
  "chain",
  "nested",
  "mixed",
  "implicit",
  "inverse",
  "higher",
  "parametric",
  "vector",
  "polar",
]);
const PROFILE1_IDENTITY = Object.freeze({
  curriculumVersion: "ap-derivatives-1",
  schedulerPackageVersion: "5.4.2",
  fsrsAlgorithmVersion: "v5.4.2 using FSRS-6.0",
  parametersJson:
    '{"request_retention":0.9,"maximum_interval":180,"w":[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542],"enable_fuzz":false,"enable_short_term":true,"learning_steps":["1m","10m"],"relearning_steps":["10m"]}',
});
const PROFILE2_IDENTITY = Object.freeze({
  curriculumVersion: "ap-derivatives-1",
  schedulerPackageVersion: "5.4.2",
  fsrsAlgorithmVersion: "v5.4.2 using FSRS-6.0",
  parametersJson:
    '{"request_retention":0.9,"maximum_interval":180,"w":[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542],"enable_fuzz":false,"enable_short_term":true,"learning_steps":["1m","10m"],"relearning_steps":["10m"]}',
});
const PROFILE3_IDENTITY = Object.freeze({
  curriculumVersion: "ap-derivatives-2",
  schedulerPackageVersion: "5.4.2",
  fsrsAlgorithmVersion: "v5.4.2 using FSRS-6.0",
  parametersJson:
    '{"request_retention":0.9,"maximum_interval":180,"w":[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542],"enable_fuzz":false,"enable_short_term":true,"learning_steps":["1m","10m"],"relearning_steps":["10m"]}',
});
const PROFILE3_SKILLS = PROFILE2_SKILLS;
const PROFILE4_SKILLS = Object.freeze([
  "constant",
  "power",
  "sum",
  "root",
  "exp",
  "log",
  "sin",
  "cos",
  "product",
  "quotient",
  "tan",
  "cot",
  "sec",
  "csc",
  "combine",
  "chain",
  "mixed",
  "implicit",
  "inverse",
  "asin",
  "acos",
  "atan",
  "higher",
  "nested",
  "abstract",
  "parametric",
  "vector",
  "polar",
]);
const PROFILE4_IDENTITY = Object.freeze({
  curriculumVersion: "ap-derivatives-3",
  schedulerPackageVersion: "5.4.2",
  fsrsAlgorithmVersion: "v5.4.2 using FSRS-6.0",
  parametersJson:
    '{"request_retention":0.9,"maximum_interval":180,"w":[0.212,1.2931,2.3065,8.2956,6.4133,0.8334,3.0194,0.001,1.8722,0.1666,0.796,1.4835,0.0614,0.2629,1.6483,0.6014,1.8729,0.5425,0.0912,0.0658,0.1542],"enable_fuzz":false,"enable_short_term":true,"learning_steps":["1m","10m"],"relearning_steps":["10m"]}',
});

// Profiles 5 and 6 carry the length of this list. A later page adds skills at the
// end only: a longer list is refused as newer, and a shorter one stays readable.
const PROFILE5_SKILLS: readonly string[] = Object.freeze([
  ...PROFILE4_SKILLS,
  "int.power",
  "int.exp",
  "int.log",
  "int.trig",
  "int.arc",
  "int.sum",
  "int.linear",
  "int.sub",
  "int.sub-fn",
  "int.sub-log",
  "int.sub-back",
  "int.def",
  "int.def-sub",
  "int.parts",
  "int.parts-ln",
  "int.divide",
  "int.square",
  "int.partial",
  "int.imp-inf",
  "int.imp-point",
  "lim.sub",
  "lim.piece",
  "lim.pole",
  "lim.pole-fn",
  "lim.factor",
  "lim.frac",
  "lim.conj",
  "lim.abs",
  "lim.sin",
  "lim.squeeze",
  "lim.cont",
  "lim.inf",
  "lim.inf-root",
  "lim.inf-exp",
  "lim.diff",
  "lim.lhop",
]);
const PROFILE5_IDENTITY = Object.freeze({
  ...PROFILE4_IDENTITY,
  curriculumVersion: "ap-calculus-1",
});

interface ProfileIdentity {
  curriculumVersion: string;
  schedulerPackageVersion: string;
  fsrsAlgorithmVersion: string;
  parametersJson: string;
}
interface Profile {
  skills: readonly string[];
  identity: ProfileIdentity;
  format: "full" | "q2-hex" | "lines" | "mastery" | "strands" | "check-ins";
}

function arr(value: unknown, length?: number): unknown[] {
  if (!Array.isArray(value) || (length !== undefined && value.length !== length))
    throw Error("Invalid compact progress data.");
  return value;
}
function int(value: unknown, max: number): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > max
  )
    throw Error("Invalid compact index.");
  return value;
}
function bool(value: unknown): boolean {
  return int(value, 1) === 1;
}
function dayInt(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value))
    throw Error("Invalid compact practice days.");
  return value;
}
function dayKey(day: number): string {
  const date = new Date(day * 86400000);
  if (!Number.isFinite(date.getTime()))
    throw Error("Invalid compact practice days.");
  const key = date.toISOString().slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(key) ||
    Date.parse(`${key}T00:00:00.000Z`) / 86400000 !== day
  )
    throw Error("Invalid compact practice days.");
  return key;
}
function dayNumber(key: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key))
    throw Error("Invalid compact practice days.");
  const timestamp = Date.parse(`${key}T00:00:00.000Z`);
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== key
  )
    throw Error("Invalid compact practice days.");
  return timestamp / 86400000;
}
function decodeDays(value: unknown): Record<string, number> | undefined {
  if (value === null) return undefined;
  const encoded = arr(value);
  if (encoded.length === 0) return {};
  if (encoded.length % 2 !== 0) throw Error("Invalid compact practice days.");
  const firstDay = dayInt(encoded[0]);
  const firstCount = encoded[1];
  const pairs: unknown[][] = [];
  for (let i = 2; i < encoded.length; i += 2)
    pairs.push([encoded[i], encoded[i + 1]]);
  const days: Record<string, number> = { [dayKey(firstDay)]: int(firstCount, 1e9) };
  let day = firstDay;
  for (const [rawDelta, rawCount] of pairs) {
    const delta = dayInt(rawDelta);
    if (delta < 1 || delta > 36500)
      throw Error("Invalid compact practice day delta.");
    day += delta;
    if (Object.keys(days).length >= 31)
      throw Error("Invalid compact practice days.");
    days[dayKey(day)] = int(rawCount, 1e9);
  }
  return days;
}
function encodeDays(days?: Record<string, number>): unknown {
  if (days === undefined) return null;
  const entries = Object.entries(days)
    .map(([key, count]) => [dayNumber(key), count] as const)
    .sort(([a], [b]) => a - b);
  if (entries.length === 0) return [];
  // [firstDay, count, Δday, count, …]: flat pairs avoid per-day brackets.
  const flat: unknown[] = [entries[0][0], entries[0][1]];
  for (let i = 1; i < entries.length; i += 1) {
    const delta = entries[i][0] - entries[i - 1][0];
    if (!Number.isSafeInteger(delta) || delta < 1 || delta > 36500)
      throw Error("Invalid compact practice day delta.");
    flat.push(delta, entries[i][1]);
  }
  return flat;
}
// The progress format that each kind of profile decodes to.
const PROFILE_FORMATS = {
  full: 1,
  "q2-hex": 1,
  lines: 2,
  mastery: 3,
  strands: 4,
  // Format 4 with the check-ins and the week, which a page of 1.9 cannot read from a code.
  "check-ins": 4,
} as const;
// One level for each strand, in the order of STRANDS. A code from a page with
// fewer strands is shorter; the migration fills in the rest.
function decodeLevels(value: unknown): Record<string, unknown> {
  const levels = arr(value);
  if (levels.length < 1 || levels.length > STRANDS.length)
    throw Error("Invalid compact levels.");
  return Object.fromEntries(levels.map((level, i) => [STRANDS[i], level]));
}
function decodeCheckIns(value: unknown): CheckIns {
  const [run, last, missed, longest, total] = arr(value, 5);
  return {
    run: int(run, 1e9),
    ...(last === null ? {} : { last: dayKey(dayInt(last)) }),
    missed: int(missed, 2),
    longest: int(longest, 1e9),
    total: int(total, 1e9),
  };
}
const encodeCheckIns = ({ run, last, missed, longest, total }: CheckIns) => [
  run,
  last === undefined ? null : dayNumber(last),
  missed,
  longest,
  total,
];
// [day, solved, at, skill, count, skill, count, …]
function decodeWeek(value: unknown, skill: (index: unknown) => string): Week {
  const [day, solved, at, ...counts] = arr(value);
  if (counts.length % 2 !== 0) throw Error("Invalid compact week.");
  const unlearned: Record<string, number> = {};
  for (let i = 0; i < counts.length; i += 2)
    unlearned[skill(counts[i])] = int(counts[i + 1], 10);
  return {
    day: dayKey(dayInt(day)),
    solved: int(solved, 1e9),
    at: int(at, 1e15),
    unlearned,
  };
}
const encodeWeek = (
  { day, solved, at, unlearned }: Week,
  list: readonly string[],
) => [
  dayNumber(day),
  solved,
  at,
  ...Object.entries(unlearned).flatMap(([id, count]) => [list.indexOf(id), count]),
];
function decodeProfile(value: unknown[], profile: Profile): unknown {
  const checkIns = profile.format === "check-ins",
    strands = profile.format === "strands" || checkIns;
  const a = arr(value, checkIns ? 14 : strands ? 12 : 11);
  const exportedAt = a[1];
  if (
    typeof exportedAt !== "number" ||
    !Number.isFinite(exportedAt) ||
    typeof a[2] !== "number" ||
    !Number.isFinite(a[2])
  )
    throw Error("Invalid compact timestamps.");
  const dictionary = arr(a[7]);
  if (
    // One signature for each line of each skill, and the recent questions.
    dictionary.length >
      (strands ? 2 * profile.skills.length + 10 : 140) ||
    dictionary.some(
      (entry) =>
        typeof entry !== "string" ||
        (profile.format === "full"
          ? entry.length > 4096
          : !/^[a-f0-9]{8}$/.test(entry)),
    )
  )
    throw Error("Invalid compact signatures.");
  const signature = (index: unknown) => {
    const entry = dictionary[int(index, dictionary.length - 1)] as string;
    return profile.format === "full" ? entry : `q2:${entry}`;
  };
  const skill = (index: unknown) => profile.skills[int(index, profile.skills.length - 1)];
  const skills: Progress["skills"] = {};
  const rows = arr(a[10]);
  if (rows.length > profile.skills.length) throw Error("Too many skills.");
  const masteryFormat = profile.format === "mastery" || strands;
  const lineFormat = profile.format === "lines" || masteryFormat;
  for (const raw of rows) {
    const row = arr(raw, lineFormat ? (masteryFormat ? 10 : 8) : 9),
      id = skill(row[0]);
    if (skills[id]) throw Error("Duplicate skill.");
    const cardValues = arr(row[1], 10),
      card: Record<string, number> = {};
    CARD_KEYS.forEach((key, i) => {
      const number = cardValues[i];
      if (key === "last_review" && number === null) return;
      if (typeof number !== "number" || !Number.isFinite(number))
        throw Error("Invalid compact card.");
      card[key] = number;
    });
    if (lineFormat) {
      const line = (rawLine: unknown) => {
        const l = arr(rawLine, 5);
        const decoded: Record<string, unknown> = {
          streak: int(l[0], 2),
          passed: bool(l[1]),
          repair: bool(l[2]),
        };
        if (bool(l[3])) decoded.legacy = true;
        if (l[4] !== -1) decoded.lastQ = signature(l[4]);
        return decoded;
      };
      const state: Record<string, unknown> = {
        card,
        basic: line(row[2]),
        mix: line(row[3]),
        failureStreak: row[4],
        otherSinceFailure: row[5],
        extraPracticeGiven: bool(row[6]),
        lastSeen: row[7],
      };
      if (masteryFormat) {
        state.mastery = int(row[8], 1000) / 1000;
        state.observations = int(row[9], 1e9);
      }
      skills[id] = state as unknown as SkillState;
      continue;
    }
    const evidence = arr(row[2]);
    if (evidence.length > 5) throw Error("Invalid compact evidence.");
    const state: Record<string, unknown> = {
      card,
      recent: evidence.map((rawEvidence) => {
        const entry = arr(rawEvidence, 3);
        return {
          q: signature(entry[0]),
          template: int(entry[1], 1),
          correct: bool(entry[2]),
        };
      }),
    };
    STATE_KEYS.forEach((key, i) => {
      state[key] =
        key === "needsRemediation" || key === "extraPracticeGiven"
          ? bool(row[i + 3])
          : row[i + 3];
    });
    skills[id] = state as unknown as SkillState;
  }
  const identity = profile.identity;
  const progress: Record<string, unknown> = {
    formatVersion: PROFILE_FORMATS[profile.format],
    curriculumVersion: identity.curriculumVersion,
    schedulerPackageVersion: identity.schedulerPackageVersion,
    fsrsAlgorithmVersion: identity.fsrsAlgorithmVersion,
    fsrsParameters: JSON.parse(identity.parametersJson),
    exportedAt,
    updatedAt: a[2],
    ...(strands
      ? { unlocked: decodeLevels(a[3]), skillCount: a[11] }
      : { unlockedLevel: a[3] }),
    sequence: a[4],
    skills,
    recentQuestionSignatures: arr(a[8]).map(signature),
    pendingDiagnostics: arr(a[9]).map(skill),
  };
  if (checkIns) {
    progress.checkIns = decodeCheckIns(a[12]);
    if (a[13] !== null) progress.week = decodeWeek(a[13], skill);
  }
  if (a[5] !== null) progress.streak = a[5];
  if (a[6] !== null)
    progress.practiceDays =
      profile.format === "full" ? a[6] : decodeDays(a[6]);
  return progress;
}
// Row of profiles 4 to 6: [skill, card[10], basic, mix, failureStreak,
// otherSinceFailure, extraPracticeGiven, lastSeen, mastery‰, observations];
// a line is [streak, passed, repair, legacy, lastQ index or -1].
function encodeProfile6(
  progress: PortableProgress,
  list: readonly string[],
): unknown[] {
  const signatures: string[] = [];
  const signature = (value: string) => {
    if (!/^q2:[a-f0-9]{8}$/.test(value))
      throw Error("Invalid compact signature.");
    const encoded = value.slice(3);
    let index = signatures.indexOf(encoded);
    if (index < 0) {
      index = signatures.length;
      signatures.push(encoded);
    }
    return index;
  };
  const line = (l: LineState) => [
    l.streak,
    l.passed ? 1 : 0,
    l.repair ? 1 : 0,
    l.legacy ? 1 : 0,
    l.lastQ === undefined ? -1 : signature(l.lastQ),
  ];
  const skills = Object.entries(progress.skills).map(([id, state]) => {
    const skillIndex = list.indexOf(id);
    if (skillIndex < 0) throw Error("Unknown skill in compact progress.");
    // An old in-memory state without an estimate seeds by the same rule as
    // the migration, so an export never drops a skill's mastery.
    const mastery =
      state.mastery ??
      seedMastery({
        level: skillById(id).level,
        ready: lineReady(state.basic) && lineReady(state.mix),
        passed: !!state.basic.passed,
        repair: !!state.basic.repair || !!state.mix.repair,
      });
    return [
      skillIndex,
      CARD_KEYS.map((key) => state.card[key] ?? null),
      line(state.basic),
      line(state.mix),
      state.failureStreak,
      state.otherSinceFailure,
      state.extraPracticeGiven ? 1 : 0,
      state.lastSeen,
      Math.round(mastery * 1000),
      state.observations ?? 0,
    ];
  });
  const recent = progress.recentQuestionSignatures.map(signature);
  return [
    LATEST_PROFILE,
    progress.exportedAt,
    progress.updatedAt,
    STRANDS.map((strand) => progress.unlocked[strand]),
    progress.sequence,
    progress.streak ?? null,
    encodeDays(progress.practiceDays),
    signatures,
    recent,
    progress.pendingDiagnostics.map((id) => list.indexOf(id)),
    skills,
    list.length,
    encodeCheckIns(checkInsOf(progress)),
    progress.week ? encodeWeek(progress.week, list) : null,
  ];
}

export const LATEST_PROFILE = 6;
export const LATEST_PROFILE_SKILLS = PROFILE5_SKILLS;
const PROFILES = Object.freeze<Record<number, Profile>>({
  1: { skills: PROFILE1_SKILLS, identity: PROFILE1_IDENTITY, format: "full" },
  2: { skills: PROFILE2_SKILLS, identity: PROFILE2_IDENTITY, format: "q2-hex" },
  3: { skills: PROFILE3_SKILLS, identity: PROFILE3_IDENTITY, format: "lines" },
  4: { skills: PROFILE4_SKILLS, identity: PROFILE4_IDENTITY, format: "mastery" },
  5: { skills: PROFILE5_SKILLS, identity: PROFILE5_IDENTITY, format: "strands" },
  6: { skills: PROFILE5_SKILLS, identity: PROFILE5_IDENTITY, format: "check-ins" },
});

function assertProfileIdentity(progress: PortableProgress, profile: Profile) {
  const identity = profile.identity;
  if (
    progress.curriculumVersion !== identity.curriculumVersion ||
    progress.schedulerPackageVersion !== identity.schedulerPackageVersion ||
    progress.fsrsAlgorithmVersion !== identity.fsrsAlgorithmVersion ||
    JSON.stringify(progress.fsrsParameters) !== identity.parametersJson
  )
    throw Error(`Progress identity does not match compact profile ${LATEST_PROFILE}.`);
}

// Only the latest profile encodes. A test passes a longer list, to measure the
// code of a page with more skills.
export function packProgress(
  progress: PortableProgress,
  list: readonly string[] = PROFILE5_SKILLS,
): unknown[] {
  assertProfileIdentity(progress, PROFILES[LATEST_PROFILE]);
  return encodeProfile6(progress, list);
}

export function unpackProgress(
  value: unknown,
  list: readonly string[] = PROFILE5_SKILLS,
): unknown {
  const a = arr(value);
  const version = a[0];
  const profile = typeof version === "number" ? PROFILES[version] : undefined;
  // Both carry the length of the skill list.
  const grows = version === 5 || version === LATEST_PROFILE;
  const newer =
    typeof version === "number" &&
    (version > LATEST_PROFILE || (grows && int(a[11], 1e4) > list.length));
  if (newer)
    throw new NewerProgressError(
      "This code was made by a newer version of the app. Reload the page to update, then try again.",
    );
  if (!profile) throw Error("Unsupported compact progress profile.");
  return decodeProfile(
    a,
    grows ? { ...profile, skills: list } : profile,
  );
}
