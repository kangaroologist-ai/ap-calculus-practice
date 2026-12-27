import { describe, expect, test } from "vitest";
import { heightAt, pointsOf, smoothPath, type CurveDay, type Point } from "../src/curve";

const list = (...solved: number[]): CurveDay[] => solved.map((n, i) => ({ day: `2026-12-${10 + i}`, solved: n }));
const frame = { width: 340, height: 300, left: 20, right: 24, top: 40 };
const along = (points: Point[]) => Array.from({ length: 101 }, (_, i) => heightAt(points, points[0][0] + ((points.at(-1)![0] - points[0][0]) * i) / 100));

describe("the curve of the check-in", () => {
  test("rises with every solved question and is flat on a day without", () => {
    const { start, days } = pointsOf(list(6, 8, 0, 12, 5), frame, 5),
      heights = along([start, ...days]);
    for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeLessThanOrEqual(heights[i - 1] + 1e-9);
    expect(days[2][1]).toBe(days[1][1]);
    expect(heightAt(days, (days[1][0] + days[2][0]) / 2)).toBeCloseTo(days[1][1]);
    expect(start).toEqual([0, 300]);
    expect(days.at(-1)).toEqual([316, 40]);
  });

  test("keeps room for the rest of today", () => {
    expect(pointsOf(list(5, 1), frame, 5).days[1][1]).toBeCloseTo(300 - 0.6 * 260);
  });

  test("one day alone and two days draw, too", () => {
    for (const days of [list(5), list(5, 5), list(1)]) {
      const at = pointsOf(days, frame, 5);
      expect(at.days.at(-1)![0]).toBe(316);
      expect(smoothPath([at.start, ...at.days])).toMatch(/^M0\.00 300\.00(C[\d. -]+)+$/);
    }
  });

  test("goes past below the words in the corner, whatever the days were", () => {
    const corner = { width: 215, height: 150 };
    for (const days of [list(40, 9, 5, 0, 5, 5), list(5), list(50, 1), list(6, 7, 8, 0, 0, 0, 0, 5), list(9, 9, 9, 9, 9, 9)]) {
      const at = pointsOf(days, { ...frame, corner }, 5),
        points = [at.start, ...at.days];
      for (let x = 0; x <= corner.width; x += 5) expect(heightAt(points, x)).toBeGreaterThanOrEqual(corner.height - 0.01);
      expect(at.days.at(-1)![1]).toBeGreaterThanOrEqual(40);
    }
  });
});
