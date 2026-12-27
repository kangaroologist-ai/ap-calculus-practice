// The parts of a question that a tap copies into the answer: functions, powers, what
// stands in brackets or under a root, and denominators. No DOM here: the generator
// counts the taps of an answer with them, and the page draws them.
import { latex } from "./math";
import type { Expr, Question } from "./types";

const FUNCTIONS = new Set([
  "Sin", "Cos", "Tan", "Sec", "Csc", "Cot", "Ln", "Log",
  "Arcsin", "Arccos", "Arctan", "Exp", "Sqrt", "Abs", "Fn",
]);
export const isSum = (e: Expr): boolean =>
  Array.isArray(e) && ["Add", "Subtract", "Negate"].includes(e[0]);
const isBare = (e: Expr): boolean => !Array.isArray(e);

export interface Piece {
  e: Expr;
  /** The formula as it goes into the answer field. */
  tex: string;
  /** Where it stands in the prompt. */
  from: number;
  to: number;
  /** The piece around it, as an index of the same list. */
  inside?: number;
}

/** f(x) as the keyboard writes it: with brackets that grow. */
const forField = (tex: string): string =>
  tex.replace(/([fg]'*)\(/g, "$1\\left(").replace(/(?<!\\right|\\left)\)/g, "\\right)");

/**
 * The pieces of the prompt, outer ones first. The position comes from the text: the formula of a part stands in the
 * formula of the whole, and the parts come in the order of the tree.
 */
export function copyPieces(
  q: Pick<Question, "prompt" | "source" | "answerKind">,
): Piece[] {
  const pieces: Piece[] = [];
  if (q.answerKind && q.answerKind !== "antiderivative") return pieces;
  const visit = (e: Expr, from: number, grouped: boolean, inside?: number) => {
    if (!Array.isArray(e)) return;
    const [op, ...rest] = e;
    // x² inside another piece is as fast to type as to hit.
    const small = op === "Power" && isBare(rest[0]) && inside !== undefined;
    const tex = latex(e);
    let own = inside;
    if ((FUNCTIONS.has(op) || op === "Power" || grouped) && !small) {
      own = pieces.length;
      pieces.push({
        e,
        tex: q.source.some((x) => JSON.stringify(x).includes('"Fn"')) ? forField(tex) : tex,
        from,
        to: from + tex.length,
        ...(inside === undefined ? {} : { inside }),
      });
    }
    let at = 0;
    const parts = op === "Fn" ? [rest[2]] : rest;
    parts.forEach((part, i) => {
      const text = latex(part),
        found = tex.indexOf(text, at);
      if (found < 0) return;
      const group =
        op === "Divide"
          ? i === 1 || isSum(part)
          : op === "Power"
            ? i === 0 || isSum(part)
            : FUNCTIONS.has(op) ||
              // −x² in 5 − x² is a term, not a part of its own.
              (isSum(part) && !(op === "Add" && Array.isArray(part) && part[0] === "Negate"));
      visit(part, from + found, group && !isBare(part), own);
      at = found + text.length;
    });
  };
  let at = 0;
  for (const e of q.source) {
    const tex = latex(e),
      found = q.prompt.indexOf(tex, at);
    if (found < 0) continue;
    // The whole question is no piece: its parts are.
    const before = pieces.length;
    visit(e, found, false);
    if (pieces.length > before && pieces[before].e === e) {
      pieces.splice(before, 1);
      for (let i = before; i < pieces.length; i++) {
        const { inside } = pieces[i];
        if (inside === undefined) continue;
        if (inside === before) delete pieces[i].inside;
        else pieces[i].inside = inside - 1;
      }
    }
    at = found + tex.length;
  }
  return pieces;
}
