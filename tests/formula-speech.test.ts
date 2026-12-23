import { describe, expect, it } from "vitest";
import { speakable } from "../src/formula";

// MathLive's speech rules need a browser; a stand-in speaker shows what speakable() passes to it.
const say = (tex: string) => `[${tex}]`;

describe("speakable", () => {
  it("passes a formula without cases to the speaker unchanged", () => {
    expect(speakable("x^2+1", say)).toBe("[x^2+1]");
  });

  it("names an absolute value, also inside another one", () => {
    expect(speakable("\\ln\\left|x\\right|+C", say)).toBe(
      "[\\ln\\text{ the absolute value of }x\\text{ end absolute value }+C]",
    );
    expect(speakable("\\left|1-\\left|x\\right|\\right|", say)).toBe(
      "[\\text{ the absolute value of }1-\\text{ the absolute value of }x\\text{ end absolute value }\\text{ end absolute value }]",
    );
  });

  it("speaks each piece of a piecewise function with its condition", () => {
    const tex = "f(x)=\\begin{cases}x^2+b^2 & x<2\\\\ bx+2b & x\\ge2\\end{cases}\\ \\text{continuous}";
    expect(speakable(tex, say)).toBe(
      "[f(x)=] piecewise: [x^2+b^2] when [x<2]; [bx+2b] when [x\\ge2]; end piecewise [\\ \\text{continuous}]",
    );
  });

  it("drops a leading 'if' and reads 'otherwise'", () => {
    expect(speakable("\\begin{cases}1 & \\text{if } x>0\\\\ 0 & \\text{otherwise}\\end{cases}", say)).toBe(
      "piecewise: [1] when [x>0]; [0] otherwise; end piecewise",
    );
  });
});
