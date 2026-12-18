# Common brief for the reading workers of a bootstrap

Goal: draft the sections of a standing Spec for one code area of this project. The lead joins the drafts into the standing Spec, the one document that says what the project does now (requirements and flows of all features). Your draft feeds that file, so each line must be checkable.

Project: `/Users/kangaroologist/Developer/ap-calculus-practice`, an adaptive AP Calculus derivative-practice web app (TypeScript, Vite, Cloudflare Pages Functions and D1), version 1.4.0. Read the working tree as it is: branch `main`, commit `7b971bf`.

## Rules

- Read-only. Change no file in the project and run no git command that changes state. Write only your draft file (path in your own brief).
- Do not read `node_modules/`, `dist/`, `artifacts/`, `.wrangler/`, the image files, or `docs/reviews/2026-12-18-practice-strands/` except your own draft. Do not open a browser and make no network call. Do not run the app or the tests.
- The code decides what the product does now. `README.md` (Chinese), `help.html`, `docs/design/DESIGN.md`, `docs/acceptance.md` and the task documents under `docs/reviews/<date>-<slug>/plan.md` are sources for intent, history and rejected options. The owner asked that the earlier task documents be used: take each requirement's `*From:*` from the task document that decided it when one exists. When a document and the code disagree, write what the code does and list the disagreement under "Drift".
- Stay inside your area. When a file of another area matters, name it once under "Shared with" and do not analyse it.
- Give pointers, not copied text: `path:line` for code, the full task folder name with `S<n>`, `G<n>` or `T<n>` for a task document, the heading for a README. Quote at most one short line when the exact words matter (a UI label, a constant).
- Write every path in full from the project root, and every task by its full folder name. Use no abbreviation of your own.
- Never copy a real name of a person, a token, a cookie value, a signature or a signed URL into the draft.
- Say `not found` or `unsure` plainly. Do not fill a gap with a guess.

## What a feature is

A capability that a user can see or start, with its own trigger. A helper module is not a feature; it belongs to the feature that uses it.

Label the features of your draft with the temporary prefix from your own brief (for example `XA-1`, `XA-2`). The prefix must be one that no document of the project uses: not `F`, `C`, `S`, `G`, `T`, `R` or `P` with a number. The lead's script gives the permanent IDs.

## Draft format (Markdown, one block per feature)

The block has the shape of the standing Spec template, so that the lead's script can copy it. The `Code:` pointers are for the lead's check only: the script leaves them out, because the standing Spec carries no code location.

```
### <label> <feature name>

Status: implemented | implemented (unreleased) | off by a switch | partly implemented | planned | retired by <full task folder name>

Requirements:
- <observable behaviour, one per line>. *Accept:* <test file and test name | no test found; check by hand>. *From:* <full task folder name> S<n> | the code (bootstrap). Code: <path:line>

Flow (status: draft):

Trigger: <who or what starts it>
1. <step>. Code: <path:line>
   - Failure: <what the user sees, and what the code does>. Code: <path:line>

States: <A → B → C | none>
Result: <what exists or what the user sees at the end>
Earlier live checks: <where an earlier task recorded a check against the running product: task, item, date | none>
Branches: <yes: the decision with two or more outcomes that are not failures, or the loop | no>

Shared with other features: <entry points, message types, storage keys, files and data formats that other features also use | none>

Not doing, or rejected:
- <option> - <reason>. *From:* <full task folder name> G<n>
```

Give every constant that a requirement states (a time, a limit, a threshold, a count) with its `path:line` in the `Code:` field of that requirement, never inside the requirement text. The `*Accept:*` field can name a test file: it says how to check, and it stays in the standing Spec.

After the features, add these three sections:

```
## Spec history conflicts
```
Read the Spec parts of the task documents of your area in date order. A conflict candidate is: a Spec item (or a Grill decision that changes the Spec) of a later task reverses or narrows what a Spec item of an earlier task promised. For each candidate give the earlier pointer, the later pointer, one line on what changed, and `named` (the later document names the earlier task or item it changes) or `silent` (it does not). Give the number of task documents and of Spec items that you compared. Write `none found` when there is none. Do not count a later item that only adds behaviour.

```
## Drift
```
Each place where a document and the code disagree: both pointers, one line.

```
## Unknowns and questions
```
What you could not settle from the files, with how the lead can find out.

## Size and return

- The draft: at most 3,500 words. Requirements and flow steps count most; keep history short.
- Your final message to the lead: at most 120 words. First line: the draft path. Then the number of features, requirements, conflict candidates (`named` / `silent`) and drift entries, and any question that blocks you.
- Stop when every file in your scope is covered. If you are blocked, stop and put the question first.

## Notes for this project

- The task documents are partly in Chinese; write the draft in plain English and keep UI text in its own language inside quotes.
- Tests are in `tests/` (Vitest unit tests, Playwright end-to-end tests, Python checks). Name the test file and the test title in `*Accept:*` when one covers the requirement.
- A feature that the teacher's configuration switches off (level 6: parametric, vector, polar) has the status `off by a switch`.
