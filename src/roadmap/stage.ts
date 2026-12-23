import { esc, math } from "../formula";
import { BOXES } from "./boxes";
import { flowNodes, type Chart, type FlowNode } from "./data";
import { headData, pathData, type ChartLayout, type Edge, type Point, type Route } from "./layout";
import { markup, plain, rich, spoken } from "./tex";
import { WALKS, type Walk } from "./walks";

/**
 * The stage of a roadmap chart: one example goes round the loop. It shows the expression, asks the
 * question of the box that the example stands on, and moves on with the answer. A piece of the
 * expression travels along the lines of the chart; parts that a step moves fly to their new place.
 * Every step is complete at once; the motion only explains it, and a new step cuts it short.
 */

const icon = (d: string) =>
  `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const ICONS = {
  back: icon('<path d="M11 4 6 9l5 5"/>'),
  play: icon('<path d="M6 4.2v9.6L14 9Z"/>'),
  pause: icon('<path d="M6.5 4.5v9M11.5 4.5v9"/>'),
  notes: icon('<circle cx="9" cy="9" r="6.5"/><path d="M9 8.3v3.6M9 5.9v.1"/>'),
  side: icon('<path d="M3.5 9h11M10.5 5l4 4-4 4"/>'),
  down: icon('<path d="M9 3.5v11M5 10.5l4 4 4-4"/>'),
  again: icon('<path d="M3.8 10.5A5.4 5.4 0 1 0 5.2 5"/><path d="M4.4 2.2 5.2 5 2.4 5.8"/>'),
};

export function renderPicker(chart: Chart): string {
  const chips = WALKS[chart.id]
    .map(
      (walk, i) =>
        `<button type="button" class="rm-chip" data-walk="${esc(walk.id)}" aria-pressed="${i === 0}"><span aria-hidden="true">${markup(walk.given)}</span><span class="rm-sr">${esc(spoken(walk.given))}</span></button>`,
    )
    .join("");
  return `<div class="rm-picker" role="group" aria-label="${esc(chart.title)}: examples">${chips}</div>`;
}

export function renderStage(chart: Chart): string {
  const tool = (name: "back" | "play" | "notes", label: string, extra = "") =>
    `<button type="button" class="rm-tool" data-do="${name}" aria-label="${label}" title="${label}"${extra}>${ICONS[name]}</button>`;
  return `<section class="rm-stage" aria-label="${esc(chart.title)}: the example, step by step"><p class="rm-given"><span class="rm-given-tex"></span><span class="rm-round"></span></p><div class="rm-expr"><span class="rm-spot" aria-hidden="true" hidden></span><div class="rm-expr-tex" role="math"></div></div><div class="rm-words" aria-live="polite"></div><div class="rm-notes" hidden></div><div class="rm-controls">${tool("back", "Back")}${tool("play", "Play")}${tool("notes", "Notes on this box", ' aria-expanded="false"')}<span class="rm-answers"></span></div></section>`;
}

/** What the chart component gives the stage: the lines, measured in the chart's own coordinates. */
export interface Geometry {
  layout: ChartLayout;
  route(edge: Edge): Route | undefined;
}
export interface Stage {
  /** Show a box at work: the example (or another one) at a step that stands on it. */
  jump(node: string): void;
  /** Fit and draw again after the chart was measured. */
  redraw(): void;
  /** Bring the current box into view at once, for example when the page opens at this chart. */
  reveal(): void;
  stop(): void;
}

// The site's --ease-in-out and --ease-out (src/style.css), for the Web Animations API.
const EASE = "cubic-bezier(0.77, 0, 0.175, 1)";
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Two expressions with the same look differ only in names and marks. */
const look = (tex: string) => plain(tex).replace(/[{}\s]/g, "");

/** The box around what is really drawn: layout boxes of a formula are taller than its glyphs. */
function ink(el: Element): DOMRect | undefined {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (r: DOMRect) => {
    if (r.width < 0.5 || r.height < 0.5) return;
    left = Math.min(left, r.left);
    top = Math.min(top, r.top);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  };
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) add(r);
  }
  for (const svg of el.querySelectorAll("svg")) add(svg.getBoundingClientRect());
  return right > left ? new DOMRect(left, top, right - left, bottom - top) : undefined;
}

/** The nearest ancestor that scrolls vertically, or null for the page itself. */
function scrollingAncestor(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

export function wireStage(root: HTMLElement, chart: Chart, geo: Geometry): Stage {
  const $ = <T extends Element>(selector: string): T => {
    const el = root.querySelector<T>(selector);
    if (!el) throw new Error(`Roadmap "${chart.id}" has no ${selector}`);
    return el;
  };
  const stage = $<HTMLElement>(".rm-stage");
  const expr = $<HTMLElement>(".rm-expr");
  const exprTex = $<HTMLElement>(".rm-expr-tex");
  const spot = $<HTMLElement>(".rm-spot");
  const words = $<HTMLElement>(".rm-words");
  const notes = $<HTMLElement>(".rm-notes");
  const answers = $<HTMLElement>(".rm-answers");
  const diagram = $<HTMLElement>(".rm-diagram");
  const lines = $<SVGSVGElement>(".rm-lines");
  const tool = (name: string) => $<HTMLButtonElement>(`[data-do="${name}"]`);

  const nodes = new Map<string, FlowNode>(flowNodes(chart).map((n) => [n.id, n]));
  const top = chart.start.id;
  const loop = chart.nodes.find((n) => n.kind === "loop")!.id;
  const first = chart.nodes.find((n) => n.kind === "decision")!.id;
  const walks = WALKS[chart.id];
  let walk: Walk = walks[0];
  let pos = 0;
  /** The line above the question: the reason of the last answer. */
  let reason: { label: string; say: string; wrong?: boolean } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let playing = false;

  // ---------- the path ----------
  const line = (from: string, to: string) => geo.layout.edges.find((e) => e.from === from && e.to === to);
  const known = (edges: (Edge | undefined)[]) => edges.filter((e): e is Edge => !!e);
  const startsRound = (i: number) =>
    walk.steps[i].at === top || (walk.steps[i].at === first && walk.steps[i - 1]?.at !== top);
  /** The lines between step i - 1 and step i. A new piece starts at the top of the chart. */
  function way(i: number): Edge[] {
    const to = walk.steps[i].at;
    const from = walk.steps[i - 1]?.at;
    const enter = to === top ? [] : known([line(top, to)]);
    if (from === undefined) return enter;
    if (from === to) return [];
    const direct = line(from, to);
    if (direct) return [direct];
    return nodes.get(from)!.kind === "action" ? [...known([line(from, loop), line(loop, top)]), ...enter] : enter;
  }
  const roundStart = (i: number) => {
    while (i > 0 && !startsRound(i)) i -= 1;
    return i;
  };
  const roundNumber = (i: number) => walk.steps.slice(0, i + 1).filter((_, j) => startsRound(j)).length;
  /** The lines of this round up to step i. */
  function trail(i: number): Edge[] {
    const start = roundStart(i);
    const edges = walk.steps[start].at === top ? [] : known([line(top, walk.steps[start].at)]);
    for (let j = start + 1; j <= i; j++) edges.push(...way(j));
    return edges;
  }
  const answerOf = (i: number): "yes" | "no" => {
    const node = nodes.get(walk.steps[i].at)!;
    return node.kind === "decision" && node.ifYes === walk.steps[i + 1].at ? "yes" : "no";
  };

  // ---------- motion ----------
  let running: Animation[] = [];
  let cleanups: (() => void)[] = [];
  function settle() {
    for (const a of running) a.cancel();
    running = [];
    for (const done of cleanups) done();
    cleanups = [];
  }
  const play = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const a = el.animate(frames, { fill: "both", ...options });
    running.push(a);
    return a;
  };

  function polyline(edges: Edge[]): Point[] {
    const points: Point[] = [];
    for (const edge of edges) {
      const route = geo.route(edge);
      if (!route) continue;
      const last = points.at(-1);
      if (last) points.push([route.points[0][0], last[1]]); // through the box, then on
      points.push(...route.points);
    }
    return points;
  }

  /**
   * The piece in question travels along the lines, and a line in the accent colour grows behind it.
   * Returns the time until it arrives.
   */
  function travel(edges: Edge[], piece: Element | null): number {
    const points = polyline(edges);
    if (points.length < 2) return 0;
    const lengths = points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
    const total = lengths.reduce((a, b) => a + b, 0);
    const duration = Math.round(Math.min(1300, Math.max(380, total * 1.5)));
    const token = document.createElement("span");
    token.className = "rm-token";
    token.setAttribute("aria-hidden", "true");
    const formula = document.createElement("span");
    formula.className = "ML__latex";
    if (piece) formula.append(...[...piece.childNodes].map((n) => n.cloneNode(true)));
    token.append(formula);
    diagram.append(token);
    const half = token.offsetWidth / 2;
    const width = diagram.clientWidth;
    // In one column the stage covers the lower part of the chart: the piece passes above it.
    const floor = oneColumn()
      ? stage.getBoundingClientRect().top - diagram.getBoundingClientRect().top - 18
      : Infinity;
    let run = 0;
    const frames = points.map(([x, y], i) => {
      run += lengths[i];
      const cx = Math.min(width - half, Math.max(half, x));
      const cy = Math.min(y, floor);
      return { transform: `translate(${cx}px, ${cy}px) translate(-50%, -50%)`, offset: total ? run / total : 0 };
    });
    play(token, frames, { duration, easing: EASE });
    play(token, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], { duration });
    const trace = document.createElementNS("http://www.w3.org/2000/svg", "path");
    trace.setAttribute("class", "rm-line rm-trace");
    trace.setAttribute("d", pathData(points));
    lines.append(trace);
    const length = trace.getTotalLength();
    trace.style.strokeDasharray = `${length}`;
    play(trace, [{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration, easing: EASE });
    const arrived = () => {
      clearTimeout(id);
      trace.remove();
      token.remove();
      paintRoute(pos);
    };
    const id = setTimeout(arrived, duration);
    cleanups.push(arrived);
    return duration;
  }

  const partsIn = (el: Element) => {
    const found = new Map<string, { el: HTMLElement; box: DOMRect }>();
    for (const part of el.querySelectorAll<HTMLElement>("[data-k]")) {
      const name = part.dataset.k!;
      const box = ink(part);
      if (box && !found.has(name)) found.set(name, { el: part, box });
    }
    return found;
  };

  let written = "";
  function writeExpression(tex: string) {
    written = tex;
    exprTex.innerHTML = markup(tex);
    exprTex.setAttribute("aria-label", spoken(tex));
    fitExpression();
    placeSpot();
  }
  /** An expression that is wider than the stage gets smaller. */
  function fitExpression() {
    exprTex.style.fontSize = "";
    const fit = expr.clientWidth / exprTex.scrollWidth;
    if (fit < 1) exprTex.style.fontSize = `${Math.max(0.68, fit * 0.98)}em`;
  }
  function placeSpot() {
    const now = exprTex.querySelector(".rm-now");
    const box = now && ink(now);
    spot.hidden = !box;
    if (!box) return;
    const base = expr.getBoundingClientRect();
    // The dialog opens with a scale: count in the stage's own pixels.
    const scale = base.width / expr.offsetWidth || 1;
    Object.assign(spot.style, {
      left: `${(box.left - base.left) / scale - 6}px`,
      top: `${(box.top - base.top) / scale - 3}px`,
      width: `${box.width / scale + 12}px`,
      height: `${box.height / scale + 6}px`,
    });
  }

  /** The mark slides from the piece it was on to the piece it is on now. */
  function slideSpot(from: DOMRect | null) {
    if (spot.hidden) return;
    if (!from) {
      play(spot, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      return;
    }
    const to = spot.getBoundingClientRect();
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    play(spot, [{ transformOrigin: "0 0", transform: start }, { transformOrigin: "0 0", transform: "none" }], {
      duration: 420,
      easing: EASE,
    });
  }

  /** Changes the expression; the parts with the same name fly from their old place to the new one. */
  function morph(tex: string) {
    if (tex === written) return;
    const oldSpot = spot.hidden ? null : spot.getBoundingClientRect();
    if (look(tex) === look(written)) {
      writeExpression(tex);
      slideSpot(oldSpot);
      return;
    }
    const before = partsIn(exprTex);
    const oldBox = exprTex.getBoundingClientRect();
    const shadow = exprTex.cloneNode(true) as HTMLElement;
    writeExpression(tex);
    const base = expr.getBoundingClientRect();
    const layer = document.createElement("div");
    layer.className = "rm-ghosts";
    layer.setAttribute("aria-hidden", "true");
    layer.style.fontSize = getComputedStyle(exprTex).fontSize;
    expr.append(layer);
    const flying: HTMLElement[] = [];
    let n = 0;
    for (const [name, to] of partsIn(exprTex)) {
      if (flying.some((el) => el.contains(to.el))) continue;
      const from = before.get(to.el.dataset.from ?? name) ?? before.get(name);
      if (!from) continue;
      const ghost = document.createElement("span");
      ghost.className = "ML__latex rm-ghost";
      ghost.append(to.el.cloneNode(true));
      layer.append(ghost);
      const drawn = ink(ghost);
      if (!drawn) continue;
      const frame = ghost.getBoundingClientRect();
      ghost.style.left = `${to.box.left - drawn.left + (frame.left - base.left)}px`;
      ghost.style.top = `${to.box.top - drawn.top + (frame.top - base.top)}px`;
      ghost.style.transformOrigin = `${drawn.left - frame.left + drawn.width / 2}px ${drawn.top - frame.top + drawn.height / 2}px`;
      const dx = from.box.left + from.box.width / 2 - (to.box.left + to.box.width / 2);
      const dy = from.box.top + from.box.height / 2 - (to.box.top + to.box.height / 2);
      const scale = Math.min(1.8, Math.max(0.6, from.box.height / to.box.height));
      play(ghost, [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: "none" }], {
        duration: 620,
        delay: 40 * n++,
        easing: EASE,
      });
      flying.push(to.el);
    }
    // What was there and has no name leaves at once; what is new comes in when the parts arrive.
    shadow.className = "rm-expr-old";
    shadow.setAttribute("aria-hidden", "true");
    shadow.removeAttribute("role");
    shadow.removeAttribute("aria-label");
    for (const part of shadow.querySelectorAll<HTMLElement>("[data-k]")) part.style.visibility = "hidden";
    Object.assign(shadow.style, { left: `${oldBox.left - base.left}px`, top: `${oldBox.top - base.top}px` });
    expr.append(shadow);
    play(shadow, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: EASE_OUT });
    for (const el of flying) el.style.visibility = "hidden";
    const lasts = 620 + 40 * Math.max(0, n - 1);
    const arrive = play(exprTex, [{ opacity: 0 }, { opacity: 0, offset: flying.length ? 0.55 : 0.1 }, { opacity: 1 }], {
      duration: flying.length ? lasts : 260,
    });
    slideSpot(oldSpot);
    const clean = () => {
      layer.remove();
      shadow.remove();
      for (const el of flying) el.style.removeProperty("visibility");
    };
    cleanups.push(clean);
    void arrive.finished.then(clean, () => undefined);
  }

  // ---------- what the page shows ----------
  /** The lines that this round has used up to step i, in the accent colour. */
  function paintRoute(i: number) {
    const group = root.querySelector<SVGGElement>(".rm-route");
    if (!group) return;
    group.innerHTML = trail(i)
      .map((edge) => geo.route(edge))
      .filter((r): r is Route => !!r)
      .map(
        (r) =>
          `<path class="rm-line" d="${pathData(r.points)}"/><path class="rm-head" d="${headData(r.head)}"/>` +
          (r.label
            ? `<text class="rm-label" x="${Math.round(r.label.x)}" y="${Math.round(r.label.y)}" text-anchor="${r.label.anchor}">${r.label.text}</text>`
            : ""),
      )
      .join("");
  }
  /** The name of a box in the stage: its own words, or the lines of the chart data as one phrase. */
  const wordsOf = (node: FlowNode) => {
    const text = (BOXES[chart.id][node.id]?.words?.[0] ?? node.lines.join(" ")).replace(/^Otherwise: /, "");
    return text[0].toUpperCase() + text.slice(1);
  };

  function paintWords() {
    const at = walk.steps[pos];
    const node = nodes.get(at.at)!;
    const why = reason
      ? `<p class="rm-why${reason.wrong ? " is-wrong" : ""}"><strong>${reason.label}</strong> ${rich(reason.say)}</p>`
      : "";
    words.innerHTML =
      node.kind === "decision"
        ? `${why}<p class="rm-ask">${esc(wordsOf(node))}</p>`
        : `${why}<p class="rm-did"><strong>${esc(wordsOf(node))}.</strong> ${rich(at.say)}</p>`;
    // The box may show shorter words: the notes begin with the full ones.
    notes.innerHTML = [
      `<p><strong>${esc(node.lines.join(" "))}</strong></p>`,
      node.note ? `<p>${rich(node.note)}</p>` : "",
      ...(node.examples ?? []).map(math),
    ].join("");
    cueNotes();
    $(".rm-round").textContent = `Round ${roundNumber(pos)}`;
  }
  /** A formula in the notes that is wider than the panel scrolls; its cue says so. */
  function cueNotes() {
    if (notes.hidden) return;
    for (const el of notes.querySelectorAll<HTMLElement>(".formula")) {
      const cue = el.nextElementSibling as HTMLElement | null;
      if (cue?.classList.contains("formula-scroll")) cue.hidden = el.scrollWidth <= el.clientWidth + 1;
    }
  }
  function paintControls() {
    const held = answers.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.answer
      : undefined;
    const node = nodes.get(walk.steps[pos].at)!;
    const last = pos === walk.steps.length - 1;
    if (node.kind === "decision") {
      const yes = line(node.id, node.ifYes)?.kind === "side" ? ICONS.side : ICONS.down;
      const no = line(node.id, node.ifNo)?.kind === "side" ? ICONS.side : ICONS.down;
      answers.innerHTML = `<button type="button" class="button subtle" data-answer="no">No${no}</button><button type="button" class="button subtle" data-answer="yes">Yes${yes}</button>`;
    } else if (last) {
      answers.innerHTML = `<button type="button" class="rm-tool" data-answer="again" aria-label="Again" title="Again">${ICONS.again}</button><button type="button" class="button primary" data-answer="other">Next example</button>`;
    } else {
      const label = node.kind === "start" ? "Substitute" : node.kind === "end" ? "Next piece" : "Back to the top";
      const inside = node.kind === "action" && walk.steps[pos + 1].at === node.id ? "Next" : label;
      answers.innerHTML = `<button type="button" class="button primary" data-answer="next">${inside}</button>`;
    }
    if (held !== undefined)
      (
        answers.querySelector<HTMLButtonElement>(`[data-answer="${held}"]`) ??
        answers.querySelector<HTMLButtonElement>("button:last-child")
      )?.focus({ preventScroll: true });
    const back = tool("back");
    if (pos === 0 && document.activeElement === back) tool("play").focus({ preventScroll: true });
    back.disabled = pos === 0;
  }
  function paintNodes(delay = 0) {
    for (const button of root.querySelectorAll<HTMLElement>(".rm-node")) {
      const on = button.dataset.node === walk.steps[pos].at;
      button.classList.toggle("is-on", on);
      button.style.setProperty("--rm-arrive", on ? `${delay}ms` : "0ms");
      if (on) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
  }
  /** One column: the stage rides at the bottom of the window, over the lower part of the chart. */
  const oneColumn = () => getComputedStyle(diagram.parentElement!).display !== "grid";
  /** Keeps a box (the current one, or the focused one) in the part of the window that the stage leaves free. */
  function reveal(options: { box?: HTMLElement | null; delay?: number; now?: boolean } = {}) {
    if (options.delay) {
      const id = setTimeout(() => reveal({ ...options, delay: 0 }), options.delay);
      cleanups.push(() => clearTimeout(id));
      return;
    }
    const target = options.box ?? root.querySelector<HTMLElement>(".rm-node.is-on");
    if (!target) return;
    const scroller = scrollingAncestor(root);
    const view = scroller ? scroller.getBoundingClientRect() : new DOMRect(0, 0, innerWidth, innerHeight);
    const covered = oneColumn() && getComputedStyle(stage).position === "sticky";
    const bottom = view.bottom - (covered ? stage.offsetHeight : 0);
    const box = target.getBoundingClientRect();
    if (box.top >= view.top + 20 && box.bottom <= bottom - 20) return;
    let by = box.top - view.top - Math.max(20, (bottom - view.top - box.height) * 0.4);
    // Past the end of the chart the stage would leave the bottom of the window, and its buttons with it.
    if (covered && by > 0) by = Math.min(by, Math.max(0, diagram.parentElement!.getBoundingClientRect().bottom - view.bottom));
    // The dialog opens with a scale: scroll in its own pixels.
    if (scroller) by /= view.width / scroller.offsetWidth || 1;
    (scroller ?? window).scrollBy({ top: by, behavior: options.now || reducedMotion() ? "instant" : "smooth" });
  }

  function paint(options: { motion?: Edge[]; scroll?: boolean } = {}) {
    let turn = 0;
    const tex = walk.steps[pos].tex;
    paintWords();
    paintControls();
    const moves = options.motion && !reducedMotion() ? options.motion : null;
    if (!moves) {
      paintRoute(pos);
      paintNodes();
      writeExpression(tex);
    } else {
      // What travels: the piece of the last question, or, after a step, the piece that comes next.
      const next = document.createElement("span");
      next.innerHTML = markup(tex);
      const now = pos > 0 ? exprTex.querySelector(".rm-now") : null;
      const piece = now ?? next.querySelector(".rm-now");
      if (pos > 0) paintRoute(pos - 1);
      else root.querySelector(".rm-route")?.replaceChildren();
      const arrives = travel(moves, piece);
      // Round the loop: first the piece leaves, then the view goes up to the top with it.
      if (moves.some((edge) => edge.kind === "return")) turn = arrives * 0.42;
      paintNodes(Math.round(arrives * 0.75));
      morph(tex);
    }
    if (options.scroll) reveal({ delay: turn });
  }

  // ---------- moves ----------
  function go(i: number) {
    if (i < 0 || i >= walk.steps.length) return;
    settle();
    const forward = i === pos + 1;
    pos = i;
    paint({ motion: forward ? way(i) : undefined, scroll: true });
  }
  function choose(id: string, at = 0) {
    settle();
    walk = walks.find((w) => w.id === id) ?? walks[0];
    pos = at;
    reason = null;
    for (const chip of root.querySelectorAll<HTMLElement>(".rm-chip"))
      chip.setAttribute("aria-pressed", String(chip.dataset.walk === walk.id));
    $(".rm-given-tex").innerHTML = markup(walk.given);
    $(".rm-given-tex").setAttribute("role", "math");
    $(".rm-given-tex").setAttribute("aria-label", spoken(walk.given));
  }
  function answer(given: "yes" | "no") {
    const say = walk.steps[pos].say;
    if (given !== answerOf(pos)) {
      reason = { label: "Look again.", say, wrong: true };
      paintWords();
      answers.querySelector(`[data-answer="${given}"]`)?.classList.add("is-off");
      reveal();
      return;
    }
    reason = { label: given === "yes" ? "Yes." : "No.", say };
    go(pos + 1);
  }
  function forward() {
    if (nodes.get(walk.steps[pos].at)!.kind === "decision") answer(answerOf(pos));
    else {
      reason = null;
      go(pos + 1);
    }
  }
  function otherWalk() {
    const next = walks[(walks.indexOf(walk) + 1) % walks.length];
    choose(next.id);
    paint({ motion: way(0), scroll: true });
  }

  function setPlaying(on: boolean) {
    playing = on;
    clearTimeout(timer);
    const button = tool("play");
    button.innerHTML = on ? ICONS.pause : ICONS.play;
    button.setAttribute("aria-label", on ? "Pause" : "Play");
    button.title = on ? "Pause" : "Play";
    if (on) wait();
  }
  function wait() {
    if (pos >= walk.steps.length - 1) return setPlaying(false);
    const text = words.textContent?.length ?? 0;
    timer = setTimeout(() => {
      answers.querySelector(`[data-answer="${nodes.get(walk.steps[pos].at)!.kind === "decision" ? answerOf(pos) : "next"}"]`)?.classList.add("is-picked");
      timer = setTimeout(() => {
        forward();
        wait();
      }, 240);
    }, Math.min(3600, 900 + text * 18));
  }

  function jump(id: string) {
    setPlaying(false);
    if (id === top) {
      choose(walk.id);
      paint({ motion: way(0), scroll: true });
      return;
    }
    // The loop box: the moment the example goes back to the top.
    const at = (w: Walk) =>
      w.steps.findIndex((s, i) =>
        id === loop ? i > 0 && nodes.get(w.steps[i - 1].at)!.kind === "action" && s.at !== w.steps[i - 1].at : s.at === id,
      );
    const later = walk.steps.findIndex((s, i) => i > pos && s.at === id);
    const here = id !== loop && later > 0 ? later : at(walk);
    const target = here >= 0 ? walk : walks.find((w) => at(w) >= 0);
    if (!target) return;
    const index = here >= 0 ? here : at(target);
    const switched = target !== walk;
    choose(target.id, Math.max(0, index - 1));
    paint();
    if (index === 0) return reveal();
    const before = nodes.get(target.steps[index - 1].at)!;
    if (switched) reason = { label: "New example:", say: `$${target.given}$ goes through this box.` };
    else if (before.kind === "decision")
      reason = { label: answerOf(index - 1) === "yes" ? "Yes." : "No.", say: target.steps[index - 1].say };
    go(index);
  }

  const onClick = (event: Event) => {
    const target = event.target as Element | null;
    const chip = target?.closest<HTMLElement>(".rm-chip");
    if (chip?.dataset.walk) {
      setPlaying(false);
      choose(chip.dataset.walk);
      paint({ motion: way(0), scroll: true });
      return;
    }
    const act = target?.closest<HTMLElement>("[data-answer]")?.dataset.answer;
    if (act) {
      setPlaying(false);
      if (act === "yes" || act === "no") answer(act);
      else if (act === "again") {
        choose(walk.id);
        paint({ motion: way(0), scroll: true });
      } else if (act === "other") otherWalk();
      else forward();
      return;
    }
    const does = target?.closest<HTMLElement>("[data-do]")?.dataset.do;
    if (does === "back") {
      setPlaying(false);
      reason = null;
      go(pos - 1);
    } else if (does === "play") {
      if (!playing && pos >= walk.steps.length - 1) {
        choose(walk.id);
        paint({ motion: way(0), scroll: true });
      }
      setPlaying(!playing);
    } else if (does === "notes") {
      setPlaying(false);
      notes.hidden = !notes.hidden;
      tool("notes").setAttribute("aria-expanded", String(!notes.hidden));
      cueNotes();
      reveal();
    }
  };
  root.addEventListener("click", onClick);
  const onHide = () => {
    if (document.hidden) setPlaying(false);
  };
  document.addEventListener("visibilitychange", onHide);
  // A reader who scrolls or uses something else has stopped watching: Play must not pull the page
  // back. The buttons of this stage answer for themselves (a finger moves a little on Pause, too).
  const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
  const onOther = (event: Event) => {
    if (!playing) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(".rm-controls") && root.contains(target)) {
      if (!(event instanceof KeyboardEvent) || event.key === " " || !SCROLL_KEYS.has(event.key)) return;
    } else if (event instanceof KeyboardEvent && !SCROLL_KEYS.has(event.key)) return;
    setPlaying(false);
  };
  const OTHER = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
  for (const type of OTHER) window.addEventListener(type, onOther, { passive: true });
  // Keyboard focus on a box that the stage covers brings the box into view.
  const onFocus = (event: FocusEvent) => {
    const target = event.target as HTMLElement;
    if (target.matches(".rm-node:focus-visible")) reveal({ box: target });
  };
  root.addEventListener("focusin", onFocus);

  choose(walk.id);
  paint();
  return {
    jump,
    redraw: () => {
      paintRoute(pos);
      fitExpression();
      placeSpot();
      cueNotes();
    },
    reveal: () => reveal({ now: true }),
    stop: () => {
      setPlaying(false);
      settle();
      root.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onHide);
      for (const type of OTHER) window.removeEventListener(type, onOther);
      root.removeEventListener("focusin", onFocus);
    },
  };
}
