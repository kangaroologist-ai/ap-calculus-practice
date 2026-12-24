import { describe, expect, it } from "vitest";
import { LEVEL_NAMES, SKILLS, STRANDS, skillById, skillsOf } from "../src/catalog";
import { generateQuestion } from "../src/questions";
import { TEMPLATES } from "../src/templates";
import type { Strand } from "../src/types";

// The templates of these skills are not written yet; the list is empty at the end of the task.
const WITHOUT_TEMPLATES = skillsOf("limits").map((skill) => skill.id);
const WRITTEN = SKILLS.filter((skill) => !WITHOUT_TEMPLATES.includes(skill.id));

const allowAll = () => true;

function prereqClosure(id: string, found = new Set<string>()): Set<string> {
  for (const prerequisite of skillById(id).prerequisites) {
    if (found.has(prerequisite)) continue;
    found.add(prerequisite);
    prereqClosure(prerequisite, found);
  }
  return found;
}

function poolMembers(template: (typeof TEMPLATES)[string][number]): Set<string> {
  return new Set(Object.values(template.pools ?? {}).flatMap((pool) => [...pool]));
}

describe("Phase 2 curriculum constraints", () => {
  it("provides basic and mix templates for every skill", () => {
    for (const id of WITHOUT_TEMPLATES) expect(TEMPLATES[id], id).toBeUndefined();
    for (const skill of WRITTEN) {
      const templates = TEMPLATES[skill.id];
      expect(templates.some((template) => template.role === "basic"), skill.id).toBe(true);
      expect(templates.some((template) => template.role === "mix"), skill.id).toBe(true);
    }
  });

  it("keeps basic questions within their course prerequisites", () => {
    const violations: string[] = [];
    for (const skill of WRITTEN) {
      const allowed = new Set([
        skill.id,
        ...prereqClosure(skill.id),
        ...skillsOf(skill.strand).filter((other) => other.level < skill.level).map((other) => other.id),
      ]);
      for (const template of TEMPLATES[skill.id].filter((item) => item.role === "basic")) {
        for (let seedIndex = 0; seedIndex < 50; seedIndex += 1) {
          const question = generateQuestion(skill.id, `curriculum-basic:${template.key}:${seedIndex}`, {
            key: template.key,
            role: "basic",
            ok: allowAll,
          });
          for (const id of question.requiredSkills ?? []) {
            if (!allowed.has(id)) violations.push(`${template.key}: ${id}`);
            if (skill.level <= 2 && (id === "chain" || id === "nested"))
              violations.push(`${template.key}: early ${id}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("declares every same-level mix dependency and keeps combinations at or below the skill level", () => {
    const violations: string[] = [];
    for (const skill of WRITTEN) {
      const closure = prereqClosure(skill.id);
      for (const template of TEMPLATES[skill.id].filter((item) => item.role === "mix")) {
        const pools = poolMembers(template);
        const declared = new Set([...(template.requires ?? []), ...pools]);
        const staticSkills = [...(template.requires ?? []), ...pools];
        for (const id of staticSkills) {
          if (skillById(id).level > skill.level) violations.push(`${template.key}: ${id} is above level`);
        }
        for (let seedIndex = 0; seedIndex < 50; seedIndex += 1) {
          const question = generateQuestion(skill.id, `curriculum-mix:${template.key}:${seedIndex}`, {
            key: template.key,
            role: "mix",
            ok: allowAll,
          });
          const inferred = question.requiredSkills ?? [];
          for (const id of inferred) {
            if (skillById(id).level > skill.level) violations.push(`${template.key}: ${id} is above level`);
            if (
              skillById(id).level === skill.level &&
              !closure.has(id) &&
              !declared.has(id)
            )
              violations.push(`${template.key}: undeclared same-level skill ${id}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("keeps prerequisites within level and acyclic", () => {
    for (const skill of SKILLS) {
      for (const id of skill.prerequisites) {
        expect(skillById(id).level, `${skill.id} depends on ${id}`).toBeLessThanOrEqual(skill.level);
        expect(skillById(id).strand, `${skill.id} depends on ${id}`).toBe(skill.strand);
      }
    }

    const visiting = new Set<string>();
    const visited = new Set<string>();
    const visit = (id: string): boolean => {
      if (visiting.has(id)) return false;
      if (visited.has(id)) return true;
      visiting.add(id);
      for (const prerequisite of skillById(id).prerequisites) {
        if (!visit(prerequisite)) return false;
      }
      visiting.delete(id);
      visited.add(id);
      return true;
    };

    for (const skill of SKILLS) expect(visit(skill.id), `cycle through ${skill.id}`).toBe(true);
  });

  it("holds the Integrals and Limits skills of the Spec, level by level, after the Derivatives skills", () => {
    expect(STRANDS).toEqual(["derivatives", "integrals", "limits"]);
    expect(SKILLS.map((skill) => skill.strand)).toEqual([
      ...Array(28).fill("derivatives"),
      ...Array(20).fill("integrals"),
      ...Array(16).fill("limits"),
    ]);
    const levelsOf = (strand: Strand) =>
      LEVEL_NAMES[strand].map((name, i) => [
        name,
        ...skillsOf(strand)
          .filter((skill) => skill.level === i + 1)
          .map((skill) => `${skill.id}: ${skill.label}`),
      ]);
    expect(levelsOf("limits")).toEqual([
      ["Substitute", "lim.sub: A number comes out", "lim.piece: Piecewise, each side"],
      ["Infinite limits", "lim.pole: Nonzero over zero", "lim.pole-fn: Inside ln or e"],
      ["0/0: simplify", "lim.factor: Factor and cancel", "lim.frac: A fraction inside a fraction", "lim.conj: Conjugate", "lim.abs: With |x − a|"],
      ["Trig, squeeze, continuity", "lim.sin: sin u / u", "lim.squeeze: Squeeze and oscillation", "lim.cont: Find the constant"],
      ["x → ±∞", "lim.inf: Polynomials", "lim.inf-root: Square roots", "lim.inf-exp: Who grows faster"],
      ["With derivatives", "lim.diff: The limit is a derivative", "lim.lhop: L'Hôpital"],
    ]);
    expect(levelsOf("integrals")).toEqual([
      ["The table", "int.power: Powers of x", "int.exp: Exponentials", "int.log: 1/x", "int.trig: Trig pairs", "int.arc: arctan and arcsin forms"],
      ["Rewrite first", "int.sum: Split, expand, divide", "int.linear: Linear inside"],
      ["Substitution", "int.sub: Polynomial inside", "int.sub-fn: eˣ, ln x, trig or √x inside", "int.sub-log: Results with ln", "int.sub-back: An extra x"],
      ["Definite integrals", "int.def: From the table", "int.def-sub: With substitution"],
      ["By parts", "int.parts: x times eˣ or trig", "int.parts-ln: With ln x"],
      ["Polynomial fractions", "int.divide: Divide first", "int.square: Complete the square", "int.partial: Partial fractions"],
      ["Improper integrals", "int.imp-inf: To infinity", "int.imp-point: Unbounded integrand"],
    ]);
    for (const strand of STRANDS) {
      const order = skillsOf(strand).map((skill) => skill.level);
      expect(order).toEqual([...order].sort((a, b) => a - b));
      expect(new Set(order).size).toBe(LEVEL_NAMES[strand].length);
    }
  });
});
