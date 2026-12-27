// The parts of the question that a tap copies into the answer, as buttons over the formula.
import { convertLatexToMarkup } from "mathlive";
import { copyPieces, isSum, type Piece } from "./copy-pieces";
import { say } from "./say";
import type { Question } from "./types";

const TARGET = 44; // px, for a finger
type Box = { left: number; top: number; right: number; bottom: number };

// What a formula draws, in order: its characters, its roots and its large brackets.
function inkOf(root: Node): (Text | SVGElement)[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, (node) =>
    node instanceof SVGElement
      ? node.tagName === "svg"
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP
      : node instanceof Text && node.data.replace(/[\s\u200b]/g, "")
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP,
  );
  const ink: (Text | SVGElement)[] = [];
  while (walker.nextNode()) ink.push(walker.currentNode as Text | SVGElement);
  return ink;
}
function markPieces(prompt: string, pieces: readonly Piece[]): string {
  const marks = pieces.flatMap(({ from, to }, i) => [
    { at: from, order: i, text: `\\htmlData{piece=${i}}{` },
    { at: to, order: -1 - i, text: "}" },
  ]);
  // From the end, so that the positions stay right. At one place the brackets close
  // before the next piece opens, and the outer piece opens first.
  marks.sort((a, b) => b.at - a.at || b.order - a.order);
  return marks.reduce((tex, { at, text }) => tex.slice(0, at) + text + tex.slice(at), prompt);
}
const union = (boxes: Box[]): Box => ({
  left: Math.min(...boxes.map((b) => b.left)),
  top: Math.min(...boxes.map((b) => b.top)),
  right: Math.max(...boxes.map((b) => b.right)),
  bottom: Math.max(...boxes.map((b) => b.bottom)),
});
function rectOf(ink: Text | SVGElement): Box {
  if (ink instanceof SVGElement) return ink.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(ink);
  const { left, right, top, bottom } = range.getBoundingClientRect(),
    size = parseFloat(getComputedStyle(ink.parentElement!).fontSize),
    // The box of a character has the height of its font. The ink is about 0.95 em high.
    spare = Math.max(0, (bottom - top - 0.95 * size) / 2);
  return { left, right, top: top + spare, bottom: bottom - spare };
}

export interface CopyOptions {
  question: Question;
  copy: (latex: string, sum: boolean) => void;
}
/** Draws the buttons; call the result again when the size of the formula changes. */
export function mountCopying({ question, copy }: CopyOptions): (() => void) | undefined {
  const formula = document.querySelector<HTMLElement>(".question-body > .formula-wrap > .formula"),
    pieces = copyPieces(question);
  if (!formula || !pieces.length) return undefined;
  const drawn = document.createElement("span");
  drawn.append(...formula.childNodes);
  const marked = document.createElement("template");
  marked.innerHTML = convertLatexToMarkup(markPieces(question.prompt, pieces));
  const ink = inkOf(drawn),
    markedInk = inkOf(marked.content);
  if (ink.length !== markedInk.length) {
    formula.append(...drawn.childNodes);
    return undefined;
  }
  const parts = pieces.map((_, i) =>
    ink.filter((_, at) => markedInk[at].parentElement?.closest(`[data-piece="${i}"]`) !== null),
  );

  // The buttons may not stand in an element that is one formula for a screen reader.
  drawn.setAttribute("role", "math");
  drawn.setAttribute("aria-label", formula.getAttribute("aria-label") ?? "");
  formula.setAttribute("role", "group");
  formula.setAttribute("aria-label", "Question");
  formula.classList.add("has-copies");
  const buttons = pieces.map((piece) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "copy-piece";
    b.setAttribute("aria-label", `copy ${say(piece.e)}`);
    return b;
  });
  formula.append(drawn, ...buttons);

  let boxes: Box[] = [];
  const depthOf = (i: number): number => {
    const { inside } = pieces[i];
    return inside === undefined ? 0 : 1 + depthOf(inside);
  };
  const place = (): void => {
    if (!formula.isConnected) return;
    const at = formula.getBoundingClientRect(),
      x = formula.scrollLeft - at.left,
      y = -at.top;
    // An outer piece stands around its inner ones.
    boxes = parts.map((part, i) => {
      const deep = Math.max(0, ...pieces.map((_, j) => (isWithin(j, i) ? depthOf(j) - depthOf(i) : 0)));
      const box = union(part.map(rectOf)),
        pad = 2 + 2 * deep;
      return { left: box.left - 2 + x, right: box.right + 2 + x, top: box.top - pad + y, bottom: box.bottom + pad + y };
    });
    boxes.forEach((box, i) => {
      const left = Math.max(0, box.left),
        top = Math.max(0, box.top);
      Object.assign(buttons[i].style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${box.right - left}px`,
        height: `${Math.min(box.bottom, formula.clientHeight) - top}px`,
      });
    });
  };
  const isWithin = (j: number, i: number): boolean => {
    const { inside } = pieces[j];
    return inside !== undefined && (inside === i || isWithin(inside, i));
  };
  // A finger also takes a piece from a little beside it. The nearest piece wins, and of two
  // around each other the smaller one.
  const pieceAt = (event: MouseEvent): number => {
    const at = formula.getBoundingClientRect(),
      x = event.clientX - at.left + formula.scrollLeft,
      y = event.clientY - at.top;
    let best = -1,
      least = Infinity;
    boxes.forEach((b, i) => {
      const dx = Math.max(b.left - x, x - b.right, 0),
        dy = Math.max(b.top - y, y - b.bottom, 0);
      if (dx > Math.max(0, (TARGET - (b.right - b.left)) / 2) || dy > Math.max(0, (TARGET - (b.bottom - b.top)) / 2)) return;
      const score = Math.hypot(dx, dy) * 1e6 + (b.right - b.left) * (b.bottom - b.top);
      if (score < least) [best, least] = [i, score];
    });
    return best;
  };
  // The answer keeps its caret.
  for (const type of ["pointerdown", "mousedown"] as const)
    formula.addEventListener(type, (event) => {
      if (pieceAt(event) >= 0) event.preventDefault();
    });
  formula.addEventListener("click", (event) => {
    // A click without a pointer comes from Enter, Space or a screen reader.
    const i = event.detail === 0 ? buttons.indexOf(event.target as HTMLButtonElement) : pieceAt(event);
    if (i < 0) return;
    copy(pieces[i].tex, isSum(pieces[i].e));
    buttons[i].classList.remove("is-copied");
    void buttons[i].offsetWidth;
    buttons[i].classList.add("is-copied");
  });
  place();
  return place;
}
