import { describe, expect, it } from "vitest";
import { formulaParts, speakable, termParts } from "../src/formula";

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

  it("reads the limits of a bracket as from and to, not as a power", () => {
    expect(speakable("\\left[\\frac{x^{3}}{3}\\right]_{0}^{3}", say)).toBe(
      "[\\left[\\frac{x^{3}}{3}\\right]\\text{ from }0\\text{ to }3]",
    );
    expect(speakable("=\\left[-\\cos\\left(x\\right)\\right]_{-\\pi/4}^{\\pi/4}", say)).toContain(
      "\\text{ from }-\\pi/4\\text{ to }\\pi/4",
    );
    expect(speakable("\\int_{0}^{3} x\\,\\mathrm{d}x", say)).toBe("[\\int_{0}^{3} x\\,\\mathrm{d}x]");
  });

  it("reads a limit with its point and its side", () => {
    expect(speakable("\\lim_{x\\to 2^{-}} \\frac{1}{x-2}", say)).toBe(
      "[\\text{ the limit as }x\\text{ goes to } 2\\text{ from the left}\\text{, of } \\frac{1}{x-2}]",
    );
    expect(speakable("\\lim_{h\\to 0}f(h)=\\infty", say)).toBe(
      "[\\text{ the limit as }h\\text{ goes to } 0\\text{, of }f(h)=\\infty]",
    );
    // The point can hold brackets and a fraction.
    expect(speakable("\\lim_{x\\to \\left(\\frac{\\pi}{2}\\right)^{+}} f(x)", say)).toBe(
      "[\\text{ the limit as }x\\text{ goes to } \\left(\\frac{\\pi}{2}\\right)\\text{ from the right}\\text{, of } f(x)]",
    );
  });

  it("reads an arrow outside a limit too, and leaves other powers alone", () => {
    expect(speakable("x\\to 2^{-}:\\quad x-2\\to 0^{-}", say)).toBe(
      "[x\\text{ goes to } 2\\text{ from the left}\\text{: } x-2\\text{ goes to } 0\\text{ from the left}]",
    );
    expect(speakable("x^{-2}+\\top", say)).toBe("[x^{-2}+\\top]");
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

describe("signs that MathLive does not speak", () => {
  it("says that x is not equal to a number", () => {
    const speak = (tex: string) => tex;
    expect(speakable("x\\ne -2", speak)).toContain("is not equal to");
    expect(speakable("f(x)=\\begin{cases}4x+4 & x\\ne -2\\\\ -5 & x=-2\\end{cases}", speak)).toMatch(/when .*is not equal to/);
  });
});

describe("formulaParts", () => {
  it("breaks before each equals sign outside the brackets", () => {
    expect(formulaParts("\\int 2x\\,\\mathrm{d}x=\\left[x^{2}\\right]_{0}^{3}=9")).toEqual([
      "\\int 2x\\,\\mathrm{d}x",
      "=\\left[x^{2}\\right]_{0}^{3}",
      "=9",
    ]);
    expect(formulaParts("\\lim_{n=1}\\left(a=b\\right)")).toHaveLength(1);
    expect(formulaParts("x^{2}")).toEqual(["x^{2}"]);
    expect(formulaParts("=\\frac{1}{2}")).toEqual(["=\\frac{1}{2}"]);
  });

  it("breaks between two formulas and leaves each one whole", () => {
    expect(formulaParts("u=x^{2},\\quad \\mathrm{d}u=2x\\,\\mathrm{d}x")).toEqual([
      "u=x^{2},",
      " \\mathrm{d}u=2x\\,\\mathrm{d}x",
    ]);
  });

  it("breaks a part between its terms and factors, but not after a sign", () => {
    expect(termParts("=-\\frac{a+b}{2}-\\left(c+d\\right)+7")).toEqual([
      "=-\\frac{a+b}{2}",
      "-\\left(c+d\\right)",
      "+7",
    ]);
    expect(termParts("2\\cdot x^{-2}")).toEqual(["2", "\\cdot x^{-2}"]);
    expect(termParts("-x")).toEqual(["-x"]);
    expect(termParts("x=5:\\quad -2=A")).toEqual(["x=5:\\quad -2=A"]);
    expect(termParts("2\\cdot -3")).toEqual(["2", "\\cdot -3"]);
  });

  it("can go on the next line after the colon of an approach", () => {
    expect(formulaParts("x\\to 2^{-}:\\quad x-2\\to 0^{-},\\quad x\\to 2")).toEqual(["x\\to 2^{-}:", " x-2\\to 0^{-},", " x\\to 2"]);
  });

  it("keeps a piecewise formula in one part", () => {
    const tex = "f(x)=\\begin{cases}x^{2}-4x+8 & x<2\\\\ 5\\cdot 2^{x}+1 & x=2,\\quad x>2\\end{cases}";
    expect(formulaParts(tex)).toEqual([tex]);
    const spaced = tex.replace("=\\begin", "= \\begin");
    expect(formulaParts(spaced)).toEqual([spaced]);
    // A comma still separates two formulas, also when the second one starts with its pieces.
    const pieces = tex.slice("f(x)=".length);
    expect(formulaParts(`x=1,\\quad ${pieces}`)).toEqual(["x=1,", ` ${pieces}`]);
    expect(termParts(tex)).toEqual([tex]);
    expect(formulaParts(`${tex},\\quad g(x)=x-1`)).toEqual([`${tex},`, " g(x)=x-1"]);
    expect(termParts(`${tex}+7`)).toEqual([tex, "+7"]);
    expect(formulaParts("a=\\begin{aligned}b=c\\end{aligned}=d")).toEqual(["a=\\begin{aligned}b=c\\end{aligned}", "=d"]);
  });

  it("loses nothing", () => {
    const tex = "\\leq=\\{a\\}=\\left|x\\right|";
    expect(formulaParts(tex).join("")).toBe(tex);
  });
});
