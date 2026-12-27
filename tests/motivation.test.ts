import { describe, expect, test } from "vitest";
import type { Board, Boards } from "../src/account-api";
import { boardList, ordinal, ownLine } from "../src/board-ui";
import { checkInLines, curveDays, daysInRow, rolling } from "../src/check-in-ui";
import type { Progress } from "../src/progress";

const at = (day: string) => new Date(`${day}T12:00:00`).getTime();
const progress = (practiceDays: Record<string, number>) => ({ practiceDays }) as Progress;

describe("the words and days of the check-in", () => {
  test("starts with the first day of practice, at most 14 days", () => {
    expect(curveDays(progress({ "2026-12-24": 5, "2026-12-26": 2 }), at("2026-12-26")).map((d) => d.solved)).toEqual([5, 0, 2]);
    expect(curveDays(progress({ "2026-12-01": 5, "2026-12-26": 2 }), at("2026-12-26"))).toHaveLength(14);
    expect(curveDays(progress({}), at("2026-12-26"))).toEqual([{ day: "2026-12-26", solved: 0 }]);
  });

  test("says what is left today, then what has been solved", () => {
    const p = progress({ "2026-12-24": 5, "2026-12-25": 6, "2026-12-26": 3 });
    expect(checkInLines(p, at("2026-12-26"))).toEqual(["2 more today"]);
    p.practiceDays!["2026-12-26"] = 5;
    delete p.checkIns;
    expect(checkInLines(p, at("2026-12-26"))).toEqual(["16 questions since Dec 24"]);
    expect(checkInLines(progress({ "2026-12-26": 5 }), at("2026-12-26"))).toEqual(["5 questions today"]);
  });

  test("after a new start it says the longest run and all days, and never that something broke", () => {
    const p = progress({ "2026-12-14": 5, "2026-12-15": 5, "2026-12-16": 5, "2026-12-26": 5 });
    expect(daysInRow(p, at("2026-12-26"))).toBe(1);
    expect(checkInLines(p, at("2026-12-26"))[1]).toBe("Longest 3 · 4 days in all");
  });

  test("only the digits that change roll", () => {
    expect(rolling(12)).toMatch(/^1<span class="roll"><span class="new">2<\/span><span class="old" aria-hidden="true">1</);
    expect(rolling(10)).toMatch(/^<span class="roll"><span class="new">10<\/span><span class="old" aria-hidden="true">9</);
  });
});

const place = (name: string, solved: number, own = false) => ({ name, solved, own });
const board = (over: Partial<Board> = {}): Board => ({ name: "BC 2", size: 3, places: [place("Euler", 9), place("Taylor", 7), place("Gauss", 5)], counted: true, ...over });

describe("the own line on the leaderboard", () => {
  const own = (solved: number, hidden = false) => ({ solved, hidden });
  test("says how many more pass the last shown; an equal count is not enough", () => {
    expect(ownLine(board(), own(4))).toEqual({ solved: 4, note: "2 more to pass Gauss" });
    expect(ownLine(board(), own(5))).toEqual({ solved: 5, note: "1 more to pass Gauss" });
  });
  test("a free place needs one question", () => {
    expect(ownLine(board({ places: [place("Euler", 9)] }), own(0))?.note).toBe("1 question puts you on the board");
  });
  test("nothing for one who is shown, who cannot come on, or on a board without places", () => {
    expect(ownLine(board({ places: [place("Ada", 9, true)] }), own(9))).toBeUndefined();
    expect(ownLine(board({ counted: false }), own(4))).toBeUndefined();
    expect(ownLine(board({ size: 0, places: [] }), own(4))).toBeUndefined();
    expect(ownLine(board({ counted: false }), { solved: null, hidden: null })).toBeUndefined();
  });
  test("a hidden student sees the own count and why it is not on the board", () => {
    expect(ownLine(board({ counted: false }), own(8, true))).toEqual({ solved: 8, note: "Your name is hidden" });
  });
  test("names of the choice", () => {
    const names = (boards: Partial<Boards>) => boardList({ hidden: false, solved: 0, classes: [board()], all: board({ name: "" }), ...boards }).map((b) => b.name);
    expect(names({})).toEqual(["My class", "All classes"]);
    expect(names({ classes: [board(), board({ name: "AB 1" })] })).toEqual(["BC 2", "AB 1", "All classes"]);
    expect(names({ hidden: null, all: null })).toEqual(["BC 2"]);
    expect([1, 2, 3].map(ordinal)).toEqual(["1st", "2nd", "3rd"]);
  });
});
