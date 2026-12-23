import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/catalog';
import { TEMPLATES } from '../src/templates';
import { PENDING_SKILLS } from './helpers/pending-skills';

const WRITTEN = SKILLS.filter((skill) => !PENDING_SKILLS.includes(skill.id));

describe('template registry keys', () => {
  it('covers every catalog skill with at least one template', () => {
    for (const skill of WRITTEN) expect(TEMPLATES[skill.id]?.length).toBeGreaterThan(0);
    for (const id of PENDING_SKILLS) expect(TEMPLATES[id], id).toBeUndefined();
    const known = SKILLS.map((skill) => skill.id);
    expect(Object.keys(TEMPLATES).filter((id) => !known.includes(id))).toEqual([]);
  });

  it('prefixes every template key with its own skill id, so keys never collide across skills', () => {
    for (const skill of WRITTEN)
      for (const template of TEMPLATES[skill.id])
        expect(template.key.startsWith(`${skill.id}.`)).toBe(true);
  });

  it('never reuses a template key, across skills or within one', () => {
    const keys = WRITTEN.flatMap((skill) => TEMPLATES[skill.id].map((template) => template.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
