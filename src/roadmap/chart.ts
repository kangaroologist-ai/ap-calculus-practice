import { esc } from "../formula";
import { BOXES } from "./boxes";
import { flowNodes, type Chart, type FlowNode } from "./data";
import { headData, layoutChart, pathData, routeEdges, type Box, type Edge, type Route } from "./layout";
import { renderPicker, renderStage, wireStage } from "./stage";
import { markup, spoken } from "./tex";
import "./roadmap.css";

/**
 * The roadmap chart component (S2): the examples to choose from, the loop drawing with a formula in
 * every box, the stage that moves an example through the loop (`stage.ts`), and (optionally) the
 * side list. It keeps no page-level state, so several charts can share one page. `renderChart`
 * returns the HTML; `wireChart` makes one rendered chart work.
 */

const KIND_NAME: Record<FlowNode["kind"], string> = {
  start: "Start",
  decision: "Question",
  action: "Step",
  loop: "Loop",
  end: "End",
  stop: "Stop",
};

const ICON: Partial<Record<FlowNode["kind"], string>> = {
  end: `<svg class="rm-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 8.2 7.1 10.2 11 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  loop: `<svg class="rm-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.2 9.5A5 5 0 1 0 4.6 4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M3.6 1.8 4.6 4.4 2 5.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

let instances = 0;

const textOf = (node: FlowNode) => node.lines.join(" ");

export interface ChartOptions {
  /** Show the side list ("what you see / what to do") under the chart. Default: true. */
  side?: boolean;
}

export function renderChart(chart: Chart, options: ChartOptions = {}): string {
  instances += 1;
  const prefix = `rm-${chart.id}-${instances}`;
  const nodes = new Map(flowNodes(chart).map((n) => [n.id, n]));
  const layout = layoutChart(chart);
  const items = layout.cells
    .map((cell) => {
      const node = nodes.get(cell.id)!;
      const box = BOXES[chart.id][node.id];
      let after = "";
      if (node.kind === "decision") {
        const yes = nodes.get(node.ifYes);
        const no = nodes.get(node.ifNo);
        // A sentence end for the spoken text; a node that already ends in "?" or "." gets none.
        const end = (n: FlowNode | undefined) => (n ? textOf(n).replace(/[.?]$/, "") : "");
        // The button names this span as its description, so Tab users hear where yes and no go.
        after = `<span class="rm-sr" id="${prefix}-${esc(node.id)}-to">Yes: ${esc(end(yes))}. No: ${esc(end(no))}.</span>`;
      } else if (node.kind === "loop") {
        after = `<span class="rm-sr">Then back to the start.</span>`;
      }
      const lines = (box?.words ?? node.lines).map((text) => `<span>${esc(text)}</span>`).join("");
      const algebra = box?.tex
        ? `<span class="rm-alg" aria-hidden="true">${markup(box.tex)}</span><span class="rm-sr">For example: ${esc(spoken(box.tex))}</span>`
        : "";
      return `<li class="rm-cell" style="grid-row:${cell.row};grid-column:${cell.col}"><button type="button" class="rm-node is-${node.kind}" data-node="${esc(node.id)}"${node.kind === "decision" ? ` aria-describedby="${prefix}-${esc(node.id)}-to"` : ""}><span class="rm-sr">${KIND_NAME[node.kind]}: </span>${ICON[node.kind] ?? ""}<span class="rm-text">${lines}${algebra}</span></button>${after}</li>`;
    })
    .join("");
  const side =
    options.side === false
      ? ""
      : `<div class="rm-side"><h3 class="rm-side-title">${esc(chart.sideTitle)}</h3><table class="rm-side-table"><thead><tr><th scope="col">What you see</th><th scope="col">What to do</th></tr></thead><tbody>${chart.side
          .map((item) => `<tr><td>${esc(item.see)}</td><td>${esc(item.do)}</td></tr>`)
          .join("")}</tbody></table></div>`;
  return `<div class="rm" data-chart="${esc(chart.id)}">${renderPicker(chart)}<div class="rm-body"><div class="rm-diagram"><svg class="rm-lines" aria-hidden="true" focusable="false"></svg><ol class="rm-flow" role="list" aria-label="${esc(chart.title)} loop">${items}</ol></div>${renderStage(chart)}</div>${side}</div>`;
}

export interface WiredChart {
  /** Bring the current box into view, for a page or a dialog that opens at this chart. */
  reveal(): void;
  /** Stop the example and remove every listener. */
  stop(): void;
}

/** Makes one chart rendered by `renderChart` work: the lines, the example, the choice of a box. */
export function wireChart(root: HTMLElement, chart: Chart): WiredChart {
  const diagram = root.querySelector<HTMLElement>(".rm-diagram");
  const svg = root.querySelector<SVGSVGElement>(".rm-lines");
  if (!diagram || !svg) throw new Error(`Roadmap "${chart.id}" is not rendered`);
  const layout = layoutChart(chart);
  const buttons = [...root.querySelectorAll<HTMLButtonElement>(".rm-node")];
  const boxes = new Map<string, Box>();
  const routes = new Map<Edge, Route>();

  // Measures in the diagram's own (untransformed) layout coordinates: a scale or translate on an
  // ancestor (the dialog's opening animation) changes no offset, so it cannot shift the lines.
  const offsetIn = (el: HTMLElement): { x: number; y: number } | null => {
    let x = 0;
    let y = 0;
    let node: HTMLElement = el;
    while (node !== diagram) {
      x += node.offsetLeft;
      y += node.offsetTop;
      const parent: Element | null = node.offsetParent;
      if (!(parent instanceof HTMLElement)) return null;
      if (parent !== diagram) {
        x += parent.clientLeft;
        y += parent.clientTop;
      }
      node = parent;
    }
    return { x, y };
  };
  /** A formula that is wider than its box gets smaller, down to 12 px. */
  const fitAlgebra = () => {
    for (const el of root.querySelectorAll<HTMLElement>(".rm-alg")) {
      el.style.fontSize = "";
      const room = el.clientWidth;
      const drawn = el.firstElementChild?.getBoundingClientRect().width ?? 0;
      const scale = diagram.getBoundingClientRect().width / diagram.offsetWidth || 1;
      const fit = room / (drawn / scale);
      if (fit < 1) el.style.fontSize = `${Math.max(12, 15 * fit)}px`;
    }
  };
  const measure = () => {
    const width = diagram.clientWidth;
    if (width === 0 || diagram.clientHeight === 0) return;
    boxes.clear();
    for (const button of buttons) {
      const at = offsetIn(button);
      if (at && button.dataset.node)
        boxes.set(button.dataset.node, { x: at.x, y: at.y, w: button.offsetWidth, h: button.offsetHeight });
    }
    routes.clear();
    const drawn = routeEdges(layout, boxes, width);
    for (const route of drawn) routes.set(route.edge, route);
    svg.innerHTML =
      drawn
        .map(
          (route) =>
            `<path class="rm-line" d="${pathData(route.points)}"/><path class="rm-head" d="${headData(route.head)}"/>` +
            (route.label
              ? `<text class="rm-label" x="${Math.round(route.label.x)}" y="${Math.round(route.label.y)}" text-anchor="${route.label.anchor}">${route.label.text}</text>`
              : ""),
        )
        .join("") + `<g class="rm-route"></g>`;
  };
  fitAlgebra();
  measure();
  const stage = wireStage(root, chart, {
    layout,
    route: (edge) => routes.get(edge),
  });
  const onClick = (event: Event) => {
    const button = (event.target as Element | null)?.closest?.<HTMLButtonElement>(".rm-node");
    if (button?.dataset.node && root.contains(button)) stage.jump(button.dataset.node);
  };
  root.addEventListener("click", onClick);
  let width = diagram.clientWidth;
  const again = () => {
    if (diagram.clientWidth !== width) {
      width = diagram.clientWidth;
      fitAlgebra();
    }
    measure();
    stage.redraw();
  };
  const observer = new ResizeObserver(again);
  observer.observe(diagram);
  for (const button of buttons) observer.observe(button);
  void document.fonts?.ready.then(() => {
    fitAlgebra();
    again();
  });
  return {
    reveal: stage.reveal,
    stop: () => {
      observer.disconnect();
      stage.stop();
      root.removeEventListener("click", onClick);
    },
  };
}
