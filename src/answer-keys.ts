// What a key of the math keyboard does in the answer field.
import type { MathfieldElement, VirtualKeyboardKeycap } from "mathlive";

export type KeyCommand = NonNullable<VirtualKeyboardKeycap["command"]>;
/** Keys that MathLive has no command for. */
export const ERASE = ["practiceErase"] as unknown as KeyCommand;
export const PLUS_C = ["practicePlusC"] as unknown as KeyCommand;

type Selector = Parameters<MathfieldElement["executeCommand"]>[0];
const insertion = (latex: string, selectionMode: "after" | "placeholder" | "item"): Selector =>
  ["insert", latex, { focus: true, mode: "math", format: "latex", selectionMode }] as unknown as Selector;

const nameOf = (command: KeyCommand): string => (Array.isArray(command) ? command[0] : command);
const textOf = (command: KeyCommand): string =>
  Array.isArray(command) && typeof command[1] === "string" ? command[1] : "";
/** The commands of our keys. MathLive sends other ones too, to its keyboard itself. */
export const isAnswerKey = (command: KeyCommand): boolean =>
  /^(insert|typedText|moveToSuperscript|performWithFeedback|practice\w+)$/.test(nameOf(command));

// What the last key opened: a pair of brackets, or another empty box. A sum that is
// copied into it needs no brackets of its own.
let opened: "brackets" | "box" | undefined;
// The part that was just copied without brackets. A sum gets them when the next key
// multiplies it or raises it to a power, a product or a power when it is raised.
let bare: { latex: string; sum: boolean; start: number; end: number } | undefined;

function bracket(mf: MathfieldElement, next: "power" | "factor"): void {
  if (!bare || (next === "factor" && !bare.sum)) return;
  const { latex, start, end } = bare;
  if (!mf.selectionIsCollapsed || mf.position !== end || mf.getValue(start, end) !== latex) return;
  mf.selection = { ranges: [[start, end]] };
  mf.executeCommand(insertion(`\\left(${latex}\\right)`, "after"));
}
/** Before a key of a physical keyboard. */
export function noteTyping(mf: MathfieldElement, key: string): void {
  if (/^[a-z0-9^/*(]$/i.test(key)) bracket(mf, key === "^" ? "power" : "factor");
  bare = undefined;
  opened = key === "(" ? "brackets" : key === "^" || key === "/" ? "box" : undefined;
}

const EMPTY_PAIR = /\\left(\(\\right\)|\|\\right\|)/;
const holdsPlaceholder = (mf: MathfieldElement): boolean =>
  !mf.selectionIsCollapsed && /^\\placeholder\{\}$/.test(mf.getValue(mf.selection));

// Delete takes back one key: with an empty box in brackets it removes the brackets and the
// name of the function before them.
function erase(mf: MathfieldElement): void {
  const wasEmpty = holdsPlaceholder(mf);
  mf.executeCommand(["performWithFeedback", "deleteBackward"] as unknown as Selector);
  if (EMPTY_PAIR.test(mf.getValue("latex"))) {
    // MathLive draws nothing between empty brackets. The box shows where the next key goes.
    mf.executeCommand(insertion("\\placeholder{}", "item"));
    return;
  }
  if (!wasEmpty) return;
  const end = mf.position;
  const start = [1, 2, 3, 4]
    .map((n) => end - n)
    .find((at) => at >= 0 && /^\\[a-z]+(\^.*)?$/.test(mf.getValue(at, end)));
  if (start === undefined) return;
  mf.selection = { ranges: [[start, end]] };
  mf.executeCommand("deleteBackward");
}

// The constant belongs to the whole answer, so it goes to its end, also from inside brackets.
function plusC(mf: MathfieldElement): void {
  mf.executeCommand("moveToMathfieldEnd");
  if (!/\+\s*C$/.test(mf.value)) mf.executeCommand(insertion("+C", "after"));
}

/** Runs a key in the field, also when a tap elsewhere has taken the caret away. */
export function pressKey(mf: MathfieldElement, command: KeyCommand): void {
  const name = nameOf(command),
    text = textOf(command);
  mf.focus();
  // A function key has opened its brackets already.
  const again = text === "(" && opened === "brackets" && holdsPlaceholder(mf);
  // Digits stay in the exponent of e. After the power key one digit is the whole exponent.
  if (name === "moveToSuperscript") mf.smartSuperscript = true;
  else if (text === "e^{#?}") mf.smartSuperscript = false;
  const isPower = name === "moveToSuperscript" || text.startsWith("#@^");
  if (!/^(practice|performWithFeedback)/.test(name) && !/^[+\-).]$/.test(text))
    bracket(mf, isPower ? "power" : "factor");
  bare = undefined;
  if (name === "practiceErase") erase(mf);
  else if (name === "practicePlusC") plusC(mf);
  else if (!again) mf.executeCommand(command as unknown as Selector);
  if (!again)
    opened = /\\left[(|]#\?/.test(text) || text === "("
      ? "brackets"
      : text.includes("#?") || name === "moveToSuperscript"
        ? "box"
        : undefined;
  // On a phone the caret can still go a moment later (task 2026-12-27-tiles-keyboard).
  setTimeout(() => {
    if (mf.isConnected && document.activeElement !== mf && window.mathVirtualKeyboard.visible)
      mf.focus();
  }, 50);
}

/** Puts a part of the question into the answer. */
export function copyInto(mf: MathfieldElement, latex: string, sum: boolean): void {
  mf.focus();
  bracket(mf, "factor");
  const brackets = sum && opened === undefined && mf.value !== "",
    start = Math.min(...mf.selection.ranges[0]),
    // 4 and then 5ˣ would read as 45ˣ.
    dot = !brackets && /^\d/.test(latex) && start > 0 && /^\d$/.test(mf.getValue(start - 1, start));
  if (dot) mf.executeCommand(insertion("\\cdot", "after"));
  const from = Math.min(...mf.selection.ranges[0]);
  mf.executeCommand(insertion(brackets ? `\\left(${latex}\\right)` : latex, "after"));
  const end = mf.position;
  // sin(x)² reads right as it is.
  bare =
    brackets || /^\\(?!frac)/.test(latex) ? undefined : { latex: mf.getValue(from, end), sum, start: from, end };
  opened = undefined;
}
/** A new field: nothing is open. */
export function startTyping(): void {
  opened = bare = undefined;
}
