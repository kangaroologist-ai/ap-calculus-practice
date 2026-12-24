import { SKILLS, STRAND_NAMES, disabledSkills, skillsOf } from "./catalog";
import { esc, math } from "./formula";
import { ddx } from "./notation";
import {
  baseOpen,
  isReady,
  lastStrand,
  mixOpen,
  openSession,
  type AppState,
} from "./progress";
import type { Config, Strand } from "./types";

/** The id of each strand's start button. */
export const START_IDS: Readonly<Record<Strand, string>> = {
  limits: "start-limits",
  derivatives: "start",
  integrals: "start-integrals",
};
/** The start button of a strand and the line with its next skill (S14). */
function startControl(state: AppState, config: Config, strand: Strand) {
  const hasProgress = skillsOf(strand).some((s) => !!state.progress.skills[s.id]);
  const disabled = disabledSkills(config);
  const available = skillsOf(strand).filter(
    (skill) =>
      skill.level <= state.progress.unlocked[strand] &&
      !disabled.includes(skill.id),
  );
  // Derivatives has its own line of text for a new student; Integrals shows the first skill (S14).
  const nextSkill = hasProgress || strand !== "derivatives"
    ? available.find((skill) => {
        const t = state.progress.skills[skill.id];
        return baseOpen(state.progress, config, skill) && !t?.basic.passed;
      }) ??
      available.find((skill) => {
        const t = state.progress.skills[skill.id];
        return (
          !!t?.basic.passed &&
          !isReady(t) &&
          !t.basic.repair &&
          mixOpen(state.progress, config, skill)
        );
      })
    : undefined;
  const open = openSession(state, strand)?.current;
  // The teacher turned every skill of the strand off.
  if (!open && skillsOf(strand).every((skill) => disabled.includes(skill.id)))
    return '<p class="strand-line">Not included</p>';
  const openSkill = open ? SKILLS.find((skill) => skill.id === open.question.primarySkill) : undefined;
  const lineSkill = openSkill ?? nextSkill;
  const nextSkillLine = lineSkill
    ? `<p class="fine">Level ${lineSkill.level} · ${esc(lineSkill.label)}</p>`
    : "";
  const verb = hasProgress || open ? "Continue" : "Start";
  // Two buttons show the same words, so the spoken name of the second one also has its topic.
  const name =
    strand === "derivatives"
      ? ""
      : ` aria-label="${STRAND_NAMES[strand]}: ${verb.toLowerCase()} practicing"`;
  const kind = lastStrand(state) === strand ? "primary" : "subtle";
  return `<button id="${START_IDS[strand]}" class="button ${kind} large"${name}>${verb} practicing <span aria-hidden="true">→</span></button>${nextSkillLine}`;
}
export function welcome(state: AppState, config: Config, signedIn: boolean) {
  const rows = [
    strandRow("limits", "Limits", ""),
    strandRow("derivatives", STRAND_NAMES.derivatives, `<p class="strand-line">Practice the rules. Review what needs work.</p>${startControl(state, config, "derivatives")}`),
    strandRow("integrals", STRAND_NAMES.integrals, startControl(state, config, "integrals")),
    strandRow("graphs", "Graphs and tables", '<p class="strand-line">The table and graph questions from all three roadmaps</p>'),
  ].join("");
  return `<div class="card-top"><span class="tag">ADAPTIVE PRACTICE</span><span class="muted">At your own pace</span></div><div class="welcome"><div class="welcome-equation">${math(`${ddx()}\\left[\\sin(x^2)\\right]`)}</div><h2 tabindex="-1">Choose a topic</h2><ul class="strands" role="list">${rows}</ul><p class="fine">${signedIn ? "Your work is saved on this device and online." : "Your work is saved automatically in this browser."}</p></div>`;
}
// A route through three stops: the roadmap mark on the strand rows and the practice card.
export const ROADMAP_ICON =
  '<svg class="roadmap-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.5 5H15a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h6.5"/></svg>';
// An hourglass: a strand whose practice is not built yet. The words are its tooltip and spoken name.
const SOON_ICON =
  '<span class="strand-soon" role="img" aria-label="Coming soon" title="Coming soon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 3h10M7 21h10M8 3v3.5a4 4 0 0 0 1.6 3.2L12 12l2.4-2.3A4 4 0 0 0 16 6.5V3M8 21v-3.5a4 4 0 0 1 1.6-3.2L12 12l2.4 2.3a4 4 0 0 1 1.6 3.2V21"/></svg></span>';
/**
 * One strand on the welcome card (S1). Limits, Derivatives and Integrals link to their roadmap.
 * The repeated labels are icons with a tooltip and a spoken name (the owner's interface rule).
 */
function strandRow(id: "limits" | "derivatives" | "integrals" | "graphs", name: string, body: string) {
  const open = id === "derivatives" || id === "integrals";
  const roadmap =
    id === "graphs"
      ? ""
      : `<a class="strand-roadmap" href="/roadmap.html#${id}" aria-label="${name} roadmap" title="${name} roadmap">${ROADMAP_ICON}</a>`;
  return `<li class="strand${open ? " is-open" : ""}" data-strand="${id}"><div class="strand-head"><h3>${name}</h3><span class="strand-marks">${open ? "" : SOON_ICON}${roadmap}</span></div>${body}</li>`;
}
