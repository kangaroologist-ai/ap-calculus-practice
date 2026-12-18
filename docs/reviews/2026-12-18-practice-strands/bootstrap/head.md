# AP Calculus Practice Spec

<!-- The standing Spec: the current requirements and flows of all features of this project. One per project.
     A task changes it only through the Spec change list of its task document, merged at acceptance (grsta skill).
     IDs (C1, F1, F1.1) are never renumbered and never used again. A retired item stays, marked with the task that retired it.
     No code location: a requirement and a flow step give behaviour, and no file path and no line number.
     Plain English. UI text is quoted in its own language. -->

Last merged: 2026-12-18 2026-12-18-practice-strands (bootstrap)
Describes: branch `main` at commit `7b971bf` (2026-12-18); site version 1.4.0, generator 3.0.0, curriculum `ap-derivatives-3`

Bootstrap note: this file was made on 2026-12-18 from the code and the earlier task documents under
`docs/reviews/`, by four reading workers (one per code area) and a join script
(`docs/reviews/2026-12-18-practice-strands/bootstrap/`). Every flow is `draft`: none was checked against
the running product by this task. The drift between documents and code, the Spec history conflicts and
the open unknowns that the reading found are in `docs/research/docs-and-code-drift.md`.

## Feature index

<!-- One line per feature. A task reads this index and the project-wide part first, then only the sections it touches. -->

@@INDEX@@

## Project-wide requirements

- **C1 Documents follow the product.** A change that a user can see (behaviour, steps, button text, messages, curriculum or progress rules) updates `README.md` (Chinese) and the student help page `help.html` (English only) in the same change; outdated or conflicting statements are removed, not only added to. *From:* `AGENTS.md` "练习网站文档同步"
- **C2 Versions and What's new.** A change that a user can see raises the version and adds a What's new entry of the same version (English, 2 to 6 points); a change that no user sees does neither. *Accept:* `tests/version-sync.test.ts`. *From:* `AGENTS.md` "练习网站文档同步"
- **C3 Design rules and review.** `docs/design/DESIGN.md` is the rule for the interface; a change of the interface updates it or says why not. A change that raises the version passes the design review of `docs/design/review-workflow.md` (routine or full) with no P0 or P1 finding open before release. *From:* `AGENTS.md` "练习网站设计规范与发布前设计审核"
- **C4 iPhone check.** A change to the keyboard, to touch handling or to the safe area is confirmed once by the owner on a real iPhone before release. *From:* `AGENTS.md` "练习网站设计规范与发布前设计审核"
- **C5 Languages.** The student interface and the help page are in English; the README and the teacher's documents are in Chinese. *From:* `AGENTS.md` "练习网站文档同步"
- **C6 Hosting and cost.** The site is static, on Cloudflare Pages; fonts, the formula component and the grading worker are served with the site; it uses no paid API. Student accounts use Pages Functions and one D1 database of the free plan. A change to `help.html` is a change to the live page: it is built, tested, deployed, and the live `/help` is checked. *From:* `README.md` "本地启动"; `AGENTS.md` "练习网站文档同步"
- **C7 Devices and access.** The site works on a computer and on a phone, follows the system light or dark setting, and gives formulas as text that a screen reader can read. *From:* `README.md` "学生操作"
- **C8 Where learning data lives.** Without sign-in, the learning state stays in the browser of that device; with a login code it is also saved online. *From:* `README.md` first paragraph; `2026-10-22-accounts`

## Features

