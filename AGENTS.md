# AP Calculus 项目规则

备课交付物（讲义、slides、学案、PDF）的规则在 `LESSONS.md`（课程文件夹的 `CLAUDE.md` 只引用那一份）。网站上的讲解文字也照 `LESSONS.md` 的「讲解风格」和「AP Calculus 特别要求」两节写。本文件是练习网站的规则。

## 练习网站文档同步

- 凡是用户能看到的行为、操作流程、按钮文字、提示信息、课程或进度规则发生变化，都必须在同一轮修改中同时更新 `README.md`（中文说明）和网站使用说明 `help.html`（学生看的 How to use 页面，只用英文）。
- 同一类用户可见的变化还要发布新版本：提升 `package.json` 的 `version`，并在 `src/whats-new.ts` 顶部新增同版本条目（英文，2–6 条要点）；老用户下次打开网站时会在 What's new 窗口看到它。不影响用户的改动不改版本、不加条目。
- 提升版本号用 `npm version <新版本> --no-git-tag-version`（`tests/version-sync.test.ts` 检查版本、锁文件和 What's new 是否一致）。
- 更新前先对照代码核对两份文档中所有相关的说法，删除过时或相互矛盾的描述，不能只追加新内容。
- 修改 `help.html` 就是修改线上页面：随网站一起构建、测试、推送并部署到 Cloudflare Pages，然后确认线上 `/help` 已是新版。
- 正式网站只用 `npm run release -- --deploy` 部署，从私有仓库 `class-live` 的 GitHub 工作流 `deploy.yml`（`site: practice`）在 `main` 上运行，并且先得到项目负责人同意（负责人，2026-12-26）；不得手工运行 `wrangler pages deploy … --branch main`。不加 `--deploy` 时脚本只检查，可以随时运行。预览版仍按 README 的命令部署。
- 如果某次修改不影响用户（例如纯重构、只改测试或内部文档），在任务文档或提交说明中写明“README / help 无需更新”及原因。
- 交付前检查：README 与 `help.html` 是否和当前代码、线上版本一致？版本号与 What's new 条目是否已更新？

## 练习网站设计规范与发布前设计审核

- 界面规则以 `docs/design/DESIGN.md` 为准。改界面时同一轮更新它，或在任务文档里写明不需要更新的理由。
- 凡是要提升版本号的改动，发布前必须按 `docs/design/review-workflow.md` 做设计审核。默认是**常规审核**：运行 `npm run design:capture`，只比对受本次改动影响的界面状态，不调用评审技能。只有新增界面或组件、修改 DESIGN.md 的原则或令牌、较大改版或用户要求时，才做**完整审核**：派全局子代理 `design-reviewer`（模型和强度见 `~/.claude/models.toml`，运行全局技能 `design-review`）一次完成三个视角；评审结论与任务 Spec 冲突时，先回到任务文档的 Grill 问负责人。P0 / P1 清零后才能发布，结论写进任务文档或 `release-review.md`。
- 线上线程（「备课」项目）也做完整审核，不用等 Mac（负责人，2026-12-26）：在后台派一个只读的 Sonnet 子代理（强度 high），照 `claude-config` 仓库的 `skills/design-review/SKILL.md` 审。那里没有的评审技能用技能里的清单代替，并写进报告的 Not verified。
- 涉及键盘、触控或安全区的改动，发布前请项目负责人在 iPhone 真机上确认一次。
