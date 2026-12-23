import { SKILLS } from "./catalog";
import { esc } from "./formula";
import {
  isReady,
  masteryOf,
  needsRemediation,
  type AppState,
} from "./progress";
import type { Config } from "./types";

function readyCount(state: AppState, config: Config) {
  return SKILLS.filter(
    (s) =>
      !config.disabledFamilies.includes(s.id) &&
      isReady(state.progress.skills[s.id]),
  ).length;
}
/** The Progress panel beside the practice card; the caller says which parts are open. */
export function progressPanel(state: AppState, config: Config, journeyOpen: boolean, expandedLevels: ReadonlySet<number>) {
  const ready = readyCount(state, config);
  return `<details class="journey" ${journeyOpen ? "open" : ""}><summary class="progress-summary">Progress <span>Level ${state.progress.unlockedLevel} · ${ready} ${ready === 1 ? "skill" : "skills"} ready</span></summary><div class="aside-heading"><span class="eyebrow">YOUR LEARNING PATH</span><span class="count">${ready} / ${SKILLS.filter((s) => !config.disabledFamilies.includes(s.id)).length}</span></div><div class="level-list">${Array.from({ length: 6 }, (_, i) => levelView(state, config, i + 1, expandedLevels.has(i + 1))).join("")}</div></details>`;
}
function levelView(state: AppState, config: Config, level: number, expanded: boolean) {
  const skills = SKILLS.filter(s => s.level === level && !config.disabledFamilies.includes(s.id));
  const ready = skills.filter(s => isReady(state.progress.skills[s.id])).length;
  const unlocked = state.progress.unlockedLevel >= level;
  const currentId = state.session?.current?.question.primarySkill;
  const copy = `<span class="level-number">${String(level).padStart(2, "0")}</span><span class="level-copy"><strong>${["", "The foundations", "Essential functions", "Products & quotients", "The chain rule", "Beyond the basics", "Curves & coordinates"][level]}</strong><small>${!skills.length ? "Not included" : unlocked ? `${ready} of ${skills.length} ${skills.length === 1 ? "skill" : "skills"} ready` : "Locked · preview skills"}</small></span>`;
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
