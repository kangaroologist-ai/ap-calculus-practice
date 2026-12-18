import raw from "./charts.json" with { type: "json" };

/** The data of the three roadmap charts (S4). `charts.json` is made by a script; do not edit it. */

export type ChartId = "limits" | "derivatives" | "integrals";

interface NodeText {
  id: string;
  /** The text shown in the box, one entry per line. */
  lines: string[];
  note?: string;
  /** Worked examples as LaTeX. */
  examples?: string[];
}

export interface StartNode extends NodeText {
  kind: "start";
}
export interface DecisionNode extends NodeText {
  kind: "decision";
  ifYes: string;
  ifNo: string;
}
export interface ActionNode extends NodeText {
  kind: "action";
  next: string;
}
export interface LoopNode extends NodeText {
  kind: "loop";
  next: string;
}
export interface EndNode extends NodeText {
  kind: "end";
}
/** A second, quiet end: the loop cannot go on. */
export interface StopNode extends NodeText {
  kind: "stop";
}

export type ChartNode = DecisionNode | ActionNode | LoopNode | EndNode | StopNode;
export type FlowNode = StartNode | ChartNode;

export interface SideItem {
  see: string;
  do: string;
}

export interface Chart {
  id: ChartId;
  title: string;
  motto: string;
  start: Omit<StartNode, "kind">;
  nodes: ChartNode[];
  sideTitle: string;
  side: SideItem[];
}

const data: { charts: unknown } = raw;

/** The charts in page order: limits, derivatives, integrals. tests/roadmap-data.test.ts checks their shape. */
export const CHARTS = data.charts as readonly Chart[];

export function chartById(id: ChartId): Chart {
  const chart = CHARTS.find((c) => c.id === id);
  if (!chart) throw new Error(`No roadmap chart "${id}"`);
  return chart;
}

/** The start and every node of a chart, the start first. */
export function flowNodes(chart: Chart): FlowNode[] {
  return [{ ...chart.start, kind: "start" }, ...chart.nodes];
}
