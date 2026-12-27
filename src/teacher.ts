import "./style.css";
import "./teacher.css";
import { AccountError, getTeacher, isClassList } from "./account-api";
import { COURSE_ORDER, STRAND_NAMES, validateConfig } from "./catalog";
import {
  ALL_CLASSES,
  buildTeacherGridModel,
  renderTeacherGrid,
  type TeacherAnswer,
  type TeacherGridModel,
  type TeacherSort,
} from "./teacher-grid";
import type { Config, Strand } from "./types";

const TOPIC_KEY = "teacher-topic";
const UNAVAILABLE = "Class progress is unavailable. Try again later.";
const NO_CONNECTION = "No connection. Try again.";
// Loading that is over sooner than this shows nothing.
const LOADING_DELAY_MS = 300;

const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw Error(`Missing element #${id}`);
  return element as T;
};

const view = byId<HTMLElement>("teacher-view");
const loading = byId<HTMLParagraphElement>("teacher-loading");
const errorBox = byId<HTMLDivElement>("teacher-error");
const errorText = byId<HTMLParagraphElement>("teacher-error-text");
const retryButton = byId<HTMLButtonElement>("teacher-retry");
const forbidden = byId<HTMLElement>("teacher-forbidden");
const grid = byId<HTMLDivElement>("teacher-grid");
const refreshButton = byId<HTMLButtonElement>("teacher-refresh");
const classSelect = byId<HTMLSelectElement>("teacher-class-filter");
const topicSelect = byId<HTMLSelectElement>("teacher-topic");
const sortSelect = byId<HTMLSelectElement>("teacher-sort");
const countText = byId<HTMLSpanElement>("teacher-count");
const loadedText = byId<HTMLSpanElement>("teacher-loaded");

let model: TeacherGridModel | undefined;
let loaded: { answer: TeacherAnswer; config: Config } | undefined;
let busy = false;
// Each load belongs to one visit of the page: after it has been left, its answer shows nothing.
let visit = 0;
let classFilter = classSelect.value || ALL_CLASSES;
let sort: TeacherSort = "name";

const toStrand = (value: string | null): Strand =>
  COURSE_ORDER.find((strand) => strand === value) ?? "derivatives";
const readStoredTopic = (): Strand => {
  try {
    return toStrand(sessionStorage.getItem(TOPIC_KEY));
  } catch {
    return "derivatives";
  }
};
const storeTopic = (strand: Strand) => {
  try {
    sessionStorage.setItem(TOPIC_KEY, strand);
  } catch {
    /* The choice still holds until the page reloads. */
  }
};
const requestTeacher = async (): Promise<TeacherAnswer> => {
  const answer = await getTeacher();
  if (!isClassList(answer.classes) || !Array.isArray(answer.students))
    throw new AccountError("unavailable");
  return answer as unknown as TeacherAnswer;
};

const requestConfig = async () => {
  const response = await fetch("/practice-config.json", { cache: "no-store" });
  if (!response.ok) throw new AccountError("unavailable");
  return validateConfig(await response.json());
};

const showError = (message?: string) => {
  errorText.textContent = message ?? "";
  errorBox.hidden = !message;
};

const fillClassFilter = (
  classes: TeacherGridModel["classes"],
  previous: string,
) => {
  const options = classes.map(
    (entry) => new Option(entry.name || entry.prefix, entry.prefix),
  );
  classSelect.replaceChildren(
    new Option("All classes", ALL_CLASSES),
    ...options,
  );
  const keep =
    previous === ALL_CLASSES ||
    classes.some((entry) => entry.prefix === previous);
  classSelect.value = keep ? previous : ALL_CLASSES;
  classFilter = classSelect.value;
};

const formatLoaded = (time: number) =>
  `Loaded ${new Date(time).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })}`;

const renderGrid = () => {
  if (!model) return;
  grid.innerHTML = renderTeacherGrid(model, {
    classFilter,
    sort,
    now: Date.now(),
  });
  // A student in two classes has a row in each.
  const count = new Set(
    Array.from(
      grid.querySelectorAll<HTMLElement>("tr.teacher-student-row"),
      (row) => row.dataset.studentId,
    ),
  ).size;
  countText.textContent = `${count} ${count === 1 ? "student" : "students"}`;
};

const load = async () => {
  if (busy) return;
  busy = true;
  const asked = visit,
    // A button that rests loses the focus.
    pressed = document.activeElement;
  showError();
  refreshButton.disabled = true;
  if (model) refreshButton.textContent = "Refreshing…";
  grid.setAttribute("aria-busy", "true");
  const slow = model
    ? undefined
    : setTimeout(() => (loading.hidden = false), LOADING_DELAY_MS);
  try {
    // The service first, so that somebody who is not signed in is sent on at once.
    const answer = await requestTeacher();
    const config = await requestConfig();
    if (asked !== visit) return;
    const next = buildTeacherGridModel(
      answer,
      config,
      toStrand(topicSelect.value),
    );
    model = next;
    loaded = { answer, config };
    fillClassFilter(model.classes, classFilter);
    sort = sortSelect.value === "last-practice" ? "last-practice" : "name";
    view.hidden = false;
    loadedText.textContent = formatLoaded(Date.now());
    renderGrid();
  } catch (error) {
    if (asked !== visit) return;
    const kind = error instanceof AccountError ? error.kind : undefined;
    if (kind === "signed-out") {
      location.replace("/api/start?to=teacher");
      return;
    }
    if (kind === "not-allowed") {
      model = loaded = undefined;
      grid.innerHTML = "";
      view.hidden = true;
      forbidden.hidden = false;
      forbidden.querySelector("h2")!.focus();
      return;
    }
    showError(kind === "offline" ? NO_CONNECTION : UNAVAILABLE);
  } finally {
    clearTimeout(slow);
    if (asked === visit) {
      rest();
      // A quick answer can come before the browser takes the focus off the button that is
      // now hidden.
      const focused = document.activeElement;
      if (focused === document.body || focused === pressed)
        if (pressed === refreshButton || pressed === retryButton)
          (retryButton.checkVisibility() ? retryButton : refreshButton).focus();
    }
  }
};

/** No load is under way. */
function rest() {
  loading.hidden = true;
  busy = false;
  refreshButton.disabled = false;
  refreshButton.textContent = "Refresh";
  grid.setAttribute("aria-busy", "false");
}

// The browser can keep a page that was left and show it again, also after a sign-out. So
// nothing of a class stays on a page that is left, and one that comes back asks again.
window.addEventListener("pagehide", () => {
  visit++;
  rest();
  model = loaded = undefined;
  grid.innerHTML = "";
  classSelect.replaceChildren(new Option("All classes", ALL_CLASSES));
  countText.textContent = loadedText.textContent = "";
  view.hidden = forbidden.hidden = true;
  showError();
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) void load();
});

refreshButton.addEventListener("click", () => void load());
retryButton.addEventListener("click", () => void load());
// Sign-out is the practice page's: it saves first what is on this device.
for (const button of document.querySelectorAll("[data-signout]"))
  button.addEventListener("click", () => location.assign("/?signout="));
classSelect.addEventListener("change", () => {
  classFilter = classSelect.value || ALL_CLASSES;
  renderGrid();
});
topicSelect.addEventListener("change", () => {
  const strand = toStrand(topicSelect.value);
  storeTopic(strand);
  if (!loaded) return;
  model = buildTeacherGridModel(loaded.answer, loaded.config, strand);
  renderGrid();
  // The columns are new, so start at the first level again.
  grid.scrollLeft = 0;
});
sortSelect.addEventListener("change", () => {
  sort = sortSelect.value === "last-practice" ? "last-practice" : "name";
  renderGrid();
});

topicSelect.replaceChildren(
  ...COURSE_ORDER.map((strand) => new Option(STRAND_NAMES[strand], strand)),
);
topicSelect.value = readStoredTopic();

void load();
