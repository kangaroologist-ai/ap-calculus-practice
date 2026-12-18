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
        // A sentence end for the spoken text; a node that already ends in "?" or "." gets none.
        const spoken = (n: FlowNode | undefined) => (n ? textOf(n).replace(/[.?]$/, "") : "");
        // The button names this span as its description, so Tab users hear where yes and no go.
        after = `<span class="rm-sr" id="${panelId}-${esc(node.id)}-to">Yes: ${esc(spoken(yes))}. No: ${esc(spoken(no))}.</span>`;
      } else if (node.kind === "loop") {
        after = `<span class="rm-sr">Then back to the start.</span>`;
      }
      const lines = node.lines.map((line) => `<span>${esc(line)}</span>`).join("");
      return `<li class="rm-cell" style="grid-row:${cell.row};grid-column:${cell.col}"><button type="button" class="rm-node is-${node.kind}" data-node="${esc(node.id)}" aria-pressed="false" aria-controls="${panelId}"${node.kind === "decision" ? ` aria-describedby="${panelId}-${esc(node.id)}-to"` : ""}><span class="rm-sr">${KIND_NAME[node.kind]}: </span>${ICON[node.kind] ?? ""}<span class="rm-text">${lines}</span></button>${after}</li>`;
    })
    .join("");
  const side =
    options.side === false
      ? ""
      : `<div class="rm-side"><h3 class="rm-side-title">${esc(chart.sideTitle)}</h3><table class="rm-side-table"><thead><tr><th scope="col">What you see</th><th scope="col">What to do</th></tr></thead><tbody>${chart.side
          .map((item) => `<tr><td>${esc(item.see)}</td><td>${esc(item.do)}</td></tr>`)
          .join("")}</tbody></table></div>`;
  return `<div class="rm" data-chart="${esc(chart.id)}"><div class="rm-body"><div class="rm-diagram"><svg class="rm-lines" aria-hidden="true" focusable="false"></svg><ol class="rm-flow" role="list" aria-label="${esc(chart.title)} loop">${items}</ol></div><div class="rm-aside"><p class="rm-sr rm-announce" aria-live="polite"></p><div class="rm-detail" id="${panelId}">${EMPTY_DETAIL}</div>${side}</div></div></div>`;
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

/** The nearest ancestor that scrolls vertically, or null for the page itself. */
function scrollingAncestor(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll" || overflow === "overlay") && node.scrollHeight > node.clientHeight)
      return node;
  }
  return null;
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
  // A formula wider than the panel scrolls; its cue says so (as on the practice card).
  const cueFormulas = () => {
    for (const el of panel.querySelectorAll<HTMLElement>(".formula")) {
      const cue = el.nextElementSibling as HTMLElement | null;
      if (cue?.classList.contains("formula-scroll")) cue.hidden = el.scrollWidth <= el.clientWidth + 1;
    }
  };

  const select = (id: string) => {
    const node = nodes.get(id);
    if (!node) return;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.node === id));
    panel.innerHTML = detailHtml(node);
    cueFormulas();
    // One live element that stays in the page says which node is shown; the panel itself is
    // replaced on every selection, and a live region that arrives with its text is not announced.
    const announce = root.querySelector<HTMLElement>(".rm-announce");
    if (announce) announce.textContent = `${KIND_NAME[node.kind]}: ${textOf(node)}`;
    // Scroll the panel into view inside its nearest scrolling ancestor (a dialog or the page), so
    // the roadmap page and the dialog behave the same.
    const box = panel.getBoundingClientRect();
    const scroller = scrollingAncestor(panel);
    const view = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
    // Stacked layout (the panel is under the chart, as on a phone): bring the whole panel into
    // view. Side by side: scroll only when no part of the panel can be seen.
    const stacked = box.top >= diagram.getBoundingClientRect().bottom - 1;
    const hidden = box.top >= view.bottom || box.bottom <= view.top;
    const cut = box.top < view.top || box.bottom > view.bottom;
    if (hidden || (stacked && cut))
      panel.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  };
  const onClick = (event: Event) => {
    const button = (event.target as Element | null)?.closest?.<HTMLButtonElement>(".rm-node");
    if (button?.dataset.node && root.contains(button)) select(button.dataset.node);
  };
  root.addEventListener("click", onClick);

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
  const draw = () => {
    const width = diagram.clientWidth;
    if (width === 0 || diagram.clientHeight === 0) return;
    const boxes = new Map<string, Box>();
    for (const button of buttons) {
      const at = offsetIn(button);
      if (at && button.dataset.node)
        boxes.set(button.dataset.node, { x: at.x, y: at.y, w: button.offsetWidth, h: button.offsetHeight });
    }
    svg.innerHTML = routeEdges(layout, boxes, width)
      .map(
        (route) =>
          `<path class="rm-line" d="${pathData(route.points)}"/><path class="rm-head" d="${headData(route.head)}"/>` +
          (route.label
            ? `<text class="rm-label" x="${Math.round(route.label.x)}" y="${Math.round(route.label.y)}" text-anchor="${route.label.anchor}">${route.label.text}</text>`
            : ""),
      )
      .join("");
  };
  const observer = new ResizeObserver(() => {
    draw();
    cueFormulas();
  });
  observer.observe(diagram);
  observer.observe(panel);
  for (const button of buttons) observer.observe(button);
  void document.fonts?.ready.then(draw);
  draw();

  return () => {
    observer.disconnect();
    root.removeEventListener("click", onClick);
  };
}
