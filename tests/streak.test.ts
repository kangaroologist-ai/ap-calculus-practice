import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SKILLS } from "../src/catalog";
import { migrateProgress } from "../src/migrate";
import {
  bringQuestion,
  chooseNext,
  finishQuestion,
  freshProgress,
  localPracticeDay,
  masteryOf,
  recordOutcome,
  stateFor,
  todayCount,
  totalsOf,
  type AppState,
  type Current,
  type Progress,
  type Session,
} from "../src/progress";
import { checkIn, checkInsFrom, countSolved, currentRun, daysLeft, noCheckIns, runDays, runUntil, weekOf, type Week } from "../src/streak";
import type { Config, Verdict } from "../src/types";

// 2026-12-28 is a Monday.
const day = (n: number) => new Date(Date.UTC(2026, 11, 28 + n)).toISOString().slice(0, 10);
const [MON, TUE, WED, THU, FRI, SAT, SUN] = [0, 1, 2, 3, 4, 5, 6];
const after = (...days: number[]) => days.map(day).reduce(checkIn, noCheckIns());
const runs = (...days: number[]) => after(...days).run;

describe("days in a row", () => {
  it("counts every day with a check-in, once", () => {
    expect(runs(0, 1, 2, 3, 4, 5, 6)).toBe(7);
    expect(after(0, 1, 1, 0)).toEqual(after(0, 1));
    expect(after(...Array.from({ length: 30 }, (_, i) => i))).toEqual({ run: 30, last: day(29), missed: 0, longest: 30, total: 30 });
  });
  it("lets two days of a week go, together or apart, and not three", () => {
    expect(runs(MON, THU)).toBe(2);
    expect(runs(MON, WED, FRI)).toBe(3);
    expect(runs(MON, FRI)).toBe(1);
    expect(runs(MON, WED, FRI, SUN)).toBe(1);
    expect(runs(MON, TUE, WED, SAT)).toBe(4);
  });
  it("counts each week for itself", () => {
    // Two days at the end of a week and two at the start of the next one.
    expect(runs(MON, TUE, WED, THU, FRI, 9)).toBe(6);
    expect(runs(MON, TUE, WED, THU, 7)).toBe(1);
    expect(runs(MON, TUE, WED, THU, FRI, 10)).toBe(1);
    // Five a week for a month.
    expect(runs(...[0, 1, 2, 3].flatMap((w) => [0, 2, 3, 4, 6].map((d) => 7 * w + d)))).toBe(20);
    // A whole week without: never, also when both weeks beside it are full.
    expect(runs(0, 1, 2, 3, 4, 5, 6, 14)).toBe(1);
  });
  it("does not count the days before the first check-in of a run", () => {
    expect(runs(THU, FRI, SAT, SUN)).toBe(4);
    expect(runs(THU, SUN)).toBe(2);
    // Started again on Friday: Saturday and Sunday can go.
    const again = after(MON, FRI);
    expect(again).toEqual({ run: 1, last: day(FRI), missed: 0, longest: 1, total: 2 });
    expect(checkIn(again, day(7)).run).toBe(2);
    expect(checkIn(again, day(9)).run).toBe(2);
    expect(checkIn(again, day(10)).run).toBe(1);
  });
  it("keeps the longest run and the number of all days", () => {
    expect(after(0, 1, 2, 3, 4, 14, 15)).toEqual({ run: 2, last: day(15), missed: 0, longest: 5, total: 7 });
  });
  it("shows the run until the third missed day is over, and says until when", () => {
    const c = after(MON, TUE);
    expect([1, 2, 3, 4, 5, 6].map((n) => currentRun(c, day(n)))).toEqual([2, 2, 2, 2, 0, 0]);
    expect(runUntil(c)).toBe(day(FRI));
    expect(runUntil(after(0, 1, 2, 3, 4))).toBe(day(9));
    expect(runUntil(after(0, 1, 2, 3))).toBe(day(SUN));
    expect(runUntil(after(0, 1, 2, 3, 4, 5, 6))).toBe(day(9));
    expect(runUntil(noCheckIns())).toBeUndefined();
    expect(currentRun(noCheckIns(), day(0))).toBe(0);
    // Every day up to it goes on with the run, and the day after it does not.
    for (const days of [[0], [0, 3], [3], [6], [0, 1, 3, 4], [2, 3, 4, 5, 6, 7]]) {
      const now = after(...days), last = runUntil(now)!;
      for (let n = days.at(-1)! + 1; n < 25; n++)
        expect(checkIn(now, day(n)).run, `${days} then ${n}`).toBe(day(n) <= last ? now.run + 1 : 1);
    }
  });
  it("takes the days that an older copy has kept, from 5 questions on", () => {
    expect(checkInsFrom({ [day(2)]: 5, [day(0)]: 9, [day(1)]: 4 })).toEqual(after(0, 2));
    expect(checkInsFrom(undefined)).toEqual(noCheckIns());
    const c = after(0, 4, 5);
    expect(runDays(c, { [day(0)]: 5, [day(3)]: 1, [day(4)]: 6, [day(5)]: 5 })).toEqual([day(4), day(5)]);
    expect(runDays(noCheckIns(), { [day(0)]: 1 })).toEqual([]);
  });
});

describe("the week", () => {
  const at = (n: number, hour = 12) => Date.parse(`${day(n)}T00:00:00+08:00`) + hour * 3_600_000;
  it("begins on Monday at midnight in Singapore", () => {
    expect([weekOf(at(0, 0)), weekOf(at(0, 0) - 1), weekOf(at(6, 23.9))]).toEqual([day(0), day(-7), day(0)]);
    expect([at(0, 0), at(5), at(6, 23)].map(daysLeft)).toEqual([7, 2, 1]);
  });
  it("counts a skill that is not learned 10 times a day, and a learned one always", () => {
    let week: Week | undefined;
    const solve = (skill: string, learned: boolean, now: number) => (week = countSolved(week, skill, learned, now));
    for (let i = 0; i < 12; i++) solve("power", false, at(0) + i);
    expect(week).toEqual({ day: day(0), solved: 10, at: at(0) + 9, unlearned: { power: 10 } });
    solve("sin", false, at(0, 13));
    for (let i = 0; i < 12; i++) solve("power", true, at(0, 14));
    expect(week!.solved).toBe(23);
    solve("power", false, at(1));
    expect(week).toEqual({ day: day(1), solved: 24, at: at(1), unlearned: { power: 1 } });
    solve("power", false, at(7, 0));
    expect(week).toEqual({ day: day(7), solved: 1, at: at(7, 0), unlearned: { power: 1 } });
  });
});

const config: Config = { schemaVersion: 1, revision: "streak", initialUnlockedLevel: 1, disabledFamilies: [], sessionLength: 1 };
const good: Verdict = { status: "correct", evidence: "symbolic" }, wrong: Verdict = { status: "incorrect", feedbackCode: "wrong" };
const NOW = new Date(2026, 11, 30, 12).getTime();
const open = (p: Progress, now: number, keep = false): Current => ({ ...chooseNext(p, config, "derivatives", now, keep), draft: ["0"], hintsUsed: 0, recorded: false, closed: false });
const session = (current: Current): Session => ({ strand: "derivatives", config, completed: 0, independent: 0, assisted: 0, skipped: 0, finished: false, current });

describe("in the progress", () => {
  beforeEach(() => void vi.useFakeTimers({ now: NOW }));
  afterEach(() => void vi.useRealTimers());
  it("the fifth solved question of a day is the check-in; wrong ones and skips are none", () => {
    const p = freshProgress(config, NOW);
    for (let i = 0; i < 4; i++) recordOutcome(p, open(p, NOW + i), config, good, NOW + i);
    recordOutcome(p, open(p, NOW + 5), config, wrong, NOW + 5);
    finishQuestion({ version: 1, progress: p, session: session(open(p, NOW + 6)) }, true);
    expect([todayCount(p, NOW), p.checkIns!.run]).toEqual([4, 0]);
    // Wrong first, right then.
    const late = open(p, NOW + 7);
    recordOutcome(p, late, config, wrong, NOW + 7);
    recordOutcome(p, late, config, good, NOW + 8);
    recordOutcome(p, late, config, good, NOW + 9);
    expect(p.checkIns).toEqual({ run: 1, last: localPracticeDay(NOW), missed: 0, longest: 1, total: 1 });
    expect(p.week!.solved).toBe(5);
    recordOutcome(p, open(p, NOW + 10), config, good, NOW + 10);
    expect([todayCount(p, NOW), p.checkIns!.total]).toEqual([6, 1]);
    expect(totalsOf(p, NOW)).toEqual({ day: "2026-12-30", today: 6, run: 1, until: "2027-01-02", week: "2026-12-28", solved: 6, days: 1, at: NOW + 10 });
  });
  it("a copy from before the check-ins gets them from its days, also in the middle of a page", () => {
    const { checkIns: _none, ...old } = freshProgress(config, NOW);
    old.practiceDays = { "2026-12-28": 7, "2026-12-29": 5 };
    expect(migrateProgress(old).progress.checkIns).toMatchObject({ run: 2, total: 2 });
    for (let i = 0; i < 5; i++) recordOutcome(old, open(old, NOW + i), config, good, NOW + i);
    expect((old as Progress).checkIns).toMatchObject({ run: 3, total: 3 });
  });
  it("totals without practice, and of a week that is over", () => {
    const p = freshProgress(config, NOW);
    expect(totalsOf(p, NOW)).toEqual({ day: "2026-12-30", today: 0, run: 0, until: null, week: "2026-12-28", solved: 0, days: 0, at: NOW });
    for (let i = 0; i < 5; i++) recordOutcome(p, open(p, NOW + i), config, good, NOW + i);
    // Offline until Tuesday: the count goes to its own week.
    expect(totalsOf(p, NOW + 6 * 86_400_000)).toMatchObject({ day: "2027-01-05", today: 0, run: 0, week: "2026-12-28", solved: 5, days: 1 });
  });
  it("what one tab has counted, the other one does not count again", () => {
    const p = freshProgress(config, NOW), current = open(p, NOW), own = session(structuredClone(current));
    const state: AppState = { version: 1, progress: p, session: session(current) };
    recordOutcome(p, current, config, wrong, NOW);
    recordOutcome(p, current, config, good, NOW);
    expect(bringQuestion(state, own)).toBe(true);
    recordOutcome(p, state.session!.current!, config, good, NOW);
    expect(todayCount(p, NOW)).toBe(1);
  });
});

describe("Keep practicing", () => {
  /** Everything in Derivatives is learned, and nothing is due. */
  function learned(): Progress {
    const p = freshProgress(config, NOW);
    p.unlocked.derivatives = 6;
    SKILLS.filter((s) => s.strand === "derivatives").forEach((s, i) => {
      const t = stateFor(p, s.id, NOW);
      t.basic = { streak: 2, passed: true, repair: false };
      t.mix = { streak: 2, passed: true, repair: false };
      t.mastery = 0.95;
      t.card.due = NOW + 5 * 86_400_000;
      t.card.last_review = NOW;
      t.lastSeen = 100 - i;
    });
    p.sequence = 200;
    return p;
  }
  it("goes on only when the student asks for it, and takes the learned skills in turn", () => {
    const p = learned(), count = Object.keys(p.skills).length;
    expect(() => chooseNext(p, config, "derivatives", NOW)).toThrow("PRACTICE_PAUSE");
    const seen: string[] = [], prompts = new Set<string>();
    for (let i = 0; i < 2 * count; i++) {
      const c = open(p, NOW + i, true);
      expect([c.reason, c.extra]).toEqual(["Keep practicing", true]);
      seen.push(c.question.primarySkill);
      prompts.add(c.question.signature);
      recordOutcome(p, c, config, good, NOW + i);
      p.sequence++;
    }
    expect(new Set(seen.slice(0, count)).size).toBe(count);
    expect(seen.slice(count)).toEqual(seen.slice(0, count));
    expect(prompts.size).toBeGreaterThan(1.8 * count);
  });
  it("changes what the student knows and the counts, not the review dates", () => {
    const p = learned(), c = open(p, NOW, true), id = c.question.primarySkill;
    const cards = structuredClone(Object.values(p.skills).map((t) => t.card)), before = masteryOf(p, id);
    // Also when the review of the skill falls due while the question is open.
    recordOutcome(p, c, config, wrong, NOW + 30 * 86_400_000);
    expect(masteryOf(p, id)).toBeLessThan(before);
    recordOutcome(p, c, config, good, NOW + 30 * 86_400_000);
    expect(Object.values(p.skills).map((t) => t.card)).toEqual(cards);
    expect([p.week!.solved, todayCount(p, NOW + 30 * 86_400_000)]).toEqual([1, 1]);
  });
  it("Skip gives the same skill again with other numbers, and a due review comes first", () => {
    const p = learned(), c = open(p, NOW, true);
    finishQuestion({ version: 1, progress: p, session: session(c) }, true);
    const next = open(p, NOW + 1, true);
    expect(next.question.primarySkill).toBe(c.question.primarySkill);
    expect(next.question.signature).not.toBe(c.question.signature);
    p.skills.chain.card.due = NOW;
    const due = open(p, NOW + 2, true);
    expect([due.question.primarySkill, due.extra]).toEqual(["chain", undefined]);
  });
});

describe("in Limits as in the other topics", () => {
  beforeEach(() => void vi.useFakeTimers({ now: NOW }));
  afterEach(() => void vi.useRealTimers());
  const limits = SKILLS.filter(({ strand }) => strand === "limits");
  const next = (p: Progress, now: number, keep = false): Current =>
    ({ ...chooseNext(p, config, "limits", now, keep), draft: [""], hintsUsed: 0, recorded: false, closed: false });

  it("the solved questions of two topics make one day and one week", () => {
    const p = freshProgress(config, NOW);
    for (let i = 0; i < 3; i++) recordOutcome(p, next(p, NOW + i), config, good, NOW + i);
    expect(p.checkIns!.run).toBe(0);
    for (let i = 3; i < 5; i++) recordOutcome(p, open(p, NOW + i), config, good, NOW + i);
    expect(p.checkIns).toMatchObject({ run: 1, total: 1 });
    expect(totalsOf(p, NOW + 5)).toMatchObject({ today: 5, solved: 5, days: 1 });
    expect(p.streak).toBe(5);
  });
  it("a limit that is not learned counts 10 times a day for the week", () => {
    const p = freshProgress(config, NOW);
    for (let i = 0; i < 12; i++) {
      const c = next(p, NOW + 2 * i);
      // Wrong first, so the skill is never learned; right then, so the question is solved.
      recordOutcome(p, c, config, wrong, NOW + 2 * i);
      recordOutcome(p, c, config, good, NOW + 2 * i + 1);
    }
    expect(Object.keys(p.week!.unlearned).every((id) => id.startsWith("lim."))).toBe(true);
    expect(p.week!.solved).toBe(Object.values(p.week!.unlearned).reduce((a, b) => a + b, 0));
    expect(Math.max(...Object.values(p.week!.unlearned))).toBeLessThanOrEqual(10);
  });
  it("Keep practicing goes on with every learned skill of Limits, and leaves the review dates", () => {
    const p = freshProgress(config, NOW);
    p.unlocked.limits = 6;
    for (const { id } of limits) {
      const state = stateFor(p, id, NOW);
      state.basic.passed = state.mix.passed = true;
      state.mastery = 0.95;
      state.lastSeen = ++p.sequence;
      state.card.due = NOW + 10 * 86_400_000;
    }
    expect(() => next(p, NOW)).toThrow("PRACTICE_PAUSE");
    const seen = new Set<string>();
    for (let i = 0; i < limits.length; i++) {
      const c = next(p, NOW + i, true), { primarySkill, answerKind } = c.question;
      expect(c.extra).toBe(true);
      expect(["limit", "constant"]).toContain(answerKind);
      const due = p.skills[primarySkill].card.due;
      recordOutcome(p, c, config, good, NOW + i);
      expect(p.skills[primarySkill].card.due).toBe(due);
      seen.add(primarySkill);
    }
    expect([...seen].sort()).toEqual(limits.map(({ id }) => id).sort());
    expect(p.week!.solved).toBe(limits.length);
  });
});
