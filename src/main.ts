import { tileBankHtml, tileBoard, tileBoardHtml, type TileBoard } from "./tile-ui";
import { emptyTiles, fitsSheet, isFilled, tileAnswer, tileSlip, UNKNOWN_SLIP } from "./tiles";
import { copyInto, isAnswerKey, noteTyping, pressKey, startTyping } from "./answer-keys";
import { mountCopying } from "./copy-ui";
import { altFor, keyboardVars, layoutsFor, WHOLE_ANSWER_WORDS } from "./math-keyboard";
import { celebrateFullScreen, stopCelebration } from "./celebration";
import { MathfieldElement, convertLatexToMarkup } from "mathlive";
import { esc, math, speakable, wrappingMath } from "./formula";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { SKILLS, STRANDS, STRAND_NAMES, disabledSkills, validateConfig } from "./catalog";
import type { Config, Question, Strand, TileSheet, Verdict } from "./types";
import { barsNote, incorrectFeedback } from "./feedback";
import {
  freshProgress,
  chooseNext,
  recordOutcome,
  recordHint,
  finishQuestion,
  isReady,
  basicPassed,
  checkInsOf,
  todayCount,
  hasPractice,
  lastStrand,
  openSession,
  showSession,
  bringQuestion,
  type AppState,
  type Progress,
  type Session,
  type Current,
} from "./progress";
import {
  loadState,
  saveState,
  updateState,
  replaceState,
  restoreBackup,
  hasBackup,
  hasKeptCopy,
  restoreKept,
  resetState,
  validateLocalState,
  commitMigration,
  requestPersistentStorage,
  loadAccount,
  SignedOutElsewhereError,
  saveBackup,
  accountOfNewest,
  type Newer,
} from "./storage";
import {
  createSyncController,
  signInFailureMessage,
  statusLabel,
  NO_CONNECTION_MESSAGE,
  SIGN_OUT_OFFLINE_MESSAGE,
  SIGN_OUT_UNSAVED_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
  UNAVAILABLE_MESSAGE,
  type AccountRecord,
  type AccountStatus,
  type ConflictCopy,
  type SyncController,
} from "./account";
import { AccountError, getBoard, onPlace, serverTime, type OwnPlace } from "./account-api";
import { boardHtml, forgetChoice, nameErrorHtml, nameSwitchHtml, ordinal, showBoardMessage, showBoards, startNameSwitch, TROPHY } from "./board-ui";
import { checkInHtml, daysButtonHtml, daysInRow, drawCheckIn, segmentsHtml, showSegments } from "./check-in-ui";
import {
  createAccountState,
  type AccountPage,
  type AccountState,
  type SignOutOutcome,
} from "./account-state";
import { accountStorage, emptyState, signedInCookie } from "./account-page";
import "./no-install-offer";
import { dropAddress, followClock, installHtml, installTitle, reminderErrorHtml, reminderHtml, startReminder, type ReminderPage } from "./reminder-ui";
import {
  accountDialogName,
  onAccountDialogClosed,
  choiceDialog,
  closeAccountDialog,
  restChoices,
  signInDialog,
} from "./account-ui";
import { answers, noteWayOver, notedWayOver } from "./second-address";
import { NewerProgressError } from "./migrate";
import { OtherTabError } from "./sync";
import {
  makePortableProgress,
  encodeProgress,
  decodeProgress,
  splitIntoQrFrames,
  qrErrorCorrection,
  QrCollector,
  type PortableProgress,
} from "./transfer";
import { Grader } from "./grader-client";
import { dydx } from "./notation";
import { progressPanel } from "./progress-panel";
import { ROADMAP_ICON, START_IDS, welcome } from "./topics-card";
import { WHATS_NEW, unseenEntries, type WhatsNewEntry } from "./whats-new";
import { renderChart, wireChart } from "./roadmap/chart";
import { chartById } from "./roadmap/data";
import {
  SOUND_OFF_KEY,
  playCorrect,
  playDay,
  rereadSound,
  restSound,
  setSoundOff,
  soundIsOff,
  wakeSound,
} from "./sound";
import "./style.css";
MathfieldElement.fontsDirectory = "/fonts";
MathfieldElement.soundsDirectory = null;
// Without this, 7e-7x (7e − 7x) turns into 7×10⁻⁷x while the student types.
MathfieldElement.scientificNotationTemplate = null;
const app = document.querySelector<HTMLDivElement>("#app")!;
let config: Config,
  state: AppState,
  busy = false,
  temporary = false,
  replacing = false,
  // A draft, or a question that was opened, is not saved yet. Drawing the page also changes `state` (it fills in
  // estimates), and that is nothing to save: the other tabs would take it for something new.
  unsaved = false,
  // The page came to the front while it was busy, so it still has to look for newer progress.
  lookAgain = false,
  // Why this page saves nothing.
  temporaryNote = "Temporary session: export progress before leaving.",
  saveTimer: ReturnType<typeof setTimeout> | undefined;
let modalCleanup: () => void = () => {};
// The first screen over a session that is still open (G27): the site logo shows it, and
// "Continue practicing" goes back to the same question. Not stored: a reload shows the question.
let showTopics = location.hash === "#topics";
if (showTopics) history.replaceState(null, "", location.pathname + location.search);
// The strand the student chose in the Progress panel; without a choice the panel follows the session.
let panelStrand: Strand | undefined;
let panelStrandState: AppState | undefined;
// The strand of the panel on the page: its open levels stay open only while the strand is the same.
let drawnStrand: Strand | undefined;
let sync: SyncController | undefined;
let accounts: AccountState | undefined;
let syncStatus: AccountStatus = "saved";
let syncMessage: string | undefined;
// What lies over the practice card. The question waits under it.
let cover: "check-in" | "board" | undefined;
// Today's check-in has been made with the answer on the page; its screen comes with the next question.
let checkInWaits = false;
// From the last answer of the service; it holds for that account only.
let ownPlace: (OwnPlace & { account: number }) | undefined;
const grader = new Grader();
let activeMathfield: MathfieldElement | undefined;
// On phones the keyboard-open layout has no action bar; content must stay above the keyboard.
// With the keyboard open, .actions is visually hidden (1 px), so it can't be the boundary.
function visibleBottom() {
  const keyboard = window.mathVirtualKeyboard;
  if (keyboard.visible && keyboard.boundingRect.height > 0)
    return keyboard.boundingRect.top - 16;
  const actions = document.querySelector(".actions")?.getBoundingClientRect();
  return (actions && actions.height > 1 ? actions.top : window.innerHeight) - 16;
}
function keepAnswerVisible() {
  if (
    !window.mathVirtualKeyboard.visible ||
    !matchMedia("(max-width: 700px)").matches
  )
    return;
  const field = activeMathfield?.isConnected
    ? activeMathfield
    : document.querySelector<MathfieldElement>("math-field");
  if (!field) return;
  const bounds = field.getBoundingClientRect();
  const bottom = visibleBottom();
  // The invalid-input caption is the only visible feedback below the answer fields.
  const message = document.getElementById("answer-message");
  const needed =
    message && !message.hidden
      ? Math.max(bounds.bottom, message.getBoundingClientRect().bottom)
      : bounds.bottom;
  if (needed > bottom)
    window.scrollBy({ top: needed - bottom, behavior: "instant" });
  else if (bounds.top < 16)
    window.scrollBy({ top: bounds.top - 16, behavior: "instant" });
  if (heldScroll) heldScroll.top = window.scrollY;
}
// When a key leaves a placeholder selected (fraction, power, root), MathLive writes the selection
// into its hidden input and selects that text; iOS Safari then scrolls the page to reveal the new
// selection, a visible jump (task 2026-09-27-iphone-viewport-storage R8). The text only feeds the
// system's copy and text services, which the on-screen keyboard never uses, so skip it while that
// keyboard is open. Uses MathLive 0.110 internals; a guard test checks they still exist.
type KeyboardDelegate = { setValue(value: string): void };
const quietDelegates = new WeakSet<KeyboardDelegate>();
function quietKeyboardSink(field: MathfieldElement) {
  const delegate = (field as unknown as { _mathfield?: { keyboardDelegate?: KeyboardDelegate } })
    ._mathfield?.keyboardDelegate;
  if (!delegate || quietDelegates.has(delegate)) return;
  quietDelegates.add(delegate);
  const setValue = delegate.setValue.bind(delegate);
  delegate.setValue = (value) => {
    if (!window.mathVirtualKeyboard.visible) setValue(value);
  };
}
// iOS Safari scrolls the page by itself (about 12 px) when the focused answer field grows, as a
// fraction or a power does (task 2026-09-27-iphone-viewport-storage R6). With the phone keyboard
// open, a key should move the page only through keepAnswerVisible(), so put the page back.
let heldScroll: { top: number; until: number } | undefined;
function holdScrollAfterKey() {
  if (
    !window.mathVirtualKeyboard.visible ||
    !matchMedia("(max-width: 700px)").matches
  )
    return;
  heldScroll = { top: heldScroll?.top ?? window.scrollY, until: performance.now() + 500 };
}
window.addEventListener(
  "pointerdown",
  (event) => {
    // Check / Next may render a new question, which scrolls on purpose.
    const key = (event.target as Element | null)?.closest?.(".ML__keyboard .MLK__keycap");
    heldScroll = undefined;
    if (key && !key.classList.contains("practice-enter")) holdScrollAfterKey();
  },
  true,
);
window.addEventListener("scroll", () => {
  if (!heldScroll) return;
  if (performance.now() > heldScroll.until) heldScroll = undefined;
  else if (Math.abs(window.scrollY - heldScroll.top) >= 1)
    window.scrollTo({ top: heldScroll.top, behavior: "instant" });
});
// A new hint renders below the answer, near or under the phone keyboard. Scroll just
// enough to show the start of what is new, and keep the answer field in view.
function revealNewHint(shown: number) {
  if (
    !window.mathVirtualKeyboard.visible ||
    !matchMedia("(max-width: 700px)").matches
  )
    return;
  const panel = document.querySelector("#hints .hint-panel");
  if (!panel) return;
  const needed = (panel.children[shown] ?? panel).getBoundingClientRect().top - (visibleBottom() - 120);
  const field = document.querySelector(".answer-box")?.getBoundingClientRect().top ?? Infinity;
  const top = Math.min(needed, field - 16);
  if (top > 0) window.scrollBy({ top, behavior: "instant" });
}
window.mathVirtualKeyboard.addEventListener("geometrychange", () => {
  const keyboard = window.mathVirtualKeyboard;
  const visible = keyboard.visible && keyboard.boundingRect.height > 0;
  document.documentElement.style.setProperty(
    "--practice-keyboard-height",
    `${visible ? keyboard.boundingRect.height : 0}px`,
  );
  document.body.classList.toggle("keyboard-open", visible);
  if (visible) requestAnimationFrame(keepAnswerVisible);
});
let autoNextTimer: ReturnType<typeof setInterval> | undefined;
function cancelAutoNext() {
  clearInterval(autoNextTimer);
  autoNextTimer = undefined;
  const panel = document.getElementById("auto-next");
  if (panel) panel.hidden = true;
}
function focusAnswer(keepKeyboard = false, retry = false) {
  if (cover) return document.getElementById("keep-going")?.focus({ preventScroll: true });
  if (board && state.session?.current?.question.tiles && !state.session.finished) return board.focus();
  const field =
    retry && activeMathfield?.isConnected
      ? activeMathfield
      : document.querySelector<MathfieldElement>("math-field");
  if (state.session?.finished || !field) {
    window.mathVirtualKeyboard.hide();
    document.getElementById("again")?.focus();
    return;
  }
  activeMathfield = field;
  field.focus();
  if (keepKeyboard) window.mathVirtualKeyboard.show();
  requestAnimationFrame(keepAnswerVisible);
}
/**
 * Takes the focus out of the answer field before the field is replaced. MathLive clears its record of
 * the focused field only when real focus moves to another element (its own blur() does not), and
 * focusing the next field fails if the recorded one is gone: in Safari and Firefox every key is then
 * lost. Skip on the math keyboard and the site logo leave the answer focused. The buttons cannot take
 * the focus here (they are disabled while the page is busy), so the practice card does.
 */
function leaveAnswer() {
  if (!activeMathfield?.hasFocus()) return;
  const card = document.querySelector<HTMLElement>(".practice-card");
  if (!card) return;
  card.tabIndex = -1;
  card.focus({ preventScroll: true });
}
const AUTO_NEXT_MS = 1500;
// The check-in comes sooner: it is what the answer has brought.
const CHECK_IN_MS = 700;
function startAutoNext() {
  cancelAutoNext();
  const current = state.session?.current;
  if (current?.verdict?.status !== "correct" || document.hidden) return;
  // A reminder takes longer to read than the countdown lasts (S15).
  if (current.verdict.note) return;
  const panel = document.getElementById("auto-next");
  if (!panel) return;
  const wait = checkInWaits ? CHECK_IN_MS : AUTO_NEXT_MS;
  panel.hidden = checkInWaits;
  const started = performance.now();
  const tick = () => {
    if (
      state.session?.current !== current ||
      document.querySelector("dialog[open]") ||
      document.hidden
    ) {
      cancelAutoNext();
      return;
    }
    // 1.5 s after a correct answer (owner, plan G25; was 3 s).
    const remaining = Math.max(0, wait - (performance.now() - started));
    panel.querySelector("span")!.textContent =
      `Next in ${Math.ceil(remaining / 1000)}s`;
    (panel.querySelector("i") as HTMLElement).style.width =
      `${(remaining / wait) * 100}%`;
    const meter = document.querySelector<HTMLElement>(".answer-meter i");
    if (meter) meter.style.width = `${(remaining / wait) * 100}%`;
    if (remaining === 0) {
      cancelAutoNext();
      void next();
    }
  };
  tick();
  autoNextTimer = setInterval(tick, 50);
}
document.addEventListener(
  "keydown",
  (event) => {
    if (event.key === "Enter" && event.repeat) event.preventDefault();
  },
  true,
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAutoNext();
    stopCelebration();
    restSound();
    clearTimeout(saveTimer);
    void persist();
    sync?.flush();
  } else if (state) {
    updateActivity();
    comeToFront();
  }
});
// Two windows can both be visible, and a page can come back from the browser's page cache.
window.addEventListener("focus", () => comeToFront());
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  // The way over the second address broke off, and this page still says "Signing out…".
  if (notedWayOver()) location.reload();
  else comeToFront();
});
window.addEventListener("online", () => checkAccount());
for (const type of ["pointerup", "touchend", "keydown"])
  window.addEventListener(type, wakeSound, true);
window.addEventListener("storage", (event) => {
  if (event.key !== SOUND_OFF_KEY && event.key !== null) return;
  rereadSound();
  showSoundButton();
});
// iOS Safari applies :active late or not at all, so the main button gets a class while it is down.
let buttonDown: Element | null = null;
function liftButton() {
  buttonDown?.classList.remove("is-down");
  buttonDown = null;
}
window.addEventListener(
  "pointerdown",
  (event) => {
    liftButton();
    if (event.button !== 0) return;
    buttonDown = (event.target as Element | null)?.closest?.(".actions .button.primary") ?? null;
    buttonDown?.classList.add("is-down");
  },
  true,
);
for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, liftButton, true);
// A finger that slides off the button no longer presses it.
window.addEventListener(
  "pointermove",
  (event) => {
    if (!buttonDown) return;
    if (!buttonDown.contains(document.elementFromPoint(event.clientX, event.clientY))) liftButton();
  },
  true,
);
/** Takes over what another tab saved, then asks who is signed in here. */
function comeToFront() {
  void catchUp().then(checkAccount);
}
function checkAccount() {
  if (!replacing) void accounts?.check().catch(showError);
}
function refreshFormulaCues() {
  document.querySelectorAll<HTMLElement>(".formula").forEach((el) => {
    const cue = el.nextElementSibling as HTMLElement | null;
    if (cue) cue.hidden = el.scrollWidth <= el.clientWidth + 1;
  });
}
const formulaObserver = new ResizeObserver(refreshFormulaCues);
function observeFormulas() {
  formulaObserver.disconnect();
  document
    .querySelectorAll(".formula")
    .forEach((el) => formulaObserver.observe(el));
  requestAnimationFrame(refreshFormulaCues);
  void document.fonts.ready.then(refreshFormulaCues);
}
// f′ drawn as paths and centred on its visible shape; the font glyph sat about 2 px low.
const icon = '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" focusable="false"><g transform="translate(16 16) scale(0.86) translate(-16.55 -16.5)" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 7.4C19.7 6 17.3 6 16.5 7.9L13.3 24.1C12.7 26.6 10.5 27.3 9 26.2"/><path d="M11.4 13.6H19.2"/><path d="M24.2 6.6 22.8 11.6"/></g></svg></span>';
function button(id: string, label: string, cls = "button") {
  return `<button id="${id}" class="${cls}">${label}</button>`;
}
function on(id: string, fn: () => unknown) {
  document.getElementById(id)?.addEventListener("click", () => {
    Promise.resolve(fn()).catch(showError);
  });
}
function showError(error: unknown) {
  const el = document.getElementById("notice");
  if (el) {
    el.textContent = (error as Error).message || String(error);
    el.hidden = false;
  } else alert((error as Error).message);
}
function when(ts: number) {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function syncErrorText(error: unknown) {
  if (error instanceof AccountError || error instanceof NewerProgressError)
    return signInFailureMessage(error);
  return (error as Error)?.message || "Something went wrong.";
}
function setSyncStatus(status: AccountStatus, message?: string) {
  syncStatus = status;
  syncMessage = message;
  const label = document.getElementById("account-status-label");
  if (label) {
    const dot = label.querySelector(".status-dot");
    if (dot) dot.setAttribute("data-status", status);
    const text = document.getElementById("account-status");
    if (text) text.textContent = statusLabel(status, message);
  }
  const sheetStatus = document.getElementById("account-sheet-status");
  if (sheetStatus) {
    sheetStatus.textContent = statusLabel(status, message);
    document
      .getElementById("account-sheet-dot")
      ?.setAttribute("data-status", status);
  }
}
async function replaceLocalState(
  snapshot: PortableProgress,
  id: string,
  keepBackup: boolean,
  stillRight: () => boolean,
) {
  if (temporary) {
    const { exportedAt, ...progress } = snapshot;
    state = { version: 1, progress, lastImportedId: id };
    return state;
  }
  try {
    goOnWith(await replaceState(snapshot, id, keepBackup, stillRight));
  } catch (error) {
    // The page has changed since the decision, so the two copies are compared again.
    if (error instanceof OtherTabError)
      void catchUp().then((taken) => (taken ? undefined : sync?.syncNow()));
    throw error;
  }
  return state;
}
async function refreshMark() {
  if (temporary) return true;
  try {
    const account = await accountOfNewest();
    if (account) sync?.takeAccount(account);
    return !!account;
  } catch {
    return false;
  }
}
/**
 * Saves the state of this page. `record` changes it first, on the newest saved progress: another tab can have saved
 * since (S1). False when nothing was recorded; the page then has to show the newest state. Without `record`, a page
 * that has nothing new, or is not up to date, writes nothing.
 */
async function persist(record?: () => void): Promise<boolean> {
  if (replacing || !state) return false;
  let kept: boolean | undefined, failure: unknown;
  const student = sync?.account;
  if (temporary) record?.();
  else if (record || unsaved)
    try {
      await updateState((newer) => {
        if (!record && newer) return {};
        unsaved = false;
        if (!record) return { save: state };
        kept = !newer || goOnFrom(newer);
        try {
          if (kept) record();
        } catch (error) {
          failure = error;
        }
        return { taken: true, save: kept && !failure ? state : undefined };
      });
    } catch (error) {
      storageFailed(error);
      if (kept === undefined) record?.();
      return true;
    }
  if (failure) throw failure;
  // The other tab signed in. The question stays as it is, with the focus.
  if (kept && sync?.account !== student) showAccount();
  sync?.localSaved();
  return kept ?? true;
}
function storageFailed(error: unknown) {
  temporary = true;
  showError(
    error instanceof SignedOutElsewhereError
      ? error
      : Error(
          "Storage is unavailable. You can keep practicing, but export your progress before leaving.",
        ),
  );
}
/** Another state takes the place of the one on this page. */
function goOnWith(next: AppState) {
  state = next;
  unsaved = false;
}
function takeOver({ state: newest, account }: Newer) {
  goOnWith(newest ?? emptyState(config));
  sync?.takeAccount(account);
}
/**
 * Goes on from what another tab saved, with the question of this page in front. False when there is nothing to record:
 * the student of this page has signed out, or the other tab has finished this question.
 */
function goOnFrom(newer: Newer): boolean {
  const own = state.session,
    id = sync?.account?.id;
  takeOver(newer);
  return (
    !!own &&
    !!newer.state &&
    (!id || newer.account?.id === id) &&
    bringQuestion(state, own)
  );
}
/**
 * Shows what another tab has saved since this page last looked (S1). Only an answer that was typed and not checked is
 * given up. True when there was something newer.
 */
async function catchUp(): Promise<boolean> {
  if (busy || replacing) lookAgain = true;
  if (busy || replacing || temporary || !sync) return false;
  let taken = false;
  try {
    await updateState((newer) => {
      if (!newer) return {};
      if (busy || replacing) {
        lookAgain = true;
        return {};
      }
      takeOver(newer);
      taken = true;
      return { taken };
    });
  } catch (error) {
    // Any other failure shows at the next save.
    if (error instanceof SignedOutElsewhereError) storageFailed(error);
  }
  if (!taken) return false;
  showNewest();
  return true;
}
/** Draws the page again after it took over another tab's progress, and syncs as a reload does. */
function showNewest() {
  clearTimeout(saveTimer);
  // A dialog speaks of the state that was here before.
  document.getElementById("close-modal")?.click();
  const typing = !!activeMathfield?.hasFocus(),
    keepKeyboard = typing && window.mathVirtualKeyboard.visible;
  leaveAnswer();
  render();
  if (typing) focusAnswer(keepKeyboard);
  else window.mathVirtualKeyboard.hide();
  void sync?.syncNow();
}
/** For a change that replaces all progress: false when this page was not up to date. It shows the newest state then. */
async function upToDate() {
  return !replacing && !(await catchUp()) && !replacing;
}
function scheduleSave() {
  unsaved = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void persist(), 150);
}
function accountButton(account: AccountRecord) {
  return `<button id="account" class="button subtle account-button" aria-label="Signed in as ${esc(account.name)}"><span class="account-label"><span class="account-prefix">Signed in as</span> <span class="account-name">${esc(account.name)}</span></span></button>`;
}
function transferButton() {
  return `<button id="transfer" class="button subtle" aria-label="Move progress"><span class="transfer-long">Move progress</span><span class="transfer-short" aria-hidden="true">Move</span></button>`;
}
/** Signed in, and the choice between two copies was put off: the account opens after it. */
const undecided = () => (sync?.account ? undefined : accounts?.postponed);
const statusView = (status: AccountStatus, message?: string) =>
  `<span id="account-status-label" class="private-label account-status" role="status"><span class="status-dot" data-status="${status}" aria-hidden="true"></span><span class="status-text" id="account-status">${esc(statusLabel(status, message))}</span></span>`;
function headerTools() {
  const account = sync?.account;
  if (account)
    return `${statusView(syncStatus, syncMessage)}${accountButton(account)}${transferButton()}`;
  if (undecided())
    return `${statusView("waiting")}${button("choose-copy", "Choose a copy", "button subtle account-button")}${transferButton()}`;
  // The session is there, and the page has not heard yet whose it is.
  if (accounts?.arriving)
    return `<span class="private-label account-status arriving" role="status">Signing in…</span>${transferButton()}`;
  return `<span class="private-label"><span class="status-dot" aria-hidden="true"></span> On your device</span>${button("signin", "Sign in", "button subtle")}${transferButton()}`;
}
const footerNote = () => {
  const name = (sync?.account ?? undecided())?.name;
  if (name !== undefined) return `Signed in as ${name}`;
  return accounts?.arriving ? "Signing in…" : "No account. No uploaded answers.";
};
/** The button of the header that had the focus, so that drawing the header anew keeps it there. */
const headerFocus = () => document.activeElement?.closest(".header-tools button")?.id;
// A dialog gives the focus back to what had it. When that is gone, it goes to the button of the
// account, as soon as the header has one.
let accountWantsFocus = false;
const focusIsLost = () => !document.activeElement || document.activeElement === document.body;
function focusHeader(id?: string) {
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
  if (id) accountWantsFocus ||= focusIsLost();
  if (!accountWantsFocus) return;
  const target = document.querySelector<HTMLElement>("#account, #choose-copy, #signin");
  if (focusIsLost()) target?.focus({ preventScroll: true });
  if (target) accountWantsFocus = false;
}
const focusAfterDialog = () => {
  accountWantsFocus = focusIsLost();
  focusHeader();
};
onAccountDialogClosed(focusAfterDialog);
function wireHeader() {
  on("choose-copy", async () => {
    const failure = await accounts!.choose();
    if (failure) showError(Error(syncErrorText(failure)));
  });
  on("signin", startSignIn);
  on("account", openAccountSheet);
  on("transfer", openTransfer);
}
/** Changes the account on the page and nothing else. */
function showAccount() {
  const tools = document.querySelector(".header-tools"),
    note = document.getElementById("footer-note"),
    focused = headerFocus();
  document.querySelector(".site-header")?.classList.toggle("signed-in", !!(sync?.account ?? undecided()));
  if (tools) tools.innerHTML = headerTools();
  if (note) note.textContent = footerNote();
  wireHeader();
  focusHeader(focused);
  updateActivity();
  // Its rows and its places belong to the account.
  if (cover) (cover === "board" ? openBoard : openCheckIn)();
  updateControls();
  syncQuestion();
}
function shownStrand(): Strand {
  // Imported, restored or downloaded progress is a new state object: an old choice does not hold for it.
  return panelStrand && panelStrandState === state ? panelStrand : lastStrand(state);
}
function panelView(journeyOpen: boolean, expandedLevels: ReadonlySet<number>) {
  drawnStrand = shownStrand();
  return progressPanel(state, config, drawnStrand, journeyOpen, expandedLevels);
}
function wirePanel() {
  document.querySelectorAll<HTMLButtonElement>("[data-panel-strand]").forEach((b) =>
    b.addEventListener("click", () => showPanelStrand(b.dataset.panelStrand as Strand)),
  );
}
/** Changes the strand of the Progress panel and nothing else on the page (S18). */
function showPanelStrand(strand: Strand) {
  const panel = document.querySelector(".journey");
  if (!panel || strand === drawnStrand) return;
  panelStrand = strand;
  panelStrandState = state;
  panel.outerHTML = panelView(true, new Set());
  wirePanel();
  document.querySelector<HTMLElement>(`[data-panel-strand="${strand}"]`)?.focus({ preventScroll: true });
}
function render() {
  const journeyOpen = document.querySelector<HTMLDetailsElement>(".journey")?.open ?? false;
  const expandedLevels = new Set(
    drawnStrand === shownStrand()
      ? Array.from(document.querySelectorAll<HTMLDetailsElement>(".path-level[open]"), el => Number(el.dataset.level))
      : [],
  );
  cancelAutoNext();
  stopCelebration();
  const ses = state.session,
    cur = ses?.current;
  const signedIn = !!(sync?.account ?? undecided()),
    focused = headerFocus();
  const savedOnline = !!sync?.account && !sync.account.question;
  app.innerHTML = `<header class="site-header${signedIn ? " signed-in" : ""}"><h1 class="brand-heading"><a class="brand" href="/" aria-label="AP Calculus Practice: all topics" title="All topics">${icon}<span>AP Calculus<span class="brand-light"> Practice</span></span></a></h1><div class="header-tools">${headerTools()}</div></header>
 <main>${location.hostname === "ap-derivative-practice.pages.dev" ? '<p class="notice">We’ve moved to <a href="https://ap-calculus-practice.pages.dev/">AP Calculus Practice</a>. Use Move progress to export here, then import at the new address.</p>' : ""}<div id="notice" class="notice" role="status" ${temporary ? "" : "hidden"}>${temporary ? temporaryNote : ""}</div>
 <div class="workspace"><section class="practice-card" aria-label="Practice">${!ses || showTopics ? welcome(state, config, savedOnline) : ses.finished ? summary() : questionView()}</section>
 ${panelView(journeyOpen, expandedLevels)}</div>
 <footer><span id="footer-note">${esc(footerNote())}</span><div><a class="text-button" href="/help.html">How to use</a>${button("input-help", "Input guide", "text-button")}${button("whats-new", `What’s new · v${__APP_VERSION__}`, "text-button")}${button("restore", "Restore backup", "text-button")}${button("reset", "Reset progress", "text-button")}</div></footer></main><div id="modal-root"></div>`;
  wireHeader();
  focusHeader(focused);
  for (const strand of STRANDS) on(START_IDS[strand], () => openStrand(strand));
  on("again", () => startSession(lastStrand(state), true));
  wirePanel();
  document.querySelector<HTMLAnchorElement>(".site-header .brand")?.addEventListener("click", (event) => {
    event.preventDefault();
    openTopics();
  });
  on("submit", submit);
  on("hint", hint);
  on("next", next);
  on("input-help", inputHelp);
  on("roadmap", openRoadmap);
  on("whats-new", () => whatsNew(WHATS_NEW));
  on("restore", confirmRestore);
  on("reset", confirmReset);
  if (cur && !ses?.finished) {
    grader.warm();
    mountInputs();
  }
  observeFormulas();
  if (ses && !showTopics && cover) (cover === "board" ? openBoard : openCheckIn)();
  else cover = undefined;
  syncQuestion();
}
function summary() {
  const s = state.session!;
  return `<div class="card-top"><span class="tag">ALL CAUGHT UP</span><span class="muted">${s.completed} questions</span></div><div class="welcome"><span class="summary-symbol">✓</span><h2>All caught up in ${STRAND_NAMES[s.strand]}</h2><p>Your progress is saved. Review dates are under Progress.</p><div class="stats"><div><strong>${s.independent}</strong><span>Independent</span></div><div><strong>${s.assisted}</strong><span>With practice</span></div><div><strong>${s.skipped}</strong><span>Skipped</span></div></div>${button("again", "Keep practicing", "button primary large")}</div>`;
}
function answerLabel(label: string, index: number): string {
  // The title says what an Integrals or a limit answer is; the field has it as its spoken name.
  if (label === "Antiderivative" || label === "Value" || label === "Limit")
    return convertLatexToMarkup("=");
  let tex = label;
  if (label === "dy/dx") tex = dydx();
  else if (label === "d²y/dx²") tex = dydx(2);
  else if (label.includes("component")) tex = `r_{${index + 1}}'(t)`;
  else tex = tex.replace("f⁻¹", "f^{-1}");
  return convertLatexToMarkup(`${tex}=`);
}
/** `celebrate`: one more in a row. `solved`: one more for the day. */
function updateActivity(celebrate = false, solved = false) {
  const streak = state.progress.streak ?? 0;
  const badge = document.getElementById("streak");
  if (badge) {
    badge.innerHTML = `<strong>${streak}</strong> in a row`;
    badge.classList.remove("milestone", "celebrate");
    if (celebrate) badge.firstElementChild!.className = "bounce";
    if (celebrate && streak >= 5) {
      void badge.offsetWidth;
      badge.classList.add("celebrate");
      badge.innerHTML += `<span class="sparks" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<i style="--angle:${i * 45}deg"></i>`).join("")}</span>`;
      if (streak >= 10) celebrateFullScreen();
    }
  }
  showSegments(state.progress, solved);
  const days = document.getElementById("days");
  if (days) {
    days.innerHTML = daysButtonHtml(state.progress);
    days.hidden = !days.innerHTML;
    days.classList.toggle("long", `${streak}${daysInRow(state.progress)}`.length > 4);
  }
  showPlace();
}
const student = () => (sync?.account && !sync.account.question ? sync.account : undefined);
/** The trophy, and the own place beside it when it is one of the first three of the class. */
function showPlace(rose = false) {
  const trophy = document.getElementById("trophy"),
    account = student(),
    place = ownPlace?.account === account?.id ? ownPlace?.place : undefined;
  if (!trophy) return;
  trophy.hidden = !account;
  trophy.title = "Leaderboard";
  trophy.setAttribute("aria-label", place ? `Leaderboard. You are ${ordinal(place)} in your class` : "Leaderboard");
  trophy.innerHTML = `${TROPHY}${place ? `<b class="rank${rose ? " pop" : ""}">${place}</b>` : ""}`;
  if (rose && place) document.getElementById("announce")!.textContent = `You are ${ordinal(place)} in your class`;
}
onPlace((account, own) => {
  const before = ownPlace?.account === account ? ownPlace : undefined;
  if (!before) forgetChoice();
  ownPlace = { account, ...own };
  showPlace(!!before && own.place !== null && own.place < (before.place ?? Infinity));
});
// ---- what lies over the card ----
function lay(kind: "check-in" | "board", html: string) {
  cancelAutoNext();
  stopCelebration();
  window.mathVirtualKeyboard.hide();
  const card = document.querySelector<HTMLElement>(".practice-card")!;
  card.querySelector(".cover")?.remove();
  cover = kind;
  card.classList.add("covered");
  card.insertAdjacentHTML("beforeend", html);
  card.scrollIntoView({ behavior: "instant", block: "nearest" });
}
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !cover || document.querySelector("dialog[open]") || event.target instanceof HTMLSelectElement) return;
  document.getElementById("keep-going")?.click();
});
/** Takes it away and nothing else. */
function uncover() {
  cover = undefined;
  const card = document.querySelector(".practice-card");
  card?.querySelector(".cover")?.remove();
  card?.classList.remove("covered");
}
/** Back to the question. One that was right already gives way to the next one. */
function closeCover() {
  uncover();
  const verdict = state.session?.current?.verdict;
  if (verdict?.status !== "correct") return focusAnswer();
  if (!verdict.note) return next();
  document.getElementById("next")?.focus();
}
const graphObserver = new ResizeObserver(() => drawCheckIn(state.progress));
/** `party`: right after the fifth question of the day. */
function openCheckIn(party = false) {
  if (!daysInRow(state.progress)) return uncover();
  const account = student();
  lay("check-in", checkInHtml(state.progress, party, account ? reminderHtml("check-in") : ""));
  drawCheckIn(state.progress);
  graphObserver.disconnect();
  graphObserver.observe(document.querySelector("#check-in .graph")!);
  // Fast taps on Check must not close the screen before it is drawn.
  const from = performance.now() + (!party ? 0 : matchMedia("(prefers-reduced-motion: reduce)").matches ? 400 : 1100);
  on("keep-going", () => (performance.now() < from ? undefined : closeCover()));
  document.getElementById("keep-going")!.focus({ preventScroll: true });
  if (account) startReminder(reminderPage(account.id));
  if (party) playDay();
}
function openBoard() {
  if (!student()) return uncover();
  lay("board", boardHtml(serverTime() ?? Date.now()));
  on("keep-going", closeCover);
  document.getElementById("keep-going")!.focus({ preventScroll: true });
  void loadBoard();
}
async function loadBoard() {
  const board = document.getElementById("board")!,
    slow = setTimeout(() => showBoardMessage("Loading…"), 300);
  try {
    // First what waits to go online, so that the last answer counts.
    if (syncStatus !== "stopped") await sync?.saveNow(true);
    const boards = await getBoard();
    if (board.isConnected) showBoards(boards);
  } catch (error) {
    if (!board.isConnected) return;
    const kind = error instanceof AccountError ? error.kind : undefined;
    if (kind === "signed-out" || kind === "other-account") {
      uncover();
      return checkAccount();
    }
    showBoardMessage(
      kind === "offline" ? "No connection." : "The leaderboard is not available right now.",
      () => {
        document.getElementById("keep-going")?.focus();
        void loadBoard();
      },
    );
  } finally {
    clearTimeout(slow);
  }
}
const SOUND_ICON = {
  on: '<path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  off: '<path d="M16 9.5l5 5M21 9.5l-5 5"/>',
};
function showSoundButton() {
  const b = document.getElementById("sound");
  if (!b) return;
  const off = soundIsOff();
  b.innerHTML = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h3l5-4v14l-5-4H4z"/>${SOUND_ICON[off ? "off" : "on"]}</svg>`;
  b.title = off ? "Turn sound on" : "Mute sound";
  b.setAttribute("aria-label", b.title);
}
function mountSoundButton() {
  showSoundButton();
  // The answer keeps the focus, so the math keyboard goes on writing into it.
  document.getElementById("sound")?.addEventListener("mousedown", (e) => e.preventDefault());
  on("sound", () => {
    setSoundOff(!soundIsOff());
    showSoundButton();
  });
}
function mountActivity() {
  updateActivity();
  mountSoundButton();
  on("days", () => {
    if (busy || replacing) return;
    // The screen that is about to come.
    if (checkInWaits) return next();
    openCheckIn();
  });
  on("trophy", () => (busy || replacing ? undefined : openBoard()));
}
const typedFields = (q: Question): string =>
  `<div id="answer-fields">${q.labels.map((label, i) => `<label class="answer-label" for="answer-${i}"><span class="answer-equation">${answerLabel(label, i)}</span><span class="answer-box"><math-field id="answer-${i}" aria-label="${esc(label)}"></math-field>${i === 0 ? '<span class="answer-verdict" aria-hidden="true"></span><span class="answer-meter" aria-hidden="true"><i></i></span>' : ""}</span></label>`).join("")}</div>`;
const tileFields = (q: Question): string =>
  `<div id="answer-fields"><div class="answer-label"><span class="answer-equation">${answerLabel(q.labels[0], 0)}</span>${tileBoardHtml(esc(q.labels[0]))}</div></div>`;
function inputCaption(q: Question): string {
  // A Limits question says under its formula what to give, where the phone keyboard never covers it (S11).
  const caption =
    q.answerKind === "value" || q.answerKind === "improper"
      ? "Exact value, not a decimal."
      : "Equivalent forms are welcome.";
  return `<div class="input-caption"><span>${q.limit ? "" : caption}</span>${button("keyboard", '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="vertical-align:-3px"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 12h2m2 0h2m2 0h2m2 0h2M7 15h10"/></svg> Math keyboard', "text-button")}</div>`;
}
function questionView() {
  const s = state.session!,
    c = s.current!,
    q = c.question;
  const prompt = (q.answerKind ? wrappingMath : math)(q.prompt);
  return `<div class="card-top practice-status" aria-label="Practice activity"><span class="streak" id="streak" aria-live="polite"><strong>${state.progress.streak ?? 0}</strong> in a row</span><span class="status-tools"><button type="button" id="days" class="days" title="Days in a row" hidden></button><button type="button" id="trophy" class="icon-button trophy" hidden></button>${button("sound", "", "icon-button sound-button")}</span><span id="announce" class="unseen" role="status"></span></div>${segmentsHtml}<div class="question-body"><div class="question-head"><h2>${esc(q.title)}</h2>${button("roadmap", `${ROADMAP_ICON}<span class="roadmap-word">Roadmap</span>`, "text-button roadmap-button")}</div>${q.given ? `<div class="with-given">${wrappingMath(q.given)}${prompt}</div>` : prompt}${q.domainText.startsWith("Use radians.") ? "" : `<p class="domain">${esc(q.domainText)}</p>`}${q.tiles ? tileFields(q) : typedFields(q)}<p id="answer-message" class="answer-message${q.tiles ? " for-tiles" : ""}" aria-hidden="true" hidden></p>${q.tiles ? tileBankHtml : inputCaption(q)}<div id="feedback" class="feedback${c.verdict ? ` ${c.verdict.status}` : ""}" aria-live="polite" ${c.verdict ? "" : "hidden"}>${c.verdict ? feedback(c.verdict, q) : ""}</div><div id="auto-next" class="auto-next" hidden><span>Next in 2s</span><div><i></i></div></div><div class="actions">${button("submit", "Check answer", "button primary")}${button("hint", c.hintsUsed >= 3 ? "Solution shown" : c.hintsUsed === 2 ? "Show solution" : c.hintsUsed === 1 ? "Show next hint" : "Need a hint?", "button subtle")}${button("next", c.verdict?.status === "correct" || c.hintsUsed >= 3 ? "Next question →" : "Skip", "text-button next")}</div><div id="hints">${hintContent()}</div>${state.progress.skills[q.primarySkill]?.failureStreak >= 3 ? '<p class="notice">Let’s rebuild the idea. Review the rule, then try the quick checks that come next.</p>' : ""}</div>`;
}
function noteHtml(argument: string) {
  return barsNote(argument)
    .split("$")
    .map((part, i) =>
      i % 2
        ? `<span role="math" aria-label="${esc(speakable(part))}">${convertLatexToMarkup(part)}</span>`
        : esc(part),
    )
    .join("");
}
/** Why the filling is wrong, when it is a mistake that the question knows. */
const tileMessage = (q: Question): string =>
  tileSlip(q, state.session?.current?.tiles?.fill ?? []) ?? UNKNOWN_SLIP;
/** The line under the answer box: what the words in the box do not say. */
function answerMessage(v: Verdict, q: Question) {
  switch (v.status) {
    case "correct":
      return v.note ? noteHtml(v.note.argument) : "";
    case "incorrect": {
      if (q.tiles) return esc(tileMessage(q));
      if (!q.answerKind || !["constant", "exact", "unbounded"].includes(v.feedbackCode)) return "";
      const { lead, text } = incorrectFeedback(q, v.feedbackCode);
      return esc(text || lead);
    }
    default:
      return esc(v.message);
  }
}
function feedback(v: Verdict, q: Question) {
  switch (v.status) {
    case "correct": {
      const correct = "<strong>✓ Correct.</strong>";
      return v.note ? `${correct} ${noteHtml(v.note.argument)}` : correct;
    }
    case "incorrect": {
      if (q.tiles) return esc(tileMessage(q));
      const { lead, text } = incorrectFeedback(q, v.feedbackCode);
      return `<strong>${esc(lead)}</strong>${text ? ` ${esc(text)}` : ""}`;
    }
    default:
      return esc(v.message);
  }
}
/** Keeps an expression inside a sentence on one line: no break around its signs. */
const together = (sentence: string) => sentence.replace(/ ([+−=<>≤≥≠→·]) /g, "\u00a0$1\u00a0");
function hintContent() {
  const c = state.session?.current;
  if (!c?.hintsUsed) return "";
  const q = c.question;
  // The steps of an integral repeat the integral, so their lines are long.
  const show = q.answerKind ? wrappingMath : math;
  // The second sentence of a Derivatives hint is the same for every question, so it stays out (S24).
  const second = q.answerKind && q.hints[1] ? `<p>${esc(together(q.hints[1]))}</p>` : "";
  const solutionStep = ({ text, math: tex }: { text: string; math: string }) => {
    const sentence = `<p>${esc(q.answerKind ? together(text) : text)}</p>`;
    if (!q.answerKind || tex !== q.hintMath) return sentence + show(tex);
    // The formula stands directly above, so it is not shown twice; in Limits its reason still shows.
    return q.limit && text !== q.hints[1] ? sentence : "";
  };
  return `<section class="hint-panel"><p class="eyebrow">${c.hintsUsed >= 3 ? "WORKED SOLUTION" : "HINT"}</p><p>${esc(q.hints[0])}</p>${c.hintsUsed >= 2 ? second + show(q.hintMath) : ""}${c.hintsUsed >= 3 ? q.steps.map((s) => solutionStep(s)).join("") : ""}</section>`;
}
// On a low screen the bank and Check answer go below the edge. The card moves up as far as
// the question stays in view.
function showWholeCard() {
  const last = document.getElementById("submit"),
    head = document.querySelector(".question-head");
  if (!last || last.hidden || !head || !board) return;
  const hidden = last.getBoundingClientRect().bottom + 12 - innerHeight,
    room = head.getBoundingClientRect().top - 8;
  if (hidden > 0 && room > 0) scrollBy({ top: Math.min(hidden, room), behavior: "instant" });
}
let board: TileBoard | undefined;
function mountTiles(c: Current, sheet: TileSheet) {
  if (!fitsSheet(sheet, c.tiles)) c.tiles = emptyTiles(sheet);
  window.mathVirtualKeyboard.hide();
  const right = () => c.verdict?.status === "correct";
  board = tileBoard({
    sheet,
    state: () => c.tiles!,
    open: () => !busy && !replacing && !right(),
    done: right,
    change(next) {
      const edited = next.fill !== c.tiles!.fill;
      c.tiles = next;
      if (edited) {
        delete c.verdict;
        renderAnswerVerdict(true);
      }
      updateControls();
      scheduleSave();
    },
    check: () => void submit(),
    announce(text) {
      document.getElementById("announce")!.textContent = text;
    },
  });
  board.draw();
  // The size of the line comes from the width of its formulas.
  void document.fonts.ready.then(() => {
    board?.refit();
    showWholeCard();
  });
  renderAnswerVerdict();
  mountActivity();
  updateControls();
}
// The keys work wherever the focus is on the page, but not under a dialog.
document.addEventListener("keydown", (event) => {
  const c = state?.session?.current;
  if (!board || !c?.question.tiles || !document.getElementById("tile-answer") || cover || document.querySelector("dialog[open]")) return;
  if ((event.target as Element | null)?.closest?.("input, textarea, select, math-field, summary")) return;
  if (board.key(event)) event.preventDefault();
});
let placeCopies: (() => void) | undefined;
window.addEventListener("resize", () => {
  board?.draw();
  placeCopies?.();
});
function mountInputs() {
  const c = state.session!.current!;
  board = placeCopies = undefined;
  startTyping();
  if (c.question.tiles) return mountTiles(c, c.question.tiles);
  document.querySelectorAll<MathfieldElement>("math-field").forEach((mf, i) => {
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.setAttribute("inputmode", "none");
    mf.value = c.draft[i] ?? "";
    mf.addEventListener("input", () => {
      if (heldScroll) holdScrollAfterKey();
      if (c.verdict?.status === "correct") cancelAutoNext();
      // An edited answer is no longer the one that was checked (a correct one still leads to Next).
      else {
        delete c.verdict;
        renderAnswerVerdict(true);
      }
      activeMathfield = mf;
      c.draft[i] = mf.value;
      scheduleSave();
    });
    // The next key replaces a word that is a whole answer: after DNE, the key ∞ gives ∞ and not DNE∞.
    const replaceWord = () => {
      if (!WHOLE_ANSWER_WORDS.includes(mf.value) || busy || replacing) return;
      mf.value = "";
      mf.mode = "math";
    };
    // Before MathLive reads the key: in the word it writes text, and "oo" would stay two letters.
    mf.addEventListener(
      "keydown",
      (e) => {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) replaceWord();
        if (e.key === "^") mf.smartSuperscript = true;
        noteTyping(mf, e.key);
      },
      true,
    );
    // An arrow at either end of the answer stays in the field.
    mf.addEventListener("move-out", (e) => e.preventDefault());
    mf.addEventListener("beforeinput", (e) => {
      if (busy || replacing) {
        e.preventDefault();
        return;
      }
      // The "diverges" and DNE keys write a whole answer; one press takes it away again.
      if ((e as InputEvent).inputType === "deleteContentBackward" && WHOLE_ANSWER_WORDS.includes(mf.value)) {
        e.preventDefault();
        mf.value = "";
        // The caret stood in the word, so the field still writes text.
        mf.mode = "math";
        mf.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true }));
        return;
      }
      if (/^insert(?!LineBreak)/.test((e as InputEvent).inputType)) replaceWord();
      if ((e as InputEvent).inputType === "insertLineBreak") {
        e.preventDefault();
        if (c.verdict?.status === "correct") void next();
        else void submit();
      }
    });
    // MathLive scrolls the page after almost every key; on an iPhone a superscript or root
    // placeholder was enough to jolt it (task 2026-09-27-iphone-viewport-storage R5).
    // With the phone keyboard open, scroll only when the keyboard really covers the answer.
    mf.onScrollIntoView = () => {
      if (window.mathVirtualKeyboard.visible && matchMedia("(max-width: 700px)").matches) {
        activeMathfield = mf;
        keepAnswerVisible();
      } else mf.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    quietKeyboardSink(mf);
    mf.addEventListener("focus", () => {
      quietKeyboardSink(mf);
      if (c.verdict?.status === "correct") cancelAutoNext();
      activeMathfield = mf;
      requestAnimationFrame(keepAnswerVisible);
      if (matchMedia("(pointer:coarse)").matches)
        window.mathVirtualKeyboard.show();
    });
  });
  window.mathVirtualKeyboard.editToolbar = "none";
  window.mathVirtualKeyboard.layouts = layoutsFor(
    keyboardVars(c.question),
    c.question.domain.functions ?? [],
    c.question.answerKind,
  ) as import("mathlive").VirtualKeyboardLayout[];
  placeCopies = mountCopying({
    question: c.question,
    copy(latex, sum) {
      const field =
        activeMathfield?.isConnected ? activeMathfield : document.querySelector<MathfieldElement>("math-field");
      if (field && !busy && !replacing && c.verdict?.status !== "correct") copyInto(field, latex, sum);
    },
  });
  void document.fonts.ready.then(() => placeCopies?.());
  renderAnswerVerdict();
  mountActivity();
  on("keyboard", () => {
    if (window.mathVirtualKeyboard.visible) window.mathVirtualKeyboard.hide();
    else {
      focusAnswer(false, true);
      window.mathVirtualKeyboard.show();
    }
  });
  updateControls();
}
function updateControls() {
  if (lookAgain && !busy && !replacing) {
    lookAgain = false;
    void catchUp().then(() => {
      // A sign-in that could not finish while the page was busy.
      if (!sync?.account && signedInCookie() !== undefined) checkAccount();
    });
  }
  syncKeyboardControls();
  const c = state.session?.current;
  const correct = c?.verdict?.status === "correct";
  document
    .querySelectorAll<MathfieldElement>("math-field")
    // A focused field made read-only while the keyboard is up makes MathLive close the
    // keyboard and update it a frame later, which throws if the field is gone by then.
    // Keep that field editable; its beforeinput guard blocks edits while busy.
    .forEach((mf) => {
      mf.readonly =
        (busy || replacing) &&
        !(window.mathVirtualKeyboard.visible && mf.hasFocus());
    });
  const s = document.querySelector<HTMLButtonElement>("#submit");
  if (s) {
    s.hidden = correct;
    const unfilled = !!c?.question.tiles && !isFilled(c.tiles?.fill ?? [null]);
    s.className = correct || unfilled ? "button" : "button primary";
    s.disabled = busy || replacing || correct || unfilled;
    s.textContent = busy ? "Checking…" : "Check answer";
  }
  const h = document.getElementById("hint");
  if (h) h.hidden = correct;
  const n = document.getElementById("next");
  if (n) {
    n.className = correct ? "button primary" : "text-button next";
    n.textContent = correct || (c?.hintsUsed ?? 0) >= 3 ? "Next question →" : "Skip";
  }
  for (const id of [
    ...Object.values(START_IDS),
    "again",
    "next",
    "hint",
    "roadmap",
    "signin",
    "account",
    "transfer",
    "restore",
    "reset",
  ]) {
    const b = document.querySelector<HTMLButtonElement>(`#${id}`);
    if (b)
      b.disabled =
        busy || replacing || (id === "hint" && !!c && c.hintsUsed >= 3);
  }
}
/** Shows the first screen and keeps the session (G27). */
function openTopics() {
  if (busy || replacing) return;
  leaveAnswer();
  window.mathVirtualKeyboard.hide();
  showTopics = true;
  render();
  document.querySelector<HTMLElement>(".welcome h2")?.focus();
}
/**
 * Leaves the first screen for the question of a strand that was open, or for a new session.
 * The open question of the other strand waits as it is (S14).
 */
function openStrand(strand: Strand) {
  if (busy || replacing) return;
  const session = openSession(state, strand);
  if (!session) return startSession(strand);
  showSession(state, session);
  showTopics = false;
  panelStrand = undefined;
  render();
  focusAnswer();
  unsaved = true;
  return persist();
}
async function startSession(strand: Strand, keep = false) {
  if (busy || replacing) return;
  cancelAutoNext();
  busy = true;
  updateControls();
  try {
    window.mathVirtualKeyboard.hide();
    const response = await fetch("/practice-config.json", {
      cache: "no-store",
    });
    if (!response.ok) throw Error("Configuration is unavailable.");
    config = validateConfig(await response.json());
    const session: Session = {
      strand,
      config: structuredClone(config),
      completed: 0,
      independent: 0,
      assisted: 0,
      skipped: 0,
      finished: false,
      ...(keep ? { keep } : {}),
    };
    // When the strand has no enabled skill this throws, and the open session stays in front.
    setNext(session);
    showSession(state, session);
    showTopics = false;
    panelStrand = undefined;
    unsaved = true;
    await persist();
    render();
  } finally {
    busy = false;
    updateControls();
    focusAnswer();
  }
}

function setNext(s: Session) {
  try {
    const picked = chooseNext(state.progress, s.config, s.strand, Date.now(), s.keep);
    s.current = {
      ...picked,
      draft: picked.question.answers.map(() => ""),
      hintsUsed: 0,
      recorded: false,
      closed: false,
    };
  } catch (e) {
    if ((e as Error).message !== "PRACTICE_PAUSE") throw e;
    s.finished = true;
    s.current = undefined;
  }
}
async function submit() {
  const s = state.session,
    c = s?.current;
  if (!s || !c || busy || replacing || c.verdict?.status === "correct") return;
  // MathLive may deliver its input event after an immediate Enter key.
  // Grade the visible value, rather than a potentially one-event-old draft.
  const { tiles } = c.question;
  if (tiles) {
    if (!c.tiles || !isFilled(c.tiles.fill)) return;
    c.draft = [tileAnswer(tiles, c.tiles.fill)];
  } else
    c.draft = Array.from(
      document.querySelectorAll<MathfieldElement>("math-field"),
      (field) => field.value,
    );
  const keepKeyboard = window.mathVirtualKeyboard.visible;
  busy = true;
  updateControls();
  try {
    const v = await grader.check(c.question, [...c.draft]);
    if (state.session?.current !== c) return;
    let recorded = false,
      solved = false;
    const kept = await persist(() => {
      const before = !!c.solved,
        last = checkInsOf(state.progress).last;
      c.verdict = v;
      recorded = recordOutcome(state.progress, c, s.config, v);
      solved = !!c.solved && !before;
      if (checkInsOf(state.progress).last !== last) checkInWaits = true;
    });
    if (!kept) return showNewest();
    const good = recorded && v.status === "correct" && c.hintsUsed === 0;
    if (v.status === "correct") playCorrect(good ? (state.progress.streak ?? 0) : 0);
    updateActivity(good, solved);
    const f = document.getElementById("feedback")!;
    f.hidden = false;
    f.className = `feedback ${v.status}`;
    f.innerHTML = feedback(v, c.question);
    renderAnswerVerdict();
    document
      .querySelector(".answer-box")
      ?.classList.toggle("just-correct", v.status === "correct");
  } finally {
    busy = false;
    updateControls();
    // The tiles can be used again after a wrong answer.
    board?.draw();
    const shown = state.session?.current;
    if (shown === c) {
      if (shown.verdict?.status === "correct") {
        document.getElementById("next")?.focus({ preventScroll: true });
        if (keepKeyboard) window.mathVirtualKeyboard.show();
        if (shown.verdict.note) requestAnimationFrame(keepAnswerVisible);
        startAutoNext();
      } else focusAnswer(keepKeyboard, true);
    }
  }
}
async function hint() {
  const s = state.session!,
    c = s.current!;
  if (busy || replacing || c.hintsUsed >= 3) return;
  cancelAutoNext();
  const keepKeyboard = window.mathVirtualKeyboard.visible;
  const shown = document.querySelector("#hints .hint-panel")?.childElementCount ?? 0;
  busy = true;
  updateControls();
  try {
    if (!(await persist(() => recordHint(state.progress, c, s.config))))
      return showNewest();
    updateActivity();
    document.getElementById("hints")!.innerHTML = hintContent();
    observeFormulas();
    const h = document.getElementById("hint")!;
    h.textContent =
      c.hintsUsed === 3
        ? "Solution shown"
        : c.hintsUsed === 2
          ? "Show solution"
          : "Show next hint";
  } finally {
    busy = false;
    updateControls();
    // Keep typing where the student was, with the keyboard up, as Check does.
    if (keepKeyboard && activeMathfield?.isConnected) {
      activeMathfield.focus();
      window.mathVirtualKeyboard.show();
    }
    requestAnimationFrame(() => revealNewHint(shown));
  }
}
async function next() {
  if (busy || replacing || !state.session?.current || state.session.finished)
    return;
  cancelAutoNext();
  const keepKeyboard = window.mathVirtualKeyboard.visible;
  busy = true;
  updateControls();
  try {
    const kept = await persist(() => {
      finishQuestion(state, true);
      if (!state.session!.finished) setNext(state.session!);
    });
    panelStrand = undefined;
    if (!kept) return showNewest();
    leaveAnswer();
    render();
    document
      .querySelector(".practice-card")
      ?.scrollIntoView({ behavior: "instant", block: "start" });
    if (checkInWaits) openCheckIn(true);
    checkInWaits = false;
  } finally {
    busy = false;
    updateControls();
    focusAnswer(keepKeyboard);
  }
}

// Only the first field shows a verdict: it applies to the whole answer, not one component.
const CHECK_MARK =
  '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.5l4 4 8-9"/></svg>';
const VERDICT_HTML: Record<Verdict["status"], string> = {
  correct: `${CHECK_MARK}Correct`,
  incorrect: "! Not quite",
  invalid: "Check your input",
  inconclusive: "Check your input",
};
function renderAnswerVerdict(clear = false) {
  const box = document.querySelector<HTMLElement>(".answer-box");
  const text = box?.querySelector(".answer-verdict");
  if (!box || !text) return;
  const current = state.session?.current;
  const v = clear ? undefined : current?.verdict;
  if (v) box.dataset.verdict = v.status;
  else delete box.dataset.verdict;
  const hasNote = v?.status === "correct" && !!v.note;
  box.toggleAttribute("data-note", hasNote);
  text.innerHTML = v ? VERDICT_HTML[v.status] : "";
  const message = document.getElementById("answer-message");
  if (message) {
    message.innerHTML = v && current ? answerMessage(v, current.question) : "";
    message.hidden = !message.innerHTML;
    message.classList.toggle("is-note", hasNote);
  }
}
// Check / Next, Hint?, Skip and hide keyboard stay usable while MathLive rebuilds its toolbar.
const HIDE_KEYBOARD_ICON =
  // Owner's pick from the icon prototypes (plan T15, option A): same 1.6 stroke and rounding as ⇧.
  '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3" width="19" height="13" rx="2.5"/><path d="M6 7h.01M9.3 7h.01M12.6 7h.01M15.9 7h.01M18 7h.01M6 10h.01M9.3 10h.01M12.6 10h.01M15.9 10h.01M18 10h.01M8 13h8"/><path d="m9 19.5 3 2.5 3-2.5"/></svg>';
const ALT_TIP_SEEN_KEY = "apcalc.keyboardAltTipSeen";
let altTipSeen = (() => {
  try {
    return localStorage.getItem(ALT_TIP_SEEN_KEY) === "true";
  } catch {
    return false;
  }
})();
function markAltTipSeen() {
  altTipSeen = true;
  try {
    localStorage.setItem(ALT_TIP_SEEN_KEY, "true");
  } catch {
    // The in-memory flag still hides the tip for this page session.
  }
  document.querySelectorAll(".kb-alt-tip").forEach((tip) => tip.remove());
}
type KeyboardShiftAccess = typeof window.mathVirtualKeyboard & {
  shiftPressCount: number;
  _shiftPressCount: number;
};
type AltPress = {
  pointerId: number;
  keycap: HTMLElement;
  latex: string;
  x: number;
  y: number;
  timer?: number;
  fired: boolean;
};
type ShiftTap = { pointerId: number; keycap: HTMLElement };
let altPress: AltPress | undefined;
let shiftTap: ShiftTap | undefined;
let altBubble: HTMLElement | undefined;
let altBubbleFadeTimer: number | undefined;
function keyboardShiftAccess() {
  return window.mathVirtualKeyboard as KeyboardShiftAccess;
}
// MathLive sends the command of a key to the field that has the focus. When a tap has taken the
// focus away, the key does nothing; so our keys go to the last field of the answer directly.
const sendToMathLive = window.mathVirtualKeyboard.executeCommand.bind(window.mathVirtualKeyboard);
window.mathVirtualKeyboard.executeCommand = (command) => {
  if (!activeMathfield?.isConnected || !isAnswerKey(command)) return sendToMathLive(command);
  pressKey(activeMathfield, command);
  return true;
};
// MathLive 0.110.0's public setter re-renders keycaps (mathlive.mjs:28949), dropping
// .is-pressed before pointerup can execute the alt command. Keep this write isolated.
function writeShiftCountWithoutRender(count: 0 | 1) {
  const keyboard = keyboardShiftAccess();
  if (!("_shiftPressCount" in keyboard)) return false;
  keyboard._shiftPressCount = count;
  return true;
}
function currentKeyboardVars() {
  const question = state.session?.current?.question;
  return question ? keyboardVars(question) : ["x"];
}
function keycapFromEvent(event: Event, selector: string) {
  return (event.target as Element | null)?.closest?.<HTMLElement>(selector) ?? null;
}
function clearAltBubble(immediate = false) {
  const bubble = altBubble;
  if (!bubble) return;
  clearTimeout(altBubbleFadeTimer);
  altBubbleFadeTimer = undefined;
  if (immediate) {
    bubble.remove();
    altBubble = undefined;
    return;
  }
  bubble.classList.remove("is-visible");
  bubble.classList.add("is-canceling");
  const value = getComputedStyle(bubble).transitionDuration.split(",")[0].trim();
  const amount = Number.parseFloat(value);
  const duration = value.endsWith("ms") ? amount : amount * 1000;
  const remove = () => {
    clearTimeout(altBubbleFadeTimer);
    bubble.removeEventListener("transitionend", onTransitionEnd);
    bubble.remove();
    if (altBubble === bubble) altBubble = undefined;
    altBubbleFadeTimer = undefined;
  };
  const onTransitionEnd = (event: TransitionEvent) => {
    if (event.target === bubble && event.propertyName === "opacity") remove();
  };
  bubble.addEventListener("transitionend", onTransitionEnd);
  if (!duration) remove();
  else altBubbleFadeTimer = window.setTimeout(remove, duration);
}
function showAltBubble(press: AltPress) {
  const keyboard = document.querySelector<HTMLElement>(".ML__keyboard");
  if (!keyboard?.contains(press.keycap)) return;
  clearAltBubble(true);
  const bubble = document.createElement("div");
  bubble.className = "practice-alt-bubble";
  bubble.setAttribute("aria-hidden", "true");
  // Static markup drops \placeholder{}, which left x^▫ showing just "x" (plan R23).
  bubble.innerHTML = convertLatexToMarkup(press.latex.replaceAll("\\placeholder{}", "\\square"));
  document.body.append(bubble);
  const bounds = press.keycap.getBoundingClientRect();
  const width = bubble.getBoundingClientRect().width;
  const halfWidth = width / 2;
  const center = bounds.left + bounds.width / 2;
  const left = Math.max(
    halfWidth + 8,
    Math.min(center, window.innerWidth - halfWidth - 8),
  );
  bubble.style.left = `${left}px`;
  bubble.style.top = `${Math.max(8, bounds.top - 8)}px`;
  altBubble = bubble;
  requestAnimationFrame(() => {
    if (altPress === press && bubble.isConnected) bubble.classList.add("is-visible");
  });
}
function cancelAltPress() {
  const press = altPress;
  if (press?.timer !== undefined) clearTimeout(press.timer);
  altPress = undefined;
  if (press?.fired && keyboardShiftAccess().shiftPressCount === 1)
    writeShiftCountWithoutRender(0);
  clearAltBubble();
}
function onKeyboardPointerDown(event: PointerEvent) {
  if (altPress && event.pointerId !== altPress.pointerId) {
    cancelAltPress();
    shiftTap = undefined;
    return;
  }
  if (altPress) return;

  if (shiftTap && event.pointerId !== shiftTap.pointerId) shiftTap = undefined;
  const shiftKey = keycapFromEvent(event, ".ML__keyboard .practice-shift");
  if (shiftKey) {
    shiftTap = keyboardShiftAccess().shiftPressCount === 0
      ? { pointerId: event.pointerId, keycap: shiftKey }
      : undefined;
    return;
  }
  shiftTap = undefined;

  const keycap = keycapFromEvent(event, ".ML__keyboard .practice-has-alt");
  if (!keycap || keyboardShiftAccess().shiftPressCount !== 0) return;
  const id = [...keycap.classList]
    .find((name) => name.startsWith("practice-key-"))
    ?.slice("practice-key-".length);
  const alternate = id && altFor(id, currentKeyboardVars(), state.session?.current?.question.answerKind);
  if (!alternate) return;

  const press: AltPress = {
    pointerId: event.pointerId,
    keycap,
    latex: alternate.latex,
    x: event.clientX,
    y: event.clientY,
    fired: false,
  };
  altPress = press;
  press.timer = window.setTimeout(() => {
    if (altPress !== press || !press.keycap.isConnected || !window.mathVirtualKeyboard.visible)
      return cancelAltPress();
    if (keyboardShiftAccess().shiftPressCount !== 0) return cancelAltPress();
    press.timer = undefined;
    if (!writeShiftCountWithoutRender(1)) return cancelAltPress();
    press.fired = true;
    showAltBubble(press);
  }, 450);
}
function onKeyboardPointerMove(event: PointerEvent) {
  const press = altPress;
  if (
    !press ||
    press.pointerId !== event.pointerId ||
    press.fired ||
    press.timer === undefined
  )
    return;
  if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) {
    clearTimeout(press.timer);
    press.timer = undefined;
  }
}
function onKeyboardPointerLeave(event: PointerEvent) {
  const related = event.relatedTarget;
  const leftKey = (keycap: HTMLElement) =>
    !(related instanceof Node && keycap.contains(related));
  const press = altPress;
  if (
    press &&
    press.pointerId === event.pointerId &&
    keycapFromEvent(event, ".ML__keyboard .practice-has-alt") === press.keycap &&
    leftKey(press.keycap)
  )
    cancelAltPress();

  if (
    shiftTap &&
    shiftTap.pointerId === event.pointerId &&
    keycapFromEvent(event, ".ML__keyboard .practice-shift") === shiftTap.keycap &&
    leftKey(shiftTap.keycap)
  )
    shiftTap = undefined;
}
function onKeyboardPointerUp(event: PointerEvent) {
  const press = altPress;
  if (press && press.pointerId === event.pointerId) {
    if (press.timer !== undefined) clearTimeout(press.timer);
    const releasedOnKey =
      keycapFromEvent(event, ".ML__keyboard .practice-has-alt") === press.keycap;
    const willInsertAlt =
      press.fired && releasedOnKey && press.keycap.classList.contains("is-pressed");
    altPress = undefined;
    clearAltBubble(willInsertAlt);
    // MathLive's own pointerup (on the key, after this capture listener) reads the count and
    // types the alt. A microtask would run between the two listeners and reset it too early.
    if (press.fired) {
      setTimeout(() => {
        if (willInsertAlt) markAltTipSeen();
        if (keyboardShiftAccess().shiftPressCount === 1)
          writeShiftCountWithoutRender(0);
      });
    }
  }

  const tap = shiftTap;
  if (!tap || tap.pointerId !== event.pointerId) return;
  shiftTap = undefined;
  if (keycapFromEvent(event, ".ML__keyboard .practice-shift") !== tap.keycap) return;
  setTimeout(() => {
    if (
      tap.keycap.isConnected &&
      tap.keycap.classList.contains("is-active") &&
      keyboardShiftAccess().shiftPressCount === 1
    )
      markAltTipSeen();
  });
}
function onKeyboardPointerCancel(event: PointerEvent) {
  if (altPress?.pointerId === event.pointerId) cancelAltPress();
  if (shiftTap?.pointerId === event.pointerId) shiftTap = undefined;
}
// MathLive's render() updates data-tooltip to the alt's name while shifted but leaves
// aria-label on the primary, so a screen reader would announce the wrong key (plan R14).
function syncKeycapNames() {
  document
    .querySelectorAll<HTMLElement>(".ML__keyboard .MLK__keycap[data-tooltip]:not(.practice-enter)")
    .forEach((key) => {
      if (key.getAttribute("aria-label") !== key.dataset.tooltip)
        key.setAttribute("aria-label", key.dataset.tooltip!);
    });
}
function syncKeyboardShiftState() {
  document.querySelectorAll<HTMLElement>(".ML__keyboard .practice-shift").forEach((key) => {
    const keyboard = key.closest<HTMLElement>(".ML__keyboard");
    const pressed =
      key.classList.contains("is-active") || Boolean(keyboard?.classList.contains("is-caps-lock"));
    key.setAttribute("aria-pressed", String(pressed));
  });
}
window.addEventListener("pointerdown", onKeyboardPointerDown, true);
window.addEventListener("pointermove", onKeyboardPointerMove, true);
window.addEventListener("pointerleave", onKeyboardPointerLeave, true);
window.addEventListener("pointerup", onKeyboardPointerUp, true);
window.addEventListener("pointercancel", onKeyboardPointerCancel, true);
// MathLive's keyboard layer is fixed with height: 100%. With Safari's floating address bar on
// an iPhone, that 100% is the large viewport, 13 px taller than what is visible, so the last
// row of keys sat below the screen (task 2026-09-27-iphone-viewport-storage R1). Size the layer
// to the visible height instead.
function syncViewportHeight() {
  document.documentElement.style.setProperty("--practice-viewport-height", `${window.innerHeight}px`);
}
syncViewportHeight();
window.addEventListener("resize", syncViewportHeight);
window.visualViewport?.addEventListener("resize", syncViewportHeight);
// MathLive resets shift on any window mouseup. iOS Safari sends a compatibility mouseup after
// a finger tap even though MathLive cancels pointerdown, so a tap on ⇧ undid itself on release
// (plan R19). Keep that mouseup from reaching MathLive when it follows a touch on the keyboard;
// a mouseup elsewhere still cancels ⇧.
let lastKeyboardTouch = 0;
window.addEventListener(
  "pointerup",
  (event) => {
    if (event.pointerType === "touch" && keycapFromEvent(event, ".ML__keyboard"))
      lastKeyboardTouch = performance.now();
  },
  true,
);
window.addEventListener(
  "mouseup",
  (event) => {
    if (keycapFromEvent(event, ".ML__keyboard") && performance.now() - lastKeyboardTouch < 1000)
      event.stopImmediatePropagation();
  },
  true,
);
window.addEventListener(
  "contextmenu",
  (event) => {
    if ((event.target as Element | null)?.closest?.(".ML__keyboard")) event.preventDefault();
  },
  true,
);
window.mathVirtualKeyboard.addEventListener("geometrychange", () => {
  if (
    !window.mathVirtualKeyboard.visible ||
    window.mathVirtualKeyboard.boundingRect.height === 0
  )
    cancelAltPress();
});
const KEYBOARD_HINT_TOOL = '<button type="button" class="kb-tool" data-act="hint">Hint?</button>';
const KEYBOARD_SKIP_TOOL = '<button type="button" class="kb-tool" data-act="skip">Skip</button>';
const KEYBOARD_ALT_TIP = '<span class="kb-alt-tip" aria-hidden="true">Hold a key or tap ⇧ for more</span>';
const KEYBOARD_HIDE_TOOL = `<button type="button" class="kb-tool kb-hide" data-act="hide" aria-label="Hide keyboard">${HIDE_KEYBOARD_ICON}</button>`;
function syncKeyboardControls() {
  const c = state.session?.current;
  const correct = c?.verdict?.status === "correct";
  document.querySelectorAll<HTMLElement>(".ML__keyboard .practice-enter").forEach((key) => {
    key.textContent = correct ? "Next" : "Check";
    key.setAttribute("aria-label", correct ? "next question" : "check answer");
  });
  document.querySelectorAll<HTMLElement>('.kb-tool[data-act="hint"]').forEach((b) => {
    b.hidden = !c || correct || c.hintsUsed >= 3;
  });
  document.querySelectorAll<HTMLElement>('.kb-tool[data-act="skip"]').forEach((b) => {
    b.hidden = !c || correct;
  });
}
// MathLive rebuilds the keyboard for every question and every show, dropping the buttons.
new MutationObserver(() => {
  let added = false;
  document
    .querySelectorAll<HTMLElement>(".ML__keyboard .MLK__toolbar > .left")
    .forEach((bar) => {
      if (!bar.querySelector('.kb-tool[data-act="hint"]')) {
        bar.insertAdjacentHTML("beforeend", KEYBOARD_HINT_TOOL);
        added = true;
      }
      if (!bar.querySelector('.kb-tool[data-act="skip"]')) {
        bar.insertAdjacentHTML("beforeend", KEYBOARD_SKIP_TOOL);
        added = true;
      }
      const tip = bar.querySelector(".kb-alt-tip");
      if (altTipSeen) tip?.remove();
      else if (!tip) bar.insertAdjacentHTML("beforeend", KEYBOARD_ALT_TIP);
    });
  document
    .querySelectorAll<HTMLElement>(".ML__keyboard .ML__edit-toolbar")
    .forEach((bar) => {
      bar
        .querySelectorAll('.kb-tool[data-act="hint"], .kb-tool[data-act="skip"]')
        .forEach((tool) => tool.remove());
      if (!bar.querySelector('.kb-tool[data-act="hide"]')) {
        bar.insertAdjacentHTML("beforeend", KEYBOARD_HIDE_TOOL);
        added = true;
      }
    });
  if (added) syncKeyboardControls();
  syncKeyboardShiftState();
  syncKeycapNames();
}).observe(document.body, { childList: true, subtree: true });
// Our keys and buttons in the math keyboard are handled here, in the capture phase, and
// hidden from MathLive: when MathLive also processes the tap it runs a command on the
// answer field and updates the keyboard a frame later, which threw once the tap had
// replaced that field (Skip on the last question). Cancelling pointerdown keeps the
// answer focused, as MathLive does for its own keys; a keyboard-initiated click still works.
const KEYBOARD_CONTROL = ".ML__keyboard .practice-enter, .ML__keyboard .kb-tool";
function keyboardControl(event: Event) {
  return (event.target as Element | null)?.closest?.<HTMLElement>(KEYBOARD_CONTROL) ?? null;
}
function runKeyboardControl(target: HTMLElement) {
  // MathLive never sees these taps, so it can't consume a one-shot ⇧; do it here so the
  // next key doesn't type its alt (plan R17). A locked ⇧ (count 2) stays on.
  const keyboard = keyboardShiftAccess();
  if (keyboard.shiftPressCount === 1) keyboard.shiftPressCount = 0;
  const c = state.session?.current;
  if (target.classList.contains("practice-enter")) {
    if (c?.verdict?.status === "correct") void next();
    else void submit();
  } else if (target.dataset.act === "hint") void hint();
  else if (target.dataset.act === "skip") void next();
  else window.mathVirtualKeyboard.hide();
}
let pressedControl: HTMLElement | null = null;
window.addEventListener(
  "pointerdown",
  (event) => {
    const target = keyboardControl(event);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    pressedControl = target;
    target.classList.add("is-pressed");
  },
  true,
);
window.addEventListener(
  "pointerup",
  (event) => {
    const target = keyboardControl(event);
    if (!pressedControl && !target) return;
    event.stopPropagation();
    pressedControl?.classList.remove("is-pressed");
    const pressed = pressedControl;
    pressedControl = null;
    if (target && target === pressed) runKeyboardControl(target);
  },
  true,
);
window.addEventListener(
  "pointercancel",
  () => {
    pressedControl?.classList.remove("is-pressed");
    pressedControl = null;
  },
  true,
);
document.addEventListener("click", (event) => {
  const target = keyboardControl(event);
  // Pointer taps were handled on pointerup; only a keyboard-activated button click remains.
  if (target && (event as MouseEvent).detail === 0) runKeyboardControl(target);
});

/** `kind` is a class of the dialog. It must be there from the start: a class that changes `display` later
 *  would take effect only in the middle of the opening transition. */
function modal(title: string, body: string, kind = "") {
  cancelAutoNext();
  window.mathVirtualKeyboard.hide();
  modalCleanup();
  document.getElementById("modal-root")!.innerHTML =
    `<dialog id="dialog"${kind ? ` class="${kind}"` : ""}><div class="modal-heading"><h2 tabindex="-1">${esc(title)}</h2><button id="close-modal" class="icon-button" aria-label="Close">✕</button></div><div class="modal-body">${body}<p id="modal-error" class="notice" role="status" hidden></p></div></dialog>`;
  const d = document.querySelector<HTMLDialogElement>("#dialog")!;
  d.showModal();
  d.querySelector("h2")?.focus();
  const close = () => {
    modalCleanup();
    modalCleanup = () => {};
    d.close();
    d.remove();
    if (sync?.account) focusAfterDialog();
  };
  on("close-modal", close);
  d.addEventListener("cancel", close);
  return d;
}
function modalError(e: unknown) {
  const el = document.getElementById("modal-error");
  if (!el) {
    // The sheet can close while a slow sign-out is still running.
    showError(e);
    return;
  }
  el.hidden = false;
  el.textContent = (e as Error).message;
}
function inputHelp() {
  modal(
    "A quick input guide",
    `<p>Type formulas with your keyboard, or use the math keyboard on your phone.</p><ul><li>Use <strong>x^2</strong> for powers and <strong>/</strong> for fractions.</li><li>Use parentheses to group: <strong>sin(x^2)</strong>.</li><li><strong>ln</strong> is natural logarithm; <strong>log</strong> uses base 10.</li><li>Use <strong>arcsin</strong>, <strong>arccos</strong> and <strong>arctan</strong> for inverse trig.</li><li>Use a capital <strong>C</strong> for the constant of an antiderivative: <strong>x^2 + C</strong>.</li><li>Use <strong>|x|</strong> for an absolute value. On the math keyboard, hold <strong>(</strong>.</li><li>Type <strong>diverges</strong> when an improper integral has no finite value.</li><li><strong>∞</strong> and <strong>DNE</strong> have their own keys in Limits. For −∞, press <strong>−</strong> and then <strong>∞</strong>.</li><li>All angles are in radians. Enter only the requested expression, without “y =”.</li><li>Use the keyboard arrows to move out of a fraction or exponent.</li></ul><p>Input help does not count as a hint.</p>`,
  );
}
/**
 * The roadmap of the question's strand in a dialog (S3, S16). Opening it is not a hint: it records nothing and leaves
 * the hint ladder as it is. The chart marks no path for the current question (S7).
 */
function openRoadmap() {
  const strand = lastStrand(state);
  const chart = chartById(strand);
  const d = modal(
    `${STRAND_NAMES[strand]} roadmap`,
    `<p>Answer yes or no, or select any box. “The table” means the basic formulas you already know.</p>${renderChart(chart, { side: false })}<p class="roadmap-all"><a href="/roadmap.html">All roadmaps</a></p>`,
    "roadmap-dialog",
  );
  // Name the dialog by its visible heading for assistive technology.
  const heading = d.querySelector<HTMLHeadingElement>(".modal-heading h2");
  if (heading) {
    heading.id = "roadmap-dialog-title";
    d.setAttribute("aria-labelledby", heading.id);
  }
  const root = d.querySelector<HTMLElement>(".rm");
  if (!root) return;
  // The chart measures in its own layout coordinates, so the dialog's opening scale cannot offset
  // the lines: wire it once, and stop it when the dialog closes.
  const wired = wireChart(root, chart);
  modalCleanup = wired.stop;
  wired.reveal();
}
const SEEN_KEY = "apcalc.whatsNewSeen";
/** The last version whose notes were shown; undefined when storage is unavailable. */
function readSeen(): string | null | undefined {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return undefined;
  }
}
function writeSeen(version: string): boolean {
  try {
    localStorage.setItem(SEEN_KEY, version);
    return true;
  } catch {
    return false;
  }
}
function whatsNew(entries: WhatsNewEntry[]) {
  const date = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const d = modal(
    "What’s new",
    `${entries.map((e) => `<section class="whats-new-entry"><h3>${esc(e.title)}</h3><p class="fine">Version ${esc(e.version)} · ${date(e.date)}</p><ul>${e.items.map((item) => `<li>${item}</li>`).join("")}</ul></section>`).join("")}${button("whats-new-done", "Got it", "button primary")}`,
  );
  d.classList.add("whats-new");
  modalCleanup = () =>
    requestAnimationFrame(() => {
      if (!document.querySelector("dialog[open]") && state.session?.current && !state.session.finished) focusAnswer();
    });
  on("whats-new-done", () => document.getElementById("close-modal")?.click());
}
function openTransfer() {
  if (busy || replacing) return;
  modal(
    "Move your progress",
    `<p>${sync?.account ? "" : "No account needed. "}Move a snapshot of your learning and review schedule to another device.</p><div class="transfer-options">${button("export", "Export progress", "button primary")}${button("import", "Import progress", "button subtle")}</div><p class="fine">Your current question and draft stay on this device. Imported progress starts with a new question.</p>`,
  );
  on("export", () => exportView());
  on("import", importView);
}
function signedInNote() {
  return sync?.account
    ? '<p class="notice">You\'re signed in, so your online progress changes too.</p>'
    : "";
}
// Sign-in: a page of the accounts service, which brings the browser back with a session.
// Only the icon on an iPhone Home Screen signs in here: its cookies are not those of Safari.
const fromHomeScreen = () =>
  (navigator as { standalone?: boolean }).standalone === true;
async function startSignIn() {
  if (busy || replacing || !sync || sync.account) return;
  if (fromHomeScreen()) return openSignInForm();
  if (navigator.onLine === false)
    return showError(Error(NO_CONNECTION_MESSAGE));
  clearTimeout(saveTimer);
  await persist();
  location.assign("/api/start?to=practice");
}
function openSignInForm() {
  toldWhy = "";
  signInDialog(async (username, password) => {
    if (!(await upToDate())) return;
    if (sync?.account) return closeAccountDialog("signin");
    try {
      await accounts!.signIn(
        username,
        password,
        { touch: matchMedia("(pointer: coarse)").matches, icon: true },
        () => closeAccountDialog("signin"),
      );
    } catch (error) {
      if (accountDialogName() !== "signin") return showError(error);
      throw Error(signInFailureMessage(error));
    }
  });
}
/** "Is this practice yours?" is open in every tab for as long as the record holds the question. */
function syncQuestion() {
  const account = sync?.account;
  if (!account?.question) return closeAccountDialog("question");
  if (accountDialogName() === "question") return;
  window.mathVirtualKeyboard.hide();
  cancelAutoNext();
  const answer = async (yes: boolean) => {
    restChoices();
    try {
      await accounts!.answer(yes);
    } catch (error) {
      showError(error);
    }
    // The question stays when the answer could not be kept.
    closeAccountDialog("question");
    syncQuestion();
  };
  choiceDialog({
    name: "question",
    title: "Is this practice yours?",
    closable: false,
    text: `<p>Signed in as <strong class="account-who">${esc(account.name)}</strong>. Last practice on this device: ${esc(when(state.progress.updatedAt))}.</p>`,
    choices: [
      { id: "practice-mine", label: "Yes, save it to my account", style: "primary", run: () => answer(true) },
      { id: "practice-not-mine", label: "No", style: "subtle", run: () => answer(false) },
    ],
    note: temporary
      ? "This browser cannot store anything, so with No it is not kept as a backup."
      : "With No, it is kept as a backup on this device until you sign out.",
  });
}
/** The session has ended, or a sign-in did not finish. */
function signInPanel(
  title: string,
  label: string,
  { text = "", note = "", kept }: { text?: string; note?: string; kept?: Progress } = {},
) {
  window.mathVirtualKeyboard.hide();
  choiceDialog({
    name: "signed-out",
    title,
    closable: false,
    text,
    choices: [
      // "Sign in again" leaves the page, and a copy that is only in memory goes with it: the
      // export comes first. It opens above the panel, which stays.
      ...(kept
        ? [{ id: "export-kept", label: "Export that practice", style: "primary" as const, run: () => exportView(kept) }]
        : []),
      {
        id: "sign-in-again",
        label,
        style: kept ? "subtle" : "primary",
        run: () => {
          closeAccountDialog("signed-out");
          return startSignIn();
        },
      },
      {
        id: "without-account",
        label: "Practice without an account",
        style: "subtle",
        run: () => closeAccountDialog("signed-out"),
      },
    ],
    note,
  });
}
/** `unstored`: practice that only this open page still has. */
function signedOutPanel(aside: boolean, unstored?: Progress) {
  document.getElementById("close-modal")?.click();
  signInPanel("You were signed out.", "Sign in again", {
    note: unstored
      ? "Your newest practice is only in this open page, because this browser cannot store it. Export it before you reload or leave."
      : aside
        ? "Your newest practice is kept on this device. Sign in again to save it."
        : "",
    kept: unstored,
  });
}
// Said once: the page asks again at every return, and would say it again.
let toldWhy = "";
function signInFailed(error: unknown) {
  const why = syncErrorText(error);
  if (why === toldWhy) return;
  toldWhy = why;
  signInPanel("Sign-in did not finish.", "Sign in", { text: `<p>${esc(why)}</p>` });
}
/** The session has ended, and what this device holds of the account could not be removed. */
function clearingFailed(toHome: boolean) {
  choiceDialog({
    name: "uncleared",
    title: "You are signed out.",
    closable: false,
    text: "<p>This browser could not clear the saved practice. Free some space, then reload this page.</p>",
    choices: [
      {
        id: "uncleared-done",
        label: toHome ? "Continue" : "OK",
        style: "primary",
        run: async () => {
          restChoices();
          if (await goOver(toHome)) return;
          closeAccountDialog("uncleared");
          signedOutHere(toHome);
        },
      },
    ],
  });
}
/**
 * The session has ended here. On to the second address of the home, which ends the one there and
 * comes straight back; one that does not answer is left out. True: the page is leaving.
 */
async function goOver(toHome: boolean): Promise<boolean> {
  const url = accounts?.wayOver;
  if (!url) return false;
  const there = await answers(new URL(url).origin);
  // Without a network nobody can say, so the page reminds.
  if (there || !(await answers(location.origin))) noteWayOver({ url, toHome });
  if (there) location.assign(url);
  return there;
}
/** The end of a sign-out, without the second address or after it. */
function signedOutHere(toHome: boolean) {
  if (notedWayOver()) signedInThere(false);
  else if (toHome) location.replace("/api/out");
}
/** The second address has not said that it is done. `used`: its value is used up, so only the page there can do it. */
function signedInThere(used: boolean, note = "") {
  const way = notedWayOver();
  if (!way) return;
  const { origin, host } = new URL(way.url);
  choiceDialog({
    name: "second-address",
    title: "Still signed in at another address",
    closable: false,
    text: `<p>You are signed out here, but not at ${esc(host)}.</p>`,
    choices: [
      {
        id: "second-address-out",
        label: "Sign out there too",
        style: "primary",
        run: async () => {
          restChoices();
          if (!(await answers(origin))) return signedInThere(used, "Connect to the internet, then try again.");
          if (used) noteWayOver(undefined);
          location.assign(used ? `${origin}/out` : way.url);
        },
      },
      {
        id: "second-address-skip",
        label: "Not now",
        style: "subtle",
        run: () => {
          noteWayOver(undefined);
          closeAccountDialog("second-address");
          signedOutHere(way.toHome);
        },
      },
    ],
    note,
  });
}
const STILL_SIGNED_IN = {
  blocked: SIGN_OUT_OFFLINE_MESSAGE,
  "too-many": `You are still signed in. ${TOO_MANY_ATTEMPTS_MESSAGE}`,
  unavailable: `You are still signed in. ${UNAVAILABLE_MESSAGE}`,
};
/** A sign-out that the home started, or that `/teacher` asked for. */
async function signOutFromLink(v: string, quiet: boolean) {
  if (!sync?.account && signedInCookie() === undefined)
    return location.replace("/api/out");
  // Only the value of the home signs out without a button, and the server checks it.
  if (v) return runSignOut(v, quiet);
  askSignOut("Sign out?", "Your progress is saved online first, then removed from this device.", undefined, false);
}
function askSignOut(title: string, text: string, v: string | undefined, quiet: boolean) {
  const stay = () => {
    closeAccountDialog("signout");
    checkAccount();
  };
  choiceDialog({
    name: "signout",
    title,
    closable: false,
    text: `<p>${esc(text)}</p>`,
    choices: [
      { id: "signout-now", label: "Sign out", style: "primary", run: () => runSignOut(v, quiet) },
      { id: "signout-stay", label: "Stay signed in", style: "subtle", run: stay },
    ],
  });
}
async function runSignOut(v: string | undefined, quiet: boolean) {
  closeAccountDialog();
  await catchUp();
  choiceDialog({ name: "signing-out", title: "Signing out…", closable: false, choices: [] });
  let outcome: SignOutOutcome;
  try {
    outcome = await signOutHere({ v, quiet });
  } catch (error) {
    closeAccountDialog("signing-out");
    if (signedInCookie() === undefined) return clearingFailed(true);
    return askSignOut("You are still signed in.", (error as Error).message, v, quiet);
  }
  if (outcome === "out") {
    if (!(await goOver(true))) signedOutHere(true);
    return;
  }
  closeAccountDialog("signing-out");
  if (outcome === "uncleared") return clearingFailed(true);
  // "conflict": the sheet with the two copies is open, and the student signs out from the account
  // after the choice. "other": the page has gone on to the account that is signed in now.
  if (outcome === "conflict" || outcome === "other") return;
  // The value did not count, so this button asks nothing less than any other.
  if (outcome === "confirm")
    askSignOut("Sign out?", "Select Sign out to finish.", undefined, false);
  else if (outcome === "changed")
    askSignOut("Still signed in", SIGN_OUT_UNSAVED_MESSAGE, v, quiet);
  else if (outcome === "blocked")
    askSignOut("You are still signed in.", "Connect to the internet, then sign out.", v, quiet);
  else
    askSignOut("You are still signed in.", outcome === "too-many" ? TOO_MANY_ATTEMPTS_MESSAGE : UNAVAILABLE_MESSAGE, v, quiet);
}
/** Practice waits: no answer may change progress between the last online save and the clear. */
async function signOutHere(options: { v?: string; quiet?: boolean } = {}) {
  clearTimeout(saveTimer);
  await persist();
  replacing = true;
  updateControls();
  try {
    return await accounts!.signOut(options);
  } finally {
    replacing = false;
    updateControls();
  }
}
const reminderPage = (account: number): ReminderPage => ({
  account,
  messageOf: syncErrorText,
  signedOut: checkAccount,
  showInstall: () => {
    document.getElementById("close-modal")?.click();
    modal(installTitle(), installHtml(icon));
    on("install-later", () => document.getElementById("close-modal")?.click());
  },
});
function openAccountSheet() {
  const account = sync?.account;
  if (!account || busy || replacing) return;
  uncover();
  const hidden = ownPlace?.account === account.id ? ownPlace.hidden : null,
    lastSaved =
    account.mark && account.mark.revision > 0
      ? when(account.mark.updatedAt)
      : "Nothing to save yet";
  const classes = account.classes.map((c) => c.name).join(", ");
  modal(
    "Your account",
    `<div class="account-sheet"><dl class="account-facts"><div><dt>Name</dt><dd>${esc(account.name)}</dd></div>${classes ? `<div><dt>Class</dt><dd>${esc(classes)}</dd></div>` : ""}<div><dt>Status</dt><dd><span class="status-dot" id="account-sheet-dot" data-status="${syncStatus}" aria-hidden="true"></span><span id="account-sheet-status">${esc(statusLabel(syncStatus, syncMessage))}</span></dd></div><div><dt>Last online save</dt><dd>${esc(lastSaved)}</dd></div>${reminderHtml()}${hidden === null ? "" : nameSwitchHtml(hidden)}</dl>${reminderErrorHtml}${nameErrorHtml}<p>Signing out saves your progress online, then removes it from this device.</p>${button("signout", "Sign out", "button subtle")}</div>`,
  );
  startReminder(reminderPage(account.id));
  startNameSwitch({
    account: account.id,
    messageOf: syncErrorText,
    signedOut: checkAccount,
    changed: (nowHidden) => {
      if (ownPlace?.account !== account.id) return;
      ownPlace = { account: account.id, place: null, hidden: nowHidden };
      showPlace();
      // The service knows the place.
      if (!nowHidden) void sync?.syncNow();
    },
  });
  on("signout", async () => {
    if (busy || replacing) return;
    const signOutButton = document.getElementById("signout") as HTMLButtonElement;
    signOutButton.disabled = true;
    signOutButton.textContent = "Signing out…";
    const still = (error: unknown) => {
      modalError(error);
      signOutButton.textContent = "Sign out";
      signOutButton.disabled = false;
      signOutButton.focus();
    };
    if (!(await upToDate())) return;
    let outcome: SignOutOutcome;
    try {
      outcome = await signOutHere();
    } catch (error) {
      return still(error);
    }
    // The sheet with the two copies has taken this one's place.
    if (outcome === "conflict") return;
    if (outcome === "changed" || outcome === "confirm" || outcome === "blocked" || outcome === "too-many" || outcome === "unavailable") {
      return still(Error(outcome === "changed" ? SIGN_OUT_UNSAVED_MESSAGE : STILL_SIGNED_IN[outcome === "confirm" ? "unavailable" : outcome]));
    }
    // Until it is clear where the browser goes, "Signing out…" stays.
    if (outcome === "out" && (await goOver(false))) return;
    document.getElementById("close-modal")?.click();
    render();
    if (outcome === "uncleared") clearingFailed(false);
    else signedOutHere(false);
  });
}
/** The two copies side by side; which one is newer is not said (F37.3). */
function copiesHtml(device: Progress, online: ConflictCopy) {
  const onlineWhen = online.updatedAt === null ? "Unknown" : when(online.updatedAt);
  return `<div class="conflict-copies"><section class="conflict-copy"><h3>This device</h3><p>Last practice: ${esc(when(device.updatedAt))}</p><p>${levelsText(device)}${Object.keys(device.skills).length} skills started</p></section><section class="conflict-copy"><h3>Online copy</h3><p>Last practice: ${esc(onlineWhen)}</p><p>${levelsText(online.progress)}${Object.keys(online.progress.skills).length} skills started</p></section></div>`;
}
const otherCopyNote = () =>
  temporary
    ? "This browser cannot store anything, so the other copy is not kept."
    : "The other copy is kept as a local backup until you sign out. Restore backup brings it back.";
function openConflict(online: ConflictCopy) {
  const local = state.progress;
  // The choice is for this sign-in only; another tab can change the student.
  const student = sync?.account,
    sameStudent = () => sync?.account === student;
  modal(
    "Two copies of your progress",
    `<p>This device and the online copy both changed since the last sync. Choose the copy to keep.</p>${copiesHtml(local, online)}<div class="conflict-actions">${button("use-online", "Use the online copy", "button primary")}${button("keep-local", "Keep this device's copy", "button subtle")}</div><p class="fine">${otherCopyNote()}</p>`,
  );
  const close = () => document.getElementById("close-modal")?.click();
  const disableChoices = () => {
    for (const id of ["use-online", "keep-local"]) {
      const choice = document.getElementById(id) as HTMLButtonElement | null;
      if (choice) choice.disabled = true;
    }
  };
  on("use-online", async () => {
    disableChoices();
    close();
    if (!(await upToDate()) || !sameStudent()) return;
    try {
      await sync!.useOnlineCopy(online);
    } catch (error) {
      showError(Error(syncErrorText(error)));
    }
  });
  on("keep-local", async () => {
    disableChoices();
    close();
    if (!(await upToDate()) || !sameStudent()) return;
    try {
      if (!temporary) await saveBackup(online.progress, sameStudent);
      if (!sameStudent()) return;
      await sync!.keepLocalCopy(online);
    } catch (error) {
      showError(Error(syncErrorText(error)));
    }
  });
}
/** Practice that was set aside on this device differs from the online copy (F37). */
function chooseSetAside(online: ConflictCopy, device: Progress, name: string) {
  document.getElementById("close-modal")?.click();
  return new Promise<"online" | "device" | "later">((resolve) => {
    let choice: "online" | "device" | "later" = "later";
    const pick = (picked: typeof choice) => () => {
      choice = picked;
      closeAccountDialog("set-aside");
    };
    choiceDialog({
      name: "set-aside",
      title: "Two copies of your progress",
      text: `<p>Signed in as ${esc(name)}. Practice that was kept on this device differs from the online copy. Choose the copy to keep.</p>${copiesHtml(device, online)}`,
      choices: [
        { id: "use-online", label: "Use the online copy", style: "primary", run: pick("online") },
        { id: "keep-local", label: "Keep this device's copy", style: "subtle", run: pick("device") },
      ],
      note: otherCopyNote(),
      closed: () => resolve(choice),
    });
  });
}
const STORAGE_TIMEOUT_MS = 5000;
const storedAccount = accountStorage(
  {
    sync: () => sync!,
    state: () => state,
    config: () => config,
    temporary: () => temporary,
    stopStoring: () => {
      temporary = true;
      temporaryNote =
        "This browser could not update its saved data (its storage is full or refused). This page saves nothing on this device. Free some space, then reload.";
      // Before the first screen there is no notice yet; drawing the page shows it.
      const el = document.getElementById("notice");
      if (el) {
        el.textContent = temporaryNote;
        el.hidden = false;
      }
    },
    goOnWith,
    takeOver,
    hold: () => {
      const was = replacing;
      replacing = true;
      clearTimeout(saveTimer);
      return () => (replacing = was);
    },
  },
  STORAGE_TIMEOUT_MS,
);
const accountPage: AccountPage = {
  ...storedAccount,
  leave: async (record, ended) => {
    const left = await storedAccount.leave(record, ended);
    // Not when another account is signed in by now: the address can be its own.
    if (signedInCookie() === undefined) void dropAddress().catch(() => {});
    return left;
  },
  refresh: catchUp,
  choose: chooseSetAside,
  signedOut: signedOutPanel,
  failed: signInFailed,
  render: () => render(),
  // Without an open question the card says whether the work is online, so it is drawn too.
  showAccount: () => (!state.session || showTopics ? render() : showAccount()),
};
/** `kept`: the practice that the panel after an ended session offers, in place of this page's. */
async function exportView(kept?: Progress) {
  try {
    if (!kept) {
      await catchUp();
      await persist();
    }
    const code = encodeProgress(makePortableProgress(kept ?? state.progress)),
      frames = splitIntoQrFrames(code);
    modal(
      "Export progress",
      `<p>Copy the code, or scan ${frames.length === 1 ? "the QR code" : "each numbered QR code"} on your other device.</p><label class="answer-label">Progress code<textarea id="export-code" readonly rows="3">${code}</textarea></label>${button("copy-code", "Copy code", "button primary")}<p id="copy-status" role="status"></p><div class="qr-wrap"><canvas id="qr"></canvas><p id="qr-label"></p><a id="save-qr" class="text-button" download="ap-calculus-progress.png">Save QR image</a><div class="qr-controls">${button("qr-prev", "← Previous", "button subtle")}${button("qr-next", "Next →", "button subtle")}</div></div><p class="fine">This is a snapshot, not a live sync. Export again after practicing. Anyone with the code can read this learning progress.</p>`,
    );
    on("copy-code", async () => {
      try {
        await navigator.clipboard.writeText(code);
        document.getElementById("copy-status")!.textContent = "Copied.";
      } catch {
        (
          document.getElementById("export-code") as HTMLTextAreaElement
        ).select();
        document.getElementById("copy-status")!.textContent =
          "Select and copy the code above.";
      }
    });
    let index = 0;
    const draw = async () => {
      await QRCode.toCanvas(document.getElementById("qr"), frames[index], {
        scale: 5,
        margin: 4,
        errorCorrectionLevel: qrErrorCorrection(frames[index]),
      });
      const canvas = document.getElementById("qr") as HTMLCanvasElement;
      canvas.style.removeProperty("width");
      canvas.style.removeProperty("height");
      const download = document.getElementById("save-qr") as HTMLAnchorElement;
      download.href = (
        document.getElementById("qr") as HTMLCanvasElement
      ).toDataURL("image/png");
      download.download = `ap-calculus-progress-${index + 1}.png`;
      document.getElementById("qr-label")!.textContent =
        frames.length === 1
          ? "Scan to move your progress"
          : `QR ${index + 1} of ${frames.length}`;
    };
    on("qr-prev", async () => {
      index = (index + frames.length - 1) % frames.length;
      await draw();
    });
    on("qr-next", async () => {
      index = (index + 1) % frames.length;
      await draw();
    });
    document.querySelector<HTMLElement>(".qr-controls")!.hidden =
      frames.length === 1;
    await draw();
  } catch (e) {
    modalError(e);
  }
}
function importView() {
  modal(
    "Import progress",
    `<p>Paste a progress code, scan QR codes, or choose QR images. You can review the snapshot before replacing anything.</p><label class="answer-label">Progress code<textarea id="import-code" rows="4" placeholder="DSP2.…"></textarea></label>${button("preview-import", "Review import", "button primary")}<div class="scan-actions">${button("scan", "Scan with camera", "button subtle")}<label class="button subtle file-label">Choose QR images<input id="qr-file" type="file" accept="image/*" multiple></label></div><video id="video" playsinline muted hidden></video><p id="scan-status" role="status"></p><div id="import-preview"></div>`,
  );
  let collector = new QrCollector();
  let stream: MediaStream | undefined,
    raf = 0,
    active = false,
    closed = false,
    revision = 0;
  const stopScan = () => {
    active = false;
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((t) => t.stop());
    stream = undefined;
    const video = document.getElementById("video");
    if (video) video.hidden = true;
  };
  modalCleanup = () => {
    closed = true;
    revision++;
    stopScan();
  };
  const clearPreview = () => {
    document.getElementById("import-preview")!.innerHTML = "";
  };
  document.getElementById("import-code")!.addEventListener("input", () => {
    revision++;
    stopScan();
    collector = new QrCollector();
    clearPreview();
  });
  const preview = (code: string) => {
    clearPreview();
    try {
      const canonicalCode = code.trim();
      const p = decodeProgress(canonicalCode);
      showImportPreview(p, canonicalCode);
    } catch (e) {
      modalError(e);
    }
  };
  const frame = (data: string, inputRevision: number) => {
    if (closed || inputRevision !== revision) return;
    clearPreview();
    try {
      const result = collector.add(data);
      document.getElementById("scan-status")!.textContent =
        `Collected ${result.received} of ${result.total} QR codes.`;
      if (result.code) {
        stopScan();
        preview(result.code);
      }
    } catch (e) {
      modalError(e);
    }
  };
  on("preview-import", () => {
    revision++;
    stopScan();
    preview(
      (document.getElementById("import-code") as HTMLTextAreaElement).value,
    );
  });
  document
    .getElementById("qr-file")!
    .addEventListener("change", async (event) => {
      const inputRevision = ++revision;
      stopScan();
      clearPreview();
      for (const file of Array.from(
        (event.target as HTMLInputElement).files ?? [],
      )) {
        try {
          if (file.size > 10 * 1024 * 1024)
            throw Error("Choose an image smaller than 10 MB.");
          const bitmap = await createImageBitmap(file);
          if (closed || inputRevision !== revision) {
            bitmap.close();
            return;
          }
          const canvas = document.createElement("canvas"),
            scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
          canvas.width = Math.round(bitmap.width * scale);
          canvas.height = Math.round(bitmap.height * scale);
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          bitmap.close();
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height),
            qr = jsQR(pixels.data, pixels.width, pixels.height);
          if (qr) frame(qr.data, inputRevision);
          else throw Error("No QR code found in this image.");
        } catch (e) {
          if (!closed && inputRevision === revision) modalError(e);
        }
      }
    });
  on("scan", async () => {
    const inputRevision = ++revision;
    stopScan();
    clearPreview();
    active = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "Camera scanning needs HTTPS. Paste your code or choose QR images instead.",
        );
      const acquired = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (closed || inputRevision !== revision) {
        acquired.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = acquired;
      const video = document.getElementById("video") as HTMLVideoElement;
      video.hidden = false;
      video.srcObject = stream;
      await video.play();
      if (closed || inputRevision !== revision) {
        acquired.getTracks().forEach((t) => t.stop());
        return;
      }
      const canvas = document.createElement("canvas"),
        ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      let last = 0;
      const scan = (time: number) => {
        if (!active || closed || inputRevision !== revision) return;
        if (time - last > 250 && video.videoWidth) {
          last = time;
          canvas.width = 640;
          canvas.height = Math.round(
            (640 * video.videoHeight) / video.videoWidth,
          );
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height),
            qr = jsQR(pixels.data, pixels.width, pixels.height);
          if (qr) frame(qr.data, inputRevision);
        }
        if (active) raf = requestAnimationFrame(scan);
      };
      raf = requestAnimationFrame(scan);
    } catch {
      if (closed || inputRevision !== revision) return;
      stopScan();
      modalError(
        Error(
          "Camera access is unavailable. Paste your code or choose QR images instead.",
        ),
      );
    }
  });
}
/** The open level of each strand that has progress (S24), before the count of skills. */
function levelsText(p: Progress) {
  const levels = STRANDS.filter((strand) => hasPractice(p, strand)).map(
    (strand) => `${STRAND_NAMES[strand]} Level ${p.unlocked[strand]}`,
  );
  return levels.length ? `Unlocked through ${levels.join(" and ")} · ` : "";
}
function showImportPreview(p: PortableProgress, id: string, resume = false) {
  const existing = state.progress.updatedAt;
  const disabled = disabledSkills(config);
  const skills = SKILLS.filter((skill) => !disabled.includes(skill.id));
  const basicPassedCount = skills.filter((skill) =>
    basicPassed(p, config, skill.id),
  ).length;
  const ready = skills.filter((skill) => isReady(p.skills[skill.id])).length;
  document.getElementById("import-preview")!.innerHTML =
    `<section class="hint-panel"><h3>Review this snapshot</h3><p>Exported: ${esc(new Date(p.exportedAt).toLocaleString())}</p><p>${levelsText(p)}${Object.keys(p.skills).length} skills started</p><p>Basic passed ${basicPassedCount} · Ready ${ready}</p><p>${p.streak ?? 0} in a row · ${todayCount(p)} solved today${daysInRow(p) ? ` · Day ${daysInRow(p)}` : ""}</p>${p.updatedAt < existing ? '<p class="notice">This snapshot has older learning activity than this device. Importing will replace your current progress.</p>' : ""}<p>Your current progress will be saved as a local backup. The two histories will not be merged.</p>${signedInNote()}${button("confirm-import", "Replace with this progress", "button primary")}</section>`;
  on("confirm-import", async () => {
    if (!(await upToDate())) return;
    replacing = true;
    updateControls();
    try {
      clearTimeout(saveTimer);
      if (temporary)
        throw Error(
          "Local storage is unavailable. Import cannot safely replace progress.",
        );
      await saveState(state);
      goOnWith(await replaceState(p, id));
      sync?.localSaved();
      modalCleanup();
      render();
    } catch (e) {
      modalError(e);
    } finally {
      replacing = false;
      updateControls();
    }
    if (resume && state.lastImportedId === id) await startSession(lastStrand(state));
  });
}
async function confirmRestore() {
  if (busy || replacing) return;
  const account = sync?.account;
  // The copy that the student of this account chose against is offered to that account only.
  const other =
    !temporary && !!account && (await hasKeptCopy(account.id).catch(() => false));
  const backup = !other || (await hasBackup().catch(() => true));
  modal(
    "Restore your local backup?",
    `<p>This replaces the current learning state with the last local backup. You can restore again to switch back.</p>${signedInNote()}<div class="conflict-actions">${backup ? button("confirm-restore", "Restore backup", "button primary") : ""}${other ? button("restore-other", "Restore the copy you did not choose", backup ? "button subtle" : "button primary") : ""}</div>`,
  );
  const restore = (from: () => Promise<AppState>) => async () => {
    if (!(await upToDate())) return;
    replacing = true;
    updateControls();
    try {
      clearTimeout(saveTimer);
      if (temporary)
        throw Error(
          "Local storage is unavailable. Restore cannot safely replace progress.",
        );
      await saveState(state);
      goOnWith(await from());
      sync?.localSaved();
      render();
    } catch (e) {
      modalError(e);
    } finally {
      replacing = false;
      updateControls();
    }
  };
  on("confirm-restore", restore(restoreBackup));
  on("restore-other", restore(() => restoreKept(account!.id)));
}
function confirmReset() {
  if (busy || replacing) return;
  modal(
    "Start fresh?",
    `<p>This resets learning progress on this device. A local backup will be kept. You can export a progress code first.</p>${signedInNote()}${button("confirm-reset", "Reset this device", "button danger")}`,
  );
  on("confirm-reset", async () => {
    if (!(await upToDate())) return;
    replacing = true;
    updateControls();
    try {
      clearTimeout(saveTimer);
      if (temporary)
        throw Error(
          "Local storage is unavailable. Reset cannot safely replace progress.",
        );
      const fresh: AppState = { version: 1, progress: freshProgress(config) };
      await saveState(state);
      await resetState(fresh);
      goOnWith(fresh);
      sync?.localSaved();
      render();
    } catch (e) {
      modalError(e);
    } finally {
      replacing = false;
      updateControls();
    }
  });
}
window.addEventListener("pagehide", () => {
  clearTimeout(saveTimer);
  void persist();
  sync?.flush();
});
function loadStateWithin(ms: number) {
  return Promise.race([
    loadState(),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(Error("Opening saved progress timed out.")), ms),
    ),
  ]);
}
// Resolves only if the student chooses to continue without saving; Reload reloads the page.
function chooseAfterStorageFailure() {
  return new Promise<void>((resolve) => {
    app.innerHTML = `<main class="boot-error"><h1>We couldn’t open your saved progress.</h1><p>This sometimes happens in Safari. Reloading the page usually fixes it. Your saved progress has not been changed.</p><div class="boot-actions">${button("reload-page", "Reload", "button primary")}${button("continue-unsaved", "Continue without saving", "text-button")}</div></main>`;
    on("reload-page", () => location.reload());
    on("continue-unsaved", () => resolve());
  });
}
async function boot() {
  const progressLink = location.hash.startsWith("#progress=")
    ? location.href
    : undefined;
  // What the accounts service asks of the page when it sends the browser back here.
  const asked = new URLSearchParams(location.search),
    signOutValue = asked.get("signout"),
    quiet = asked.get("quiet") === "1",
    signInFailed = asked.get("signin") === "again",
    left = asked.get("left");
  if (progressLink || signOutValue !== null || signInFailed || left !== null)
    history.replaceState(null, "", location.pathname);
  // Back from the second address of the home. A new sign-in or sign-out makes the note old.
  const wayOver = notedWayOver();
  if (left === "1" || signOutValue !== null || signedInCookie() !== undefined) noteWayOver(undefined);
  if (left === "1" && wayOver?.toHome) return location.replace("/api/out");
  try {
    const response = await fetch("/practice-config.json", {
      cache: "no-store",
    });
    if (!response.ok) throw Error("Practice configuration is unavailable.");
    config = validateConfig(await response.json());
    let saved: AppState | undefined;
    const fresh = (): AppState => ({ version: 1, progress: freshProgress(config) });
    try {
      saved = await loadStateWithin(STORAGE_TIMEOUT_MS);
      // Fire and forget: asking for persistence must not delay the first render.
      void requestPersistentStorage();
    } catch {
      // On an iPhone, opening storage sometimes hangs or fails until the page is reloaded; ask
      // for a reload rather than silently practising without saving (task
      // 2026-09-27-iphone-viewport-storage G1).
      await chooseAfterStorageFailure();
      temporary = true;
    }
    if (saved) {
      if (saved.version !== 1)
        throw Error(
          "This saved progress uses an unsupported version. It has not been changed.",
        );
      const result = validateLocalState(saved);
      state = result.state;
      if (result.migrated && !temporary)
        state = (await commitMigration(saved, state)) ?? fresh();
    } else state = fresh();
    let savedAccount: AccountRecord | undefined;
    if (!temporary) {
      try {
        savedAccount = await loadAccount();
      } catch {
        savedAccount = undefined;
      }
    }
    sync = createSyncController({
      host: {
        getState: () => state,
        refresh: refreshMark,
        replaceState: replaceLocalState,
        saveAccount: storedAccount.save,
        setStatus: setSyncStatus,
        openConflict,
        ended: () => accounts!.ended(),
        otherAccount: () => accounts!.otherAccount(),
        render,
      },
      initialAccount: savedAccount,
    });
    accounts = createAccountState({ sync, page: accountPage });
    syncStatus = sync.status;
    syncMessage = sync.statusMessage;
    // Before the first screen: an account whose session is gone shows nothing of its progress.
    let uncleared = false;
    if (signOutValue !== null && signedInCookie() === undefined)
      uncleared = (await accounts.signOut()) === "uncleared";
    else await accounts.dropIfGone();
    render();
    const seen = readSeen();
    // New learners have nothing to compare against; returning ones see notes newer than their last visit.
    if (seen !== undefined) {
      if (!saved) writeSeen(WHATS_NEW[0].version);
      else if (!progressLink) {
        const unseen = unseenEntries(WHATS_NEW, seen);
        if (unseen.length && writeSeen(WHATS_NEW[0].version)) whatsNew(unseen);
      }
    }
    if (progressLink) {
      try {
        const code = new QrCollector().add(progressLink).code;
        if (!code) throw Error("This progress link is incomplete.");
        const snapshot = decodeProgress(code);
        // Any existing local state gets explicit replacement confirmation.
        if (saved || temporary) {
          importView();
          showImportPreview(snapshot, code, true);
        } else {
          state = await replaceState(snapshot, code);
          await startSession(lastStrand(state));
        }
      } catch (error) {
        importView();
        modalError(error);
      }
    }
    if (uncleared) clearingFailed(true);
    else if (signOutValue !== null) await signOutFromLink(signOutValue, quiet);
    else {
      // Another tab can have saved while this one was starting; then the sync has decided nothing.
      void accounts.check().then(catchUp).catch(showError);
      if (sync.account && signedInCookie() !== undefined) void followClock(sync.account.id).catch(() => {});
      if (signInFailed && !sync.account)
        signInPanel("Sign-in did not finish.", "Sign in", { text: "<p>Nothing on this device has changed. Try again.</p>" });
      else if (!sync.account) signedInThere(left === "0");
    }
  } catch (e) {
    app.innerHTML = `<main class="boot-error"><h1>We couldn’t open practice.</h1><p>${esc((e as Error).message)}</p><p>Your saved progress has not been changed.</p><button onclick="location.reload()">Try again</button></main>`;
  }
}
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#progress=")) location.reload();
});
void boot();
