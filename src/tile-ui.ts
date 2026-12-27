// The card of a tile question: the answer line with its blanks, and the bank below it.
import { convertLatexToMarkup } from "mathlive";
import { speakable } from "./formula";
import { say } from "./say";
import {
  blanksOf,
  dropTile,
  isFilled,
  isNegative,
  moveBlank,
  putTile,
  shownAnswer,
  takeBlank,
  tileTex,
  type TileState,
} from "./tiles";
import type { TilePart, TileSheet, TileSign } from "./types";

const SMALLEST = 11;
const SIGNS: { sign: TileSign; spoken: string }[] = [
  { sign: "+", spoken: "plus" },
  { sign: "-", spoken: "minus" },
];

/** The markup of the two places that a board draws into. */
export const tileBoardHtml = (label: string): string =>
  `<div class="answer-box tile-answer" id="tile-answer" role="group" tabindex="-1" aria-label="${label}"><div class="tile-line"></div><span class="answer-verdict" aria-hidden="true"></span><span class="answer-meter" aria-hidden="true"><i></i></span></div>`;
export const tileBankHtml =
  '<div class="tile-bank" id="tile-bank" role="group" aria-label="Word bank"></div><div class="tile-bank tile-signs" id="tile-signs" role="group" aria-label="Signs"></div>';

export interface TileBoardOptions {
  sheet: TileSheet;
  state: () => TileState;
  /** False while an answer is checked and after a right one. */
  open: () => boolean;
  done: () => boolean;
  change: (state: TileState) => void;
  check: () => void;
  /** Says what a tap has done, for a screen reader. */
  announce: (text: string) => void;
}
export interface TileBoard {
  draw: () => void;
  /** Measure the line again: the formula fonts have come. */
  refit: () => void;
  focus: () => void;
  /** True when the key was for the board. */
  key: (event: KeyboardEvent) => boolean;
}

export function tileBoard(options: TileBoardOptions): TileBoard {
  const { sheet } = options;
  const box = document.getElementById("tile-answer")!,
    line = box.querySelector<HTMLElement>(".tile-line")!,
    bank = document.getElementById("tile-bank")!,
    signs = document.getElementById("tile-signs")!;
  const spoken = sheet.bank.map(say),
    blanks = blanksOf(sheet.shape).length;

  const button = (
    kind: string,
    id: string,
    label: string,
    tex: string | undefined,
    act: () => void,
  ): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = kind;
    b.dataset.tile = id;
    b.setAttribute("aria-label", label);
    if (tex !== undefined) b.innerHTML = convertLatexToMarkup(tex);
    b.addEventListener("click", (event) => {
      // With a mouse or a finger the board gets the focus, so that Enter checks the answer.
      if (event.detail > 0) box.focus({ preventScroll: true });
      act();
    });
    return b;
  };
  const blank = (kind: "E" | "o", at: number, first: boolean, { fill, on }: TileState): HTMLElement => {
    const value = fill[at];
    const wide = kind === "E";
    let tex: string | undefined, label: string;
    if (value === null) label = wide ? "empty expression" : "empty sign";
    else if (typeof value === "number") {
      const e = sheet.bank[value];
      // 2x (−cos x): without the brackets it would read as a subtraction.
      tex = isNegative(e) && !first ? `\\left(${tileTex(e)}\\right)` : tileTex(e);
      label = spoken[value];
    } else {
      tex = value;
      label = SIGNS.find(({ sign }) => sign === value)!.spoken;
    }
    const b = button(
      `tile-blank ${wide ? "is-wide" : "is-narrow"}${value === null ? "" : " is-full"}${at === on ? " is-on" : ""}`,
      `blank-${at}`,
      `${label}, blank ${at + 1} of ${blanks}`,
      tex,
      () => change(takeBlank(options.state(), at)),
    );
    if (at === on) b.setAttribute("aria-current", "true");
    return b;
  };
  const printed = (text: string): HTMLElement => {
    const span = document.createElement("span");
    span.className = "tile-printed";
    span.innerHTML = convertLatexToMarkup(text);
    return span;
  };
  const lineOf = (state: TileState): HTMLElement[] => {
    let at = 0;
    const draw = (parts: TilePart[]): HTMLElement[] =>
      parts.map((part, i) => {
        if (part === "(" || part === ")") return printed(part);
        if (typeof part === "object") {
          const fraction = document.createElement("span");
          fraction.className = "tile-fraction";
          for (const [name, row] of [["numerator", part.top], ["denominator", part.bottom]] as const) {
            const el = document.createElement("span");
            el.className = "tile-row";
            el.setAttribute("role", "group");
            el.setAttribute("aria-label", name);
            el.append(...draw(row));
            fraction.append(el);
          }
          return fraction;
        }
        return blank(part, at++, i === 0 || parts[i - 1] === "(", state);
      });
    return draw(sheet.shape);
  };

  const widthOf = (state: TileState): number => {
    line.replaceChildren(...lineOf(state));
    return line.scrollWidth;
  };
  // One size for the whole question, so that nothing changes size while the student fills it.
  let measured = 0,
    height = 0;
  const fit = (): void => {
    const room = line.clientWidth;
    if (!room || room === measured) return;
    measured = room;
    line.style.fontSize = "";
    // Every blank at least as wide as an empty one: no filling on the way is wider.
    line.classList.add("is-measured");
    const fills = [sheet.key, ...sheet.slips.map(({ fill }) => fill)];
    let size = parseFloat(getComputedStyle(line).fontSize);
    // The gaps and paddings keep some fixed pixels, so one step can end a little too wide.
    for (let step = 0; step < 4 && size > SMALLEST; step++) {
      const most = Math.max(...fills.map((fill) => widthOf({ fill, on: 0 })));
      if (most <= room) break;
      size = Math.max(SMALLEST, Math.floor((20 * size * room) / most) / 20 - 0.05);
      line.style.fontSize = `${size}px`;
    }
    line.classList.remove("is-measured");
  };
  // A right answer can be longer than the reference one: it scrolls when it has the smallest size.
  const showDone = (): void => {
    line.style.fontSize = "";
    const formula = document.createElement("div");
    formula.className = "tile-done";
    formula.setAttribute("role", "math");
    const tex = shownAnswer(sheet, options.state().fill);
    formula.setAttribute("aria-label", speakable(tex));
    formula.innerHTML = convertLatexToMarkup(tex, { defaultMode: "math" });
    // The box keeps its height, so that the buttons below do not move.
    if (height) box.style.minHeight = `${height}px`;
    line.replaceChildren(formula);
    const normal = parseFloat(getComputedStyle(line).fontSize),
      room = (line.clientWidth - 8) / formula.offsetWidth;
    if (room < 1) line.style.fontSize = `${Math.max(SMALLEST, Math.floor(10 * normal * room) / 10)}px`;
  };

  /** There is a blank for it: the chosen one, or an empty one. */
  const fits = (what: number | TileSign): boolean => putTile(sheet, options.state(), what) !== options.state();
  const placeOf = (el: Element): string | undefined => (el as HTMLElement).dataset.tile;
  const draw = (moves?: Map<string, DOMRect>): void => {
    if (!box.isConnected) return;
    const state = options.state();
    const held =
      document.activeElement instanceof HTMLElement &&
      [box, bank, signs].some((el) => el.contains(document.activeElement))
        ? placeOf(document.activeElement)
        : undefined;
    const scrolled = line.scrollLeft;
    if (options.done()) showDone();
    else {
      box.style.minHeight = "";
      fit();
      line.replaceChildren(...lineOf(state));
      // Only a line that is too long scrolls: a scroller would cut a tile that flies in.
      line.classList.toggle("is-long", line.scrollWidth > line.clientWidth);
      line.scrollLeft = scrolled;
      const on = line.querySelector<HTMLElement>(".is-on");
      if (on && line.scrollWidth > line.clientWidth) {
        const around = line.getBoundingClientRect(),
          own = on.getBoundingClientRect();
        line.scrollLeft += own.left + own.width / 2 - (around.left + around.width / 2);
      }
      height = box.offsetHeight;
    }
    bank.replaceChildren(
      ...sheet.bank.map((e, i) => {
        const used = state.fill.includes(i);
        const b = button(`tile${used ? " is-used" : ""}`, `tile-${i}`, spoken[i], tileTex(e), () =>
          put(i, `tile-${i}`),
        );
        if (used || !options.open() || !fits(i)) b.setAttribute("aria-disabled", "true");
        const number = document.createElement("kbd");
        number.textContent = String(i + 1);
        number.setAttribute("aria-hidden", "true");
        b.append(number);
        return b;
      }),
    );
    signs.replaceChildren(
      ...SIGNS.map(({ sign, spoken: name }) => {
        const b = button("tile", `sign${sign}`, name, sign, () => put(sign, `sign${sign}`));
        if (!options.open() || !fits(sign)) b.setAttribute("aria-disabled", "true");
        return b;
      }),
    );
    if (held)
      ([box, bank, signs]
        .map((el) => el.querySelector<HTMLElement>(`[data-tile="${CSS.escape(held)}"]`))
        .find(Boolean) ?? box
      ).focus({ preventScroll: true });
    if (moves && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      for (const [id, from] of moves) {
        const el = line.querySelector<HTMLElement>(`[data-tile="${id}"]`),
          to = el?.getBoundingClientRect();
        if (el && to && (Math.abs(from.left - to.left) > 1 || Math.abs(from.top - to.top) > 1))
          el.animate(
            [
              { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` },
              { transform: "none" },
            ],
            { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
          );
      }
  };
  /** `from` is the tile that moves into the blank. */
  function change(next: TileState, from?: string): void {
    const before = options.state();
    if (!options.open() || next === before) return;
    const moves = new Map<string, DOMRect>();
    line.querySelectorAll<HTMLElement>(".tile-blank").forEach((el) => {
      moves.set(el.dataset.tile!, el.getBoundingClientRect());
    });
    const filled = next.fill.findIndex((x, i) => x !== null && x !== before.fill[i]);
    const source = from && document.querySelector(`[data-tile="${CSS.escape(from)}"]`);
    if (source && filled >= 0) moves.set(`blank-${filled}`, source.getBoundingClientRect());
    options.change(next);
    draw(moves);
    const at = next.fill.findIndex((x, i) => x !== before.fill[i]);
    if (at < 0) return;
    const value = next.fill[at];
    const name = typeof value === "number" ? spoken[value] : SIGNS.find(({ sign }) => sign === value)?.spoken;
    options.announce(name ? `${name} in blank ${at + 1}` : `blank ${at + 1} is empty`);
  }
  const put = (what: number | TileSign, from: string): void =>
    change(putTile(sheet, options.state(), what), from);

  return {
    draw: () => draw(),
    refit() {
      measured = 0;
      draw();
    },
    focus: () => box.focus({ preventScroll: true }),
    key(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return false;
      const { key } = event;
      const inBoard =
        event.target === document.body ||
        [box, bank, signs].some((el) => el.contains(event.target as Node));
      if (key === "Enter") {
        // Enter on a tile or a blank takes it, as on every button.
        if (!inBoard || (event.target as HTMLElement).tagName === "BUTTON") return false;
        if (isFilled(options.state().fill)) options.check();
      } else if (/^[1-9]$/.test(key)) put(Number(key) - 1, `tile-${Number(key) - 1}`);
      else if (key === "+" || key === "=") put("+", "sign+");
      else if (key === "-") put("-", "sign-");
      else if (key === "ArrowRight" || key === "ArrowLeft")
        change(moveBlank(options.state(), key === "ArrowRight" ? 1 : -1));
      else if (key === "Backspace") change(dropTile(options.state()));
      else return false;
      return true;
    },
  };
}
