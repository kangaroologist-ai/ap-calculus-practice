import { disabledSkills, skillsOf } from "./catalog";
import { PASS_THRESHOLD, READY_THRESHOLD, WEAK_THRESHOLD } from "./mastery";
import { NewerProgressError } from "./migrate";
import { masteryOf } from "./progress";
import { decodeProgress } from "./transfer";
import type { Config, Strand } from "./types";

export interface TeacherClass {
  prefix: string;
  name: string;
}
export interface TeacherStudent {
  // The service sends a number; tests use readable strings.
  id: number | string;
  // The prefixes of the classes this student is in, of those that the teacher sees.
  classes: string[];
  // The teacher may print a new slip for this student.
  reissue?: boolean;
  name: string;
  revision: number;
  progress: string | null;
  updatedAt: number | null;
  savedAt: number | null;
  // Of this week: solved questions, and days with a check-in.
  solved?: number;
  days?: number;
}
export interface TeacherAnswer {
  classes: TeacherClass[];
  students: TeacherStudent[];
  // The address of the accounts service, for the pages of a new slip.
  home?: string;
}
export type TeacherRowState = "ok" | "empty" | "newer" | "damaged";
export type MasteryBand = "weak" | "learning" | "passed" | "ready";
export interface TeacherGridColumn {
  id: string;
  label: string;
  level: number;
}
export interface TeacherGridCell {
  skillId: string;
  mastery: number | null;
  percent: number | null;
  band: MasteryBand | null;
}
export interface TeacherGridRow {
  studentId: string;
  name: string;
  classPrefixes: string[];
  // Where a new slip for this student is made.
  slipUrl?: string;
  revision: number;
  updatedAt: number | null;
  savedAt: number | null;
  solved: number;
  days: number;
  unlockedLevel: number | null;
  /** Counts the skills that the configuration turns off, too. */
  hasStrandProgress: boolean;
  state: TeacherRowState;
  cells: TeacherGridCell[];
}
export interface TeacherGridModel {
  strand: Strand;
  classes: TeacherClass[];
  columns: TeacherGridColumn[];
  rows: TeacherGridRow[];
}
export const ALL_CLASSES = "all";
export type TeacherSort = "name" | "last-practice";
export interface TeacherGridOptions {
  classFilter?: string | null;
  sort?: TeacherSort;
  now?: number;
}

const FIXED_WIDTH = 480;
const SKILL_WIDTH = 96;
const nameCollator = new Intl.Collator("en", { sensitivity: "base" });

const bandOf = (mastery: number): MasteryBand => {
  if (mastery < WEAK_THRESHOLD) return "weak";
  if (mastery < PASS_THRESHOLD) return "learning";
  if (mastery < READY_THRESHOLD) return "passed";
  return "ready";
};

const emptyCell = (skillId: string): TeacherGridCell => ({
  skillId,
  mastery: null,
  percent: null,
  band: null,
});

const isTime = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

export function buildTeacherGridModel(
  answer: TeacherAnswer,
  config: Config,
  strand: Strand = "derivatives",
): TeacherGridModel {
  const disabled = disabledSkills(config);
  const strandSkills = skillsOf(strand);
  const columns: TeacherGridColumn[] = strandSkills
    .filter((skill) => !disabled.includes(skill.id))
    .map(({ id, label, level }) => ({ id, label, level }));
  const classNames = new Map<string, string>(
    answer.classes.map((entry) => [entry.prefix, entry.name] as const),
  );
  // Only an address on the web becomes a link.
  const home = /^https?:\/\/[^/]+$/.test(answer.home ?? "") ? answer.home : "";
  const rows: TeacherGridRow[] = answer.students.map((student) => {
    const base = {
      studentId: String(student.id),
      name: student.name,
      classPrefixes: [...new Set(student.classes)],
      ...(student.reissue && home
        ? { slipUrl: `${home}/code/${encodeURIComponent(student.id)}` }
        : {}),
      revision: student.revision,
      updatedAt: isTime(student.updatedAt) ? student.updatedAt : null,
      savedAt: isTime(student.savedAt) ? student.savedAt : null,
      solved: student.solved ?? 0,
      days: student.days ?? 0,
      hasStrandProgress: false,
    };
    if (student.progress == null)
      return {
        ...base,
        unlockedLevel: null,
        state: "empty" as const,
        cells: columns.map((column) => emptyCell(column.id)),
      };
    try {
      const progress = decodeProgress(student.progress);
      // chooseNext creates a skill record before the first answer.
      const hasStarted = (id: string): boolean => {
        const skill = progress.skills[id];
        return !!skill && (skill.lastSeen > 0 || !!skill.basic.passed);
      };
      const cells = columns.map((column) => {
        if (!hasStarted(column.id)) return emptyCell(column.id);
        const mastery = masteryOf(progress, column.id);
        return {
          skillId: column.id,
          mastery,
          percent: Math.round(mastery * 100),
          band: bandOf(mastery),
        };
      });
      return {
        ...base,
        updatedAt: base.updatedAt ?? progress.updatedAt,
        unlockedLevel: progress.unlocked[strand],
        hasStrandProgress: strandSkills.some(({ id }) => hasStarted(id)),
        state: "ok" as const,
        cells,
      };
    } catch (error) {
      return {
        ...base,
        unlockedLevel: null,
        state:
          error instanceof NewerProgressError
            ? ("newer" as const)
            : ("damaged" as const),
        cells: [],
      };
    }
  });
  // A class that only a student names is listed by its prefix.
  for (const row of rows)
    for (const prefix of row.classPrefixes)
      if (!classNames.has(prefix)) classNames.set(prefix, prefix);
  return {
    strand,
    classes: [...classNames].map(([prefix, name]) => ({ prefix, name })),
    columns,
    rows,
  };
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);

const formatTime = (value: number | null, now: number): string => {
  if (value === null) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  if (date.getFullYear() !== new Date(now).getFullYear())
    options.year = "numeric";
  return date.toLocaleString("en-US", options);
};

const compareNames = (a: TeacherGridRow, b: TeacherGridRow): number =>
  nameCollator.compare(a.name, b.name) ||
  a.studentId.localeCompare(b.studentId);

const sortRows = (
  rows: TeacherGridRow[],
  sort: TeacherSort,
): TeacherGridRow[] =>
  [...rows].sort((a, b) => {
    if (sort === "name") return compareNames(a, b);
    if (a.updatedAt === null && b.updatedAt === null)
      return compareNames(a, b);
    if (a.updatedAt === null) return 1;
    if (b.updatedAt === null) return -1;
    return b.updatedAt - a.updatedAt || compareNames(a, b);
  });

const normalizeClassFilter = (value: string | null | undefined): string => {
  if (!value || value === ALL_CLASSES || value === "All classes")
    return ALL_CLASSES;
  return value;
};

interface RowGroup {
  prefix: string;
  name: string;
  rows: TeacherGridRow[];
}

const visibleGroups = (
  model: TeacherGridModel,
  classFilter: string,
  sort: TeacherSort,
): RowGroup[] => {
  const matching = model.rows.filter(
    (row) =>
      classFilter === ALL_CLASSES || row.classPrefixes.includes(classFilter),
  );
  if (!matching.length) return [];
  if (classFilter !== ALL_CLASSES)
    return [{ prefix: "", name: "", rows: sortRows(matching, sort) }];
  const groups = model.classes.map((entry) => ({
    prefix: entry.prefix,
    name: entry.name || entry.prefix,
    // A student in two classes is in both.
    rows: matching.filter((row) => row.classPrefixes.includes(entry.prefix)),
  }));
  groups.push({
    prefix: "",
    name: "No class",
    rows: matching.filter((row) => !row.classPrefixes.length),
  });
  return groups
    .filter((group) => group.rows.length > 0)
    .map((group) => ({ ...group, rows: sortRows(group.rows, sort) }));
};

const levelGroups = (
  columns: TeacherGridColumn[],
): { level: number; span: number }[] => {
  const groups: { level: number; span: number }[] = [];
  for (const column of columns) {
    const last = groups.at(-1);
    if (last && last.level === column.level) last.span++;
    else groups.push({ level: column.level, span: 1 });
  }
  return groups;
};

const renderCell = (cell: TeacherGridCell): string =>
  cell.percent === null
    ? '<td class="teacher-cell teacher-cell-blank"></td>'
    : `<td class="teacher-cell" data-band="${cell.band}">${cell.percent}%</td>`;

const many = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

const renderWeek = ({ solved, days }: TeacherGridRow): string =>
  solved || days ? `${solved} solved<span>${many(days, "check-in")}</span>` : "—";

const renderStudent = (
  row: TeacherGridRow,
  skillSpan: number,
  now: number,
): string => {
  const lastPractice = escapeHtml(formatTime(row.updatedAt, now));
  const level =
    row.unlockedLevel === null ? "—" : `Level ${row.unlockedLevel}`;
  const skills =
    row.state === "ok" || row.state === "empty"
      ? row.cells.map(renderCell).join("")
      : row.state === "newer"
        ? `<td class="teacher-row-message" colspan="${skillSpan}"><span class="visually-hidden">Status: </span>Reload the page to update</td>`
        : `<td class="teacher-row-message" colspan="${skillSpan}"><span class="visually-hidden">Status: </span>Can't read</td>`;
  return `<tr class="teacher-student-row" data-student-id="${escapeHtml(row.studentId)}" data-state="${row.state}"><th class="teacher-name-cell" scope="row">${escapeHtml(row.name)}${row.slipUrl ? `<a class="teacher-slip" href="${escapeHtml(row.slipUrl)}" aria-label="New code for ${escapeHtml(row.name)}">New code</a>` : ""}</th><td class="teacher-last-practice">${lastPractice}</td><td class="teacher-week">${renderWeek(row)}</td><td class="teacher-level-cell">${level}</td>${skills}</tr>`;
};

export function renderTeacherGrid(
  model: TeacherGridModel,
  options: TeacherGridOptions = {},
): string {
  const classFilter = normalizeClassFilter(options.classFilter);
  const sort: TeacherSort =
    options.sort === "last-practice" ? "last-practice" : "name";
  const now =
    typeof options.now === "number" && Number.isFinite(options.now)
      ? options.now
      : Date.now();
  const skillSpan = Math.max(1, model.columns.length);
  const totalSpan = 4 + model.columns.length;
  const groups = levelGroups(model.columns);
  const tableWidth = FIXED_WIDTH + skillSpan * SKILL_WIDTH;
  const head = `<thead><tr><th class="teacher-name-heading" scope="col" rowspan="2">Name</th><th class="teacher-last-heading" scope="col" rowspan="2">Last practice</th><th class="teacher-week-heading" scope="col" rowspan="2">This week</th><th class="teacher-level-heading" scope="col" rowspan="2">Level</th>${groups.map((group) => `<th class="teacher-level-group" scope="col" colspan="${group.span}">Level ${group.level}</th>`).join("")}</tr><tr>${model.columns.map((column) => `<th class="teacher-skill-heading" scope="col">${escapeHtml(column.label)}</th>`).join("")}</tr></thead>`;
  const rowGroups = visibleGroups(model, classFilter, sort);
  const body = rowGroups.length
    ? rowGroups
        .map((group) => {
          const heading =
            classFilter === ALL_CLASSES
              ? `<tr class="teacher-class-row"><th class="teacher-class-heading" scope="rowgroup" colspan="${totalSpan}"><span class="teacher-class-label">${escapeHtml(group.name)}</span></th></tr>`
              : "";
          const students = group.rows
            .map((row) => renderStudent(row, skillSpan, now))
            .join("");
          return `<tbody>${heading}${students}</tbody>`;
        })
        .join("")
    : `<tbody><tr class="teacher-empty-row"><td colspan="${totalSpan}"><span class="teacher-class-label">No students.</span></td></tr></tbody>`;
  const columns = `<colgroup><col class="teacher-col-name"><col class="teacher-col-last"><col class="teacher-col-week"><col class="teacher-col-level">${model.columns.map(() => '<col class="teacher-col-skill">').join("")}</colgroup>`;
  return `<table class="teacher-table" style="width:${tableWidth}px"><caption class="visually-hidden">Student mastery by skill</caption>${columns}${head}${body}</table>`;
}
