import { esc, math } from "../formula";
import { flowNodes, type Chart, type FlowNode } from "./data";
import { headData, layoutChart, pathData, routeEdges, type Box } from "./layout";
import "./roadmap.css";

/**
 * The roadmap chart component (S2): the loop drawing, its detail panel and (optionally) its side
 * list. It keeps no page-level state, so several charts can share one page. `renderChart` returns
 * the HTML; `wireChart` makes one rendered chart work and returns a function that stops it.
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

const EMPTY_DETAIL = `<p class="rm-empty">Select a box in the chart to see its notes and examples.</p>`;

let instances = 0;

const textOf = (node: FlowNode) => node.lines.join(" ");

function nodeMap(chart: Chart): Map<string, FlowNode> {
  return new Map(flowNodes(chart).map((n) => [n.id, n]));
}

export interface ChartOptions {
  /** Show the side list ("what you see / what to do") under the detail panel. Default: true. */
  side?: boolean;
}

export function renderChart(chart: Chart, options: ChartOptions = {}): string {
  instances += 1;
  const panelId = `rm-${chart.id}-${instances}-detail`;
  const nodes = nodeMap(chart);
  const layout = layoutChart(chart);
  const items = layout.cells
    .map((cell) => {
      const node = nodes.get(cell.id)!;
      let after = "";
      if (node.kind === "decision") {
        const yes = nodes.get(node.ifYes);
        const no = nodes.get(node.ifNo);
        after = `<span class="rm-sr">Yes: ${esc(yes ? textOf(yes) : "")}. No: ${esc(no ? textOf(no) : "")}.</span>`;
      } else if (node.kind === "loop") {
        after = `<span class="rm-sr">Then back to the start.</span>`;
      }
      const lines = node.lines.map((line) => `<span>${esc(line)}</span>`).join("");
      return `<li class="rm-cell" style="grid-row:${cell.row};grid-column:${cell.col}"><button type="button" class="rm-node is-${node.kind}" data-node="${esc(node.id)}" aria-pressed="false" aria-controls="${panelId}"><span class="rm-sr">${KIND_NAME[node.kind]}: </span>${ICON[node.kind] ?? ""}<span class="rm-text">${lines}</span></button>${after}</li>`;
    })
    .join("");
  const side =
    options.side === false
      ? ""
      : `<div class="rm-side"><h3 class="rm-side-title">${esc(chart.sideTitle)}</h3><table class="rm-side-table"><thead><tr><th scope="col">What you see</th><th scope="col">What to do</th></tr></thead><tbody>${chart.side
          .map((item) => `<tr><td>${esc(item.see)}</td><td>${esc(item.do)}</td></tr>`)
          .join("")}</tbody></table></div>`;
  return `<div class="rm" data-chart="${esc(chart.id)}"><div class="rm-body"><div class="rm-diagram"><svg class="rm-lines" aria-hidden="true" focusable="false"></svg><ol class="rm-flow" role="list" aria-label="${esc(chart.title)} loop">${items}</ol></div><div class="rm-aside"><div class="rm-detail" id="${panelId}" aria-live="polite">${EMPTY_DETAIL}</div>${side}</div></div></div>`;
}

function detailHtml(node: FlowNode): string {
  const examples = node.examples ?? [];
  return [
    `<p class="eyebrow rm-kind">${KIND_NAME[node.kind]}</p>`,
    `<h3 class="rm-detail-title">${node.lines.map(esc).join("<br>")}</h3>`,
    node.note ? `<p class="rm-note">${esc(node.note)}</p>` : "",
    examples.length
      ? `<div class="rm-examples"><p class="rm-examples-title">Examples</p>${examples.map(math).join("")}</div>`
      : "",
  ].join("");
}

const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Makes one chart rendered by `renderChart` work: selection, keyboard, detail panel, lines. */
export function wireChart(root: HTMLElement, chart: Chart): () => void {
  const diagram = root.querySelector<HTMLElement>(".rm-diagram");
  const svg = root.querySelector<SVGSVGElement>(".rm-lines");
  const panel = root.querySelector<HTMLElement>(".rm-detail");
  if (!diagram || !svg || !panel) throw new Error(`Roadmap "${chart.id}" is not rendered`);
  const nodes = nodeMap(chart);
  const layout = layoutChart(chart);
  const buttons = [...root.querySelectorAll<HTMLButtonElement>(".rm-node")];

  const select = (id: string) => {
    const node = nodes.get(id);
    if (!node) return;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.node === id));
    panel.innerHTML = detailHtml(node);
    const box = panel.getBoundingClientRect();
    if (box.top >= window.innerHeight || box.bottom <= 0)
      panel.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  };
  const onClick = (event: Event) => {
    const button = (event.target as Element | null)?.closest?.<HTMLButtonElement>(".rm-node");
    if (button?.dataset.node && root.contains(button)) select(button.dataset.node);
  };
  root.addEventListener("click", onClick);

  const draw = () => {
    const base = diagram.getBoundingClientRect();
    if (base.width === 0 || base.height === 0) return;
    const boxes = new Map<string, Box>();
    for (const button of buttons) {
      const r = button.getBoundingClientRect();
      if (button.dataset.node)
        boxes.set(button.dataset.node, { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
    }
    svg.innerHTML = routeEdges(layout, boxes, base.width)
      .map(
        (route) =>
          `<path class="rm-line" d="${pathData(route.points)}"/><path class="rm-head" d="${headData(route.head)}"/>` +
          (route.label
            ? `<text class="rm-label" x="${Math.round(route.label.x)}" y="${Math.round(route.label.y)}" text-anchor="${route.label.anchor}">${route.label.text}</text>`
            : ""),
      )
      .join("");
  };
  const observer = new ResizeObserver(() => draw());
  observer.observe(diagram);
  for (const button of buttons) observer.observe(button);
  void document.fonts?.ready.then(draw);
  draw();

  return () => {
    observer.disconnect();
    root.removeEventListener("click", onClick);
  };
}
