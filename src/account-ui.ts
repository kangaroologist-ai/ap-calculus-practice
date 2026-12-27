// The dialogs of the account: the form, the question, the panels. They are in a root of their
// own, outside the page, so that drawing the page again leaves an open one as it is.
import { esc } from "./formula";

interface Choice {
  id: string;
  label: string;
  style: "primary" | "subtle";
  run(): unknown;
}
interface DialogSpec {
  // Tells the dialogs apart, so that one can be closed without closing another.
  name: string;
  title: string;
  body: string;
  // Without this the dialog has no close button and Escape does nothing.
  closable?: boolean;
  closed?(): void;
  className?: string;
}

let open: { spec: DialogSpec; element: HTMLDialogElement } | undefined;

export const accountDialogName = () => open?.spec.name;

export function closeAccountDialog(name?: string) {
  if (!open || (name && open.spec.name !== name)) return;
  const { spec, element } = open;
  open = undefined;
  element.close();
  element.remove();
  spec.closed?.();
  afterClose();
}
/** The page puts the focus back: what had it before the dialog can be drawn anew since. */
let afterClose = () => {};
export const onAccountDialogClosed = (run: () => void) => void (afterClose = run);

function accountDialog(spec: DialogSpec): HTMLDialogElement {
  closeAccountDialog();
  const element = document.createElement("dialog");
  element.id = "account-dialog";
  element.className = spec.className ?? "";
  element.setAttribute("aria-labelledby", "account-title");
  element.innerHTML = `<div class="modal-heading"><h2 id="account-title" tabindex="-1">${esc(spec.title)}</h2>${spec.closable === false ? "" : '<button type="button" class="icon-button account-close" aria-label="Close">✕</button>'}</div><div class="modal-body">${spec.body}</div>`;
  document.body.append(element);
  open = { spec, element };
  element.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (spec.closable !== false) closeAccountDialog(spec.name);
  });
  // A second Escape closes a dialog in some browsers whatever "cancel" said.
  element.addEventListener("close", () => {
    if (open?.element === element) element.showModal();
  });
  element
    .querySelector(".account-close")
    ?.addEventListener("click", () => closeAccountDialog(spec.name));
  element.showModal();
  element.querySelector("h2")!.focus();
  return element;
}

/** A dialog with up to two buttons; `note` is the small line under them. */
export function choiceDialog({
  text = "",
  choices,
  note = "",
  ...spec
}: Omit<DialogSpec, "body"> & {
  text?: string;
  choices: Choice[];
  note?: string;
}) {
  const element = accountDialog({
    ...spec,
    body: `${text}${choices.length ? `<div class="conflict-actions">${choices.map((c) => `<button type="button" id="${c.id}" class="button ${c.style}">${esc(c.label)}</button>`).join("")}</div>` : ""}${note ? `<p class="fine">${esc(note)}</p>` : ""}`,
  });
  // Read out after the title, which has the focus.
  const lines = Array.from(element.querySelectorAll(".modal-body > p"));
  lines.forEach((line, index) => (line.id = `account-text-${index}`));
  if (lines.length)
    element.setAttribute("aria-describedby", lines.map((line) => line.id).join(" "));
  for (const choice of choices)
    element
      .querySelector(`#${choice.id}`)!
      .addEventListener("click", () => void choice.run());
  return element;
}

/** The buttons of the open dialog rest while one of them does its work. */
export function restChoices() {
  open?.element
    .querySelectorAll<HTMLButtonElement>(".conflict-actions .button")
    .forEach((button) => (button.disabled = true));
}

/**
 * The form inside the page, for the icon on an iPhone Home Screen. `submit` throws with the
 * message to show; it closes the dialog itself when the password was right.
 */
export function signInDialog(
  submit: (username: string, password: string) => Promise<void>,
) {
  const element = accountDialog({
    name: "signin",
    title: "Sign in",
    className: "signin-sheet",
    body: `<form id="signin-form" novalidate><label class="answer-label login-label" for="signin-username">Username</label><input id="signin-username" name="username" class="login-input" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-describedby="signin-error"><label class="answer-label login-label" for="signin-password">Password</label><div class="password-row"><input id="signin-password" name="password" class="login-input" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="signin-error"><button type="button" id="signin-show" class="text-button" aria-label="Show password">Show</button></div><p id="signin-error" class="fine login-error" role="alert"></p><p class="fine">Signing in saves your progress online so you can continue on any device. Your teachers can see your name and your progress.</p><button type="submit" id="signin-submit" class="button primary">Sign in</button></form><p class="fine">You can also practice without signing in.</p>`,
  });
  const form = element.querySelector("form")!,
    username = element.querySelector<HTMLInputElement>("#signin-username")!,
    password = element.querySelector<HTMLInputElement>("#signin-password")!,
    show = element.querySelector<HTMLButtonElement>("#signin-show")!,
    button = element.querySelector<HTMLButtonElement>("#signin-submit")!,
    errorLine = element.querySelector("#signin-error")!;
  const invalid = (...wrong: HTMLInputElement[]) => {
    for (const input of [username, password])
      if (wrong.includes(input)) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
  };
  show.addEventListener("click", () => {
    const hidden = password.type === "password";
    password.type = hidden ? "text" : "password";
    show.textContent = hidden ? "Hide" : "Show";
    show.setAttribute("aria-label", hidden ? "Hide password" : "Show password");
    password.focus();
  });
  for (const input of [username, password])
    input.addEventListener("input", () => {
      invalid();
      errorLine.textContent = "";
    });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    // One request for one press; Enter comes here too.
    if (button.disabled) return;
    errorLine.textContent = "";
    if (!username.value.trim() || !password.value) {
      errorLine.textContent = "Enter your username and password.";
      const empty = [username, password].filter((input) => !(input === username ? input.value.trim() : input.value));
      invalid(...empty);
      empty[0]?.focus();
      return;
    }
    button.disabled = true;
    button.textContent = "Signing in…";
    void submit(username.value, password.value)
      .catch((error) => {
        errorLine.textContent = (error as Error).message;
        invalid(username, password);
        password.focus();
      })
      .finally(() => {
        button.disabled = false;
        button.textContent = "Sign in";
      });
  });
  username.focus();
}
