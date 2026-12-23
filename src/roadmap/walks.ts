import type { ChartId } from "./data";

/**
 * Worked examples that travel through a chart. A step stands at one node (`at`):
 *   at a decision, `tex` is the expression with the piece in question marked, and `say` is the
 *   reason for the answer; the answer itself is the branch that the next step stands on;
 *   at any other node, `tex` is the expression after the step, and `say` tells what was done.
 * `tests/roadmap-walks.test.ts` checks that every path follows the chart and that every expression
 * of a walk has the same value. The formula language is in `tex.ts`. The first letter of a part's
 * name sets its colour: u (the first factor, the top, the inside) and v (the second factor, the
 * bottom) have the colours that u and v have in the boxes; other names have none.
 */
export interface WalkStep {
  at: string;
  tex: string;
  say: string;
}
export interface Walk {
  id: string;
  /** The example as it is given. */
  given: string;
  steps: WalkStep[];
}

const step = (at: string, tex: string, say: string): WalkStep => ({ at, tex, say });
/** Several questions in a row about the same expression. */
const ask = (tex: string, ...answers: [at: string, say: string][]): WalkStep[] =>
  answers.map(([at, say]) => step(at, tex, say));

const factorTop = "\\lim_{x\\to2}\\frac{\\k{p}{x^2-4}}{\\k{q}{x^2+x-6}}";
const factorDone = "\\lim_{x\\to2}\\frac{\\k{a}{x+2}}{\\k{b}{x+3}}";
const hospital0 = "\\lim_{x\\to0}\\frac{\\k{p}{e^x-1-x}}{\\k{q}{x^2}}";
const hospital1 = "\\lim_{x\\to0}\\frac{\\k{p}{e^x-1}}{\\k{q}{2x}}";
const hospital2 = "\\lim_{x\\to0}\\frac{\\k{p}{e^x}}{\\k{q}{2}}";
const oneSide = "\\lim_{x\\to2^-}\\frac{\\k{p}{3}}{\\k{q}{x-2}}";
const race = "\\lim_{x\\to\\infty}\\frac{\\k{p}{5x^2-1}}{\\k{q}{2x^2+3x}}";
const raceDone = "\\lim_{x\\to\\infty}\\frac{\\k{p}{5-\\frac{1}{x^2}}}{\\k{q}{2+\\frac{3}{x}}}";
/** The expression, and beside it what substitution gives. */
const gives = (tex: string, top: string, bottom: string) =>
  `${tex}\\;\\to\\;\\now{\\frac{\\kk{r}{p}{${top}}}{\\kk{s}{q}{${bottom}}}}`;

export const WALKS: Record<ChartId, Walk[]> = {
  limits: [
    {
      id: "factor",
      given: "\\lim_{x\\to2}\\frac{x^2-4}{x^2+x-6}",
      steps: [
        step("S", factorTop, "Put $x=2$ into the top and into the bottom."),
        ...ask(
          gives(factorTop, "0", "0"),
          ["Q1", "$4-4=0$ and $4+2-6=0$. $\\frac00$ is not a number."],
          ["Q2", "That needs a nonzero top over 0. Here the top is 0 too."],
          ["Q3", "Both are 0 at $x=2$, so both have the factor $x-2$."],
        ),
        step(
          "A3",
          "\\lim_{x\\to2}\\frac{\\kk{c}{p}{(x-2)}\\k{a}{(x+2)}}{\\kk{d}{q}{(x-2)}\\k{b}{(x+3)}}",
          "Factor the top and the bottom.",
        ),
        step("A3", factorDone, "Cancel $x-2$."),
        step("S", factorDone, "Substitute again: put $x=2$ in."),
        step("Q1", "\\lim_{x\\to2}\\frac{\\k{a}{x+2}}{\\k{b}{x+3}}\\;\\to\\;\\now{\\frac{\\kk{r}{a}{4}}{\\kk{s}{b}{5}}}", "$\\frac45$ is a number."),
        step("E", "\\lim_{x\\to2}\\frac{x^2-4}{x^2+x-6}=\\frac{\\k{r}{4}}{\\k{s}{5}}", "Done. The limit is $\\frac45$."),
      ],
    },
    {
      id: "hospital",
      given: "\\lim_{x\\to0}\\frac{e^x-1-x}{x^2}",
      steps: [
        step("S", hospital0, "Put $x=0$ into the top and into the bottom."),
        ...ask(
          gives(hospital0, "0", "0"),
          ["Q1", "$1-1-0=0$, over $0$. $\\frac00$ is not a number."],
          ["Q2", "The top is 0 too."],
          ["Q3", "$e^x-1-x$ does not factor, so nothing cancels."],
        ),
        step("A4", hospital1, "It is $\\frac00$, so differentiate the top and the bottom, each on its own."),
        step("S", hospital1, "Substitute again: put $x=0$ in."),
        ...ask(
          gives(hospital1, "0", "0"),
          ["Q1", "$1-1=0$, over $0$. Still $\\frac00$."],
          ["Q2", "The top is 0 again."],
          ["Q3", "Still nothing cancels."],
        ),
        step("A4", hospital2, "Still $\\frac00$, so differentiate the top and the bottom once more."),
        step("S", hospital2, "Substitute again: put $x=0$ in."),
        step("Q1", gives(hospital2, "1", "2"), "$e^0=1$, so this is $\\frac12$, a number."),
        step("E", "\\lim_{x\\to0}\\frac{e^x-1-x}{x^2}=\\frac{\\k{r}{1}}{\\k{s}{2}}", "Done after three rounds. The limit is $\\frac12$."),
      ],
    },
    {
      id: "infinity",
      given: "\\lim_{x\\to\\infty}\\frac{5x^2-1}{2x^2+3x}",
      steps: [
        step("S", race, "Let $x$ grow."),
        ...ask(
          gives(race, "\\infty", "\\infty"),
          ["Q1", "The top and the bottom both grow. $\\frac\\infty\\infty$ is not a number."],
          ["Q2", "$\\frac\\infty\\infty$ is not ∞: the top and the bottom are in a race."],
          ["Q3", "Divide by the largest power in the bottom, $x^2$."],
        ),
        step("A3", raceDone, "Divide every term by $x^2$."),
        step("S", raceDone, "Let $x$ grow again."),
        step("Q1", gives(raceDone, "5", "2"), "$\\frac{1}{x^2}$ and $\\frac3x$ go to 0. $\\frac52$ is a number."),
        step("E", "\\lim_{x\\to\\infty}\\frac{5x^2-1}{2x^2+3x}=\\frac{\\k{r}{5}}{\\k{s}{2}}", "Done. The limit is $\\frac52$."),
      ],
    },
    {
      id: "oneside",
      given: "\\lim_{x\\to2^-}\\frac{3}{x-2}",
      steps: [
        step("S", oneSide, "Put $x=2$ in, coming from the left."),
        ...ask(
          gives(oneSide, "3", "0^-"),
          ["Q1", "The bottom is 0. $\\frac30$ is not a number."],
          ["Q2", "A nonzero top over 0 grows without bound."],
        ),
        step("E2", "\\lim_{x\\to2^-}\\frac{3}{x-2}=\\kk{r}{r}{-\\infty}", "Left of 2, $x-2$ is negative. The limit is $-\\infty$."),
      ],
    },
  ],

  derivatives: [
    {
      id: "product",
      given: "x^2e^x",
      steps: [
        ...ask(
          "\\D{\\now{\\k{u}{x^2}\\,\\k{v}{e^x}}}",
          ["Q1", "The table has one function at a time. This is $x^2$ times $e^x$."],
          ["Q2", "No root, no power in a bottom, nothing to expand."],
          ["Q3", "There is no + or −, and no constant in front."],
          ["Q4", "The last step multiplies $x^2$ by $e^x$."],
        ),
        step(
          "A4",
          "\\D{\\k{u}{x^2}}\\,\\k{v}{e^x}+\\kk{u2}{u}{x^2}\\,\\D{\\kk{v2}{v}{e^x}}",
          "Differentiate one factor and keep the other. Then change places.",
        ),
        step("Q1", "\\D{\\now{\\k{u}{x^2}}}\\,\\k{v}{e^x}+\\k{u2}{x^2}\\,\\D{\\k{v2}{e^x}}", "$x^2$ is $x^n$ with $n=2$."),
        step("E", "\\k{u}{2x}\\,\\k{v}{e^x}+\\k{u2}{x^2}\\,\\D{\\k{v2}{e^x}}", "$x^2$ becomes $2x$. One piece is left."),
        step("Q1", "\\k{u}{2x}\\,\\k{v}{e^x}+\\k{u2}{x^2}\\,\\D{\\now{\\k{v2}{e^x}}}", "$e^x$ is in the table."),
        step("E", "\\k{u}{2x}\\,\\k{v}{e^x}+\\k{u2}{x^2}\\,\\k{v2}{e^x}", "Done. $e^x$ stays $e^x$, and no piece is left."),
      ],
    },
    {
      id: "chain",
      given: "\\sin(x^2)",
      steps: [
        ...ask(
          "\\D{\\now{\\k{o}{\\sin}(\\k{u}{x^2})}}",
          ["Q1", "The table has $\\sin x$. Here the inside is $x^2$."],
          ["Q2", "There is no simpler way to write it."],
          ["Q3", "It is one function: no + or −."],
          ["Q4", "$\\sin(x^2)$ does not mean sin times $x^2$."],
          ["Q5", "Nothing is divided."],
        ),
        step(
          "A6",
          "\\k{o}{\\cos}(\\k{u}{x^2})\\cdot\\D{\\kk{u2}{u}{x^2}}",
          "sin becomes cos and keeps its inside. Then multiply by the derivative of the inside.",
        ),
        step("Q1", "\\k{o}{\\cos}(\\k{u}{x^2})\\cdot\\D{\\now{\\k{u2}{x^2}}}", "$x^2$ is $x^n$ with $n=2$."),
        step("E", "\\k{o}{\\cos}(\\k{u}{x^2})\\cdot\\k{u2}{2x}", "Done. $x^2$ becomes $2x$, and no piece is left."),
      ],
    },
    {
      id: "rewrite",
      given: "\\sqrt{x}+\\frac{3}{x^2}",
      steps: [
        ...ask(
          "\\D{\\now{\\k{a}{\\sqrt{x}}+\\frac{\\k{c}{3}}{\\k{b}{x^2}}}}",
          ["Q1", "There are two terms, and neither looks like $x^n$ yet."],
          ["Q2", "A root and a power in the bottom can both be written as $x^n$."],
        ),
        step(
          "A2",
          "\\D{\\k{a}{x^{1/2}}+\\k{c}{3}\\k{b}{x^{-2}}}",
          "$\\sqrt{x}$ is $x^{1/2}$, and $\\frac{1}{x^2}$ is $x^{-2}$.",
        ),
        ...ask(
          "\\D{\\now{\\k{a}{x^{1/2}}+\\k{c}{3}\\k{b}{x^{-2}}}}",
          ["Q1", "Each term looks right now, but there are still two."],
          ["Q2", "Both terms are powers already."],
          ["Q3", "The last step is the +."],
        ),
        step("A3", "\\D{\\k{a}{x^{1/2}}}+\\k{c}{3}\\,\\D{\\k{b}{x^{-2}}}", "One term at a time. The constant 3 waits in front."),
        step("Q1", "\\D{\\now{\\k{a}{x^{1/2}}}}+\\k{c}{3}\\,\\D{\\k{b}{x^{-2}}}", "$x^{1/2}$ is $x^n$ with $n=\\frac12$."),
        step("E", "\\k{a}{\\tfrac12x^{-1/2}}+\\k{c}{3}\\,\\D{\\k{b}{x^{-2}}}", "The power comes down, then drops by 1. One piece is left."),
        step("Q1", "\\k{a}{\\tfrac12x^{-1/2}}+\\k{c}{3}\\,\\D{\\now{\\k{b}{x^{-2}}}}", "$x^{-2}$ is $x^n$ with $n=-2$."),
        step("E", "\\k{a}{\\tfrac12x^{-1/2}}-\\k{c}{6}\\k{b}{x^{-3}}", "Done. $3\\cdot(-2)x^{-3}$ is $-6x^{-3}$."),
      ],
    },
    {
      id: "quotient",
      given: "\\frac{\\sin x}{x}",
      steps: [
        ...ask(
          "\\D{\\now{\\frac{\\k{u}{\\sin x}}{\\k{v}{x}}}}",
          ["Q1", "$\\sin x$ is in the table, but here it is divided by $x$."],
          ["Q2", "A fraction with sin, $e^x$ or ln stays as it is."],
          ["Q3", "There is no + or −."],
          ["Q4", "The last step is not a multiplication."],
          ["Q5", "The last step divides $\\sin x$ by $x$."],
        ),
        step(
          "A5",
          "\\frac{\\D{\\k{u}{\\sin x}}\\,\\k{v}{x}-\\kk{u2}{u}{\\sin x}\\,\\D{\\kk{v2}{v}{x}}}{\\kk{v3}{v}{x^2}}",
          "Top′ times bottom, minus top times bottom′, over the bottom squared.",
        ),
        step(
          "Q1",
          "\\frac{\\D{\\now{\\k{u}{\\sin x}}}\\,\\k{v}{x}-\\k{u2}{\\sin x}\\,\\D{\\k{v2}{x}}}{\\k{v3}{x^2}}",
          "$\\sin x$ is in the table.",
        ),
        step(
          "E",
          "\\frac{\\k{u}{\\cos x}\\cdot\\k{v}{x}-\\k{u2}{\\sin x}\\,\\D{\\k{v2}{x}}}{\\k{v3}{x^2}}",
          "$\\sin x$ becomes $\\cos x$. One piece is left.",
        ),
        step(
          "Q1",
          "\\frac{\\k{u}{\\cos x}\\cdot\\k{v}{x}-\\k{u2}{\\sin x}\\,\\D{\\now{\\k{v2}{x}}}}{\\k{v3}{x^2}}",
          "$x$ is $x^n$ with $n=1$.",
        ),
        step("E", "\\frac{\\k{v}{x}\\k{u}{\\cos x}-\\k{u2}{\\sin x}}{\\k{v3}{x^2}}", "Done. $x$ becomes 1, and no piece is left."),
      ],
    },
    {
      id: "layers",
      given: "x\\sin(x^2)",
      steps: [
        ...ask(
          "\\D{\\now{\\k{u}{x}\\,\\k{v}{\\sin(x^2)}}}",
          ["Q1", "This is $x$ times $\\sin(x^2)$, not one table function."],
          ["Q2", "Nothing to rewrite."],
          ["Q3", "There is no + or −."],
          ["Q4", "The last step multiplies $x$ by $\\sin(x^2)$."],
        ),
        step(
          "A4",
          "\\D{\\k{u}{x}}\\,\\k{v}{\\sin(x^2)}+\\kk{u2}{u}{x}\\,\\D{\\kk{v2}{v}{\\sin(x^2)}}",
          "The first layer is off. Two smaller pieces are left.",
        ),
        step(
          "Q1",
          "\\D{\\now{\\k{u}{x}}}\\,\\k{v}{\\sin(x^2)}+\\k{u2}{x}\\,\\D{\\k{v2}{\\sin(x^2)}}",
          "$x$ is $x^n$ with $n=1$.",
        ),
        step("E", "\\k{v}{\\sin(x^2)}+\\k{u2}{x}\\,\\D{\\k{v2}{\\sin(x^2)}}", "$x$ becomes 1. One piece is left."),
        ...ask(
          "\\k{v}{\\sin(x^2)}+\\k{u2}{x}\\,\\D{\\now{\\k{o}{\\sin}(\\k{w}{x^2})}}",
          ["Q1", "The inside is $x^2$, not $x$."],
          ["Q2", "Nothing to rewrite."],
          ["Q3", "There is no + or −."],
          ["Q4", "$\\sin(x^2)$ is not a product."],
          ["Q5", "Nothing is divided."],
        ),
        step(
          "A6",
          "\\k{v}{\\sin(x^2)}+\\k{u2}{x}\\,\\k{o}{\\cos}(\\k{w}{x^2})\\cdot\\D{\\kk{w2}{w}{x^2}}",
          "The second layer: the outside first, then the derivative of the inside.",
        ),
        step(
          "Q1",
          "\\k{v}{\\sin(x^2)}+\\k{u2}{x}\\,\\k{o}{\\cos}(\\k{w}{x^2})\\cdot\\D{\\now{\\k{w2}{x^2}}}",
          "$x^2$ is $x^n$ with $n=2$.",
        ),
        step("E", "\\k{v}{\\sin(x^2)}+\\kk{w2}{w2}{2x^2}\\k{o}{\\cos}(\\k{w}{x^2})", "Done. $x\\cdot2x$ is $2x^2$, and no piece is left."),
      ],
    },
  ],

  integrals: [
    {
      id: "substitution",
      given: "\\int2x\\,(x^2+1)^4\\,dx",
      steps: [
        ...ask(
          "\\I{\\now{\\k{f}{2x}\\,(\\k{u}{x^2+1})^4}}",
          ["Q1", "A product with a fourth power is not in the table. Do not expand it."],
          ["Q2", "It is one term, not a sum."],
          ["Q3", "It is not a fraction."],
        ),
        step("Q4", "\\I{\\now{\\k{f}{2x}}\\,(\\k{u}{x^2+1})^4}", "$2x\\,dx$ is $d(x^2+1)$."),
        step("Q5", "\\J{\\now{(\\k{u}{x^2+1})^4}}{\\k{f}{(x^2+1)}}", "With $\\square=x^2+1$, the rest is $\\square^4$."),
        step("A4", "\\J{(\\k{u}{x^2+1})^4}{(\\kk{u2}{f}{x^2+1})}", "Read it as $\\int\\square^4\\,d\\square$: the variable is $x^2+1$ now."),
        step("Q1", "\\J{\\now{(\\k{u}{x^2+1})^4}}{(\\k{u2}{x^2+1})}", "$\\square^4$ is $x^n$ with $n=4$."),
        step("E", "\\frac{(\\k{u}{x^2+1})^5}{5}+C", "Done. Add 1 to the power and divide by it."),
      ],
    },
    {
      id: "parts",
      given: "\\int x\\,e^x\\,dx",
      steps: [
        ...ask(
          "\\I{\\now{\\k{u}{x}\\,\\k{v}{e^x}}}",
          ["Q1", "$x$ is, and $e^x$ is. Their product is not."],
          ["Q2", "It is one term, not a sum."],
          ["Q3", "It is not a fraction."],
        ),
        step("Q4", "\\I{\\k{u}{x}\\,\\now{\\k{v}{e^x}}}", "$e^x\\,dx$ is $d(e^x)$."),
        step("Q5", "\\J{\\now{\\k{u}{x}}}{(\\k{v}{e^x})}", "The rest is $x$. It is not a table function of $e^x$."),
        step(
          "A5",
          "\\k{u}{x}\\,\\k{v}{e^x}-\\J{\\kk{v2}{v}{e^x}}{\\kk{u2}{u}{x}}",
          "Swap the two: $\\int A\\,dB=AB-\\int B\\,dA$, with $A=x$ and $B=e^x$.",
        ),
        step("Q1", "\\k{u}{x}\\,\\k{v}{e^x}-\\J{\\now{\\k{v2}{e^x}}}{\\k{u2}{x}}", "$e^x$ is in the table."),
        step("E", "\\k{u}{x}\\,\\k{v}{e^x}-\\k{v2}{e^x}+C", "Done. The swap left a simpler integral."),
      ],
    },
    {
      id: "fraction",
      given: "\\int\\frac{2x+5}{x+1}\\,dx",
      steps: [
        ...ask(
          "\\I{\\now{\\frac{\\k{t}{2x+5}}{\\k{b}{x+1}}}}",
          ["Q1", "This fraction is not in the table."],
          ["Q2", "It is one fraction, not a sum yet."],
          ["Q3", "The top and the bottom are both polynomials."],
        ),
        step(
          "A6",
          "\\I{\\left(\\kk{w}{t}{2}+\\frac{\\kk{r}{t}{3}}{\\k{b}{x+1}}\\right)}",
          "The top’s degree is not lower, so divide: $2x+5=2(x+1)+3$.",
        ),
        step("Q1", "\\I{\\now{\\left(\\k{w}{2}+\\frac{\\k{r}{3}}{\\k{b}{x+1}}\\right)}}", "Yes, both: a constant, and $\\frac1x$ with $x+1$ inside."),
        step("E", "\\k{w}{2x}+\\k{r}{3}\\ln|\\k{b}{x+1}|+C", "Done. Integrate term by term."),
      ],
    },
    {
      id: "sum",
      given: "\\int\\left(e^x+2x\\cos(x^2)\\right)dx",
      steps: [
        ...ask(
          "\\I{\\now{\\left(\\k{a}{e^x}+\\k{b}{2x\\cos(x^2)}\\right)}}",
          ["Q1", "$e^x$ is. $2x\\cos(x^2)$ is not."],
          ["Q2", "There are two terms with a + between them."],
        ),
        step("A2", "\\I{\\k{a}{e^x}}+\\I{\\k{b}{2x\\cos(x^2)}}", "One integral for each term."),
        step("Q1", "\\I{\\now{\\k{a}{e^x}}}+\\I{\\k{b}{2x\\cos(x^2)}}", "$e^x$ is in the table."),
        step("E", "\\k{a}{e^x}+\\I{\\k{b}{2x\\cos(x^2)}}", "$e^x$ stays $e^x$. One integral is left."),
        ...ask(
          "\\k{a}{e^x}+\\I{\\now{\\k{f}{2x}\\k{c}{\\cos(\\k{u}{x^2})}}}",
          ["Q1", "It is a product, and the inside is $x^2$."],
          ["Q2", "It is one term now."],
          ["Q3", "It is not a fraction."],
        ),
        step("Q4", "\\k{a}{e^x}+\\I{\\now{\\k{f}{2x}}\\k{c}{\\cos(\\k{u}{x^2})}}", "$2x\\,dx$ is $d(x^2)$."),
        step("Q5", "\\k{a}{e^x}+\\J{\\now{\\k{c}{\\cos(\\k{u}{x^2})}}}{\\k{f}{(x^2)}}", "With $\\square=x^2$, the rest is $\\cos\\square$."),
        step("A4", "\\k{a}{e^x}+\\J{\\k{c}{\\cos(\\k{u}{x^2})}}{\\k{f}{(x^2)}}", "Read it as $\\int\\cos\\square\\,d\\square$: the variable is $x^2$ now."),
        step("Q1", "\\k{a}{e^x}+\\J{\\now{\\k{c}{\\cos(\\k{u}{x^2})}}}{\\k{f}{(x^2)}}", "$\\cos\\square$ is in the table."),
        step("E", "\\k{a}{e^x}+\\k{c}{\\sin(\\k{u}{x^2})}+C", "Done. No integral is left."),
      ],
    },
    {
      id: "none",
      given: "\\int e^{x^2}dx",
      steps: [
        ...ask(
          "\\I{\\now{e^{x^2}}}",
          ["Q1", "The table has $e^x$. Here the exponent is $x^2$."],
          ["Q2", "It is one term, not a sum."],
          ["Q3", "It is not a fraction."],
          ["Q4", "$d(x^2)$ needs a factor $x$, and there is none."],
        ),
        step("X", "\\I{e^{x^2}}", "No table formula gives this one. With limits, use the calculator: $\\int_0^1e^{x^2}dx\\approx1.4627$."),
      ],
    },
  ],
};
