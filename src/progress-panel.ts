import { COURSE_ORDER, LEVEL_NAMES, STRAND_NAMES, disabledSkills, skillsOf } from "./catalog";
import { esc } from "./formula";
import {
  hasPractice,
  isReady,
  masteryOf,
  needsRemediation,
  type AppState,
} from "./progress";
import type { Config, Skill, Strand } from "./types";

function enabledSkills(config: Config, strand: Strand): Skill[] {
  const disabled = disabledSkills(config);
  return skillsOf(strand).filter((s) => !disabled.includes(s.id));
}
/** The switch between the strands, when more than one has practice (S18). The strand of the open session
 * counts before its first answer, so that the way back to it stays. */
function strandSwitch(state: AppState, shown: Strand) {
  const strands = COURSE_ORDER.filter((s) => s === shown || s === state.session?.strand || hasPractice(state.progress, s));
  if (strands.length < 2) return "";
  return `<div class="strand-switch" role="group" aria-label="Topic">${strands.map((s) => `<button type="button" data-panel-strand="${s}" aria-pressed="${s === shown}">${STRAND_NAMES[s]}</button>`).join("")}</div>`;
}
/** The Progress panel beside the practice card; the caller says which strand it shows and which parts are open. */
export function progressPanel(state: AppState, config: Config, strand: Strand, journeyOpen: boolean, expandedLevels: ReadonlySet<number>) {
  const enabled = enabledSkills(config, strand);
  const ready = enabled.filter((s) => isReady(state.progress.skills[s.id])).length;
  return `<details class="journey" ${journeyOpen ? "open" : ""}><summary class="progress-summary">Progress <span>${strandSwitch(state, strand) ? `${STRAND_NAMES[strand]} · ` : ""}Level ${state.progress.unlocked[strand]} · ${ready} ${ready === 1 ? "skill" : "skills"} ready</span></summary>${strandSwitch(state, strand)}<div class="aside-heading"><span class="eyebrow">YOUR LEARNING PATH</span><span class="count">${ready} / ${enabled.length}</span></div><div class="level-list">${LEVEL_NAMES[strand].map((name, i) => levelView(state, strand, enabled, name, i + 1, expandedLevels.has(i + 1))).join("")}</div></details>`;
}
function levelView(state: AppState, strand: Strand, enabled: Skill[], name: string, level: number, expanded: boolean) {
  const skills = enabled.filter(s => s.level === level);
  const ready = skills.filter(s => isReady(state.progress.skills[s.id])).length;
  const unlocked = state.progress.unlocked[strand] >= level;
  const currentId = state.session?.current?.question.primarySkill;
  const copy = `<span class="level-number">${String(level).padStart(2, "0")}</span><span class="level-copy"><strong>${name}</strong><small>${!skills.length ? "Not included" : unlocked ? `${ready} of ${skills.length} ${skills.length === 1 ? "skill" : "skills"} ready` : "Locked · preview skills"}</small></span>`;
  if (!skills.length)
    return `<div class="path-level" data-level="${level}"><div class="level">${copy}</div></div>`;
  return `<details class="path-level ${unlocked ? "unlocked" : ""}" data-level="${level}" ${expanded ? "open" : ""}>
    <summary class="level ${unlocked ? "unlocked" : ""} ${skills.some(s => s.id === currentId) ? "active" : ""}">${copy}<span class="path-chevron" aria-hidden="true"></span></summary>
    <div class="path-skills">${skills.map(s => {
      const t = state.progress.skills[s.id];
      const mastery = Math.round(100 * masteryOf(state.progress, s.id));
      const status = !unlocked ? "Locked" : isReady(t) ? "Ready" : needsRemediation(t) ? "Rebuilding" : t?.basic.passed ? `Basic ✓ · ${mastery}%` : t?.lastSeen ? `Learning · ${mastery}%` : "Not started";
      return `<div class="path-skill ${currentId === s.id ? "current" : ""}" ${currentId === s.id ? 'aria-current="step"' : ""}><div><strong>${esc(s.label)}</strong><span class="skill-status">${status}</span></div>${t?.card.reps ? `<small>Review ${esc(new Date(t.card.due).toLocaleString("en-US", {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}))}</small>` : ""}</div>`;
    }).join("")}</div></details>`;
}
