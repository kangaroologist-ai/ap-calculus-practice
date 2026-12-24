import { skillsOf } from '../../src/catalog';

// The templates of these skills are not written yet; the list is empty at the end of the task.
export const WITHOUT_TEMPLATES = skillsOf('limits')
  .filter((skill) => skill.level > 4)
  .map((skill) => skill.id);
