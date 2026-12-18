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

/** The markup of one rendered formula, with its spoken text as the accessible name. */
export const math = (s: string) =>
  `<div class="formula-wrap"><div class="formula" tabindex="0" role="math" aria-label="${esc(convertLatexToSpeakableText(s))}">${convertLatexToMarkup(s)}</div><span class="formula-scroll" hidden>Scroll to see the full formula →</span></div>`;
