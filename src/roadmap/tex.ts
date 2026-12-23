import { convertLatexToMarkup } from "mathlive";
import { esc, speakable } from "../formula";

/**
 * The small formula language of the roadmap examples (`walks.ts`), on top of LaTeX:
 *   \k{name}{x}         a named part: on the next step the part of the same name flies to its place
 *   \kk{name}{from}{x}  a named part that comes from another part (one factor becomes two copies)
 *   \now{x}             the piece that the current question is about
 *   \D{x}               a piece that still has to be differentiated
 *   \I{x}, \J{x}{u}     an integral that is still open: of x dx, and of x d(u)
 * `show` gives the LaTeX for the page, `plain` the same formula without names and marks.
 */
type Macro = { args: number; show: (a: string[]) => string; plain: (a: string[]) => string };

const same = (args: number, build: (a: string[]) => string): Macro => ({ args, show: build, plain: build });
/** Braces keep a part together; around a bare function name they would hide its argument. */
const part = (x: string) => (/^\\[a-zA-Z]+$/.test(x) ? `${x} ` : `{${x}}`);
const MACROS: Record<string, Macro> = {
  k: { args: 2, show: (a) => `\\htmlData{k=${a[0]}}{${a[1]}}`, plain: (a) => part(a[1]) },
  kk: { args: 3, show: (a) => `\\htmlData{k=${a[0]},from=${a[1]}}{${a[2]}}`, plain: (a) => part(a[2]) },
  now: { args: 1, show: (a) => `\\class{rm-now}{${a[0]}}`, plain: (a) => part(a[0]) },
  D: same(1, (a) => `\\left(${a[0]}\\right)^{\\prime}`),
  I: same(1, (a) => `\\int ${a[0]}\\,dx`),
  J: same(2, (a) => `\\int ${a[0]}\\,d${a[1]}`),
};
const CALL = /\\(kk|k|now|D|I|J)(?![a-zA-Z])/;

/** The end of the brace group that starts at `at`, just after its closing brace. */
function groupEnd(tex: string, at: number): number {
  if (tex[at] !== "{") throw new Error(`Expected "{" at ${at} in ${tex}`);
  let depth = 0;
  for (let i = at; i < tex.length; i++) {
    if (tex[i] === "\\") i += 1;
    else if (tex[i] === "{") depth += 1;
    else if (tex[i] === "}" && --depth === 0) return i + 1;
  }
  throw new Error(`Unclosed group in ${tex}`);
}

function expand(tex: string, how: "show" | "plain"): string {
  const call = CALL.exec(tex);
  if (!call) return tex;
  const macro = MACROS[call[1]];
  let end = call.index + call[0].length;
  const args: string[] = [];
  for (let i = 0; i < macro.args; i++) {
    const close = groupEnd(tex, end);
    args.push(expand(tex.slice(end + 1, close - 1), how));
    end = close;
  }
  return tex.slice(0, call.index) + macro[how](args) + expand(tex.slice(end), how);
}

export const plain = (tex: string) => expand(tex, "plain");
export const spoken = (tex: string) => speakable(plain(tex));
export const markup = (tex: string) => convertLatexToMarkup(expand(tex, "show"));

/** The parts of a sentence: plain text, and the formulas between dollar signs, each with the mark after it. */
export function sentence(text: string): ({ text: string } | { formula: string; mark: string })[] {
  return text
    .split(/(\$[^$]*\$[.,;:!?)]*)/)
    .filter(Boolean)
    .map((part) => {
      const found = /^\$([^$]*)\$(.*)$/.exec(part);
      return found ? { formula: found[1], mark: found[2] } : { text: part };
    });
}

/** The HTML of a sentence. A mark after a formula stays on the line of the formula. */
export const rich = (text: string) =>
  sentence(text)
    .map((part) => {
      if ("text" in part) return esc(part.text);
      const drawn = `<span role="math" aria-label="${esc(spoken(part.formula))}">${convertLatexToMarkup(part.formula, { defaultMode: "inline-math" })}</span>`;
      return part.mark ? `<span class="rm-inline">${drawn}${esc(part.mark)}</span>` : drawn;
    })
    .join("");
