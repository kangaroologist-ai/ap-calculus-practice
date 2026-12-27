// The check-in on the practice card: the five segments, the button "Day 12", and the screen with the curve.
// The rules are F49 of docs/spec.md.
import { convertLatexToMarkup } from "mathlive";
import { pointsOf, smoothPath, type CurveDay } from "./curve";
import { checkInsOf, localPracticeDay, todayCount, type Progress } from "./progress";
import { currentRun, dayNumber, dayOf, GOAL, runDays } from "./streak";

/** So many days are on the curve. */
const DAYS = 14;

/** The last days up to today; it starts with the first one that has practice. */
export function curveDays(p: Progress, now = Date.now()): CurveDay[] {
  const today = dayNumber(localPracticeDay(now)),
    counts = p.practiceDays ?? {},
    all = Array.from({ length: DAYS }, (_, i): CurveDay => {
      const day = dayOf(today - DAYS + 1 + i);
      return { day, solved: counts[day] ?? 0 };
    });
  if (Object.keys(counts).some((day) => counts[day] > 0 && day < all[0].day)) return all;
  const first = all.findIndex(({ solved }) => solved > 0);
  return all.slice(first < 0 ? -1 : first);
}
export const daysInRow = (p: Progress, now = Date.now()) =>
  currentRun(checkInsOf(p), localPracticeDay(now));

const long = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const questions = (n: number) => `${n} question${n === 1 ? "" : "s"}`;
/** The lines under the big number. */
export function checkInLines(p: Progress, now = Date.now()): string[] {
  const days = curveDays(p, now),
    left = GOAL - todayCount(p, now),
    c = checkInsOf(p),
    solved = questions(days.reduce((sum, day) => sum + day.solved, 0));
  return [
    left > 0 ? `${left} more today` : days.length === 1 ? `${solved} today` : `${solved} since ${long(days[0].day)}`,
    ...(c.longest > daysInRow(p, now) ? [`Longest ${c.longest} · ${c.total} days in all`] : []),
  ];
}

// ---- the card of a question ----
export const segmentsHtml = `<div class="segments" id="segments" role="img">${"<i><b></b></i>".repeat(GOAL)}</div>`;
/** `fresh`: the last of them has just come. */
export function showSegments(p: Progress, fresh = false) {
  const el = document.getElementById("segments");
  if (!el) return;
  const count = todayCount(p),
    done = count >= GOAL;
  // After the check-in it is only the line under the row.
  el.classList.toggle("plain", done);
  el.setAttribute("aria-hidden", String(done));
  el.setAttribute("aria-label", `${Math.min(count, GOAL)} of ${GOAL} questions today`);
  [...el.children].forEach((segment, i) => {
    segment.classList.toggle("full", i < count);
    segment.classList.toggle("fresh", fresh && i === count - 1);
  });
}
/** What stands in the button of the days in a row; nothing at 0. */
export function daysButtonHtml(p: Progress): string {
  const run = daysInRow(p);
  if (!run) return "";
  const { start, days } = pointsOf(curveDays(p), { width: 44, height: 17, left: 4, right: 2, top: 2 }, GOAL),
    [x, y] = days[days.length - 1];
  return `<svg width="44" height="18" viewBox="0 0 44 18" aria-hidden="true"><path d="${smoothPath([start, ...days])}"/><circle cx="${x}" cy="${y}" r="2.75"${todayCount(p) >= GOAL ? ' class="full"' : ""}/></svg><span>Day ${run}</span>`;
}

// ---- the screen ----
/** Only the digits that change roll: 11 to 12 keeps the first 1. */
export function rolling(run: number): string {
  const now = `${run}`,
    was = `${run - 1}`;
  let same = 0;
  while (now.length === was.length && now[same] === was[same]) same++;
  return `${now.slice(0, same)}<span class="roll"><span class="new">${now.slice(same)}</span><span class="old" aria-hidden="true">${was.slice(same)}</span></span>`;
}
/** `party`: the check-in has just been made. `reminder`: the row of the daily reminder, for a student who is signed in. */
export function checkInHtml(p: Progress, party: boolean, reminder: string): string {
  const run = daysInRow(p),
    days = curveDays(p),
    sparks = Array.from({ length: 8 }, (_, i) => `<i style="--angle:${i * 45}deg"></i>`).join("");
  return `<section id="check-in" class="cover check-in${party ? " party" : ""}" aria-label="Days in a row"><div class="graph"><div class="wipe"><div class="wipe-in"><svg class="plot" aria-hidden="true"></svg></div></div><p class="rest" aria-hidden="true" hidden><span>rest day</span><span>${convertLatexToMarkup("f'=0")}</span></p><span class="today-dot${todayCount(p) >= GOAL ? "" : " hollow"}"></span>${party ? `<span class="sparks" aria-hidden="true">${sparks}</span>` : ""}<div class="tally" id="tally"><p class="count"><strong>${party && run > 1 ? rolling(run) : run}</strong><span>day<br>streak</span></p>${checkInLines(p).map((line) => `<p class="since">${line}</p>`).join("")}</div></div><div class="dates" aria-hidden="true"><span>${days.length > 1 ? long(days[0].day) : ""}</span><span>Today</span></div>${reminder}<p class="notice" id="reminder-error" role="status" hidden></p><div class="actions">${`<button type="button" id="keep-going" class="button primary large" aria-describedby="tally">Keep going</button>`}</div></section>`;
}
/** Draws the curve into the space that the screen has; again when the space changes. */
export function drawCheckIn(p: Progress) {
  const graph = document.querySelector<HTMLElement>("#check-in .graph");
  if (!graph) return;
  const { clientWidth: width, clientHeight: height } = graph;
  if (graph.dataset.drawn === `${width}x${height}`) return;
  graph.dataset.drawn = `${width}x${height}`;
  const list = curveDays(p),
    tally = graph.querySelector<HTMLElement>(".tally")!,
    { start, days } = pointsOf(
      list,
      {
        width, height, left: 20, right: 24, top: 40,
        corner: { width: tally.offsetLeft + tally.offsetWidth, height: tally.offsetTop + tally.offsetHeight + 18 },
      },
      GOAL,
    ),
    [tx, ty] = days[days.length - 1],
    path = smoothPath([start, ...days]),
    run = daysInRow(p) ? runDays(checkInsOf(p), p.practiceDays) : [],
    // The latest day without practice since the run began.
    free = list.reduce((last, { day, solved }, i) => (i > 0 && i < list.length - 1 && !solved && day > (run[0] ?? "~") ? i : last), -1),
    rest = graph.querySelector<HTMLElement>(".rest")!;
  let tangent = "";
  rest.hidden = free < 0;
  if (free > 0) {
    const [x, y] = days[free],
      step = x - days[free - 1][0],
      from = x - step / 2 - 2;
    rest.style.left = `${from}px`;
    rest.style.top = `${y + 12}px`;
    rest.style.setProperty("--delay", `${Math.round((from / width) * 660)}ms`);
    // Where the words do not fit, the flat part says it alone.
    if (y + 12 + rest.offsetHeight > height || from + rest.offsetWidth > width) rest.hidden = true;
    else
      tangent = `<line class="tangent" x1="${days[free - 1][0] - step * 0.9}" x2="${x + step * 0.9}" y1="${y}" y2="${y}"/>`;
  }
  const plot = graph.querySelector<SVGElement>(".plot")!;
  plot.setAttribute("width", String(width));
  plot.setAttribute("height", String(height));
  plot.innerHTML = `<path class="area" d="${path}L${width} ${ty}V${height}H0Z"/>${tangent}<path class="curve" d="${path}"/>${days
    .slice(0, -1)
    .map(([x, y], i) => (list[i].solved >= GOAL ? `<circle class="dot" cx="${x}" cy="${y}" r="4.5"/>` : ""))
    .join("")}`;
  for (const el of graph.querySelectorAll<HTMLElement>(".today-dot, .sparks")) {
    el.style.left = `${tx}px`;
    el.style.top = `${ty}px`;
  }
}
