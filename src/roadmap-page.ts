import "./style.css";
import { esc } from "./formula";
import { renderChart, wireChart } from "./roadmap/chart";
import { CHARTS } from "./roadmap/data";

const host = document.querySelector<HTMLElement>("[data-roadmaps]");
if (host) {
  host.innerHTML = CHARTS.map(
    (chart) =>
      `<section id="${esc(chart.id)}" class="help-section rm-section" aria-labelledby="${esc(chart.id)}-title"><h2 id="${esc(chart.id)}-title">${esc(chart.title)}</h2><p class="rm-motto">${esc(chart.motto)}</p>${renderChart(chart)}</section>`,
  ).join("");
  for (const chart of CHARTS) {
    const root = host.querySelector<HTMLElement>(`#${chart.id} .rm`);
    if (root) wireChart(root, chart);
  }
  // The sections are built after the browser looked for the anchor, so open it here.
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) document.getElementById(id)?.scrollIntoView();
}
