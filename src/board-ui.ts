// The leaderboard on the practice card, and the switch "Show my name on the leaderboard" in the account window.
// The rules are F51 of docs/spec.md.
import { AccountError, putBoard, type Board, type Boards } from "./account-api";
import { esc } from "./formula";
import { daysLeft } from "./streak";

export const TROPHY = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4.5v1A3 3 0 0 0 7.4 10M17 6h2.5v1a3 3 0 0 1-2.9 3M12 14v3.5M8 20h8M10 17.5h4"/></svg>`;
export const ordinal = (place: number) => ["", "1st", "2nd", "3rd"][place] ?? `${place}th`;

/** The line of the student's own count, for one who is not among the places. */
export interface OwnLine {
  solved: number;
  note: string;
}
export function ownLine(board: Board, own: Pick<Boards, "hidden" | "solved">): OwnLine | undefined {
  const { places, size } = board,
    solved = own.solved ?? 0;
  if (own.hidden) return { solved, note: "Your name is hidden" };
  if (!board.counted || !size || places.some((place) => place.own)) return undefined;
  if (places.length < size) return { solved, note: "1 question puts you on the board" };
  const last = places[places.length - 1],
    need = last.solved + 1 - solved;
  return { solved, note: need > 0 ? `${need} more to pass ${last.name}` : "" };
}

/** The boards in the order of the choice above them, with their names there. */
export function boardList({ classes, all, hidden }: Boards): { name: string; board: Board }[] {
  const one = classes.length === 1 && hidden !== null;
  return [
    ...classes.map((board) => ({ name: one ? "My class" : board.name, board })),
    ...(all ? [{ name: "All classes", board: all }] : []),
  ];
}
const WIDEST = 3;
function choiceHtml(names: string[], chosen: number): string {
  if (names.length < 2) return names[0] === "My class" ? "" : `<p class="board-name">${esc(names[0] ?? "")}</p>`;
  if (names.length > WIDEST)
    return `<select id="board-choice" class="board-select" aria-label="Class">${names.map((name, i) => `<option value="${i}"${i === chosen ? " selected" : ""}>${esc(name)}</option>`).join("")}</select>`;
  return `<div class="seg" role="radiogroup" aria-label="Class">${names.map((name, i) => `<label><input type="radio" name="board" value="${i}" autocomplete="off"${i === chosen ? " checked" : ""}><span>${esc(name)}</span></label>`).join("")}</div>`;
}
function chartHtml(board: Board, own: Pick<Boards, "hidden" | "solved">): string {
  const { places, size } = board,
    line = ownLine(board, own);
  if (!size) return `<p class="board-empty">This board starts with 2 students.</p>`;
  if (!places.length) return `<p class="board-empty">${line?.note || "No questions solved yet this week."}</p>`;
  // A student with a hidden name can have more than the first one.
  const top = Math.max(places[0].solved, line?.solved ?? 0),
    height = (solved: number) => `${Math.min(100, (solved / top) * 100)}%`,
    name = (place: Board["places"][number]) => (place.own ? "You" : place.name),
    spoken = places.map((place, i) => `${i + 1}. ${name(place)} ${place.solved}`).join(", ");
  return `<div class="chart${line ? " behind" : ""}" style="--size:${size}"><p class="togo">${esc(line?.note ?? "")}</p><div class="podium" role="img" aria-label="${esc(spoken)}${line ? `. You ${line.solved}` : ""}"><div class="bars">${places
    .map((place, i) => `<div class="col${place.own ? " own" : ""}" style="--h:${height(place.solved)};--i:${i}"><div class="bar"></div><div class="tip"><span>${place.solved}</span></div><b class="pos">${i + 1}</b></div>`)
    .join("")}</div>${line ? `<div style="--h:${height(line.solved)};--after:${(places.length - 1) * 60 + 420}ms"><div class="you-line"><i></i></div><span class="you-label">You ${line.solved}</span></div>` : ""}</div><div class="names" aria-hidden="true">${places.map((place) => `<span${place.own ? ' class="own"' : ""}>${esc(name(place))}</span>`).join("")}</div></div>`;
}

export const boardHtml = (now: number) =>
  `<section id="board" class="cover board" aria-labelledby="board-title"><div class="board-head"><h2 id="board-title">Solved this week</h2><p>${daysLeft(now) === 1 ? "Ends today" : "Ends Sunday"}</p></div><div id="board-body" class="board-body"></div><div class="actions"><button type="button" id="keep-going" class="button primary large">Keep going</button></div></section>`;

/** Shows the boards; `chosen` is kept while the page is open. */
let chosen = 0;
export function showBoards(boards: Boards) {
  const body = document.getElementById("board-body");
  if (!body) return;
  const list = boardList(boards);
  if (!list.length) {
    body.innerHTML = `<p class="board-empty">No class yet.</p>`;
    return;
  }
  chosen = Math.min(chosen, list.length - 1);
  body.innerHTML = `${choiceHtml(list.map(({ name }) => name), chosen)}<div id="board-chart" class="board-chart"></div>`;
  const draw = () => {
    document.getElementById("board-chart")!.innerHTML = chartHtml(list[chosen].board, boards);
  };
  for (const input of body.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select"))
    input.addEventListener("change", () => {
      chosen = Number(input.value);
      draw();
    });
  draw();
}
/** Another student is signed in. */
export const forgetChoice = () => {
  chosen = 0;
};
export function showBoardMessage(text: string, retry?: () => void) {
  const body = document.getElementById("board-body");
  if (!body) return;
  body.innerHTML = `<div class="board-empty" role="status"><p>${esc(text)}</p>${retry ? `<button type="button" id="board-again" class="button subtle">Try again</button>` : ""}</div>`;
  if (retry) document.getElementById("board-again")!.addEventListener("click", retry);
}

// ---- the switch in the account window ----
export const nameSwitchHtml = (hidden: boolean) =>
  `<div id="show-name" class="show-name"><dt id="show-name-label">Show my name on the leaderboard</dt><dd><button type="button" id="show-name-switch" class="switch" role="switch" aria-checked="${!hidden}" aria-labelledby="show-name-label"><span><i></i></span></button></dd></div>`;
export const nameErrorHtml = `<p id="show-name-error" class="notice" role="status" hidden></p>`;

export function startNameSwitch(page: {
  account: number;
  messageOf(error: unknown): string;
  signedOut(): void;
  changed(hidden: boolean): void;
}) {
  const row = document.getElementById("show-name"),
    toggle = document.getElementById("show-name-switch"),
    failed = document.getElementById("show-name-error");
  if (!row || !toggle || !failed) return;
  let busy = false;
  toggle.addEventListener("click", async () => {
    if (busy) return;
    const hidden = toggle.getAttribute("aria-checked") === "true";
    busy = true;
    row.dataset.touched = "";
    failed.hidden = true;
    toggle.setAttribute("aria-busy", "true");
    toggle.setAttribute("aria-checked", String(!hidden));
    try {
      await putBoard({ account: page.account, hidden });
      page.changed(hidden);
    } catch (error) {
      // What the student sees is what the service has, as far as the page knows.
      toggle.setAttribute("aria-checked", String(hidden));
      if (error instanceof AccountError && (error.kind === "signed-out" || error.kind === "other-account")) return page.signedOut();
      const known = error instanceof AccountError && (error.kind === "offline" || error.kind === "too-many-attempts");
      failed.textContent = known ? page.messageOf(error) : "This could not be changed right now. Try again.";
      failed.hidden = false;
    } finally {
      busy = false;
      toggle.setAttribute("aria-busy", "false");
    }
  });
}
