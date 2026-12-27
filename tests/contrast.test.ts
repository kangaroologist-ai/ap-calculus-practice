import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
const requiredPairs = [
  ["label", "surface"],
  ["label-2", "surface"],
  ["label-2", "bg"],
  ["label", "bg"],
  ["tint", "surface"],
  ["success", "surface"],
  ["warning", "surface"],
  ["danger", "surface"],
  ["piece-u", "surface"],
  ["piece-u", "fill"],
  ["piece-v", "surface"],
  ["piece-v", "fill"],
  ["streak-text", "surface"],
] as const;
const requiredTokens = [
  "label",
  "label-2",
  "separator",
  "fill",
  "bg",
  "surface",
  "tint",
  "focus",
  "success",
  "warning",
  "danger",
  "piece-u",
  "piece-v",
  "streak-text",
] as const;

function tokenSet(block: string) {
  return Object.fromEntries(
    [...block.matchAll(/--([a-z0-9-]+):\s*(#[\da-f]{6})\s*;/gi)].map(
      ([, name, value]) => [name, value],
    ),
  ) as Record<string, string>;
}

function luminance(hex: string) {
  const rgb = hex.slice(1).match(/.{2}/g)!.map((part) => parseInt(part, 16) / 255);
  const linear = rgb.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

/** `share` of the first colour over the second, as color-mix(in srgb) gives it. */
function mix(top: string, under: string, share: number) {
  const part = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(top, i) * share + part(under, i) * (1 - share)).toString(16).padStart(2, "0")).join("")}`;
}

describe("theme token contrast", () => {
  const lightBlock = css.match(/:root\s*\{([^}]*)\}/)?.[1];
  const darkBlock = css.match(
    /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/,
  )?.[1];

  test("the pieces of a roadmap example stay readable on the mark and in the current box", () => {
    for (const block of [lightBlock!, darkBlock!]) {
      const tokens = tokenSet(block);
      for (const piece of ["piece-u", "piece-v", "label"])
        expect(contrast(tokens[piece], mix(tokens.tint, tokens.surface, 0.14)), piece).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("Correct stays readable on the green answer box", () => {
    for (const block of [lightBlock!, darkBlock!]) {
      const tokens = tokenSet(block);
      for (const text of ["success", "label"])
        expect(contrast(tokens[text], mix(tokens.success, tokens.surface, 0.1)), text).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("formulas stay readable on tiles, blanks and the parts to copy", () => {
    for (const block of [lightBlock!, darkBlock!]) {
      const tokens = tokenSet(block);
      for (const under of ["blank", "blank-on", "tile"])
        expect(contrast(tokens.label, tokens[under]), under).toBeGreaterThanOrEqual(4.5);
      expect(contrast(tokens["control-border"], tokens.surface), "the edge of an empty blank").toBeGreaterThanOrEqual(3);
      // Two parts can lie on each other.
      const [, r, g, b, share] = block.match(/--copy-on:\s*rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/)!;
      const blue = `#${[r, g, b].map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
      const once = mix(blue, tokens.surface, Number(share));
      expect(contrast(tokens.label, mix(blue, once, Number(share))), "copy").toBeGreaterThanOrEqual(4.5);
    }
  });

  test("the required text and status pairs meet WCAG AA in both themes", () => {
    expect(lightBlock).toBeDefined();
    expect(darkBlock).toBeDefined();

    for (const [scheme, block] of [
      ["light", lightBlock!],
      ["dark", darkBlock!],
    ] as const) {
      const tokens = tokenSet(block);
      for (const name of requiredTokens) {
        expect(tokens[name], `${scheme} ${name} token`).toBeDefined();
      }
      for (const [foreground, background] of requiredPairs) {
        expect(tokens[foreground], `${scheme} ${foreground} token`).toBeDefined();
        expect(tokens[background], `${scheme} ${background} token`).toBeDefined();
        expect(
          contrast(tokens[foreground], tokens[background]),
          `${scheme} ${foreground}/${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  // WCAG 1.4.11: an answer field's or secondary button's boundary must be
  // distinguishable (3:1) on both the card and the page background.
  test("control borders meet the non-text contrast minimum in both themes", () => {
    for (const [scheme, block] of [
      ["light", lightBlock!],
      ["dark", darkBlock!],
    ] as const) {
      const tokens = tokenSet(block);
      for (const background of ["surface", "bg"] as const)
        expect(
          contrast(tokens["control-border"], tokens[background]),
          `${scheme} control-border/${background}`,
        ).toBeGreaterThanOrEqual(3);
    }
  });
});
