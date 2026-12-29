# AP Calculus Practice 设计规范

本文件是练习网站界面的唯一设计依据：令牌、组件、数学键盘、动效、无障碍和文案都以这里为准。每条规则后面写明**落实位置**（代码或测试；写选择器、函数名、注释标题或测试名，不写行号，行号会过期）；还没实现的写“**待实现：To Do ID**”，编号对应 [`docs/reviews/2026-09-26-design-system/plan.md`](../reviews/2026-09-26-design-system/plan.md)。发布前的设计审核流程见 [`review-workflow.md`](review-workflow.md)。

修改规则：改界面时先改本文件相应条目（或在任务文档里说明为什么不改），再改代码；本文件与代码不一致时，以任务文档的 Spec 裁决，并在同一轮把两者改到一致。

---

## 1. 产品与使用场景

- **用户**：备考 AP Calculus AB/BC 的高中生。主要设备是 iPhone Safari，其次是笔记本电脑。
- **场景**：课间、通勤、写作业间隙的短时练习；常常单手操作。每题要在数学键盘上点十几到几十次。
- **约束**：离线优先，本机浏览器是进度的主存储。账号可选（1.4.0 起；1.7.0 起是首页站的用户名和密码账号）：登录后进度另存一份在线上；不登录时一切照旧，没有任何上传。界面文字只用英文。
- **第二类用户**：老师，在电脑或手机上用 `/teacher` 查看全班掌握度（只读）。
- **设计取向**：做题时安静、清楚、像 Apple 系统应用；答对的那一下可以热闹（负责人 2026-12-26，任务 `2026-12-26-practice-motivation`）。品牌感只体现在细节（公式排版、f′ 图标），不靠装饰。

## 2. 设计原则

| # | 原则 | 含义 | 落实位置 |
|---|---|---|---|
| P1 | 每个状态只有一个主操作 | 任何时刻最多一个 `.button.primary`；禁用的控件不保留主按钮样式 | `src/main.ts` 的 `updateControls()`；`tests/app.spec.ts` 答对状态用例 |
| P2 | 高频操作不做动画 | 按键、输入、提交这类每次练习重复成百上千次的操作，反馈必须即时，不加过渡。例外：答对的那一下（第 7 节“答对”），画面先是最终状态，动画不挡下一步操作 | 第 7 节 |
| P3 | 位置稳定 | 同一个功能在不同页面、不同状态下出现在同一位置（例如键盘的导航键在两页位置相同） | 第 6 节；`tests/math-keyboard-layout.test.ts` |
| P4 | 触屏不依赖悬停 | 悬停只能增强，不能承载信息；触屏上不出现悬停气泡或残留的高亮 | 第 6、7 节 |
| P5 | 先数据后布局 | 键盘等高频组件的取舍依据题库统计，而不是感觉 | `scripts/key-usage.ts` |
| P6 | 规则可测 | 能自动检查的规则都有测试；不能自动检查的进入发布前审核清单 | 第 10 节 |

## 3. 令牌

所有令牌定义在 `src/style.css` 顶部的 `:root`，深色值在紧随其后的 `@media (prefers-color-scheme: dark)` 中重新定义。组件里不写原始颜色，也不单独写深色覆盖。

### 3.1 颜色（已实现，`src/style.css` 的 `/* Tokens */` 一节）

| 令牌 | 浅色 | 深色 | 用于 |
|---|---|---|---|
| `--label` | `#1d1d1f` | `#f5f5f7` | 正文、标题 |
| `--label-2` | `#6c6c70` | `#a1a1a6` | 次要文字、说明 |
| `--separator` | `#d2d2d7` | `#38383a` | 分隔线、卡片描边；键盘按下态 |
| `--control-border` | `#86868b` | `#7c7c80` | 输入框和次要按钮的边框（≥ 3:1） |
| `--fill` | `#f0f0f3` | `#2c2c2e` | 次级背景、键盘底板 |
| `--bg` | `#f5f5f7` | `#000000` | 页面背景；主按钮文字 |
| `--surface` | `#ffffff` | `#1c1c1e` | 卡片、对话框、键帽 |
| `--tint` | `#0066cc` | `#2997ff` | 主按钮、链接、选中态 |
| `--focus` | `#0071e3` | `#409cff` | 焦点环 |
| `--success` | `#1f7a35` | `#30d158` | 答对 |
| `--warning` | `#a15c00` | `#ffb340` | 答错、提醒 |
| `--danger` | `#c4001a` | `#ff6961` | 重置等破坏性操作 |
| `--streak` | `#e4570a` | `#ff8a3d` | 打卡和排行榜里自己的那一份：5 格、曲线、自己的柱子和线（图形，≥ 3:1） |
| `--streak-text` | `#c24700` | `#ff8a3d` | 同一处的文字（≥ 4.5:1） |
| `--piece-u` | `#7a35c0` | `#c9a2ff` | 路线图：法则里的第一块（u、A），以及例题里对应的部分 |
| `--blank` / `--blank-on` | `#e2eaf5` / `#cfe2fb` | `#26303d` / `#1d3f66` | 词块题：空格的底色 / 选中的空格 |
| `--tile` | `#ffffff` | `#3a3a3c` | 词块题：词块、填了式子的空格 |
| `--copy` / `--copy-on` | `--tint` 9% / 24% | `#409cff` 16% / 34% | 题目里点一下能抄进答案的一块 / 指着它、刚抄走时 |
| `--piece-v` | `#a8480a` | `#ffab66` | 路线图：法则里的第二块（v、B），以及例题里对应的部分 |

对比度：全部文字与背景组合 ≥ 4.5:1，边框与控件 ≥ 3:1，由 `tests/contrast.test.ts` 检查。新增颜色令牌必须同时加进该测试。

### 3.2 字号（已实现，同一节的 `--t-*`）

rem 刻度，最小 12 px（`--t-caption`），由 `tests/visual-tokens.spec.ts` 检查。

| 令牌 | 值 | 用于 |
|---|---|---|
| `--t-days` | 6rem | 打卡画面的天数 |
| `--t-large-title` | `clamp(2.125rem, 4.6vw, 3.5rem)` | 帮助页以外的大标题 |
| `--t-help-title` | `clamp(1.875rem, 5vw, 2.75rem)` | 帮助页标题 |
| `--t-error-title` | 2.1875rem | 启动错误页 |
| `--t-welcome` | 1.9375rem | 欢迎卡片标题 |
| `--t-title1` / `--t-title2` / `--t-title3` | 1.75 / 1.375 / 1.25rem | 各级标题；手机上的公式 |
| `--t-title-large` / `--t-title-small` | 1.5 / 1.3125rem | 连对数字、答题框（手机） |
| `--t-equation` / `--t-equation-large` | 1.5 / 1.625rem | 公式 |
| `--t-brand` | 1.1875rem | 站点名；手机上极限题给出的函数（分段函数、两个界），问题本身仍是 `--t-title3` |
| `--t-body` / `--t-callout` / `--t-subhead` | 1.0625 / 1 / 0.9375rem | 正文；320 px 及以下极限题给出的函数用 `--t-body` |
| `--t-footnote` | 0.8125rem | 按钮、反馈 |
| `--t-caption` | 0.75rem | 说明文字、页脚链接（下限） |

字距：大标题用负字距（`h1` 为 −1.6 px），正文保持 0。

### 3.3 间距（已实现，同一节的 `--space-*`）

`--space-N = N × 4px`，只定义用到的档位：

| 令牌 | 值 |
|---|---|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-7` | 28px |
| `--space-8` | 32px |
| `--space-9` | 36px |
| `--space-10` | 40px |
| `--space-14` | 56px |

现有取值到令牌的对应（按 `src/style.css` 中 padding / margin / gap 的出现次数统计）：

| 原值（次数） | 目标 | 说明 |
|---|---|---|
| 4（5）、8（9）、12（27）、16（12）、20（15）、24（6）、28（7）、32（2） | 同值令牌 | 直接替换 |
| 5（4）、6（4）、7（5） | 视上下文取 4 或 8 | 同一组件内保持原来的大小关系 |
| 9（2）、11（5）、13（4） | 8 或 12 | 同上；按钮 `11px 17px` → `12px 16px` |
| 10（15）、14（12）、18（12）、22（14）、26（2） | 相邻两档之一 | 同一组件内保持原来的大小关系；每处变化 ≤ 2 px |
| 15（4）、17（2） | 16 | |
| 25（5）、27（2） | 24 或 28 | |
| 30（2） | 32 | |
| 35、37（欢迎卡片内边距） | 36（`--space-9`） | 上下左右内边距统一为 36 |
| 58 | 56（`--space-14`） | |
| 0、1–3 px、≥ 64 px 的布局尺寸 | 保留字面值 | 不属于间距节奏 |

验收（Spec S2）：每处数值变化 ≤ 2 px，超出的逐条说明理由；改前改后的截图矩阵由审核者比对，不允许破版、换行变化或裁切。

### 3.4 圆角（已实现，同一节的 `--radius-*`）

| 令牌 | 值 | 用于 | 现值 |
|---|---|---|---|
| `--radius-xs` | 4px | 进度条、小装饰 | 2、3、4 |
| `--radius-sm` | 8px | 键帽、小标签、提示条 | 8 |
| `--radius-md` | 12px | 按钮、输入框、反馈框、提示面板 | 9、10、11、12 |
| `--radius-lg` | 16px | 手机卡片、学习路径、对话框 | 14、16、17 |
| `--radius-xl` | 20px | 桌面卡片 | 20 |
| `--radius-full` | 999px | 圆形与胶囊 | 50% |

例外：站点图标 `.brand-mark` 的圆角随图标大小按比例设置（11 px / 手机 9 px），不使用组件圆角令牌。

### 3.5 阴影（已实现，同一节的 `--shadow-*`，深色值在深色令牌块中）

| 令牌 | 浅色 | 用于 |
|---|---|---|
| `--shadow-card` | `0 4px 24px` `--label` 2% | 练习卡片 |
| `--shadow-dialog` | `0 24px 90px` `--label` 20% | 对话框 |

深色模式在深色令牌块中重新定义这三个值（已移入深色令牌块）。一个元素只用阴影或描边中的一种表示层级。

### 3.6 动效（已实现，同一节的 `--dur-*` 和 `--ease-*`）

| 令牌 | 值 | 用于 |
|---|---|---|
| `--dur-press` | 100ms | 按钮按下反馈 |
| `--dur-fast` | 150ms | 反馈框颜色切换 |
| `--dur-base` | 200ms | 对话框与遮罩进出 |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | 进入、按下回弹 |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | 屏幕内的位置移动 |

不新增其他档位；使用规则见第 7 节。

## 4. 布局与断点

- 断点：`max-width: 900px`、`700px`、`430px`、`320px`（`src/style.css` 末尾的 Responsive 部分）。
- 审查视口：390 × 844（iPhone，WebKit 仿真）和 1280 × 860（桌面，Chromium），浅色与深色各一套；320 px 只做溢出检查。
- 练习卡片桌面最宽 800 px；1280 px 下键盘打开时侧栏留空是有意为之。
- 安全区：页眉和页脚使用 `env(safe-area-inset-*)`。真机横屏仍需核对。

## 5. 组件

### 5.1 按钮

| 类型 | 类名 | 外观 | 何时用 |
|---|---|---|---|
| 主按钮 | `.button.primary` | `--tint` 底，`--bg` 字 | 当前状态唯一的主操作（P1） |
| 次要按钮 | `.button.subtle` | 透明底，`--control-border` 描边 | 并列的次要操作（Need a hint?） |
| 危险按钮 | `.button.danger` | `--danger` 底 | 不可撤销的操作，且只在确认对话框里 |
| 文字按钮 | `.text-button` | `--tint` 文字，caption 字号 | 低权重操作（Skip、页脚链接） |
| 图标按钮 | `.icon-button` | 44 × 44 px，透明 | 关闭等 |

状态：

| 状态 | 规则 | 落实位置 |
|---|---|---|
| 默认 | 最小高度 44 px；圆角 `--radius-md` | `src/style.css` 的 `.button` |
| 悬停 | 只在 `@media (hover: hover) and (pointer: fine)` 下生效 | `src/style.css` 的 `/* Components — button */` 一节；`tests/motion.spec.ts` |
| 按下 | `transform: scale(0.97)`，`--dur-press`；图标按钮只变背景 | `src/style.css` 的 `.button:active`、`.icon-button:active`；`tests/motion.spec.ts` |
| 答题卡的主按钮（Check answer、Next question） | 下面有 4 px 的深色边（`--tint` 加 32% 黑），按下去沉 4 px，`--dur-press`；减少动态时不沉，只变色。iOS 的 `:active` 来得晚，所以按下时加 `.is-down`。数学键盘的 Check / Next 键同样，深 3 px，没有过渡 | `src/style.css` 的 `.actions .button.primary`、`.practice-enter`；`tests/flow.spec.ts` |
| 焦点 | 3 px `--focus` 描边，偏移 4 px，只在 `:focus-visible` | `src/style.css` 的 `/* Base */` 一节 |
| 禁用 | 透明度 0.5；**不保留主按钮样式**（P1） | 透明度见 `src/style.css` 的 `button:disabled`；答对后 Check answer 直接隐藏、Next 成为主按钮（`src/main.ts` 的 `updateControls()`） |

### 5.2 答题框

MathLive `math-field`，边框 `--control-border`，聚焦时 3 px `--focus` 外框；手机字号 `--t-title-large`。多答案框题每个分量一个框。

**抄进答案的一块**（1.12.0，`src/copy-ui.ts`、`.copy-piece`）：求导题和不定积分题的题目公式上，函数、幂、括号里和根号里的式子、分母有 `--copy` 底色、圆角 6 px；一块里还有一块时，里面的叠在外面的上面，颜色更深。点一下抄进答题框的光标处，光标留在答题框，这一块变成 `--copy-on` 再退回（300 ms，减少动态时一样，只变色）。小的一块视觉上不放大，点按范围补到 44 × 44 px，重叠时最近的一块得到这一点。底色不是唯一的提示：每一块是一个按钮，读屏名称是 “copy sine of x squared plus 1” 这样的句子（`src/say.ts`），键盘可以逐个选中。答对后底色和按钮都消失。

### 5.2a 词块题（1.12.0）

实现：`src/tile-ui.ts`、`src/style.css` 的 `.tile-*`；测试：`tests/tiles.spec.ts`。

- **答题框**和 5.2 同样的边框、圆角和位置；里面是一行：空格、印好的括号和分式横线。乘号不出现，两个式子挨着就是相乘。
- **空格**高 44 px，没填时只有两种宽度：式子 3 em，符号 1.4 em（至少 24 px），所以宽度不透露答案。填了以后宽度跟着式子变，至少 24 px；空格之间至少 3 px。底色 `--blank`，没填的有 1 px `--control-border` 边（≥ 3:1），选中的一个是 `--blank-on` 加 2 px `--focus` 描边，一次只有一个选中。填好的式子是 `--tile` 底色加 1 px 描边；填好的符号没有底色。
- **词块库**在答题框下面，词块 44 px 高、至少 44 px 宽，按下缩到 0.96；用掉的词块原地留一个 `--fill` 灰块，其他词块不移动。下面单独一行是 + 和 −，可以重复用。放不下的词块和符号变淡到 45%（例如全填满以后）：先点一个填好的空格，把它的词块退回来。整个词块库最多 9 块，其中 2–3 块是迷惑块。能悬停的设备在词块左上角印 1–9（`--t-caption`、`--label-2`），对应实体键盘。
- **词块进空格**时从词块库飞到空格（200 ms，`--ease-out`），其他空格同时让开；退回时只有空格移动。这是第 2 节 P2（高频操作不做动画）的例外：它说明词块去了哪个空格。减少动态时直接到位，按下也不缩小。
- **整行不换行**（负责人：拆成两行太难理解）。放不下时整行缩小，字号在打开这道题时定一次：标准答案和每一种已知的错误填法，填到任何一步都放得下；填的过程中不再变。最小 11 px（指数更小），这是 3.2 节“最小 12 px”的例外。还放不下时左右滑动，选中的空格自动滚到中间。实测（每种 6 道）：393 px 下 `nested.mix.quotient_power` 有 4 道要滑，两种组合 I 各有 1 道；320 px 下 6 种长的有一部分要滑。空格宽度小于 44 px、高度 44 px，是第 8 节触控尺寸的例外；点错了相邻的一个可以再点，不影响判分。
- **矮屏幕**：打开题目时，如果 Check answer 在屏幕下面，卡片往上移，移到标题贴着屏幕上边为止（`showWholeCard`）。
- **结果**：答错时框变 `--warning`，框里不写 “Not quite”，框下一行说明错在哪里（认不出的错误写 “Not quite. Change a tile and check again.”）；动任何一块，说明和颜色就消失，那一行的高度一直留着，说明只有一行时下面的按钮不动（两行的说明会把它们推下一行）。答对时整行换成一个排好的公式，没有空格也没有乘号，框的高度不变，词块库变淡到 35%。
- 没填满时 Check answer 不可点，也没有主按钮的蓝底。词块题不打开数学键盘。
- 读屏：答题框是一个组，空格读 “empty expression, blank 3 of 8”、“empty sign, blank 4 of 8” 或里面的式子加位置，分式的两行是 “numerator” 和 “denominator” 两个组，选中的空格有 `aria-current`；放进和退回一块时读出放在哪里；词块库的名称是 Word bank。

### 5.3 结果显示

所有设备、键盘开或关，判分结果都显示在**答题框里**（2026-09-27 起；此前只在手机键盘打开时这样显示，见 `docs/reviews/2026-09-27-keyboard-polish/`）。只在第一个答题框显示：结果针对整道题，不针对单个分量。

| 判定 | 框内右侧文字 | 边框 | 框下小字 | 计入答错 |
|---|---|---|---|---|
| correct | 对勾图标加 “Correct”，`--success` | `--success`，框内底色是 10% `--success`；框底 3 px 倒计时线 | — | — |
| incorrect | “! Not quite”，`--warning` | `--warning` | —（说明句只给读屏）；积分题漏写 + C、极限题或积分题给了小数、极限是 ±∞ 却答 DNE 时写原因，`--warning` | 是 |
| correct 加提醒（积分题漏写绝对值） | 同 correct | `--success`，没有倒计时线 | 提醒句，`--label`，公式排版 | — |
| invalid | “Check your input”，`--label-2` | 不变 | 具体原因，`--warning`、`--t-footnote`，不加符号 | 否 |
| inconclusive | 同 invalid | 不变 | 同 invalid | 否 |

- 颜色之外的区分（WCAG 1.4.1）：答对、答错靠 ✓ / ! 符号，无法判分的两种情况靠文字本身（“Check your input” 加框下原因）。
- 框内文字下垫一层和框一样的底色，向左约 32 px 渐变为透明，长答案的末尾淡出但仍可见。修改答案后，答错类标签和框下小字随即清除，换板块再回来也不会再出现。
- 有提醒时不自动前进（1.5 秒读不完）：Next question → 获得焦点，学生按 Enter 继续（1.6.0，S15）。框下小字里放不下的公式在行内左右滚动，不撑宽卡片。
- 积分题和极限题的题目和解答公式在窄屏上自动换行（1.6.0，极限 1.11.0）：先在括号外的等号前断开，仍放不下时在括号外的 +、−、· 前断开，列在一起的几个公式在逗号后断开；宽屏上仍是一行。求导题的公式不换行，放不下时左右滚动。
- 答题框下方的小字：能写成多种形式的题写 “Equivalent forms are welcome.”，要精确值的积分题写 “Exact value, not a decimal.”。极限题在答题框下方不写提示：每道题在公式下面都有同一行 “Give the exact value, ∞, −∞ or DNE.”（求 k 的题是 “Give the exact value of k.”），所以这一行不透露答案的种类，数学键盘打开时也看得到（1.11.0，S11）。
- 积分题答题框前只写 “=”；标题已经说明要求（Integrate / Evaluate the integral），答题框的读屏名称是 Antiderivative 或 Value。极限题的读屏名称是 Limit，求 k 的题是 k。
- 公式的读屏文字保留每个关系符号：≠、<、≤、→ 都读出来，不能省略或读成减号（1.11.0，T11；`tests/formula-speech.test.ts`）。
- 第二步提示：极限题和积分题先写一句话，下面是要处理的式子（1.11.0，S24）；求导题只写式子，因为那句话每题相同。
- 页面下方的反馈框 `#feedback` 与倒计时条 `#auto-next` 在所有情况下**视觉隐藏**：元素仍在页面中，`#feedback` 是 `aria-live` 区域，读屏软件照常读出结果和答错说明句。不能用 `display: none`。
- 键盘收起时（包括桌面），答题框下方是操作区：答对后 `Check answer` 与 `Need a hint?` 隐藏，`Next question →` 显示为主按钮并获得焦点；1.5 秒自动前进（2026-09-27 起，此前 3 秒）与 Enter 继续保持不变（`updateControls()`；`tests/app.spec.ts`）。
- **手机上键盘打开时**（宽度 ≤ 700 px）：操作区也视觉隐藏（答对后焦点要移到 Next 按钮，MathLive 才会释放旧答题框，所以同样不能用 `display: none`）；主操作在键盘里：确认键判分前显示 Check、答对后显示 Next；Hint?、Skip 在键盘顶栏左侧，收起键盘在右侧（见 6.1）。页面为键盘留出底部空间（键盘高度加 16 px）；答题框和框下小字保持在键盘上方；每按一次提示，新出现的那一段都露出开头（1.11.0；以前只保证面板的开头，第二步提示会整段落在键盘后面），答题框仍在屏幕里。
- 落实位置：`src/main.ts` 的 `renderAnswerVerdict`、`syncKeyboardControls`、`runKeyboardControl`、`keepAnswerVisible`、`revealNewHint`；`src/style.css` 的 `.answer-box`、`.answer-verdict`、`.answer-meter` 与 `.keyboard-open` 规则；`tests/app.spec.ts`、`tests/flow.spec.ts`。

### 5.4 对话框

原生 `<dialog>`，圆角 `--radius-lg`，阴影 `--shadow-dialog`，遮罩为 `--label` 32% 加 3 px 模糊（`src/style.css` 的 `dialog` 和 `dialog::backdrop`）。

- 打开时焦点落在标题（`tabindex="-1"`），不自动聚焦 ×；Tab 可到达 ×（Safari 为 Option+Tab）。落实位置：`src/main.ts` 的 `modal()`；`tests/app.spec.ts` “opens with heading focus”。
- 长内容时，头部（标题与 ×）固定，内容区滚动（`.modal-heading` 为 `position: sticky`）。
- 标题与触发按钮用同一个动词：Move progress 对话框的标题为 “Move your progress”。
- 进出动画见第 7 节。

### 5.5 学习路径

`<details>` 列表，每个等级一行，展开和收起即时完成、不做动画（`src/style.css` 的 `/* Components — path */` 一节）。

技能状态文字（2026-10-21 起，掌握度模型）：Locked、Not started、Learning · NN%、Basic ✓ · NN%、Ready、Rebuilding；NN 为掌握度估计的百分比。教师设置关闭的等级显示 “Not included”（当前第 6 级），这一行不可展开、没有箭头（审核 F4）。“1 skill ready” 用单数。

面板一次显示一个板块（1.6.0，S18；1.11.0，S15）：当前练习的板块，没有练习时是最近练过的，还没有练过时是 Limits。面板顶部一直有一个三段开关 Limits | Derivatives | Integrals：`role="group"`，按钮用 `aria-pressed`，底色 `--fill`，选中的一段用 `--surface` 底加 `--tint` 描边，按下时底色 `--separator`，高 44 px，320 px 宽时仍在一行。学生可以先看一个板块的路径再练。开关只换面板，不影响练习；开始练习或进入下一题后，面板回到当前板块。面板收起时，那一行写板块名（“Integrals · Level 3 · …”）；展开时开关已经写了板块名，那一行不再重复。

### 5.5a 板块行（首页，1.5.0）

首页卡片的标题是 “Choose a topic”，下面是一个列表，每个板块一行，行与行之间用分隔线（`src/style.css` 的 “strand rows” 一节）。顺序固定：Limits、Derivatives、Integrals、Graphs and tables。

做题中途，网站标志（左上角）打开这个首页，本轮练习保留（G27）：开始按钮写 Continue practicing，下面一行是当前题目的技能；标志的提示和读屏名称是 “All topics”，不另加返回按钮。打开时焦点移到 “Choose a topic” 标题。路线图页和使用说明页的标志链接到 `/#topics`。

- 能练的板块（Limits、Derivatives、Integrals）：标题用正文色，下面是开始按钮（Start practicing / Continue practicing），按钮占满行宽，再下面一行是接下来的技能。一页只有一个主按钮：最近练的板块用主按钮，其余用次要按钮；新学生的主按钮在 Limits（1.11.0，G10）。按钮文字相同，所以每个按钮的读屏名称都带板块名（“Limits: start practicing”）。每个板块对新学生也显示第一个技能（“Level 1 · A number comes out”），没有说明文字（1.11.0，G14）。教师关闭了整个板块时，这一行写 “Not included”，没有按钮。
- 还没有练习的板块：标题用次要文字色，右侧是沙漏图标，`role="img"`，提示和读屏名称是 “Coming soon”；没有按钮。
- 路线图链接：路线图标（三个点连成的一条路），提示和读屏名称是 “<板块> roadmap”，点按区域不小于 44 × 44 px。重复出现的 “Roadmap”“Coming soon” 不写成文字（负责人 2026-11-03 的界面规则：重复的文字先换成图标，文字放进提示和读屏名称）。做题页只有一个 Roadmap 按钮，所以它带文字。

### 5.5b 路线图（循环流程图，1.5.0）

三张图（极限、导数、积分）是同一个组件，用在路线图页 `/roadmap.html` 和做题页的 Roadmap 对话框里：`src/roadmap/chart.ts` 画图，`layout.ts` 排线，`boxes.ts` 是框里的式子，`stage.ts` 让例题走图，`walks.ts` 是例题，`roadmap.css` 是样式。图由网站按数据（`src/roadmap/charts.json`）画出来，不用画图库。学生用一个真实的式子把循环走一遍，不靠读说明来理解循环（负责人 2026-12-23，G28）。

- **结构**：从上到下一列判断；每个判断旁边是它的 yes 通向的那一步；最后一个 no 通向最后一步；每一步都有一条线汇入右侧的回路，回到最上面的 Start；第一个判断的 yes 是终点。一个判断的 yes 通向另一个判断时（积分图），后一个判断接在这一列的下面，线不交叉。
- **形状**：Start 和回路节点是圆角胶囊；判断是扁六边形；一步是矩形；终点是带对勾的圆角框，用成功色描边；“这些方法都不行” 是虚线框。形状不同，不只靠颜色区分。
- **线**：每个判断的两条线上写 yes 和 no。线和箭头是装饰（`aria-hidden`）；位置按排好的框在图自己的坐标里计算，窗口变宽变窄时重算，所以外层的缩放动画不会让线错位。
- **文字**：节点里是真正的文字；读屏软件把一张图读成一个有序列表（Start、每个判断连同它的 yes 和 no、回到开头）。
- **框里的式子**：除回路节点外，每个框在文字下面有一行式子，表示这个框管的样子；15 px，放不下时缩小，最小 12 px。式子已经说清楚的话不再写成文字，完整的话在说明里。
- **两块的颜色**：法则里的第一块（u、A）用 `--piece-u`，第二块（v、B）用 `--piece-v`，例题里对应的部分用同一颜色。颜色只帮助对应；字母和位置已经能区分，所以不单独靠颜色。
- **例题**：图上面一排公式按钮，一直有一个选中（`aria-pressed`，强调色描边）。
- **面板**：依次是原题和第几圈、现在的式子、理由和问题、按钮。正在问的那一块用 14% 强调色的底，加一条 2 px 强调色的底线。答对后理由留在下一个问题或下一步的上面；点框换了例题时，第一行写“New example:”。判断时是 No 和 Yes 两个次要按钮，箭头和图上那条线的方向一致；做完一步只有一个主按钮；走完时是 Again（图标）和 Next example（主按钮）。左边三个图标是 Back、Play、Notes on this box。答错时只换理由（“Look again.”用 `--warning`，和答题一致），按过的按钮文字变淡，例题不动。
- **面板的位置**：图和面板并排时（组件宽 701 px 及以上）面板在右边，跟着滚动；单列时固定在窗口底部，盖住图的下部。当前的框总在面板上方：不在视野里时页面滚过去（遵守减少动态效果），滚动时面板不离开窗口底部；从链接打开、打开对话框、打开说明、键盘聚焦一个框时也一样。窗口矮于 700 px 时面板压缩，矮于 600 px 时不显示原题那一行。手机横放（高 480 px 及以下）时，组件宽 560 px 及以上就并排；更窄（放大很多倍）时面板不固定，留在页面里。
- **当前的框**：强调色描边和 12% 底色，`aria-current="step"`；这一圈走过的线用强调色，粗 2.5 px。
- **选择**：每个节点是一个按钮，按循环的顺序可以用 Tab 到达；点按、Enter、空格打开一个走到这个框的例题，先用现在的例题，它不经过这个框时换成第一个经过的。Start 重新开始，回路节点演示回到开头。
- **旁表**：“Handle these … first, then enter the loop”，两列：What you see、What to do，在图和面板的下面。对话框里不显示旁表。
- **宽度**：390 px 和 320 px 时整张图不出现左右滚动；节点文字换行，不缩小字号。面板里太长的式子缩小，不出现滚动条。
- **主题和动效**：颜色全部用令牌，浅色和深色都成立。例题走一步时的动效见第 7 节“讲解”；其余只改颜色。
- **不是提示**：打开路线图不写进进度；图上不标出当前这道题的路径。
- **方向的一处例外**：积分图 “Can a factor go into d(□)?” 的 no 画在旁边（通向虚线的终止框），yes 往下。这是判断顺序决定的（负责人 2026-12-18 定的顺序），不改成和别的判断一样。极限图有两个终点（一个数、±∞）。
- **节点文字**：一个节点有两句话时，第一行加粗、后面的行用常规字重；判断里的文字用均衡换行（`text-wrap: balance`），不让一个符号单独占一行。页面开头解释 “the table” 是已经会的基本公式。
- **按下反馈**：节点按下时背景变为 `--fill`，没有位移和缩放。
- **做题页的 Roadmap 按钮**：在题目标题的右边（G20），各宽度位置相同，不在答案下面的按钮行里，所以数学键盘打开时也点得到。按钮的 44 × 44 px 点击区以标题第一行为中心（上下各 −7 px 外边距，不增加标题行高度）。700 px 及以下只显示图标，文字留作读屏名称。答案下面的按钮行仍是 Check、hint、Skip，320 px 时在同一行。
- **只有图标的标签**：首页的沙漏和路线图标没有文字，这是负责人的界面规则（重复的文字先换成图标）；触屏上靠板块标题的灰色和帮助页的说明来解释。

### 5.6 图标

一律使用内联 SVG，与文字同色（`currentColor`），不用 emoji 充当图标。答题卡右上角的喇叭（`#sound`）是图标按钮，44 × 44 px，不加高那一行；提示和读屏名称写点了以后会怎样：Mute sound / Turn sound on。按它不抢走答题框的焦点。“Math keyboard” 按钮使用内联 SVG 键盘图标（`src/main.ts` 的 `questionView()`）。

### 5.7 账号（登录、保存状态、两份副本）

- **页眉，未登录**：保留 “On your device” 标签（≤ 700 px 时隐藏），在 Move progress 前加次要按钮 **Sign in**。≤ 430 px 时品牌名先让出空间（f′ 图标不缩），Move progress 缩成 Move（读屏名不变），这样 200% 页面缩放时一行也放得下（媒体查询看不到页面缩放，WCAG 1.4.10；`tests/app.spec.ts` 的 200% zoom 检查）。
- **页眉，已登录**：状态标签（状态点加文字：Saved online／Saving…／Offline: saved on this device／Not saved online yet（服务器还没有页面上的进度，也没有正在进行的保存：第一次登录的问题还没回答，两份副本还没选，或上一次保存没被收下；有网但服务器拒收时也是这一句，不写 Offline）／同步停止时的说明。“Saved online” 只在服务器收下了页面上的进度时显示）和账号按钮 “Signed in as <姓名>”（次要按钮）。状态点颜色：已保存 `--success`，保存中 `--tint`，离线和未回答 `--warning`，停止 `--danger`；文字始终可见，颜色只是辅助。状态变化用 `role="status"` 礼貌播报。
- **窄屏（≤ 700 px）已登录**：页面不横向滚动。保存状态是必须读到的文字：最多折成两行，**从不截断**（2026-10-22 设计审核 R6）。让出空间的是品牌名（只在已登录时隐藏，只留 f′ 图标；未登录照常显示）、Move progress（缩成 Move，读屏名仍是 Move progress）和账号按钮的 “Signed in as” 前缀（只显示姓名，最宽 8.5rem 截断；读屏名仍是完整的 “Signed in as <姓名>”）。按钮在页眉里用 caption 字号；≤ 430 px 时页眉左右边距与正文一致（16 px）。
- **页脚**：未登录 “No account. No uploaded answers.”；已登录 “Signed in as <姓名>”。页脚不写保存状态，保存状态只在页眉（R6：页脚只在 `render()` 时写入，会和离线状态矛盾）。
- **登录后的文案**：欢迎卡片写 “Your work is saved on this device and online.”；Move progress 窗口去掉 “No account needed.”。未登录时保持原文。
- **登录**：Sign in 转到首页站（`/api/start?to=practice`），回来时还在问是谁的那一刻页眉显示 “Signing in…”（0.3 s 后才出现）。只有从 iPhone 主屏幕图标打开的页面在页内开表单窗口（`signInDialog`）：Username、Password（带 Show／Hide 文字按钮）两个 16 px 以上、至少 44 px 高的输入框，`autocomplete="username"`／`"current-password"`、`autocapitalize="none"`、`spellcheck="false"`；隐私短句；主按钮 **Sign in**；下方 “You can also practice without signing in.”。错误在输入框下方（`role="alert"`，输入框 `aria-invalid`、`aria-describedby`）。请求中按钮显示 “Signing in…” 并禁用，回车等于按钮。
- **账号的提示窗口**（`choiceDialog`）：放在页面根节点之外的独立 `<dialog id="account-dialog">`，页面重画不影响它。标题是一句话，正文最多一两句。没有 ×、Escape 关不掉、只能用按钮离开的窗口：“Is this practice yours?”（主按钮和次要按钮，下面小字 “With No, it is kept as a backup on this device until you sign out.”，浏览器存不下时改为 “This browser cannot store anything, so with No it is not kept as a backup.”）、“Signing out…”（没有按钮）、退出确认（“Sign out?”／“Still signed in”／“You are still signed in.”，主按钮 Sign out、次要按钮 Stay signed in）、“You were signed out.” 和 “Sign-in did not finish.”（主按钮登录、次要按钮 Practice without an account；后者在登录后的步骤失败时正文写原因，同一原因只说一次）、“You are signed out.”（本机清不掉时；一个按钮 Continue 或 OK）、“Still signed in at another address”（首页站的第二个网址没退成；正文写是哪个网址，主按钮 Sign out there too、次要按钮 Not now，没网时下面小字 “Connect to the internet, then try again.”）。只有当浏览器存不下没上传的练习时，“You were signed out.” 多一个按钮 **Export that practice**（打开导出窗口，盖在提示之上），它排在最前、作主按钮，登录按钮降为次要按钮（点它会离开页面，这份练习就没了），小字写明这份练习只在打开着的页面里。有 × 且 Escape 可关的：登录表单和两份副本的选择（关掉等于以后再选）。标题以外的正文段落由 `aria-describedby` 读出。窗口关上后焦点回到原来的地方；那里已经重画时，焦点落在页眉的账号按钮（没登录时是 Sign in）。
- **登录时那份副本的选择被推后**（1.7.0）：登录已经有效，所以页眉按已登录的样子显示：“Not saved online yet” 和次要按钮 **Choose a copy**，页脚 “Signed in as <姓名>”，不显示 Sign in。窗口不会自己再弹出来，只在点这个按钮或重新打开页面时出现；窗口第一句写明是谁的账号。点按钮时没网或服务器不答，页面上方写原因，选择继续等着。
- **账号窗口**（`modal("Your account")`）：定义列表列出姓名、班级、状态、最后一次在线保存时间（还没保存过时写 “Nothing to save yet”）；说明句 “Signing out saves your progress online, then removes it from this device.” 和次要按钮 **Sign out**（不用危险按钮：退出先保存，不丢数据）。退出过程中按钮写 “Signing out…” 并禁用，练习也暂停（`replacing`），直到保存、结束登录、清除三步完成；首页站有第二个网址时，也直到去那个网址退出。没网时窗口里写 “You are still signed in. Connect to the internet, then sign out.”，429 和服务故障写各自的原因（同样以 “You are still signed in.” 开头），什么都不删。
- **每日提醒**（1.8.0；1.10.0 起打卡画面里也有同一行）：左边是 “Daily reminder”，右边是时间下拉框和开关。下拉框没有边框，箭头用 `--label-2`；开关宽 52 px，点击区高 44 px，关着时描边和圆点用 `--control-border`，打开时底色 `--tint`、圆点 `--bg`，所以不只靠颜色区分（圆点换边）。圆点移动用 `--dur-fast`，只在点过以后才动，窗口打开时直接到位；减少动态效果时直接到位。点了马上变，存不上就显示服务器上的状态，原因写在这张表下面。没读到服务器的回答时不显示开关，免得显示成关着；读不到时换成 “Try again” 文字按钮。触控设备上时间的字号是 16 px，再小 iPhone 会放大页面。忙的时候两个控件都不禁用，焦点留在原处，最后选的时间算数。手机不允许通知时，下拉框换成一句 “Allow notifications in your phone’s settings”（iPad 上写 iPad’s，电脑上写 browser’s），开关用 `aria-disabled` 变淡，读屏会连这句一起读。在 iPhone 和 iPad 的浏览器里没有下拉框，点开关打开 “Add the icon first” 窗口：一句原因、三步（编号、44 px 图标、一句话）、次要按钮 **Not now**。收不到通知的浏览器没有这一行。
- **主屏幕图标**（1.8.0）：白色 f′ 在 `#1d1d1f` 上，铺满方形，圆角由系统裁；名字是 “AP Calculus”。从图标打开时没有浏览器的工具栏（`display: standalone`）。
- **两份副本窗口**（“Two copies of your progress”）：两块并排（窄屏上下排）的摘要，“This device” 与 “Online copy”，各列最后练习时间、每个练过的板块的已解锁等级（1.6.0）、已开始的技能数；主按钮 **Use the online copy**，次要按钮 **Keep this device's copy**；底部小字 “The other copy is kept as a local backup until you sign out. Restore backup brings it back.”（浏览器存不下时改为 “This browser cannot store anything, so the other copy is not kept.”）。登录还没走完时选掉的那份，在 Restore backup 窗口里是单独的按钮 **Restore the copy you did not choose**，只给这个账号。标题与按钮都用学生的话，不出现 revision 等术语。
- 落实位置：`src/main.ts` 的 `headerTools`、`openSignInForm`、`openAccountSheet`、`openConflict`；`src/account-ui.ts`；`src/reminder.ts`、`src/reminder-ui.ts`（提醒）；`src/account.ts`（状态文字、错误文字）；`src/style.css` 的 `.header-tools`、`.account-status`、`.account-button`、`.login-input`、`.account-facts`、`.reminder`、`.switch`、`.install-steps`、`.conflict-copies`；`tests/accounts/account.spec.ts`（含 390 px 页眉）、`tests/accounts/reminder.spec.ts`。

### 5.8 教师页面（`/teacher`）

独立页面 `teacher.html`，沿用帮助页的头部和令牌；样式在 `src/teacher.css`，网格 HTML 由纯函数 `src/teacher-grid.ts` 生成。

- **入口**：用首页站的老师账号；没登录直接转过去。学生账号看到一张卡片 “This page is for teachers.” 和 **Sign out**。读取失败时在页面上方显示原因（`role="alert"`）和 **Try again**，已读到的内容不清掉；离开页面时清空班级和网格，从浏览器的前进后退缓存回来时重新读取；加载超过 0.3 s 才显示占位文字。
- **工具栏**：班级筛选、**Topic**（Limits／Derivatives／Integrals，第一次打开时是 Derivatives；1.6.0，Limits 1.11.0：一次看一个板块，等级列和技能列随之改变，换板块后网格回到最左边）、排序（姓名／最后练习）、学生人数和加载时间、次要按钮 **Refresh** 与 **Sign out**（转到练习页退出）。
- **网格**：`<table>` 放在横向滚动容器里，页面本身不横向滚动。两行表头：等级分组（Level 1 …）在上，技能名在下；表头行在纵向滚动时固定在顶部，姓名列在横向滚动时固定在左侧。前四列是姓名、最后练习、This week（`N solved`，下面一行小字 `N check-ins`；这周没做写 —）、等级。全部班级时每个班一个 `<tbody>`，班名行用 `scope="rowgroup"`。
- **单元格**：百分比文字（`--label` 色），背景按掌握度分四档，用 `color-mix` 把语义色混入 `--surface`：低于 60% `--danger` 12%；低于 80% `--warning` 13%；低于 85% `--tint` 10%；85% 及以上 `--success` 16%。颜色只是辅助，数字始终可读（WCAG 1.4.1）。没开始的技能留空。
- **行状态**：没有在线副本的学生只显示姓名；副本来自更新版本时整行显示 “Reload the page to update”；读不出时显示 “Can't read”，只影响该行。可以给新纸条的学生，姓名下有 **New code** 链接（读屏名带姓名，点击区 44 px）。两个班的学生两个班里都有，人数只算一次。
- **层级与手机**：姓名表头在左上角，横向和纵向滚动时都盖在其他表头之上（选择器优先级要高于 `thead th` 的 `z-index`，R6）。≤ 430 px 时姓名列约 7rem，长名字换行。
- **下拉框**：`appearance: none` 加 `--label-2` 的箭头，高度 44 px（WebKit 默认的原生下拉框只有 23 px 高，R6）。
- **无障碍**：`<caption>`（视觉隐藏）、列头 `scope="col"`、姓名 `scope="row"`；尊重减少动态效果。
- 落实位置：`src/teacher.ts`、`src/teacher-grid.ts`、`src/teacher.css`；`tests/teacher-grid.test.ts`、`tests/accounts/teacher.spec.ts`。

### 5.9 打卡和排行榜（1.10.0）

橙色 `--streak` 只表示「你自己攒下的」：今天的格子、连续天数、排行榜上自己的那一份。别人的柱子是中性色。

- **题头**：左边 `N in a row`，右边依次是 `Day N`（44 × 17 px 的小曲线加文字，0 天时不出现）、奖杯（登录后才有，进了班级前 3 旁边有名次）、喇叭。每个点击区高 44 px。手机上总在一行：430 px 以下间距和小曲线变小，两个数字加起来超过 4 位或窄于 375 px 时不画小曲线。
- **5 格**：题头下面一整行。每答对一题满一格，新的一格从左往右填满；满 5 格后变成一条细线，不再占注意力。
- **盖在答题卡上的画面**（`.cover`）：打卡画面和排行榜都盖住整张答题卡，题目留在下面，只有一个主按钮 **Keep going**，按下后焦点回到答题框。它们不是对话框，不加遮罩。盖上时答题卡固定为 30rem 高，窗口更矮时跟着变矮（最少 343 px），并滚进画面，所以主按钮一直看得见；Escape 等于 Keep going。账号窗口打开时它们先收起。
- **打卡画面**：左上角大数字（`--t-days`）和 “day streak”，下面一行小字；曲线从左下往右上长，今天是最后一个实心点，不到 5 题时是空心点。没做题的那天曲线是平的，旁边写 “rest day” 和 f′ = 0，放不下就不写。每日提醒那一行排在曲线下面。
- **排行榜**：标题 “Solved this week”，右边 “Ends Sunday”。选班用分段控件，多于 3 个改用下拉框。柱子从高到低，第 1 名最左；自己没上榜时用一条橙色横线表示自己的题数，柱子上方写还差几题。不写后面有多少人，也不写自己的名次。
- **藏起自己的开关**在账号窗口里、每日提醒的下一行，样子和它一样。
- **文案**：从头数时不出现 “lost”“broken” 一类的词；榜上没有人时写 “1 question puts you on the board”。
- 落实位置：`src/check-in-ui.ts`、`src/board-ui.ts`、`src/curve.ts`；`src/main.ts` 的 `lay`、`openCheckIn`、`openBoard`、`mountActivity`；`src/style.css` 的 `.segments`、`.days`、`.cover`、`.check-in`、`.board`；`tests/accounts/motivation.spec.ts`。

## 6. 数学键盘

实现：`src/math-keyboard.ts`（布局数据）、`src/main.ts` 中 `layoutsFor(...)` 的调用、`src/style.css` 中 `/* Components — keyboard */` 一节。

### 6.1 布局

**一页，4 行 × 9 个单位**，没有页签（2026-09-27 起；此前为 Main / More 两页）。每个键最多有一个 **alt**（第二功能）。`[v]` 是本题变量（x、t 或 θ；隐函数题为 x）。表中 “主 / alt”：

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|
| 行 1 | sin / sin⁻¹ | cos / cos⁻¹ | tan / tan⁻¹ | 7 / x | 8 / y | 9 / z | ▫/▫ / ÷ | [v] | ⇧ |
| 行 2 | sec / sec² | csc / csc² | cot / cot² | 4 / u | 5 / v | 6 / w | · | ▫^▫ / ▫² | √▫ / √[v] |
| 行 3 | ( / \|▫\| | ) | e^▫ / e | 1 / r | 2 / s | 3 / t | − | ⌫（2 格） | |
| 行 4 | ← | → | ln / log▫ | 0 / θ（2 格） | | . / π | + | Check / Next（2 格，蓝底） | |

- sin⁻¹、cos⁻¹、tan⁻¹ 只是键帽，输入的是 `\arcsin` 等：判分器接受 arcsin，不接受 `\sin^{-1}`。
- **函数键自带括号**（1.12.0）：函数键和它们的 alt（反三角、sec² 等）插入 `sin(▫)` 并选中空框；紧接着再按 ( 不多加一对。括号里还空着时按一次 ⌫，函数名和括号一起去掉。← → 到了答案的尽头就停住，不离开答题框。光标因为点了别处丢掉时，下一个键照样输入（`src/answer-keys.ts`）。
- **抽象函数题**（题目的 `domain.functions` 非空，2026-10-21 起）：行 1 第 3 列 tan 换成 `g(▫)`，行 2 第 1–3 列 sec、csc、cot 换成 `f(▫)`、`f′(▫)`、`g′(▫)`；这四个键没有 alt，其他键与位置不变。这类题用不到 tan、sec、csc、cot；f 与 f′ 左右相邻，g 在 g′ 正上方（`layoutsFor(vars, functions)`，任务文档 `2026-10-21-practice-quality` S6）。键帽画空框，单按插入 `f\left(▫\right)` 等并选中空框；打字等价检查（`tests/math-keyboard.spec.ts`）跳过这四个模板键。四个键帽用同一个缩小字号（类 `practice-key-template`），390 px 与 320 px 下键面宽度不超过键宽减 4 px（2026-10-22 设计审核 F1，`tests/math-keyboard.spec.ts` 实测）。首次提示 “Hold a key or tap ⇧ for more” 在这类题里照常显示，这四个键按住或点 ⇧ 都不变（审核 F2，接受）。
- **积分题**（1.6.0，S17）：键盘随题目的答案类型换键，其他键的位置、alt 和读屏名称不变。不定积分：行 4 的小数点键换成 +C，在哪里按都加在答案最后，已经有了就不再加；alt 是小数点（1.12.0，此前是 C，alt 是 π）。三种积分题的 ln 键 alt 是 ln\|▫\|（1.12.0）。反常积分：行 2 的 sec、csc 合成一个两格宽的 diverges 键，没有 alt；它替换答题框里的全部内容，按一次 ⌫ 就整个删掉。收敛和发散的题键盘相同，不泄露答案。定积分用原来的键盘。
- **极限题**（1.11.0，S14）：行 2 的 sec 换成 ∞，csc 换成 DNE，两个键都没有 alt；其他键的位置、alt 和读屏名称不变。−∞ 是先按 − 再按 ∞。全部极限题（包括求 k 的题）用同一个键盘，所以键盘不透露答案。
- **整个答案是一个词的键**（diverges、DNE）：按下后替换答题框里的全部内容，按一次 ⌫ 整个删掉；答题框里已经是这样一个词时，下一个键替换它，不接在后面（DNE 之后按 ∞ 得到 ∞，不是 DNE∞）。实体键盘的规则相同（1.11.0，T11；`tests/limits.spec.ts`）。
- **取得 alt 的两种方式**：① 按住有 alt 的键 450 ms，键上方弹出气泡显示将输入的内容，松手输入；手指移动超过约 8 px 或移出键外则取消。② 点 ⇧：点一次只对下一个键生效，然后自动恢复；连点两次锁定，再点一次解除。⇧ 打开时，有 alt 的键换成 alt 并变为 `--tint` 色，没有 alt 的键保持原样（不变淡：它们仍然可以按，变淡会低于 4.5:1）。
- **手机上键上不印 alt**（负责人试过角标小字后否决：太挤），两个例外（1.12.0，负责人同意）：幂键的 ▫² 和积分题 ln 键的 ln\|▫\|，在键的右上角印 9 px 小字（3.2 节最小字号的例外）；**宽度 ≥ 700 px 时在键的右上角印淡蓝小字**（11 px、`--tint`、60% 不透明；← → ⌫ 与确认键不印），此时键宽约 60 px 以上，放得下（2026-09-27 第 14 轮）。发现方式：键盘第一次打开时，顶栏中间显示一行 “Hold a key or tap ⇧ for more”，第一次用过长按或 ⇧ 后不再显示（本机记录 `apcalc.keyboardAltTipSeen`）；帮助页与 What's new 说明。
- **顶栏**（原页签行）：左侧 **Hint?**、**Skip**，右侧收起键盘图标按钮，触控高度 44 px。提示用完时隐藏 Hint?；答对后隐藏 Hint? 与 Skip。MathLive 每次重建键盘都会清空这一行，由 `src/main.ts` 用 `MutationObserver` 自动补回。

规则（由 `tests/math-keyboard-layout.test.ts` 检查）：

1. 每行合计 9 个单位；数字 1–9 在第 4–6 列，组成 3 × 3 块，0 在底行第 4–5 列，小数点在第 6 列。
2. 第 7 列是运算列：分式、·、−、+。
3. ← → ⌫ 和确认键的 alt 与自身相同，⇧ 不改变它们（MathLive 默认给 ⌫ 的 shift 是全部清除，给 ← → 的是选择）；键盘上没有收起键。
4. 每个功能只出现一次：要么是某个键的主功能，要么是某个键的 alt。唯一的例外是变量：本题变量有自己的键，同一个字母也是某个数字的 alt（这样每个字母在任何题里都在同一个位置）；两处输入的命令相同。
5. 题库答案里出现的每种运算都能从键盘取得（主功能或 alt）。
6. 只有一个分式键，单按插入上下分式，alt 为 ÷（÷ 有优先级歧义：`1÷2x` 与 `1÷2·x` 的解析不同，见该任务文档 R8）。
7. 等待输入的位置在键帽上画空框（▫/▫、▫^▫、e^▫、√▫、log▫、\|▫\|）；只有真的插入变量的键帽才写变量。
8. 确认键在 MathLive 里不做任何事（一个空插入命令；MathLive 中没有命令的键会把标签当文字输入），由 app 处理：判分前等同 Check，答对后等同 Next，与按 Enter 相同。

取舍依据：题库 4,040 题的答案中，乘 94%、幂 66%、除 53%、sin / cos 各约 23%、eˣ 17%、√ 13%、sec / csc 8–9%、tan / cot 4–5%、ln 3%；反三角、log、∛、π 为 0%（`scripts/key-usage.ts`）。立方根键已去掉（需要时输入 ^(1/3)）。

### 6.2 尺寸

| 项 | 值 | 落实位置 |
|---|---|---|
| 左右内边距、键间距 | 4px | `src/style.css` `.ML__keyboard` |
| 单位宽度 | `min(calc((100cqw + 4px) / 9), 84px)` | 同上 |
| 键高 | 44px | 同上 |
| 390 px 下 | 键宽 39 px，9 列从 4 px 排到 386 px | 实测，见审查记录 `after/` |
| 1280 px 下 | 键宽 80 px，整块 752 px，居中 | 同上 |
| n 格键 | n × 单位 − 间距 | MathLive 规则 |

键宽 39 px 低于本站其他控件的 44 px，但高于 WCAG 2.5.8（AA）要求的 24 px；这是为了让常用键放在一页而做的有意取舍（审查记录第 4 节问题 2，用户选定 9 列）。

### 6.3 外观与反馈

- 键帽 `--surface`，底板 `--fill`，功能键使用 MathLive 的次级样式。
- **alt 角标只在 ≥ 700 px 显示**（幂键和积分题的 ln 键除外，类 `practice-mark`）：MathLive 默认在键的右上角画 alt 小字，只在宽度 ≤ 414 px 时隐藏，所以样式表先在所有宽度隐藏 `.MLK__shift`，再在 `min-width: 700px` 下对没有 `hide-shift` 类的键按上面的样式显示（任务文档 R18 与第 14 轮；只按手机宽度检查时，桌面上漏掉过）。由 `tests/math-keyboard.spec.ts` 在 390 / 600 / 700 / 1280 px 检查。
- **字体**：所有数学键帽用 LaTeX 键面，由 MathLive 以 KaTeX 字体绘制，与题目公式同一套字形（变量斜体、函数名直立）；确认键与顶栏按钮用界面字体。乘号显示 `·`，减号显示 `−`。
- 按下时背景变为 `--separator`，不缩放、不加过渡（P2）。确认键与顶栏按钮由 app 自己处理点按（MathLive 在键盘里取消了 pointerdown，触屏上不会产生 click），按下状态由 `.is-pressed` 类绘制。
- **⇧ 三态**照 iOS 键盘的 shift：关 = 功能键灰底、空心箭头；一次性 = 白底（`--surface`）、实心箭头；锁定 = 白底、实心箭头加下方横线。打开与锁定时箭头为 `--tint`，与变蓝的 alt 键帽一致。
- **长按气泡**：在键的上方显示 alt 的键面；出现用 `--dur-fast`，透明度 0→1 加缩放 0.95→1，`--ease-out`，以下沿为原点；松手输入时立即消失，不做动画；取消时用 `--dur-press` 淡出。没有 alt 的键不启动长按计时，按住等同单按。
- 键盘上关闭 iOS 的长按菜单与文字选择（`-webkit-touch-callout: none`、`user-select: none`，并阻止 `contextmenu`），否则系统菜单会与气泡同时出现。
- 触屏上关闭悬停高亮（`@media (hover: none)`），避免点过的键留着高亮。
- **不显示悬停气泡**：`.ML__keyboard [data-tooltip]::after { display: none }`。长按气泡是本站自己画的元素，不受这条规则影响。
- 功能键图标居中（偏移 ≤ 1 px）。MathLive 给退格键加了 `bottom right` 类，把图标推到角落，样式表把功能键统一改为居中。
- 没有撤销 / 重做 / 剪贴板工具栏（`editToolbar = "none"`）。

### 6.4 读屏名称

MathLive 把键帽的 `tooltip` 优先用作 `aria-label`，所以 `tooltip` 只写读音名称，不写 “Type …”。⇧ 打开时，MathLive 换用 alt 的 `tooltip`：

| 键 | 名称 | alt 的名称 |
|---|---|---|
| 0–9 | 数字本身 | 字母本身；0 为 theta |
| + / − / · | plus / minus / times | — |
| ( / ) | left parenthesis / right parenthesis | absolute value / — |
| . | decimal point | pi |
| +C（仅不定积分题，占小数点的位置） | plus C at the end | decimal point |
| diverges（仅反常积分题，占 sec、csc 的位置） | diverges | — |
| ∞（仅极限题，占 sec 的位置） | infinity | — |
| DNE（仅极限题，占 csc 的位置） | does not exist | — |
| sin / cos / tan | sine / cosine / tangent with brackets | inverse sine / inverse cosine / inverse tangent |
| sec / csc / cot | secant / cosecant / cotangent with brackets | secant squared / cosecant squared / cotangent squared |
| f(▫) / f′(▫) / g(▫) / g′(▫)（仅抽象函数题） | f of / f prime of / g of / g prime of | — |
| ln | natural log with brackets | log base；积分题 natural log of an absolute value |
| ▫/▫ | fraction | divide |
| ▫^▫ | power | squared |
| √▫ | square root | square root of [v] |
| e^▫ | e to the power | e |
| [v] | x / t / theta | — |
| ⇧ | shift（状态用 `aria-pressed`） | — |
| ← / → / ⌫ | move left / move right / delete | 同左 |
| Check / Next | check answer / next question | 同左 |

顶栏按钮使用普通 `<button>`：Hint?、Skip 读出按钮文字，收起按钮的名称为 “Hide keyboard”。首次提示是装饰性文字（`aria-hidden`），功能说明在帮助页。

### 6.5 已知限制

- alt 只能靠触摸 / 鼠标长按或 ⇧ 取得；MathLive 的虚拟键盘本身没有键盘焦点顺序，读屏或开关控制用户无法从虚拟键盘取得 alt。替代路径是用实体键盘直接输入（`arcsin`、`/`、`^`、`sqrt` 等，见帮助页的 Typing formulas）。
- **长按借用 MathLive 的内部字段**：长按到时直接写 `_shiftPressCount = 1`，因为公开的 `shiftPressCount` setter 会调用 `render()`，清掉被按住键的按下状态，松手就不会输入 alt。这依赖 MathLive 0.110 的内部实现；升级 MathLive 时，守护测试会失败，需要重新检查（任务文档 `2026-09-27-keyboard-polish` R12）。
- **iPhone 上键盘层的高度**：MathLive 把键盘层设为固定定位、`height: 100%`。iOS Safari 带底部浮动地址栏时，这个 100% 按 “大视口” 计算，比可见高度多约 13 px，键盘最后一行被挤出屏幕（2026-09-27 真机读数：可见 714 px，键盘底边 727 px）。`src/main.ts` 把 `window.innerHeight` 写进 `--practice-viewport-height`（`resize` 与 `visualViewport` 的 `resize` 时更新），`body > .ML__keyboard` 用它作高度。仿真无法复现这个差值，改动键盘定位时需要真机确认（任务文档 `2026-09-27-iphone-viewport-storage`）。
- **输入时的页面滚动**：MathLive 每按一个键都会滚动页面（`scrollIntoView` 加一次按键盘顶边计算的 `scrollBy`），iPhone 上输入幂、根号时页面会跳一下。答题框设置了 `onScrollIntoView`：手机键盘打开时交给 `keepAnswerVisible()`，只在答题框确实被键盘挡住时滚动；其他情况保持 MathLive 的 `scrollIntoView({ block: "nearest" })`。MathLive 在答题框内部按光标滚动的逻辑不受这个选项影响（任务文档 `2026-09-27-iphone-viewport-storage` R5）。另外，分式、幂、根号之后 MathLive 会把选中的占位框写进它的隐藏输入元素并选中这段文字，iOS Safari 随即滚动页面去 “露出” 选区，看起来就是跳一下（R8）。屏幕键盘打开时跳过这一步（`quietKeyboardSink()`，借用 MathLive 0.110 的内部字段 `_mathfield.keyboardDelegate`，升级 MathLive 时守护测试会失败）；这段文字只给系统的复制 / 文字服务用，屏幕键盘用不到。兜底：按下编辑键后 500 ms 内，页面若被移动且不是 `keepAnswerVisible()` 滚的，就滚回原位（`heldScroll`，R6）；Check / Next 键与键盘顶栏按钮不受此限制，因为它们可能换题。
- **iPhone 上本地存储打开不正常**：真机上 IndexedDB 偶尔打开无响应或失败（2026-09-27）。启动时最多等 5 秒，超时或失败都显示 “We couldn’t open your saved progress.”，主按钮 Reload，次要的 Continue without saving 进入临时模式（`src/main.ts` 的 `loadStateWithin`、`chooseAfterStorageFailure`；`tests/app.spec.ts` 用真实的卡住与失败模拟）。
- iOS Safari 不支持 `navigator.vibrate()`，网页无法触发触觉反馈。
- WebKit 仿真不能完全复现 iOS 点按后的悬停残留；与键盘有关的改动需要真机确认。
- **MathLive 的焦点记录**：MathLive 另外记着“当前在输入的答题框”，只有浏览器焦点真正移到别的元素上才会清除，它自己的 `blur()` 不会清除。如果一个仍被记为聚焦的答题框被删掉，下一个答题框获得焦点时就会报错。因此换题前要把焦点移到 Next 按钮上（`next()` 中已处理）。另外，答题框有焦点且键盘打开时，把它设为只读会让 MathLive 收起键盘，所以这种情况下改用 `beforeinput` 拦截编辑。

## 7. 动效

已实现：`src/style.css` 的 `/* Tokens */`（令牌）、`/* Components — dialog */`（对话框）和 `@media (prefers-reduced-motion: reduce)`（减少动态）；`tests/motion.spec.ts`。

| 频率 | 例子 | 规则 |
|---|---|---|
| 每次练习数百次 | 键盘按键、输入、光标移动 | 不做动画 |
| 每题一次 | 框内结果出现、按钮状态变化、⇧ 打开时键帽变色 | 只做颜色 / 背景过渡，`--dur-fast` |
| 词块题，每次点词块 | 词块飞进空格，其他空格让开 | `transform`，200 ms，`--ease-out`；减少动态时直接到位（5.2a） |
| 按需 | 长按气泡 | 出现 `--dur-fast`（透明度加 0.95→1 缩放），输入时立即消失，取消时 `--dur-press` 淡出；见 6.3 |
| 答对时，每题最多一次 | 答题框、对勾、连对数字 | 答题框放大到 1.02 再回来（220 ms），对勾画出来（180 ms），连对数字跳一下（320 ms，只在第一次就答对时），都用 `--ease-out`；和声音同时开始，重画页面时不重播 |
| 每天一次 | 打卡画面 | 曲线从左往右画出来（约 0.7 s），天数的个位滚到新的一位，今天的点弹一下；答对后 0.7 s 出现，头 1.1 s 点 Keep going 无效，免得误触 |
| 偶尔 | 排行榜 | 柱子依次长高，每根晚 60 ms；自己的线最后画出 |
| 偶尔 | 对话框 | `@starting-style` 从 `scale(0.95)` 加透明度进入，`--dur-base`；退出不慢于进入 |
| 少见 | 连对庆祝 | 见下文 |
| 讲解 | 路线图例题走一步 | 正在问的那一块沿线移动（按路程 380–1300 ms），身后的线变成强调色；式子里同名的部分从旧位置移到新位置（620 ms），底色滑到新的一块（420 ms），都用 `--ease-in-out`。页面立即是新的状态，动效只解释它；新的操作立即结束动效；减少动态时不移动 |

- 进入和按下一律 `--ease-out`；不用 ease-in；不从 `scale(0)` 开始。
- 只对 `transform`、`opacity`、颜色类属性做动画，写明属性名，不用 `transition: all`。例外：路线图里跟在后面的线和答对的对勾用 `stroke-dashoffset`，主按钮的边用 `box-shadow`。
- 不做动画：答错（连声音也没有）、下一题出现、连对数字的滚动计数（打卡画面的天数会滚，那是一天一次）、学习路径的展开收起、自动前进进度条（已经是每 50 ms 线性更新）。
- 连对庆祝：连对达到 10 以后，每答对一题放一次满屏彩纸（1.6 秒）；连对数字跳动加火花。这是用户明确保留的设计（2026-09-26）。
- **减少动态**（`prefers-reduced-motion: reduce`）：去掉位移、缩放、画对勾、画曲线、柱子长高和彩纸（包括长按气泡的缩放和主按钮的下沉），保留颜色和透明度过渡；不再使用“所有 transition 一律关闭”的通配规则。MathLive 不检查这项设置，所以另有一条规则关闭键盘的滑入动画（同一个媒体查询里的 `.ML__keyboard`）。

## 8. 无障碍底线

目标 WCAG 2.1 AA。

| 项 | 规则 | 落实位置 |
|---|---|---|
| 对比度 | 文字 ≥ 4.5:1，控件边框 ≥ 3:1 | `tests/contrast.test.ts` |
| 字号 | ≥ 12 px，使用 rem | `tests/visual-tokens.spec.ts` |
| 触控目标 | ≥ 44 × 44 px；键盘键宽例外，见 6.2。原生 `<select>` 也算：用 `appearance: none` 才能在 WebKit 里得到 44 px（5.8） | `src/style.css` 按钮规则；`src/teacher.css` 的 `.teacher-select` |
| 焦点 | `:focus-visible` 下 3 px `--focus` 描边 | `src/style.css` 的 `/* Base */` 一节 |
| 公式 | `role="math"`，`aria-label` 为 MathLive 的朗读文本，不暴露 LaTeX | `src/main.ts` 的 `math()` |
| 反馈 | `aria-live="polite"`，颜色之外有符号或文字区分 | `src/main.ts`、5.3 |
| 标题层级 | 每页一个 `h1` | 练习页为页眉中的站点标题 `h1.brand-heading`；帮助页为页面标题；`tests/app.spec.ts`、`tests/motion.spec.ts` |
| 键盘读屏 | 每个键有读音名称 | 6.4；`tests/math-keyboard-layout.test.ts` |

## 9. 文案

- 只用英文；句子用句号结尾，按钮不用句号。
- 按钮写动作（“Check answer”、“Move progress”），确认对话框的按钮写出具体后果（“Reset this device”）。
- 错误信息说明发生了什么、下一步怎么做，不出现内部代码或 LaTeX。
- 同一件事全站用同一个词：对话框标题与触发按钮的动词一致。
- 学习进度术语固定：Basic、Mixed、Ready；不另造同义词。
- 用户可见的文案或行为变化，同一轮同步 `README.md`、`help.html` 和 What's new（见 `AGENTS.md`）。

## 10. 发布前审核

凡是版本号要提升的改动，发布前按 [`review-workflow.md`](review-workflow.md) 做设计审核，分两级。**常规审核**每次都做：用 `npm run design:capture` 截图，只比对受本次改动影响的界面状态，对照本文件的相关规则，不调用评审技能。**完整审核**只在新增界面或组件、修改本文件的原则或令牌、较大改版或用户要求时做：派全局子代理 `design-reviewer`（模型和强度见 `~/.claude/models.toml`，运行全局技能 `design-review`）一次完成三个视角，Claude 核实定级；与任务 Spec 冲突的结论先回到 Grill 问负责人。两级都是 P0 / P1 阻塞发布。审核清单逐条对应本文件第 2–9 节。
