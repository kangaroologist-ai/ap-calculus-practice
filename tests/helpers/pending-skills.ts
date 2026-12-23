import { SKILLS } from '../../src/catalog';

// Integrals skills whose templates are not written yet. Steps T4 to T6 take
// their ids out; the list is empty before the strand opens.
export const PENDING_SKILLS: readonly string[] = SKILLS.filter(
  (skill) => skill.strand === 'integrals',
).map((skill) => skill.id);
