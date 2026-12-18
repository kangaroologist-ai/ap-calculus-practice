import { describe, expect, it } from "vitest";
import { CHARTS, chartById, flowNodes } from "../src/roadmap/data";
import { headData, layoutChart, pathData, routeEdges, type Box, type ChartLayout, type Point } from "../src/roadmap/layout";

// Boxes as the page lays them out: two equal columns with gutters, rows of varying height.
function boxesFor(layout: ChartLayout, width = 358): Map<string, Box> {
  const pad = 16;
  const gap = 36;
  const colW = (width - 2 * pad - gap) / 2;
  const rowGap = 28;
  const heights = new Map<number, number>();
  for (const cell of layout.cells) heights.set(cell.row, 40 + ((cell.row * 17) % 30));
  const top = new Map<number, number>();
  let y = 0;
  for (let row = 1; row <= layout.rows; row++) {
    top.set(row, y);
    y += (heights.get(row) ?? 0) + rowGap;
  }
  const boxes = new Map<string, Box>();
  for (const cell of layout.cells) {
    const rowH = heights.get(cell.row)!;
    const h = cell.col === 1 ? rowH : rowH - 6; // a shorter box, centred in its row
    boxes.set(cell.id, {
      x: pad + (cell.col - 1) * (colW + gap),
      y: top.get(cell.row)! + (rowH - h) / 2,
      w: colW,
      h,
    });
  }
  return boxes;
}

type Segment = { a: Point; b: Point; edge: number };

function segments(points: Point[], edge: number): Segment[] {
  return points.slice(1).map((b, i) => ({ a: points[i], b, edge }));
}

// A horizontal and a vertical segment cross when each passes strictly through the other's interior.
function crosses(s: Segment, t: Segment): boolean {
  const horizontal = (x: Segment) => x.a[1] === x.b[1];
  const vertical = (x: Segment) => x.a[0] === x.b[0];
  const [h, v] = horizontal(s) && vertical(t) ? [s, t] : horizontal(t) && vertical(s) ? [t, s] : [null, null];
  if (!h || !v) return false;
  const [x1, x2] = [Math.min(h.a[0], h.b[0]), Math.max(h.a[0], h.b[0])];
  const [y1, y2] = [Math.min(v.a[1], v.b[1]), Math.max(v.a[1], v.b[1])];
  const vx = v.a[0];
  const hy = h.a[1];
  return x1 < vx && vx < x2 && y1 < hy && hy < y2;
}

describe("roadmap layout", () => {
  for (const chart of CHARTS) {
    describe(chart.id, () => {
      const layout = layoutChart(chart);

      it("places every node once, one node per cell, the start first", () => {
        const ids = layout.cells.map((c) => c.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(ids)).toEqual(new Set(flowNodes(chart).map((n) => n.id)));
        const slots = layout.cells.map((c) => `${c.row}:${c.col}`);
        expect(new Set(slots).size).toBe(slots.length);
        expect(layout.cells[0]).toEqual({ id: chart.start.id, row: 1, col: 1 });
      });

      it("puts the decisions one under the other in column 1, the loop node last", () => {
        const decisions = layout.cells.filter((c) => flowNodes(chart).find((n) => n.id === c.id)?.kind === "decision");
        expect(decisions.every((c) => c.col === 1)).toBe(true);
        decisions.forEach((c, i) => expect(c.row).toBe(i + 2));
        const last = layout.cells[layout.cells.length - 1];
        expect(flowNodes(chart).find((n) => n.id === last.id)?.kind).toBe("loop");
        expect(last.row).toBe(layout.rows);
      });

      it("labels both lines of every decision with yes and no", () => {
        for (const node of chart.nodes) {
          if (node.kind !== "decision") continue;
          const out = layout.edges.filter((e) => e.from === node.id);
          expect(out.map((e) => e.label).sort()).toEqual(["no", "yes"]);
          expect(out.find((e) => e.label === "yes")?.to).toBe(node.ifYes);
          expect(out.find((e) => e.label === "no")?.to).toBe(node.ifNo);
        }
      });

      it("joins every action to the loop node, and the loop node to the start", () => {
        for (const node of chart.nodes) {
          if (node.kind === "action") expect(layout.edges.some((e) => e.from === node.id && e.to === node.next)).toBe(true);
        }
        expect(layout.edges.filter((e) => e.kind === "return")).toEqual([
          { from: chart.nodes.find((n) => n.kind === "loop")!.id, to: chart.start.id, kind: "return" },
        ]);
      });

      for (const width of [358, 600]) {
        it(`draws lines that do not cross at ${width} px`, () => {
          const routes = routeEdges(layout, boxesFor(layout, width), width);
          expect(routes.length).toBe(layout.edges.length);
          const segs = routes.flatMap((r, i) => segments(r.points, i));
          for (const s of segs) for (const t of segs) if (s.edge !== t.edge) expect(crosses(s, t)).toBe(false);
          for (const r of routes)
            for (const [x] of r.points) {
              expect(x).toBeGreaterThanOrEqual(0);
              expect(x).toBeLessThanOrEqual(width);
            }
        });
      }
    });
  }

  it("draws the integrals chart's yes-to-decision (Q4 → Q5) down the spine, its no beside", () => {
    const layout = layoutChart(chartById("integrals"));
    const at = (id: string) => layout.cells.find((c) => c.id === id);
    expect(at("Q4")?.col).toBe(1);
    expect(at("Q5")).toEqual({ id: "Q5", row: at("Q4")!.row + 1, col: 1 });
    expect(at("X")).toEqual({ id: "X", row: at("Q4")!.row, col: 2 });
    expect(layout.edges).toContainEqual({ from: "Q4", to: "Q5", kind: "down", label: "yes" });
    expect(layout.edges).toContainEqual({ from: "Q4", to: "X", kind: "side", label: "no" });
  });

  it("orders the derivatives chart in loop order", () => {
    expect(layoutChart(chartById("derivatives")).cells.map((c) => c.id)).toEqual([
      "S", "Q1", "E", "Q2", "A2", "Q3", "A3", "Q4", "A4", "Q5", "A5", "A6", "L",
    ]);
  });

  it("writes path data and arrow heads", () => {
    expect(pathData([[0, 0], [10.04, 5]])).toBe("M0 0 L10 5");
    expect(headData({ x: 10, y: 10, dir: "down" }, 6)).toBe("M5.8 4 L14.2 4 L10 10 Z");
  });
});
