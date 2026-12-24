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

// [F(x)] with limits; MathLive would read them as a power and an index.
const nameLimits = (latex: string): string =>
  latex.replace(
    /\\right\]_\{([^{}]*)\}\^\{([^{}]*)\}/g,
    "\\right]\\text{ from }$1\\text{ to }$2",
  );

// What stands below \lim, with up to two pairs of braces inside: x\to \left(\frac{\pi}{2}\right)^{-}
const LIM = /\\lim_\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g;
/**
 * MathLive speaks \lim_{x\to 2^{-}} as an index with a power. This gives "the limit as x goes to 2 from the
 * left, of". An arrow outside \lim reads the same way, and the colon after it is no "such that".
 */
const nameApproach = (latex: string): string =>
  latex
    .replace(LIM, "\\text{ the limit as }$1\\text{, of }")
    .replace(/\\to(?![a-z])/gi, "\\text{ goes to }")
    // The speech of MathLive leaves this sign out.
    .replace(/\\neq?(?![a-z])/g, "\\text{ is not equal to }")
    .replace(/\^\{([+-])\}/g, (_, sign: string) => `\\text{ from the ${sign === "-" ? "left" : "right"}}`)
    .replace(/:\\quad/g, "\\text{: }");

const CASES =/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/;

/**
 * Spoken text of a formula. Bars, the limits of a bracket and a limit are named. MathLive drops a `cases` block from its spoken text, so each piece of
 * a piecewise function is spoken on its own: "piecewise: x squared when x < 2; ...; end piecewise".
 */
export function speakable(latex: string, speak: (tex: string) => string = convertLatexToSpeakableText): string {
  latex = nameApproach(nameLimits(nameBars(latex)));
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

// Cuts a formula at each of the tokens outside every bracket and every environment, and not
// between "=" and an environment: f(x)= stays beside its pieces. A sign directly after another
// operator belongs to its number, so it is no place to cut.
function cut(latex: string, tokens: readonly string[]): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let after = "";
  for (const { 0: token, index } of latex.matchAll(
    /\\left(?![a-z])|\\right(?![a-z])|\\[a-z]+|\\.|[,:]\\quad|[^\s\\]/gi,
  )) {
    if (["\\left", "\\begin", "{"].includes(token)) depth++;
    else if (["\\right", "\\end", "}"].includes(token)) depth--;
    else if (depth === 0 && index > start && tokens.includes(token) && !(token === "=" && /^\s*\\begin\s*\{/.test(latex.slice(index + 1))) && !["", "=", "+", "-", "\\cdot", "\\to", "\\quad", ":\\quad", ":", ","].includes(after)) {
      // The mark stays at the end of its part.
      const mark = /^[,:]/.test(token);
      parts.push(latex.slice(start, mark ? index + 1 : index));
      start = mark ? index + token.length : index;
    }
    after = token;
  }
  return [...parts, latex.slice(start)];
}
/**
 * The places where a formula can go on the next line of a narrow screen: after a comma between two
 * formulas and after the colon of "x → 2⁻:", or else before each equals sign outside every bracket.
 */
export function formulaParts(latex: string): string[] {
  const list = cut(latex, [",\\quad", ":\\quad"]);
  return list.length > 1 ? list : cut(latex, ["="]);
}
/** Where one of those parts can break when it is wider than the screen itself. */
export const termParts = (part: string): string[] => cut(part, ["+", "-", "\\cdot"]);
const spaced = (term: string, i: number) =>
  i ? term.replace(/^(\\cdot|[+-])\s*/, "$1\\:") : term;

const formula = (s: string, markup: string) =>
  `<div class="formula-wrap"><div class="formula" tabindex="0" role="math" aria-label="${esc(speakable(s))}">${markup}</div><span class="formula-scroll" hidden>Scroll to see the full formula →</span></div>`;

/** The markup of one rendered formula, with its spoken text as the accessible name. */
export const math = (s: string) => formula(s, convertLatexToMarkup(s));

/** The same for a long formula: on a narrow screen it goes on below, not out of sight. */
export const wrappingMath = (s: string) =>
  formula(
    s,
    `<span class="formula-parts${s.includes(",\\quad") ? " is-list" : ""}">${formulaParts(s)
      // At the start of a piece an operator loses its spaces: one comes back here, one in the style.
      .map((part) => `<span>${termParts(part).map((term, i) => `<span>${convertLatexToMarkup(spaced(term, i))}</span>`).join("")}</span>`)
      .join("")}</span>`,
  );
