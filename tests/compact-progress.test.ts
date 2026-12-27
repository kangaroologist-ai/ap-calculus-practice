import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { strToU8, zlibSync } from "fflate";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { SKILLS } from "../src/catalog";
import { checkInsFrom } from "../src/streak";
import {
  LATEST_PROFILE,
  LATEST_PROFILE_SKILLS,
  packProgress,
  unpackProgress,
} from "../src/compact-progress";
import { migrateProgress, NewerProgressError } from "../src/migrate";
import {
  decodeProgress,
  encodeProgress,
  qrErrorCorrection,
  QrCollector,
  checksum,
  splitIntoQrFrames,
  validateSnapshot,
  type PortableProgress,
} from "../src/transfer";
import { questionFingerprint } from "../src/question-identity";

const rawSnapshot = JSON.parse(
  readFileSync(new URL("./fixtures/compact-full-snapshot.json", import.meta.url), "utf8"),
) as Record<string, any>;
const snapshot = {
  ...migrateProgress(rawSnapshot).progress,
  exportedAt: rawSnapshot.exportedAt,
} as PortableProgress;
const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

function decodeRenderedQr(frame: string): string {
  const qr = QRCode.create(frame, { errorCorrectionLevel: qrErrorCorrection(frame) });
  const scale = 3;
  const size = qr.modules.size;
  const width = (size + 8) * scale;
  const pixels = new Uint8ClampedArray(width * width * 4);
  pixels.fill(255);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1)
      if (qr.modules.get(y, x))
        for (let dy = 0; dy < scale; dy += 1)
          for (let dx = 0; dx < scale; dx += 1) {
            const i = (((y + 4) * scale + dy) * width + (x + 4) * scale + dx) * 4;
            pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
          }
  const data = jsQR(pixels, width, width)?.data;
  if (!data) throw new Error("QR image did not decode.");
  return data;
}

describe("full compact progress transfer fixture", () => {
  it("uses idempotent q2 fingerprints and truncates q1 to the same SHA-256 prefix", () => {
    for (const value of ["", "abc", "微积分🌌".repeat(32)]) {
      const hash = createHash("sha256").update(value, "utf8").digest("hex");
      const expected = `q2:${hash.slice(0, 8)}`;
      const legacy = `q1:${hash.slice(0, 32)}`;
      expect(questionFingerprint(value)).toBe(expected);
      expect(questionFingerprint(legacy)).toBe(expected);
      expect(questionFingerprint(expected)).toBe(expected);
      expect(questionFingerprint(questionFingerprint(value))).toBe(expected);
    }
  });

  it("migrates the 26-skill fixture into line states and retains its 31-day boundary", () => {
    validateSnapshot(snapshot);
    expect(Object.keys(snapshot.skills)).toHaveLength(26);
    expect(Object.values(snapshot.skills).every((s) => !("recent" in s))).toBe(true);
    expect(Object.values(snapshot.skills).every((s) => s.basic && s.mix)).toBe(true);
    expect(Object.values(snapshot.skills).every((s) => s.mastery === 0.82)).toBe(true);
    expect(Object.values(snapshot.skills).every((s) => s.observations === 0)).toBe(true);
    expect(snapshot.pendingDiagnostics).toEqual([]);
    expect(Object.keys(snapshot.practiceDays ?? {})).toHaveLength(31);
    const portable = validateSnapshot(snapshot);
    for (const skill of Object.values(portable.skills))
      for (const line of [skill.basic, skill.mix])
        if (line.lastQ) expect(line.lastQ).toMatch(/^q2:[a-f0-9]{8}$/);
    expect(portable.recentQuestionSignatures.every((q) => /^q2:[a-f0-9]{8}$/.test(q))).toBe(true);
  });

  it("round-trips all FSRS fields and the full line fixture through DSP2", () => {
    const code = encodeProgress(snapshot);
    const decoded = decodeProgress(code);
    expect(isDeepStrictEqual(decoded, snapshot)).toBe(true);
    expect(code.length).toBeGreaterThan(0);
  });

  it("keeps the latest profile skill table in curriculum order", () => {
    expect(LATEST_PROFILE).toBe(6);
    expect(LATEST_PROFILE_SKILLS).toEqual(SKILLS.map((skill) => skill.id));
  });

  it("imports the frozen DSP1 and profile 1, 2 and 3 fixtures as format-4 snapshots", () => {
    const direct = decodeProgress(fixture("dsp1.txt"));
    const profile1 = decodeProgress(fixture("dsp2-profile1.txt"));
    const profile2 = decodeProgress(fixture("dsp2-profile2.txt"));
    const profile3 = decodeProgress(fixture("dsp2-profile3.txt"));
    expect(direct.formatVersion).toBe(4);
    expect(profile1.formatVersion).toBe(4);
    expect(profile2.formatVersion).toBe(4);
    expect(profile3.formatVersion).toBe(4);
    expect(direct.skills.constant.basic.passed).toBe(true);
    expect(profile1.skills.constant.basic.passed).toBe(true);
    expect(profile2.skills.constant.basic.passed).toBe(true);
    expect(profile3.skills.constant.basic.passed).toBe(true);
    expect(direct.skills.constant.mix).toEqual({ streak: 0, passed: false, repair: false });

    const expectedFromFixture = {
      ...migrateProgress(rawSnapshot).progress,
      exportedAt: rawSnapshot.exportedAt,
    };
    expect(direct).toEqual(expectedFromFixture);
  });

  it("reads a profile 5 code of version 1.9, with the check-ins of the days that it has", () => {
    const old = decodeProgress(fixture("dsp2-profile5.txt"));
    expect(old.practiceDays).toEqual({ "2026-09-14": 6, "2026-09-15": 5, "2026-09-17": 4, "2026-09-18": 9, "2026-09-19": 5 });
    expect(old.checkIns).toEqual({ run: 4, last: "2026-09-19", missed: 2, longest: 4, total: 4 });
    expect(old.week).toBeUndefined();
    expect(decodeProgress(encodeProgress(old))).toEqual(old);
  });

  it("round-trips the check-ins and the week", () => {
    const p = {
      ...snapshot,
      checkIns: { run: 11, last: "2026-09-19", missed: 1, longest: 23, total: 41 },
      week: { day: "2026-09-19", solved: 88, at: 1_789_800_000_123, unlearned: { constant: 10, polar: 3 } },
    };
    expect(decodeProgress(encodeProgress(p))).toEqual(p);
    for (const [at, value] of [[12, [1, null, 0, 1, 1]], [12, [2, 20000, 3, 2, 2]], [12, [3, 20000, 0, 2, 3]], [12, null], [13, [20000, 5, 1, 0]], [13, [20000, 5, 1, 999, 1]], [13, [20000, 5, 1, 0, 11]], [13, [20000, -5, 1]]] as const) {
      const tuple = packProgress(p);
      tuple[at] = value;
      expect(() => migrateProgress(unpackProgress(tuple)), JSON.stringify(value)).toThrow(/Invalid/);
    }
  });

  it("round-trips profile 6 and rejects newer or malformed profile data", () => {
    const tuple = packProgress(snapshot);
    expect(tuple[0]).toBe(6);
    expect(decodeProgress(encodeProgress(snapshot))).toEqual(snapshot);

    expect(() => unpackProgress([99])).toThrow(NewerProgressError);
    expect(() => unpackProgress([99])).toThrow(
      "This code was made by a newer version of the app. Reload the page to update, then try again.",
    );

    const badHex = structuredClone(tuple);
    const dictionary = badHex[7] as unknown[];
    dictionary[0] = "not-hex!";
    expect(() => unpackProgress(badHex)).toThrow(/signatures/i);

    const badStreak = structuredClone(tuple);
    const rows = badStreak[10] as unknown[][];
    (rows[0][2] as unknown[])[0] = 3;
    expect(() => unpackProgress(badStreak)).toThrow(/compact index/i);

    const badMixedPassed = structuredClone(tuple);
    const passedRows = badMixedPassed[10] as unknown[][];
    (passedRows[0][2] as unknown[])[0] = 0;
    (passedRows[0][2] as unknown[])[1] = 0;
    (passedRows[0][2] as unknown[])[2] = 0;
    (passedRows[0][3] as unknown[])[0] = 2;
    (passedRows[0][3] as unknown[])[1] = 1;
    expect(() => migrateProgress(unpackProgress(badMixedPassed))).toThrow(/skill evidence/i);

    const badLastQ = structuredClone(tuple);
    const lastQRows = badLastQ[10] as unknown[][];
    (lastQRows[0][2] as unknown[])[4] = 999;
    expect(() => unpackProgress(badLastQ)).toThrow(/compact index/i);

    const badMastery = structuredClone(tuple);
    (badMastery[10] as unknown[][])[0][8] = 1001;
    expect(() => unpackProgress(badMastery)).toThrow(/compact index/i);

    const badObservations = structuredClone(tuple);
    (badObservations[10] as unknown[][])[0][9] = -1;
    expect(() => unpackProgress(badObservations)).toThrow(/compact index/i);

    const firstDay = Date.parse("2026-09-25T00:00:00.000Z") / 86400000;
    const badFlatDelta = structuredClone(tuple);
    badFlatDelta[6] = [firstDay, 1, 0, 1];
    expect(() => unpackProgress(badFlatDelta)).toThrow(/delta/i);

    const nestedDays = structuredClone(tuple);
    nestedDays[6] = [firstDay, 1, [1, 1]];
    expect(() => unpackProgress(nestedDays)).toThrow();

    const longGap = structuredClone(snapshot);
    longGap.practiceDays = { "2026-01-02": 3, "2026-09-19": 4 };
    expect(decodeProgress(encodeProgress(longGap)).practiceDays).toEqual(longGap.practiceDays);
  });

  it("keeps the migrated full fixture below 2000 chars in one QR version 30 or lower", () => {
    const code = encodeProgress(snapshot);
    const frames = splitIntoQrFrames(code);
    expect(code.length).toBeLessThan(2000);
    expect(frames).toHaveLength(1);
    const qr = QRCode.create(frames[0], {
      errorCorrectionLevel: qrErrorCorrection(frames[0]),
    });
    expect(qr.version).toBeLessThanOrEqual(30);
    const scanned = decodeRenderedQr(frames[0]);
    expect(scanned).toBe(frames[0]);
    const result = new QrCollector().add(scanned);
    expect(result.code).toBe(code);
    expect(isDeepStrictEqual(decodeProgress(result.code!), snapshot)).toBe(true);
  });

  // Every skill practised, with values that compress as badly as real ones.
  function fullProgress(ids: readonly string[]): PortableProgress {
    let seed = 7;
    const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const hash = () => `q2:${Math.floor(r() * 2 ** 32).toString(16).padStart(8, "0")}`;
    const at = Date.parse("2026-12-20T08:00:00.000Z");
    const skills = Object.fromEntries(
      ids.map((id) => {
        const review = at - Math.floor(r() * 30 * 86_400_000);
        const days = 1 + Math.floor(r() * 120);
        return [
          id,
          {
            card: {
              due: review + days * 86_400_000,
              stability: Math.round(r() * 1e10) / 1e8,
              difficulty: Math.round((1 + r() * 9) * 1e8) / 1e8,
              elapsed_days: Math.floor(r() * 40),
              scheduled_days: days,
              reps: 5 + Math.floor(r() * 40),
              lapses: Math.floor(r() * 9),
              learning_steps: 0,
              state: 2,
              last_review: review,
            },
            basic: { streak: 2, passed: true, repair: r() < 0.2, lastQ: hash() },
            mix: { streak: 2, passed: true, repair: false, lastQ: hash() },
            failureStreak: Math.floor(r() * 3),
            otherSinceFailure: Math.floor(r() * 30),
            extraPracticeGiven: r() < 0.5,
            lastSeen: 1 + Math.floor(r() * 4000),
            mastery: Math.round(r() * 1000) / 1000,
            observations: 5 + Math.floor(r() * 60),
          },
        ];
      }),
    );
    return {
      ...snapshot,
      exportedAt: at,
      updatedAt: at - 1000,
      sequence: 4321,
      unlocked: { derivatives: 6, integrals: 7, limits: 6 },
      recentQuestionSignatures: Array.from({ length: 10 }, hash),
      skills,
    } as unknown as PortableProgress;
  }
  const wrap = (tuple: unknown) => {
    const body = Buffer.from(
      zlibSync(strToU8(JSON.stringify(tuple)), { level: 9 }),
    ).toString("base64url");
    return `DSP2.${checksum(body)}.${body}`;
  };
  const longList = [
    ...LATEST_PROFILE_SKILLS,
    ...Array.from({ length: 95 - LATEST_PROFILE_SKILLS.length }, (_, i) => `later.${i}`),
  ];

  it("round-trips all 64 skills and three levels, in several QR pictures", () => {
    const full = fullProgress(LATEST_PROFILE_SKILLS);
    expect(Object.keys(full.skills)).toHaveLength(64);
    const code = encodeProgress(full);
    expect(decodeProgress(code)).toEqual(full);
    const frames = splitIntoQrFrames(code);
    expect(frames.length).toBeLessThanOrEqual(10);
    const collector = new QrCollector();
    const results = frames.map((frame) => collector.add(frame));
    expect(results.at(-1)!.code).toBe(code);
  });

  it("holds 95 fully started skills in less than 10,000 characters", () => {
    const full = fullProgress(longList);
    const tuple = packProgress(full, longList);
    expect(unpackProgress(tuple, longList)).toEqual({ ...full, skillCount: 95 });
    expect(wrap(tuple).length).toBeLessThan(10_000);
  });

  it("refuses the code of a page with a longer skill list as newer", () => {
    const code = wrap(packProgress(fullProgress(longList), longList));
    expect(() => decodeProgress(code)).toThrow(NewerProgressError);
    expect(() => decodeProgress(code)).toThrow(/reload the page to update/i);
  });

  it("reads the code of a page with a shorter skill list", () => {
    const list = LATEST_PROFILE_SKILLS.slice(0, 28);
    const full = fullProgress(list);
    const tuple = packProgress(full, list);
    (tuple[3] as number[]).length = 1;
    const read = migrateProgress(unpackProgress(tuple)).progress;
    expect(read.unlocked).toEqual({ derivatives: 6, integrals: 1, limits: 1 });
    expect(read.skills).toEqual(full.skills);
    expect(read.skillCount).toBe(SKILLS.length);
  });

  it("reads the code that version 1.6.0 made, with Limits at level 1", () => {
    const text = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
    const read = decodeProgress(text("dsp2-profile5-48.txt"));
    const { progress } = JSON.parse(text("local-state-v4-48.json"));
    expect(progress.skillCount).toBe(48);
    // The code leaves out only which template a skill had last.
    for (const skill of Object.values<{ lastTemplate?: string; tiles?: unknown }>(progress.skills)) {
      delete skill.lastTemplate;
      delete skill.tiles;
    }
    expect(read).toEqual({
      ...progress,
      skillCount: 64,
      unlocked: { ...progress.unlocked, limits: 1 },
      checkIns: checkInsFrom(progress.practiceDays),
      exportedAt: read.exportedAt,
    });
  });

  it.each([
    ["no levels", (t: unknown[]) => { t[3] = []; }],
    ["one level as a number", (t: unknown[]) => { t[3] = 6; }],
    ["too many levels", (t: unknown[]) => { t[3] = [1, 1, 1, 1]; }],
    ["a level that does not exist", (t: unknown[]) => { t[3] = [7, 1]; }],
    ["no list length", (t: unknown[]) => { t.length = 11; }],
    ["a text as list length", (t: unknown[]) => { t[11] = "48"; }],
  ])("refuses a profile 6 code with %s", (_name, corrupt) => {
    const tuple = packProgress(snapshot);
    corrupt(tuple);
    expect(() => decodeProgress(wrap(tuple))).toThrow(/can’t be read/);
  });
});
