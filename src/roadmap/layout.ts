import { flowNodes, type Chart, type DecisionNode, type FlowNode } from "./data";

/**
 * The layout of a roadmap chart (S2.1), in two steps:
 * `layoutChart` places each node in a two-column grid and lists the lines between them;
 * `routeEdges` turns the laid-out boxes (measured in the page) into line points.
 *
 * Column 1 holds the spine: the start, the decisions one under the other, the node under the
 * last decision, and the loop node. Column 2 holds the node beside each decision. At each decision
 * the spine follows the branch that leads to the next decision (normally "no"); the other branch
 * goes beside it. Actions in column 2 join a bus line on the right that runs down to the loop node;
 * the loop node goes back to the start along the left edge. No two lines cross.
 */

export type Column = 1 | 2;
export interface Cell {
  id: string;
  row: number;
  col: Column;
}
export type EdgeKind = "down" | "side" | "bus" | "return";
export interface Edge {
  from: string;
  to: string;
  kind: EdgeKind;
  label?: "yes" | "no";
}
export interface ChartLayout {
  /** Cells in loop order: this is also the DOM order and the keyboard order. */
  cells: Cell[];
  rows: number;
  edges: Edge[];
}

export function layoutChart(chart: Chart): ChartLayout {
  const nodes = new Map<string, FlowNode>(flowNodes(chart).map((n) => [n.id, n]));
  const get = (id: string): FlowNode => {
    const node = nodes.get(id);
    if (!node) throw new Error(`${chart.id}: no node "${id}"`);
    return node;
  };
  const cells: Cell[] = [];
  const placed = new Set<string>();
  const place = (id: string, row: number, col: Column) => {
    if (placed.has(id)) throw new Error(`${chart.id}: node "${id}" is reached twice`);
    placed.add(id);
    cells.push({ id, row, col });
  };
  const edges: Edge[] = [];

  let row = 1;
  place(chart.start.id, row, 1);
  let decision: DecisionNode | undefined = chart.nodes.find(
    (n): n is DecisionNode => n.kind === "decision",
  );
  if (!decision) throw new Error(`${chart.id}: no decision`);
  edges.push({ from: chart.start.id, to: decision.id, kind: "down" });
  let lastInSpine = "";
  while (decision) {
    row += 1;
    place(decision.id, row, 1);
    const yes = get(decision.ifYes);
    const no = get(decision.ifNo);
    let next: DecisionNode | undefined;
    if (no.kind === "decision" && yes.kind === "decision") {
      throw new Error(`${chart.id}: both branches of "${decision.id}" are decisions`);
    } else if (no.kind === "decision") {
      place(yes.id, row, 2);
      edges.push({ from: decision.id, to: yes.id, kind: "side", label: "yes" });
      edges.push({ from: decision.id, to: no.id, kind: "down", label: "no" });
      next = no;
    } else if (yes.kind === "decision") {
      place(no.id, row, 2);
      edges.push({ from: decision.id, to: no.id, kind: "side", label: "no" });
      edges.push({ from: decision.id, to: yes.id, kind: "down", label: "yes" });
      next = yes;
    } else {
      place(yes.id, row, 2);
      edges.push({ from: decision.id, to: yes.id, kind: "side", label: "yes" });
      row += 1;
      place(no.id, row, 1);
      edges.push({ from: decision.id, to: no.id, kind: "down", label: "no" });
      lastInSpine = no.id;
    }
    decision = next;
  }

  for (const node of chart.nodes) {
    if (placed.has(node.id)) continue;
    if (node.kind !== "loop") throw new Error(`${chart.id}: node "${node.id}" has no place`);
    row += 1;
    place(node.id, row, 1);
  }

  const colOf = new Map(cells.map((c) => [c.id, c.col]));
  for (const node of chart.nodes) {
    if (node.kind === "action") {
      const target = get(node.next);
      if (target.kind !== "loop") throw new Error(`${chart.id}: action "${node.id}" does not lead to the loop node`);
      const straightDown = node.id === lastInSpine && colOf.get(node.id) === 1;
      edges.push({ from: node.id, to: target.id, kind: straightDown ? "down" : "bus" });
    } else if (node.kind === "loop") {
      edges.push({ from: node.id, to: get(node.next).id, kind: "return" });
    }
  }
  return { cells, rows: row, edges };
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Point = [number, number];
export type Direction = "down" | "right" | "left";
export interface Route {
  edge: Edge;
  points: Point[];
  /** The tip of the arrow head and where it points. */
  head: { x: number; y: number; dir: Direction };
  label?: { text: string; x: number; y: number; anchor: "start" | "middle" };
}

/**
 * Line points for every edge, from the boxes of the nodes (relative to the chart's own box,
 * which is `width` wide). The left return line runs halfway between the chart edge and the
 * leftmost box; the right bus runs halfway between the rightmost box and the chart edge.
 */
export function routeEdges(layout: ChartLayout, boxes: ReadonlyMap<string, Box>, width: number): Route[] {
  const all = [...boxes.values()];
  if (all.length === 0) return [];
  const minLeft = Math.min(...all.map((b) => b.x));
  const maxRight = Math.max(...all.map((b) => b.x + b.w));
  const leftX = minLeft / 2;
  const busX = (maxRight + width) / 2;
  const routes: Route[] = [];
  for (const edge of layout.edges) {
    const f = boxes.get(edge.from);
    const t = boxes.get(edge.to);
    if (!f || !t) continue;
    const fcy = f.y + f.h / 2;
    const tcy = t.y + t.h / 2;
    let route: Route;
    if (edge.kind === "down") {
      const x = f.x + f.w / 2;
      const y1 = f.y + f.h;
      route = { edge, points: [[x, y1], [x, t.y]], head: { x, y: t.y, dir: "down" } };
      if (edge.label) route.label = { text: edge.label, x: x + 6, y: (y1 + t.y) / 2 + 4, anchor: "start" };
    } else if (edge.kind === "side") {
      const x1 = f.x + f.w;
      route = { edge, points: [[x1, fcy], [t.x, fcy]], head: { x: t.x, y: fcy, dir: "right" } };
      if (edge.label) route.label = { text: edge.label, x: (x1 + t.x) / 2, y: fcy - 6, anchor: "middle" };
    } else if (edge.kind === "bus") {
      const tr = t.x + t.w;
      route = {
        edge,
        points: [[f.x + f.w, fcy], [busX, fcy], [busX, tcy], [tr, tcy]],
        head: { x: tr, y: tcy, dir: "left" },
      };
    } else {
      route = {
        edge,
        points: [[f.x, fcy], [leftX, fcy], [leftX, tcy], [t.x, tcy]],
        head: { x: t.x, y: tcy, dir: "right" },
      };
    }
    routes.push(route);
  }
  return routes;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function pathData(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join(" ");
}

export function headData(head: Route["head"], size = 6): string {
  const { x, y, dir } = head;
  const s = size;
  const h = size * 0.7;
  const tri: Point[] =
    dir === "down"
      ? [[x - h, y - s], [x + h, y - s], [x, y]]
      : dir === "right"
        ? [[x - s, y - h], [x - s, y + h], [x, y]]
        : [[x + s, y - h], [x + s, y + h], [x, y]];
  return `${pathData(tri)} Z`;
}
