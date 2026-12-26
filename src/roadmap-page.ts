import "./style.css";
import "./no-install-offer";
import { esc } from "./formula";
import { renderChart, wireChart, type WiredChart } from "./roadmap/chart";
import { CHARTS } from "./roadmap/data";

const host = document.querySelector<HTMLElement>("[data-roadmaps]");
if (host) {
  host.innerHTML = CHARTS.map(
    (chart) =>
      `<section data-section="${esc(chart.id)}" class="help-section rm-section" aria-labelledby="${esc(chart.id)}-title"><h2 id="${esc(chart.id)}-title">${esc(chart.title)}</h2><p class="rm-motto">${esc(chart.motto)}</p>${renderChart(chart)}</section>`,
  ).join("");
  const sections = new Map<string, HTMLElement>();
  const wired = new Map<string, WiredChart>();
  for (const section of host.querySelectorAll<HTMLElement>("[data-section]"))
    sections.set(section.dataset.section!, section);
  for (const chart of CHARTS) {
    const root = sections.get(chart.id)?.querySelector<HTMLElement>(".rm");
    if (root) wired.set(chart.id, wireChart(root, chart));
  }

  // Opening at a chart (/roadmap.html#limits): the section goes to the top, and on a low screen the
  // first question's box comes out from under the stage. The page does this itself. The sections get
  // their ids, the targets of the links, only when the page has loaded: with the ids there from the
  // start the browser goes to the anchor too, and Safari does it again when a slow style sheet arrives.
  const nameSections = () => {
    for (const [id, section] of sections) section.id = id;
  };
  const open = (id: string) => {
    sections.get(id)?.scrollIntoView();
    wired.get(id)?.reveal();
  };
  const wanted = decodeURIComponent(location.hash.slice(1));
  if (sections.has(wanted)) {
    // A reader who has started to use the page is not pulled back.
    let used = false;
    for (const type of ["wheel", "touchmove", "keydown", "pointerdown"])
      window.addEventListener(type, () => (used = true), { once: true, passive: true, capture: true });
    const again = () => {
      if (!used) open(wanted);
    };
    open(wanted);
    document.addEventListener("click", nameSections, { once: true, capture: true });
    const loaded =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((done) => window.addEventListener("load", () => requestAnimationFrame(() => done()), { once: true }));
    void loaded
      .then(() => {
        nameSections();
        again();
        // The formula fonts change the heights.
        return document.fonts?.ready;
      })
      .then(() => requestAnimationFrame(again));
  } else nameSections();
  window.addEventListener("hashchange", () => wired.get(decodeURIComponent(location.hash.slice(1)))?.reveal());
}
