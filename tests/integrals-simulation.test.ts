import { describe, expect, it } from 'vitest';
import { skillById, skillsOf } from '../src/catalog';
import { random } from '../src/math';
import { allEnabledReady, basicPassed } from '../src/progress';
import type { Config, Question } from '../src/types';
import { simulate } from './helpers/simulate';

// A student goes through the whole Integrals strand with the app's own choice of
// questions: no dead end, no question before its skills, no level that closes.
const SKILLS = skillsOf('integrals');
const configFor = (disabledSkills: string[]): Config => ({
  schemaVersion: 1,
  revision: 'integrals-simulation',
  initialUnlockedLevel: 1,
  disabledFamilies: [],
  sessionLength: 12,
  strands: { integrals: { initialUnlockedLevel: 1, disabledSkills } },
});
function subset(seed: string): string[] {
  const r = random(seed);
  const ids = SKILLS.filter(() => r() < 0.4).map((s) => s.id);
  return ids.length === SKILLS.length ? ids.slice(1) : ids;
}
const SUBSETS = Array.from({ length: 12 }, (_, i) => `integrals-subset-${i}`);

function run(c: Config, isRight: (q: Question) => boolean) {
  const seen = new Map<string, number>();
  const problems: string[] = [];
  let level = 0;
  const result = simulate(c, isRight, 3000, {
    strand: 'integrals',
    onQuestion: (q, _reason, before) => {
      seen.set(q.primarySkill, (seen.get(q.primarySkill) ?? 0) + 1);
      if (skillById(q.primarySkill).strand !== 'integrals') problems.push(`other strand: ${q.templateKey}`);
      if (before.unlocked.integrals < level) problems.push(`level closed at ${q.id}`);
      level = before.unlocked.integrals;
      if (skillById(q.primarySkill).level > level) problems.push(`above the level: ${q.templateKey}`);
      if (q.role !== 'mix') return;
      if (!before.skills[q.primarySkill]?.basic.passed) problems.push(`Mixed before Basic: ${q.templateKey}`);
      for (const k of q.requiredSkills ?? [])
        if (!basicPassed(before, c, k)) problems.push(`${q.templateKey} needs ${k}, not passed yet`);
    },
  });
  expect(problems).toEqual([]);
  expect(allEnabledReady(result.p, c, 'integrals')).toBe(true);
  expect(result.p.unlocked).toEqual({ derivatives: 1, integrals: 7, limits: 1 });
  return { ...result, seen };
}

describe('the way through the Integrals strand', () => {
  it('leads from level 1 to Ready in all 20 skills when every answer is right', () => {
    const { questions, seen } = run(configFor([]), () => true);
    expect([...seen.keys()].sort()).toEqual(SKILLS.map((s) => s.id).sort());
    expect(questions).toBeLessThan(120);
  });

  it.each(SUBSETS)('has no dead end when the teacher turns skills off (%s)', (seed) => {
    const off = subset(seed);
    const { seen } = run(configFor(off), () => true);
    for (const id of off) expect(seen.has(id), id).toBe(false);
  });

  it.each(['a', 'b', 'c', 'd'])('leads there for a student who misses one answer in four (%s)', (seed) => {
    const r = random(`integrals-errors-${seed}`);
    run(configFor([]), () => r() > 0.25);
  });
});
