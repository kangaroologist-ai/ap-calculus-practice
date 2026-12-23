import "./style.css";
import { esc } from "./formula";
import { renderChart, wireChart, type WiredChart } from "./roadmap/chart";
import { CHARTS } from "./roadmap/data";

const host = document.querySelector<HTMLElement>("[data-roadmaps]");
if (host) {
  host.innerHTML = CHARTS.map(
    (chart) =>
      `<section id="${esc(chart.id)}" class="help-section rm-section" aria-labelledby="${esc(chart.id)}-title"><h2 id="${esc(chart.id)}-title">${esc(chart.title)}</h2><p class="rm-motto">${esc(chart.motto)}</p>${renderChart(chart)}</section>`,
  ).join("");
  const wired = new Map<string, WiredChart>();
  for (const chart of CHARTS) {
    const root = host.querySelector<HTMLElement>(`#${chart.id} .rm`);
    if (root) wired.set(chart.id, wireChart(root, chart));
  }
  // The sections are built after the browser looked for the anchor, so open it here. On a low
  // screen the question's box may then be under the stage: bring it into view.
  const id = decodeURIComponent(location.hash.slice(1));
  const open = () => {
    document.getElementById(id)?.scrollIntoView();
    wired.get(id)?.reveal();
  };
  if (id) {
    open();
    // When the page has loaded, the browser goes to the anchor itself, and the formula fonts change
    // the heights: open it once more after both.
    const loaded =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((done) => window.addEventListener("load", () => requestAnimationFrame(() => done()), { once: true }));
    void loaded.then(() => document.fonts?.ready).then(() => requestAnimationFrame(open));
  }
}
