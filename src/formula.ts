import { convertLatexToMarkup, convertLatexToSpeakableText } from "mathlive";

/** Escapes text for use in HTML content and attribute values. */
export const esc = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

// An innermost pair of bars.
const BARS = /\\left\|((?:(?!\\left\||\\right\|)[\s\S])*)\\right\|/;
/** MathLive speaks |x| as "Vertical bar X Vertical bar"; name the absolute value instead. */
function nameBars(latex: string): string {
  const named = latex.replace(
    BARS,
    (_, inside: string) =>
      `\\text{ the absolute value of }${inside}\\text{ end absolute value }`,
  );
  return named === latex ? latex : nameBars(named);
}

const CASES = /\\begin\{cases\}([\s\S]*?)\\end\{cases\}/;

/**
 * Spoken text of a formula. Bars are named. MathLive drops a `cases` block from its spoken text, so each piece of
 * a piecewise function is spoken on its own: "piecewise: x squared when x < 2; ...; end piecewise".
 */
export function speakable(latex: string, speak: (tex: string) => string = convertLatexToSpeakableText): string {
  latex = nameBars(latex);
  const match = CASES.exec(latex);
  if (!match) return speak(latex);
  const pieces = match[1]
    .split(/\\\\/)
    .map((row) => row.split("&").map((part) => part.trim()))
    .filter(([value]) => value)
    .map(([value, when = ""]) => {
      const condition = when.replace(/^\\text\{\s*(?:if|for)\s*\}/, "").trim();
      if (!condition) return speak(value);
      if (/^\\text\{\s*otherwise\s*\}$/.test(condition)) return `${speak(value)} otherwise`;
      return `${speak(value)} when ${speakable(condition, speak)}`;
    });
  const before = latex.slice(0, match.index).trim();
  const after = latex.slice(match.index + match[0].length).trim();
  return [before && speak(before), `piecewise: ${pieces.join("; ")}; end piecewise`, after && speakable(after, speak)]
    .filter(Boolean)
    .join(" ");
}

/** The markup of one rendered formula, with its spoken text as the accessible name. */
export const math = (s: string) =>
  `<div class="formula-wrap"><div class="formula" tabindex="0" role="math" aria-label="${esc(speakable(s))}">${convertLatexToMarkup(s)}</div><span class="formula-scroll" hidden>Scroll to see the full formula →</span></div>`;
