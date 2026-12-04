import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WHATS_NEW } from "../src/whats-new";

type Pkg = { version: string };
type Lock = { version: string; packages: Record<string, Pkg> };

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as T;
}

const pkg = readJson<Pkg>("../package.json");
const lock = readJson<Lock>("../package-lock.json");

function parts(v: string): number[] {
  return v.split(".").map(Number);
}

function cmp(a: string, b: string): number {
  const x = parts(a);
  const y = parts(b);
  for (let i = 0; i < 3; i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  }
  return 0;
}

describe("version sync", () => {
  it("package.json and package-lock.json agree", () => {
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[""]?.version).toBe(pkg.version);
  });

  it("newest What's new entry matches package.json", () => {
    expect(WHATS_NEW[0]?.version).toBe(pkg.version);
  });

  it("entries are strictly descending semver", () => {
    for (const e of WHATS_NEW) expect(e.version).toMatch(/^\d+\.\d+\.\d+$/);
    for (let i = 1; i < WHATS_NEW.length; i++) {
      expect(cmp(WHATS_NEW[i - 1]!.version, WHATS_NEW[i]!.version)).toBeGreaterThan(0);
    }
  });

  it("detects a bad order (self-check of the comparator)", () => {
    expect(cmp("1.2.0", "1.2.0")).toBe(0);
    expect(cmp("1.2.0", "1.10.0")).toBeLessThan(0);
  });
});
