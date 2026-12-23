import type { ChartId } from "./data";

/**
 * What each box of a chart shows: a formula that has the look the box is about, and shorter words
 * where the formula now says the rest (the full wording stays in `charts.json` and in the notes).
 */
export interface BoxText {
  words?: string[];
  tex?: string;
}

export const BOXES: Record<ChartId, Record<string, BoxText>> = {
  limits: {
    S: { words: ["Substitute"], tex: "x=a \\quad x\\to\\infty" },
    Q1: { words: ["A number?"], tex: "\\frac45 \\quad \\frac03 \\quad \\frac2\\infty" },
    E: { words: ["That number is the limit"], tex: "=\\frac45" },
    Q2: { words: ["Do you get ±∞?"], tex: "\\frac30 \\quad \\frac\\infty2" },
    E2: { words: ["The limit is ±∞", "two sides differ: no limit"], tex: "\\frac{3}{0^-}\\to-\\infty" },
    Q3: { words: ["See a way to simplify?"], tex: "\\frac00 \\quad \\frac\\infty\\infty" },
    A3: { words: ["Simplify"], tex: "\\frac{\\cancel{(x-2)}(x+2)}{\\cancel{(x-2)}(x+3)}" },
    A4: { words: ["L’Hôpital"], tex: "\\frac{f(x)}{g(x)}\\to\\frac{f'(x)}{g'(x)}" },
  },
  derivatives: {
    S: { tex: "\\left(\\,\\square\\,\\right)^{\\prime}" },
    Q1: { tex: "x^n \\quad \\sin x \\quad e^x" },
    E: { tex: "\\sin x\\to\\cos x" },
    Q2: { words: ["Can you rewrite it simpler?"], tex: "\\sqrt{x} \\quad \\frac{3}{x^2}" },
    A2: { tex: "\\sqrt{x}=x^{1/2}" },
    Q3: { words: ["Last step: + or −, or × a constant?"], tex: "3x^4-5\\sin x" },
    A3: { tex: "(\\k{u}{u}+\\k{v}{v})'=\\k{u}{u'}+\\k{v}{v'}" },
    Q4: { words: ["Last step: a product?"], tex: "x^2\\cdot e^x" },
    A4: { words: ["Product rule"], tex: "\\k{u}{u'}\\k{v}{v}+\\k{u}{u}\\k{v}{v'}" },
    Q5: { words: ["Last step: a division?"], tex: "\\frac{\\sin x}{x}" },
    A5: { words: ["Quotient rule"], tex: "\\frac{\\k{u}{u'}\\k{v}{v}-\\k{u}{u}\\k{v}{v'}}{\\k{v}{v^2}}" },
    A6: { words: ["Otherwise: chain rule"], tex: "\\sin \\k{u}{u}\\to\\cos \\k{u}{u}\\cdot \\k{u}{u'}" },
  },
  integrals: {
    S: { tex: "\\int\\square\\,dx" },
    Q1: { words: ["Every term in the table?"], tex: "x^n \\quad e^x \\quad \\tfrac1x" },
    E: { words: ["Integrate with the table"], tex: "\\frac{x^{n+1}}{n+1}+C" },
    Q2: { words: ["A sum of terms?"], tex: "\\k{u}{u}+\\k{v}{v}" },
    A2: { tex: "\\int \\k{u}{u}\\,dx+\\int \\k{v}{v}\\,dx" },
    Q3: { words: ["A polynomial fraction?"], tex: "\\frac{2x+5}{x+1}" },
    A6: { words: ["Rewrite the fraction"], tex: "2+\\frac{3}{x+1}" },
    Q4: { words: ["Can a factor go into d(□)?"], tex: "2x\\,dx=d(x^2)" },
    X: { words: ["None of these works"], tex: "\\int e^{x^2}dx" },
    Q5: { words: ["Is the rest a table function of □?"], tex: "\\k{u}{\\square}^4 \\quad \\cos \\k{u}{\\square}" },
    A4: { words: ["Substitution"], tex: "\\int \\k{u}{\\square}^4\\,d\\k{u}{\\square}" },
    A5: { words: ["By parts"], tex: "\\k{u}{A}\\k{v}{B}-\\int \\k{v}{B}\\,d\\k{u}{A}" },
  },
};
