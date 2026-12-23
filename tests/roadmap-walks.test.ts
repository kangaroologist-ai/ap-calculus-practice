import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import { chartById, flowNodes, type ChartId } from "../src/roadmap/data";
import { parseAnswer } from "../src/grading";
import { evaluator } from "../src/math";
import { plain, sentence } from "../src/roadmap/tex";
import { WALKS, type Walk } from "../src/roadmap/walks";
import { BOXES } from "../src/roadmap/boxes";

const IDS: ChartId[] = ["limits", "derivatives", "integrals"];
const cases = IDS.flatMap((id) => WALKS[id].map((walk) => ({ chart: id, name: walk.id, walk })));

// ---------- the path ----------
describe.each(cases)("$chart / $name: the path", ({ chart, walk }) => {
  const nodes = new Map(flowNodes(chartById(chart)).map((n) => [n.id, n]));
  const first = chart === "limits" ? "S" : "Q1";
  it("follows the lines of the chart", () => {
    expect(walk.steps[0].at).toBe(first);
    for (let i = 1; i < walk.steps.length; i++) {
      const from = nodes.get(walk.steps[i - 1].at)!;
      const to = walk.steps[i].at;
      const where = `${i}: ${from.id} -> ${to}`;
      if (from.kind === "decision") expect([from.ifYes, from.ifNo], where).toContain(to);
      else if (from.kind === "start") expect(to, where).toBe("Q1");
      // A step goes back to the top (or has a second part); a finished piece hands over to the next.
      else if (from.kind === "action") expect([first, from.id], where).toContain(to);
      else if (from.kind === "end") expect(to, where).toBe(first);
      else throw new Error(`${where}: a walk cannot go on from here`);
    }
    expect(["end", "stop"]).toContain(nodes.get(walk.steps.at(-1)!.at)!.kind);
  });
  it("marks one piece at every question and nothing left over at the end", () => {
    for (const { at, tex } of walk.steps)
      if (nodes.get(at)!.kind === "decision") expect(tex.match(/\\now\{/g), `${at} ${tex}`).toHaveLength(1);
    const last = walk.steps.at(-1)!;
    if (nodes.get(last.at)!.kind === "end") expect(last.tex).not.toMatch(/\\(D|I|J|now)\{/);
  });
});

it("every box of a chart is reached by an example, and every box has its algebra", () => {
  for (const id of IDS) {
    const reached = new Set(WALKS[id].flatMap((w) => w.steps.map((s) => s.at)));
    for (const node of flowNodes(chartById(id))) {
      if (node.kind === "loop") continue;
      if (node.kind !== "start") expect(reached.has(node.id), `${id} ${node.id}`).toBe(true);
      expect(BOXES[id][node.id]?.tex, `${id} ${node.id}`).toBeTruthy();
    }
  }
});

// ---------- the value ----------
const { calc } = evaluator(50);
const number = (tex: string, x: number) => Number(calc(parseAnswer(tex, ["x"]), { x: new Decimal(x) }));

function groups(tex: string, at: number, count: number): { args: string[]; end: number } {
  const args: string[] = [];
  let i = at;
  for (let n = 0; n < count; n++) {
    let depth = 0;
    const start = i;
    do {
      if (tex[i] === "\\") i += 1;
      else if (tex[i] === "{") depth += 1;
      else if (tex[i] === "}") depth -= 1;
      i += 1;
    } while (depth > 0);
    args.push(tex.slice(start + 1, i - 1));
  }
  return { args, end: i };
}
/** The value of an expression of a walk: open pieces are worked out numerically. */
function value(tex: string, x: number, from: number): number {
  const call = /\\(D|I|J)\{/.exec(tex);
  if (!call) return number(plain(tex).replace(/\+C$/, ""), x);
  const at = call.index + 2;
  const { args, end } = groups(tex, at, call[1] === "J" ? 2 : 1);
  const slope = (piece: string, t: number, h = 1e-4) => (value(piece, t + h, from) - value(piece, t - h, from)) / (2 * h);
  let result: number;
  if (call[1] === "D") result = slope(args[0], x);
  else {
    const f = (t: number) => value(args[0], t, from) * (call[1] === "J" ? slope(args[1], t) : 1);
    const n = 60;
    const h = (x - from) / n;
    let sum = 0;
    for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f(from + i * h);
    result = (sum * h) / 3;
  }
  return value(`${tex.slice(0, call.index)}(${result.toFixed(12)})${tex.slice(end)}`, x, from);
}
const close = (got: number, want: number, where: string, tolerance = 1e-5) =>
  expect(Math.abs(got - want), `${where}: ${got} against ${want}`).toBeLessThan(tolerance * Math.max(1, Math.abs(want)));

const strip = (walk: Walk) => walk.steps.map((s, i) => ({ ...s, where: `${walk.id} step ${i + 1} (${s.at})` }));

describe("the value never changes on the way", () => {
  it.each(WALKS.derivatives.map((w) => [w.id, w] as const))("derivative of %s", (_id, walk) => {
    for (const x of [0.7, 1.6]) {
      const want = value(`\\D{${walk.given}}`, x, 0);
      for (const s of strip(walk)) close(value(s.tex, x, 0), want, s.where);
    }
  });
  it.each(WALKS.integrals.map((w) => [w.id, w] as const))("integral of %s", (_id, walk) => {
    const from = 0.4;
    const x = 1.1;
    // Between two points, every line of the walk grows by the same amount.
    const grows = (tex: string) => value(tex, x, from) - value(tex, from, from);
    const want = grows(walk.steps[0].tex);
    const given = walk.given.replace(/^\\int\s*/, "").replace(/\s*(\\,)?\s*dx$/, "").replace(/\\left|\\right/g, "");
    close(grows(`\\I{${given}}`), want, `${walk.id} as given`);
    for (const s of strip(walk)) close(grows(s.tex), want, s.where);
  });
  it("limits: every line has the same limit, and the last one states it", () => {
    expect(WALKS.limits.every((w) => w.steps.at(-1)!.tex.includes("="))).toBe(true);
    const goes = { factor: [2 + 1e-5, 4 / 5], hospital: [1e-3, 1 / 2], infinity: [1e7, 5 / 2] } as const;
    for (const walk of WALKS.limits) {
      for (const s of strip(walk)) {
        const [line, answer] = plain(s.tex).replace(/\\lim_\{[^}]*\}+\s*/, "").split(/\\;\\to.*|=/);
        // The last line also states the limit.
        if (answer) {
          if (walk.id === "oneside") expect(answer.replace(/[{}]/g, ""), s.where).toBe("-\\infty");
          else close(number(answer, 1), goes[walk.id as keyof typeof goes][1], `${s.where}: the answer`);
        }
        if (walk.id === "oneside") expect(number(line, 2 - 1e-6), s.where).toBeLessThan(-1e6);
        else {
          const [x, want] = goes[walk.id as keyof typeof goes];
          close(number(line, x), want, s.where, 1e-3);
        }
      }
    }
  });
  it("limits: the numbers beside the expression are what substitution gives", () => {
    const at: Record<string, number> = { factor: 2, hospital: 0, oneside: 2 };
    for (const walk of WALKS.limits) {
      if (!(walk.id in at)) continue;
      for (const s of strip(walk)) {
        const shown = /\\now\{\\frac\{\\kk\{r\}\{(\w)\}\{([^}]*)\}\}\{\\kk\{s\}\{(\w)\}\{([^}]*)\}\}\}/.exec(s.tex);
        if (!shown) continue;
        for (const [name, digits] of [[shown[1], shown[2]], [shown[3], shown[4]]]) {
          const start = s.tex.indexOf(`\\k{${name}}{`);
          const { args } = groups(s.tex, start + 2, 2);
          close(number(plain(args[1]), at[walk.id]), Number(digits.replace("^-", "")), `${s.where} ${name}`);
        }
      }
    }
  });
});

it("a sentence keeps the mark after a formula with the formula", () => {
  expect(sentence("Swap: $AB$, with $x$. The end")).toEqual([
    { text: "Swap: " },
    { formula: "AB", mark: "," },
    { text: " with " },
    { formula: "x", mark: "." },
    { text: " The end" },
  ]);
  // Every sentence of the examples closes its formulas.
  for (const id of IDS)
    for (const walk of WALKS[id])
      for (const s of walk.steps) expect((s.say.match(/\$/g) ?? []).length % 2, s.say).toBe(0);
});
