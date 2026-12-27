// The check-in and the count of the week, without the DOM. The rules are F49 to F51 of docs/spec.md. A day
// is "YYYY-MM-DD": of the device for the check-in, of Singapore for the week.

/** So many solved questions are a check-in. */
export const GOAL = 5;
/** So many days of a week, Monday to Sunday, can go without one. */
const REST_DAYS = 2;
/** A skill that is not learned yet counts so often on one day for the leaderboard. */
const UNLEARNED_LIMIT = 10;

export interface CheckIns {
  // Days in a row, up to `last`. Whether they still count today is currentRun().
  run: number;
  last?: string;
  // Days without a check-in in the week of `last`, before it and since the run began.
  missed: number;
  longest: number;
  // All of them, ever.
  total: number;
}
export interface Week {
  // The last day of Singapore with a solved question; it says which week this is.
  day: string;
  solved: number;
  // When the count got this high.
  at: number;
  // What counted on `day` in the skills that were not learned yet.
  unlearned: Record<string, number>;
}
export type Days = Record<string, number> | undefined;

const DAY_MS = 86_400_000;
export const dayNumber = (day: string) => Date.parse(day) / DAY_MS;
export const dayOf = (number: number) =>
  new Date(number * DAY_MS).toISOString().slice(0, 10);
/** Monday is 0; 1 January 1970 was a Thursday. */
export const weekday = (number: number) => (number + 3) % 7;
const mondayOf = (number: number) => number - weekday(number);

/** Whether a check-in on `day` goes on with the run: no week, and no part of one, has more than two days without. */
function holds({ last, missed }: CheckIns, day: number): boolean {
  if (last === undefined) return false;
  const from = dayNumber(last),
    monday = mondayOf(from),
    today = mondayOf(day);
  if (day <= from) return true;
  if (monday === today) return missed + day - from - 1 <= REST_DAYS;
  const rest = 6 - weekday(from);
  return (
    missed + rest <= REST_DAYS &&
    today - monday === 7 &&
    weekday(day) <= REST_DAYS
  );
}
/** The days in a row as they stand on `day`: 0 after the third missed day of a week. */
export const currentRun = (c: CheckIns, day: string) =>
  holds(c, dayNumber(day)) ? c.run : 0;
/** The last day on which a check-in still goes on with the run. */
export function runUntil(c: CheckIns): string | undefined {
  if (c.last === undefined) return undefined;
  let day = dayNumber(c.last);
  while (holds(c, day + 1)) day++;
  return dayOf(day);
}
export const noCheckIns = (): CheckIns => ({
  run: 0,
  missed: 0,
  longest: 0,
  total: 0,
});
/** A second one on a day, or one of an earlier day, changes nothing. */
export function checkIn(c: CheckIns, day: string): CheckIns {
  if (c.last !== undefined && day <= c.last) return c;
  const now = dayNumber(day),
    goesOn = holds(c, now),
    from = goesOn ? dayNumber(c.last!) : now,
    run = goesOn ? c.run + 1 : 1;
  return {
    run,
    last: day,
    missed: !goesOn
      ? 0
      : mondayOf(from) === mondayOf(now)
        ? c.missed + now - from - 1
        : weekday(now),
    longest: Math.max(c.longest, run),
    total: c.total + 1,
  };
}
const isCheckIn = (count: number) => count >= GOAL;
/** From the days that a copy has kept, for one from before the check-ins. */
export const checkInsFrom = (days: Days): CheckIns =>
  Object.entries(days ?? {})
    .filter(([, count]) => isCheckIn(count))
    .map(([day]) => day)
    .sort()
    .reduce(checkIn, noCheckIns());

/** The days of the run that `c` holds, from the counts that are kept; the first ones can be older than those. */
export function runDays(c: CheckIns, days: Days): string[] {
  return Object.entries(days ?? {})
    .filter(([day, count]) => isCheckIn(count) && day <= (c.last ?? ""))
    .map(([day]) => day)
    .sort()
    .slice(-c.run || Infinity);
}

// ---- the week ----
const SINGAPORE_MS = 8 * 3_600_000;
const singaporeDay = (now: number) => Math.floor((now + SINGAPORE_MS) / DAY_MS);
export const weekOf = (now: number) => dayOf(mondayOf(singaporeDay(now)));
/** The days until the count starts again: 1 on Sunday. */
export const daysLeft = (now: number) => 7 - weekday(singaporeDay(now));

/** One solved question more. `learned` is what the skill was before this answer. */
export function countSolved(
  week: Week | undefined,
  skill: string,
  learned: boolean,
  now: number,
): Week {
  const today = singaporeDay(now),
    day = dayOf(today),
    same = week && mondayOf(dayNumber(week.day)) === mondayOf(today),
    unlearned = same && week.day === day ? { ...week.unlearned } : {},
    solved = same ? week.solved : 0;
  if (!learned) {
    if ((unlearned[skill] ?? 0) >= UNLEARNED_LIMIT) return week!;
    unlearned[skill] = (unlearned[skill] ?? 0) + 1;
  }
  return { day, solved: Math.min(solved + 1, 1e9), at: now, unlearned };
}

/** What goes online beside the progress: the server does not read the code. */
export interface Totals {
  day: string;
  today: number;
  run: number;
  until: string | null;
  week: string;
  solved: number;
  days: number;
  at: number;
}
export function totals(
  checkIns: CheckIns,
  days: Days,
  week: Week | undefined,
  day: string,
  now: number,
): Totals {
  const run = currentRun(checkIns, day),
    monday = week ? mondayOf(dayNumber(week.day)) : mondayOf(singaporeDay(now));
  return {
    day,
    today: days?.[day] ?? 0,
    run,
    until: run ? (runUntil(checkIns) ?? null) : null,
    week: dayOf(monday),
    solved: week?.solved ?? 0,
    days: Array.from({ length: 7 }, (_, i) => days?.[dayOf(monday + i)] ?? 0).filter(isCheckIn).length,
    at: week?.at ?? now,
  };
}
