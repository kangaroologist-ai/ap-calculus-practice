import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHARTS, flowNodes, type Chart, type FlowNode } from "../src/roadmap/data";

// S4: the integrity of the roadmap chart data.

const KINDS = new Set(["start", "decision", "action", "end", "stop", "loop"]);
const DECISIONS: Record<string, number> = { limits: 3, derivatives: 5, integrals: 5 };

function targets(node: FlowNode): string[] {
  if (node.kind === "decision") return [node.ifYes, node.ifNo];
  if (node.kind === "action" || node.kind === "loop") return [node.next];
  return [];
}

function successorsOfStart(chart: Chart): string[] {
  // The start leads to the first decision of the chart.
  const first = chart.nodes.find((n) => n.kind === "decision");
  return first ? [first.id] : [];
}

function reachable(chart: Chart): Set<string> {
  const byId = new Map(flowNodes(chart).map((n) => [n.id, n]));
  const seen = new Set<string>([chart.start.id]);
  const queue = [...successorsOfStart(chart)];
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const node = byId.get(id);
    if (node) queue.push(...targets(node));
  }
  return seen;
}

describe("roadmap chart data", () => {
  it("has the three charts in page order", () => {
    expect(CHARTS.map((c) => c.id)).toEqual(["limits", "derivatives", "integrals"]);
  });

  for (const chart of CHARTS) {
    describe(chart.id, () => {
      const nodes = flowNodes(chart);
      const ids = new Set(nodes.map((n) => n.id));

      it("has a title, a motto and a side list", () => {
        expect(chart.title.trim()).not.toBe("");
        expect(chart.motto.trim()).not.toBe("");
        expect(chart.sideTitle.trim()).not.toBe("");
        expect(chart.side.length).toBeGreaterThan(0);
        for (const item of chart.side) {
          expect(item.see.trim()).not.toBe("");
          expect(item.do.trim()).not.toBe("");
        }
      });

      it("has unique node ids of known kinds, each with its v2 English label", () => {
        const source = readFileSync(
          new URL(`../docs/reviews/2026-12-18-practice-strands/roadmap/v2/${chart.id}.yaml`, import.meta.url),
          "utf8",
        );
        // Start and node entries keep their id and their quoted English label on the same line.
        const englishLabels = new Map<string, string[]>();
        for (const [, id, label] of source.matchAll(/^ *(?:start:|-) \{id: (\w+),[^\r\n]*?\ben: ("(?:[^"\\]|\\.)*")/gm)) {
          englishLabels.set(id, (JSON.parse(label) as string).split("<br>"));
        }
        expect(englishLabels.size, "labels found in the v2 YAML").toBe(nodes.length);
        expect(ids.size).toBe(nodes.length);
        for (const node of nodes) {
          expect(KINDS.has(node.kind), `${node.id} kind ${node.kind}`).toBe(true);
          expect(node.lines.length, `${node.id} lines`).toBeGreaterThan(0);
          for (const line of node.lines) expect(line.trim(), `${node.id} line`).not.toBe("");
          expect(node.lines, `${node.id} English label`).toEqual(englishLabels.get(node.id));
          if (node.note !== undefined) expect(node.note.trim()).not.toBe("");
          for (const tex of node.examples ?? []) expect(tex.trim()).not.toBe("");
        }
      });

      it("shows no Chinese text on the page", () => {
        const texts = [
          chart.title,
          chart.motto,
          chart.sideTitle,
          ...chart.side.flatMap((item) => [item.see, item.do]),
          ...nodes.flatMap((node) => [...node.lines, node.note ?? "", ...(node.examples ?? [])]),
        ];
        for (const text of texts) expect(text, "English only").not.toMatch(/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/);
      });

      it("gives every decision a yes and a no target, and every target exists", () => {
        for (const node of nodes) {
          if (node.kind === "decision") {
            expect(node.ifYes, `${node.id} ifYes`).toBeTruthy();
            expect(node.ifNo, `${node.id} ifNo`).toBeTruthy();
          }
          for (const target of targets(node)) expect(ids.has(target), `${node.id} → ${target}`).toBe(true);
        }
      });

      it("reaches every node from the start", () => {
        const seen = reachable(chart);
        for (const node of nodes) expect(seen.has(node.id), `${node.id} reachable`).toBe(true);
      });

      it("leads every action to the loop node, and the loop node to the start", () => {
        const byId = new Map(nodes.map((n) => [n.id, n]));
        const loops = nodes.filter((n) => n.kind === "loop");
        expect(loops.length).toBe(1);
        const loop = loops[0];
        if (loop.kind !== "loop") throw new Error("not a loop");
        expect(loop.next).toBe(chart.start.id);
        for (const node of nodes) {
          if (node.kind === "action") expect(byId.get(node.next)?.kind, `${node.id} next`).toBe("loop");
        }
      });

      it("can reach an end, and the first decision's yes is an end", () => {
        const seen = reachable(chart);
        expect(nodes.some((n) => n.kind === "end" && seen.has(n.id))).toBe(true);
        const first = chart.nodes.find((n) => n.kind === "decision");
        if (first?.kind !== "decision") throw new Error("no decision");
        expect(chart.nodes.find((n) => n.id === first.ifYes)?.kind).toBe("end");
      });

      it("has at most 6 decisions, and the count of v2", () => {
        const count = nodes.filter((n) => n.kind === "decision").length;
        expect(count).toBeLessThanOrEqual(6);
        expect(count).toBe(DECISIONS[chart.id]);
      });
    });
  }
});
