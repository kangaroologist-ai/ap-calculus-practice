import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  disabledSkills,
  skillsOf,
  startLevel,
  validateConfig,
} from '../src/catalog';
import { freshProgress } from '../src/progress';

const shipped = JSON.parse(
  readFileSync(new URL('../public/practice-config.json', import.meta.url), 'utf8'),
);
const withIntegrals = (integrals: unknown) => ({ ...shipped, strands: { integrals } });

// The check of version 1.5.0, frozen: a page from before the update reads the
// new file with it.
function validateConfig150(c: any) {
  const ids = skillsOf('derivatives').map((skill) => skill.id);
  if (
    !c ||
    c.schemaVersion !== 1 ||
    typeof c.revision !== 'string' ||
    !Number.isInteger(c.initialUnlockedLevel) ||
    c.initialUnlockedLevel < 1 ||
    c.initialUnlockedLevel > 6 ||
    !Number.isInteger(c.sessionLength) ||
    c.sessionLength < 1 ||
    c.sessionLength > 100 ||
    !Array.isArray(c.disabledFamilies) ||
    c.disabledFamilies.some((id: string) => !ids.includes(id))
  )
    throw Error('Invalid practice configuration. Please contact your teacher.');
  return c;
}

describe('the configuration of a strand', () => {
  it('starts Integrals at level 1 with every skill on when the file has no entry', () => {
    const config = validateConfig(shipped);
    expect(startLevel(config, 'integrals')).toBe(1);
    expect(disabledSkills(config)).toEqual(shipped.disabledFamilies);
    expect(freshProgress(config).unlocked).toEqual({ derivatives: 1, integrals: 1, limits: 1 });
  });

  it('reads the start level and the disabled skills of Integrals', () => {
    const file = withIntegrals({ initialUnlockedLevel: 4, disabledSkills: ['int.arc'] });
    const config = validateConfig(file);
    expect(startLevel(config, 'integrals')).toBe(4);
    expect(startLevel(config, 'derivatives')).toBe(shipped.initialUnlockedLevel);
    expect(disabledSkills(config)).toEqual([...shipped.disabledFamilies, 'int.arc']);
    expect(freshProgress(config).unlocked).toEqual({ derivatives: 1, integrals: 4, limits: 1 });
    expect(() => validateConfig150(file)).not.toThrow();
  });

  it('reads the start level and the disabled skills of Limits beside those of Integrals', () => {
    const file = {
      ...shipped,
      strands: {
        limits: { initialUnlockedLevel: 3, disabledSkills: ['lim.lhop'] },
        integrals: { initialUnlockedLevel: 2, disabledSkills: ['int.arc'] },
      },
    };
    const config = validateConfig(file);
    expect(freshProgress(config).unlocked).toEqual({ derivatives: 1, integrals: 2, limits: 3 });
    expect(disabledSkills(config)).toEqual([...shipped.disabledFamilies, 'int.arc', 'lim.lhop']);
    const limits = (entry: unknown) => () => validateConfig({ ...shipped, strands: { limits: entry } });
    expect(limits({ initialUnlockedLevel: 7, disabledSkills: [] })).toThrow(/Invalid practice configuration/);
    expect(limits({ initialUnlockedLevel: 1, disabledSkills: ['int.arc'] })).toThrow(/Invalid practice configuration/);
  });

  it.each([
    ['level 0', { initialUnlockedLevel: 0, disabledSkills: [] }],
    ['level 8', { initialUnlockedLevel: 8, disabledSkills: [] }],
    ['no level', { disabledSkills: [] }],
    ['no list', { initialUnlockedLevel: 1 }],
    ['an unknown skill', { initialUnlockedLevel: 1, disabledSkills: ['int.none'] }],
    ['a skill of another strand', { initialUnlockedLevel: 1, disabledSkills: ['power'] }],
    ['no object', null],
  ])('refuses %s', (_name, integrals) => {
    expect(() => validateConfig(withIntegrals(integrals))).toThrow(/Invalid practice configuration/);
  });

  it('keeps the old fields for Derivatives only', () => {
    expect(() => validateConfig({ ...shipped, initialUnlockedLevel: 7 })).toThrow();
    expect(() => validateConfig({ ...shipped, disabledFamilies: ['int.power'] })).toThrow();
    expect(() =>
      validateConfig({ ...shipped, strands: { derivatives: { initialUnlockedLevel: 1, disabledSkills: [] } } }),
    ).toThrow();
    expect(() => validateConfig({ ...shipped, strands: [] })).toThrow();
  });

  it('accepts a strand that only a newer page knows', () => {
    const config = validateConfig({ ...shipped, strands: { graphs: { anything: true } } });
    expect(disabledSkills(config)).toEqual(shipped.disabledFamilies);
  });
});
