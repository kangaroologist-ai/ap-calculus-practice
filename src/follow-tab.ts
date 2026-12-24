import { freshProgress, openSession, showSession, type AppState } from "./progress";
import type { News } from "./storage";
import type { Config } from "./types";

/**
 * The state of this tab after another tab has saved (S20). With `keepQuestion` the student works
 * on the question of this tab: it stays when the progress was continued, not replaced. Then the
 * object stays the same too, because a check of the answer can be running and compares it.
 */
export function followNews(
  state: AppState,
  news: News,
  config: Config,
  keepQuestion: boolean,
): AppState {
  if (!news.state) return state;
  const next: AppState =
    news.state === "none"
      ? { version: 1, progress: freshProgress(config) }
      : news.state;
  const session = state.session,
    shown = session?.current;
  if (!keepQuestion || news.replaced || !session || !shown) return next;
  // The same question can have been answered in the other tab: it counts once.
  const there = openSession(next, session.strand)?.current;
  if (there?.question.id === shown.question.id) {
    shown.recorded ||= there.recorded;
    shown.hintsUsed = Math.max(shown.hintsUsed, there.hintsUsed);
    shown.firstOutcome ??= there.firstOutcome;
  }
  showSession(next, session);
  delete state.parked;
  return Object.assign(state, next);
}
