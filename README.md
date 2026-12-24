# AP Calculus Practice

AP 微积分自适应练习网页。首页列出四个板块（极限、导数、积分、图表题）；现在能练的是极限、导数和积分，图表题标为 Coming soon。另有三张「第一步」路线图（见“板块和路线图”）。电脑与手机均可使用。不登录时学习状态只存在浏览器本机，可用进度代码／二维码迁移；学生用老师发的登录码登录后，进度同时保存在线上，换任何设备都能接着练（见“学生账号与在线保存”）。

## 本地启动

需要 Node.js 24（构建工具）与 npm。

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:5173/ 。生产构建：

```sh
npm run build
npm run preview
```

字体、公式组件、判分 Worker 都随站点部署。无需任何付费 API。学生账号用 Cloudflare 免费计划里的 Pages Functions 和一个 D1 数据库。`npm run dev` 不运行 Functions；要在本机试账号功能，先运行 `npm run build` 和 `npm run db:local`（建表并写入测试班级 TEST），再运行 `npx wrangler pages dev dist --ip 127.0.0.1 --port 8788`，打开 http://127.0.0.1:8788/ ；开着它时 `npm run dev` 也会把 `/api` 转发过去。手机访问本机开发服务时可用 `npm run dev -- --host 0.0.0.0` 并打开电脑的局域网地址；普通局域网 HTTP 不提供摄像头权限，请使用代码／二维码图片导入。正式站点使用 HTTPS。

## 教师设置

编辑 `public/practice-config.json`：

- `initialUnlockedLevel`：新用户初始开放到哪一级，1–6；不是学习上限。默认 1。
- `disabledFamilies`：禁用技能 ID 列表，ID 见 `src/catalog.ts`。默认关闭第 6 级：`["parametric", "vector", "polar"]`（2026-10-21 负责人决定，曲线与坐标暂不练习）；学习路径中该级显示 Not included。删去这三个 ID 即可重新开启。
- `strands`（可省略）：导数以外的板块各一项，例如 `"strands": {"limits": {"initialUnlockedLevel": 1, "disabledSkills": []}, "integrals": {"initialUnlockedLevel": 1, "disabledSkills": []}}`。`initialUnlockedLevel` 是该板块的起始等级（极限 1–6，积分 1–7），`disabledSkills` 是要关闭的技能 ID（极限以 `lim.` 开头，积分以 `int.` 开头）。没有写的板块从第 1 级开始，技能全部开放。上面两个旧字段只管导数。
- `sessionLength`：旧配置兼容字段，当前连续练习不再使用它限制题数。
- `revision`：修改配置后更新此标签。

配置在新练习开始时重新获取。当前练习使用开始时的快照。静态站点更改配置后重新构建部署。

## 学生操作

在首页 Limits、Derivatives 或 Integrals 一行按 Start practicing 开始，焦点进入答题框；已有进度时按钮显示 Continue practicing，下方提示接下来的技能。输入公式后点击 Check answer 或按 Enter，失焦不会判分。答对后 Check answer 与 Need a hint? 隐藏，Next question 成为唯一的主按钮并获得焦点，再按 Enter 立即继续；不操作则倒计时 1.5 秒自动继续。答错或输入无效时焦点回到答题框。判分结果在所有设备上都直接显示在答题框里：答对时边框变绿，右侧显示 ✓ Correct，框底是倒计时线；答错时边框变琥珀色，显示 ! Not quite（答错的说明句只给读屏软件）；输入无效或无法判定时显示 Check your input，并在答题框下方用一行琥珀色小字说明原因（如括号不配对、用了本题以外的变量）；积分题漏写 + C、把精确值写成小数，或极限是 ∞ 或 −∞ 却答 DNE 时，这行小字也说明原因；长答案的末尾会在提示文字下淡出，改答案后提示和小字消失。页面下方不再显示反馈框和 Next in 3s 进度条。手机上数学键盘打开时，页面下方的按钮栏也隐藏：Check / Next、Hint?、Skip 都在键盘上（见下一段）。点提示后，新提示会滚进视野。下一题自动聚焦，手机数学键盘保持展开。打开帮助、迁移或 What’s new 窗口，或切到后台，都会取消当前倒计时。接受合理的未化简等价答案。Need a hint? 依次显示规则、结构、完整解析。极限和积分的第二步先用一句话说明这道题的情况（极限题说明代入后得到什么），下面是要处理的式子。查看教学帮助会作为一次非独立完成记录；输入指南不影响学习记录。

电脑和手机都可点 Math keyboard 打开数学键盘。键盘只有一页，4 行 9 列，左右基本占满屏幕，所有数学键都用与题目相同的数学字体。左侧三列是 sin/cos/tan、sec/csc/cot，第 3 行是括号 ( )、e^▫，底行是 ←、→、ln；中间是 7-8-9 / 4-5-6 / 1-2-3 / 0 . 的数字块；第 7 列是运算列：分式（上下两个空框）、乘号 ·、−、+；右上是本题变量（x、t 或 θ，隐函数题为 x）和 ⇧，第 2 行右侧是幂 ▫^▫ 和根号 √▫，第 3 行右侧是删除，右下角是蓝色的确认键：判分前显示 Check，答对后显示 Next，与按 Enter 相同。等待输入的位置都画成空框。**每个键最多有一个第二功能（alt）**：sin/cos/tan → arcsin/arccos/arctan（键帽显示 sin⁻¹ 等），sec/csc/cot → 平方，分式 → ÷，幂 → 本题变量的幂，√ → 本题变量的平方根，( → 绝对值，e^▫ → 常数 e，ln → 带底数的 log，7 8 9 → x y z，4 5 6 → u v w，1 2 3 → r s t，0 → θ，小数点 → π。积分题会换键，其他键位置不变：不定积分题的小数点键变成 C（alt 仍是 π），反常积分题的 sec、csc 合成一个两格宽的 diverges 键；用实体键盘也可以直接输入 C 和 diverges。极限题的 sec 键变成 ∞，csc 键变成 DNE（没有 alt），所有极限题的键盘都相同，所以键盘不透露答案；−∞ 是先按 − 再按 ∞，DNE 会替换答题框里已有的内容。实体键盘可以输入 `DNE`、`does not exist`、`infinity` 或 `oo`，大小写都行。取得 alt 有两种方式：按住键约半秒，键上方的气泡显示将输入的内容，松手输入（手指移开则取消）；或点 ⇧，下一个键输入 alt，连点两次 ⇧ 锁定、再点解除；⇧ 打开时有 alt 的键会换成 alt 并变蓝。手机上键上不印 alt；窗口宽度 700 px 以上（电脑）时，有 alt 的键右上角印一个淡蓝小字提示。键盘第一次打开时顶栏中间有一行提示 Hold a key or tap ⇧ for more，用过一次长按或 ⇧ 后不再显示。立方根键已去掉，可输入 ^(1/3)。抽象函数题（含 f、g 的题）只换四个键：tan、sec、csc、cot 变成 f(▫)、f′(▫)、g(▫)、g′(▫)（g 在第 1 行第 3 列，f、f′、g′ 在第 2 行左侧），单按插入函数并选中括号里的空框；电脑上也可直接输入 `f'(x^3)`。键盘顶栏左侧是 Hint?、Skip，右侧是收起键盘按钮；提示用完时 Hint? 隐藏，答对后只剩收起按钮。收起后可以用题目下方的 Math keyboard 重新打开。按键没有悬停提示，读屏软件会读出按键名称（如 fraction、square root、sine；⇧ 打开时读 alt 的名称）。顶栏没有撤销、重做和剪贴板按钮。所有角度均为弧度；`ln` 是自然对数，`log` 为常用对数（ln 的 alt 是一个可填底数的 log）。答案只输入表达式，不写 `y=`。

打开页面时如果 5 秒内无法打开本机保存的进度（iPhone Safari 偶尔会卡住或失败），页面会提示 “We couldn’t open your saved progress.”，主按钮 Reload 重新载入（通常即可恢复，已保存的进度不受影响），次要的 Continue without saving 进入不保存的临时模式（页面顶部提示先导出进度）。

同一个浏览器里可以同时开几个标签页（或窗口），它们共用一份进度：在哪个标签页作答、看提示或跳过，都记在最新的进度上。回到一个标签页时，如果另一个标签页保存过，页面会显示最新进度和当前打开的题目；不会把任何题记成跳过，只有已输入但还没点 Check answer 的答案不保留，打开着的窗口也会关闭。没有新内容的标签页切到后台或关闭时不写入任何东西。在一个标签页登录、退出、导入、重置或恢复备份后，另一个标签页接着用新的进度和账号。两个标签页显示同一道题时只计一次。更新到 1.7.0 之前就打开着的 1.6.0 或 1.6.1 页面不再往本机写入：它下次保存时提示 “You signed out in another tab. Reload this page.”（学生其实没有退出，重新载入即可），之后按不保存的临时模式继续。

进度成功打开后，网站请求浏览器长期保存数据（`navigator.storage.persist()`，浏览器可以拒绝）。iPhone Safari 会删除连续约 7 天使用 Safari 却没打开过的网站的本机数据（添加到主屏幕的网站不受影响），帮助页提醒 iPhone 学生添加到主屏幕，并在长假前导出进度。

网站更新后，本机已有进度的学生下次打开页面时会看到 What’s new 窗口，列出自上次看过以来的所有更新，看过一次后不再自动弹出；第一次使用的新设备（包括用二维码链接首次恢复进度）不弹。页脚的 What’s new 按钮显示当前版本号（如 v1.1.1），可随时重新打开全部更新记录。浏览器禁用站点存储时不自动弹出。“已读”标记只存在本机浏览器，不进入进度、导出代码或备份。

页面跟随系统的浅色／深色设置；公式以可朗读文本提供给读屏软件。完整的英文学生说明在 [How to use](help.html)。Progress 内直接展开各等级查看技能与复习日期。独立连对从第 5 题起每次播放局部庆祝，从第 10 题起每次增加全屏彩纸；开启“减少动态效果”时停用动画。

[技能层级审查](docs/skill-hierarchy-review.md) 和 [二维码字段审查](docs/progress-payload-review.md) 是 2026-09 的历史记录（26 个技能，进度代码 profile 1–3）。现行课程见下面的「六级课程」和「积分板块的七级」，现行进度代码见「在设备之间迁移」。每个技能按基础线、混合线推进；v1 进度按保守规则迁移。

## 板块和路线图

首页的标题是 Choose a topic，下面按顺序列出四个板块：Limits、Derivatives、Integrals、Graphs and tables。前三行各有 Start practicing（已有进度时是 Continue practicing，并显示接下来的技能）；最近练的板块用主按钮，其余用次要按钮；还没有练过的学生，主按钮在 Limits。Graphs and tables 一行右侧是沙漏图标，提示和读屏名称是 Coming soon，没有开始按钮。Limits、Derivatives、Integrals 三行各有一个路线图标，提示和读屏名称是「<板块> roadmap」，链接到路线图页对应的图。Graphs and tables 一行写明它的题是三张路线图里表格和图像的题。重复出现的 Roadmap 和 Coming soon 用图标表示，文字放在提示里。

做题中途点左上角的网站标志（提示和读屏名称是 All topics）回到这个首页；当前这道题和本轮练习都保留，按 Continue practicing（下面显示当前题目的技能）回到同一道题。每个板块各留一道没做完的题：换到另一个板块再换回来，还是原来那道题，不算跳过。刷新页面仍回到题目。路线图页和使用说明页左上角的标志也打开这个首页。

路线图页 `/roadmap.html`（英文，标题 Roadmaps）有三张图：`#limits`、`#derivatives`、`#integrals`。每张图是一个循环：从 Start 开始，判断一个接一个往下排，每个判断只有 yes 和 no；判断旁边是它的 yes 通向的那一步（例外：积分图「Can a factor go into d(□)?」旁边是它的 no，即「都不行」的停止框，yes 往下）；最后一个 no 通向最后一步；每一步都有一条线回到开头；第一个判断答 yes 的地方是终点（用公式，或极限的值）；极限图还有第二个终点「The limit is ±∞」。极限图 3 个判断，导数图和积分图各 5 个判断。除了回到开头的框，每个框在文字下面都有一行式子，表示这个框管的样子（例如「a product?」下面是 x²·eˣ）；法则里的 u 和 v（分部积分的 A 和 B）各用一种颜色，例题里对应的部分用同样的颜色。图下面是「先处理的几种形式」小表：看到什么、怎么做。

每张图上面有一排例题（极限 4 个，导数 5 个，积分 5 个），一直有一个选中。面板显示它现在的式子、正在问的那一块（有底色）和当前框的问题；电脑上（和手机横放时）面板在图的右边，手机竖放时固定在窗口底部。学生答 Yes 或 No：答对就沿着线走到下一个框，理由留在下一个问题的上面；答错显示「Look again.」和理由，留在原处。做完一步，按钮把剩下的部分送到下一个问题或带回开头，「Round N」是第几圈。走完后可以再来一遍（Again）或看下一个例题（Next example）。三个图标是 Back（退一步）、Play（自动走完；做别的操作、滚动页面或离开页面就停）和 Notes on this box（这个框的完整说明和写好的例题）。点任何一个框（或用键盘聚焦后按 Enter 或空格），就打开一个走到这个框的例题。走的时候，正在问的那一块沿着图上的线移动，式子里没变的部分移到新位置；系统设置了减少动态效果时不移动，只换颜色。

页面开头说明 the table 指学生已经会的基本公式。390 px 和 320 px 宽时整张图不用左右滑动。页面跟随系统的浅色／深色设置。图由网站自己按数据画出来，不加载画图库。

做题时，题目标题右边的 Roadmap 按钮（700 px 及以下只显示路线图标，文字是读屏名称）在对话框里打开本题所属板块的图（极限题是极限图，导数题是导数图，积分题是积分图）和它的例题（同一个组件，但不带「先处理的几种形式」小表；下面有 All roadmaps 链接到路线图页）。例题是固定的，和当前这道题无关。打开它不算提示：不写进进度，之后第一次答对仍然计入连对，三级提示不变。图上不标出当前这道题走哪条路。按钮不在答案下面的那一行里，所以手机上数学键盘打开时也点得到；打开对话框会收起数学键盘。答案下面仍是 Check answer、Need a hint?、Skip 三个按钮。

图的数据在 `src/roadmap/charts.json`，由任务文档 `docs/reviews/2026-12-18-practice-strands/roadmap/build_site_data.py` 从 `roadmap/v2/` 生成，不手工修改；`tests/roadmap-data.test.ts` 检查图的完整性（每个判断都有 yes 和 no、每一步都回到开头、每张图不超过 6 个判断）。框里的式子在 `src/roadmap/boxes.ts`，例题在 `src/roadmap/walks.ts`；`tests/roadmap-walks.test.ts` 检查每个例题都沿着图上的线走、每一行的数值都和原题相同、每个框都有例题走到。

## 六级课程

下面是 Derivatives 板块的课程；Limits 板块的六级和 Integrals 板块的七级见后面两节。三个板块的等级、复习和掌握度互不影响；连对数和今日题数合在一起算。

1. 常数、幂、和差与根式。
2. 指数、对数、sin、cos。
3. 乘积、商，tan、cot、sec、csc（在商法则之后），组合 I（两条法则，不含链式法则）。
4. 链式法则，组合 II（链式法则加一条其他法则，内层简单）。
5. 隐函数、反函数点值，arcsin、arccos、arctan（在反函数之后），高阶导数，组合 III（商加链式、链式加链式、三条法则），抽象函数（f、g 的一层复合，只考符号求导，没有表格题）。
6. 参数、向量与极坐标导数（默认由教师设置关闭）。

顺序由负责人在 2026-10-21 定下（任务文档 `docs/reviews/2026-10-21-practice-quality/plan.md` S8）：乘积法则不再以 tan 为前置，全部答对的学生在第 12 题遇到第一道乘积题。每个技能仍有 Basic 和 Mixed 两类题：Basic 建立该技能规则，Mixed 把它和已通过的技能组合；约每三题一道 Mixed。等级在本级所有启用技能通过后开放。

### 极限板块的六级

1. 代入：代入就得到数；分段函数看两侧。
2. 无穷极限：非零数除以 0；ln 或 e 的里面趋于 0 或 ∞。
3. 0/0 先化简：因式分解约分；分式套分式；乘共轭；含 |x − a|。
4. 三角、夹逼、连续：sin u / u；给出上下界的夹逼和振荡；求使 f 连续的 k。
5. x → ±∞：多项式之比；含平方根；比较 ln x、幂和 eˣ 的增长快慢。
6. 用导数：极限是某个函数的导数；洛必达法则。

技能 ID 以 `lim.` 开头，见 `src/catalog.ts`；模板在 `src/limit-templates.ts`，共 83 个，清单是 `docs/reviews/2026-12-24-limits-strand/forms.md`。能用代数做的题，解答用代数；只有第 6 级的洛必达技能用洛必达法则，并先检查是 0/0 或 ∞/∞。

判分规则（`src/grading.ts`，任务文档 `docs/reviews/2026-12-24-limits-strand/plan.md` S7–S9）：

- 答案是精确值、∞、−∞ 或 DNE；四舍五入的小数算错，+∞ 和 ∞ 相同。
- 左右极限不同（包括一侧是 −∞、一侧是 ∞）或函数振荡时，答案只能是 DNE。
- 极限是 ∞ 或 −∞ 时答 DNE 算错，并提示写出是哪一个。
- 两个答案写在一起（例如 ±∞）、含变量，或写 undefined、none、no limit 时不判分，提示怎样写。
- 求 k 的题答案是一个数，判分规则和其他精确值相同。

### 积分板块的七级

1. 公式表：幂函数、指数函数、1/x、三角函数的成对公式、arctan 和 arcsin。
2. 先改写：拆开、展开、逐项相除；线性内层 ax + b。
3. 换元：内层是多项式；内层是 eˣ、ln x、三角函数或 √x；结果是对数；多出一个 x。
4. 定积分：直接用公式；用换元。凑微分时上下限保持 x 的值；多出一个 x 而写成 u 时，上下限换成 u 的值。
5. 分部积分：x 乘 eˣ 或三角函数；含 ln x。
6. 有理函数：先除；配方；部分分式。
7. 反常积分：上下限是无穷；被积函数无界。

技能 ID 以 `int.` 开头，见 `src/catalog.ts`；模板在 `src/integral-templates.ts`。完整解答按老师的写法：把会积的部分放进 d( )，例如 ∫2x(x²+1)⁴ dx = ∫(x²+1)⁴ d(x²+1)。

判分规则（`src/grading.ts`，任务文档 `docs/reviews/2026-12-23-integrals-strand/plan.md` S7–S12）：

- 不定积分：网站对学生的答案数值求导，在 24 个点和被积函数比较，所以任何等价形式都算对。没有加常数 C 算错。对数里漏写绝对值算对，并提醒；有提醒时不自动进入下一题。
- 定积分：答案必须等于精确值（50 位下相差小于 1e-30）；四舍五入的小数算错。
- 反常积分：答案是一个数或单词 diverges；∞ 不判分。
- 数字后面的 `e` 一律是自然常数：`7e-7` 是 7e − 7，不是科学计数法。

### 题目生成

题目在浏览器中按规则即时生成，不存储整套固定题库。`GENERATOR_VERSION` 为 `3.0.0`；`src/templates.ts` 用声明式注册表定义模板，每个模板有稳定的字符串 `key`，并以元数据标明导数阶数、奇次根等属性，不再依赖模板数字的隐含含义。模板变体按技能难度选择基本函数、系数、幂次和组合；求导器从同一棵表达式树计算答案和中间步骤。

数字规则（S1/S2）：题目里的系数与常数 Basic 用 1–5、Mixed 用 1–9；正指数 2–6，负指数 −1 到 −4，分数指数的分母为 2 或 3；化简后答案中的整数都小于 100，三阶导数答案不超过 200；同一和式不出现同次项，不出现函数自乘，指数与对数的底只用 2、3、5、10，反函数取点只用 −1、0、1、2，隐函数常数不超过 36、极坐标常数不超过 9。`tests/number-policy.test.ts` 每个模板 200 个种子检查这些规则。显示上数字直接写在字母或函数前（`15x^8`），被减项与首项负系数不加括号。

抽象函数题用 `["Fn", name, order, arg]` 节点表示 f、g 及其导数；判分时用三组隐藏的具体函数（都恒为正）代替 f、g，三组都相等才算对；只有这类题的解析器认识 f、g。

每道题的 `requiredSkills` 根据实际表达式推断，并包含题型本身所需的技能；`supportingSkills` 保留为兼容字段。隐函数使用通用 graph curve 描述曲线，判分器沿生成的曲线采样。随机种子用于复现；本机学习记录仅保存 q2 短指纹以减少近期重复。测试生成的 11,200 题 corpus 只保存在忽略的测试产物目录，不会进入学生站点。

覆盖求极限、求导和积分的计算；没有证明、图表分析、文字应用题，极限和积分里也没有未知函数 f、表格或图像的题。

## 掌握度、FSRS 与升级

每个技能有一个掌握度估计：学生正确运用这个技能的概率（`src/mastery.ts`）。思路接近 IRT／Elo：每道判分题更新它用到的每个技能。本题预测答对率是这些估计值的乘积；答对时每个技能上调，答错时每个技能下调，估计值最低的技能被下调得最多（合取模型）。参数先按等级手设，起始值 L1 0.62、L2 0.58、L3 0.45、L4 0.40、L5/L6 0.35；以后有作答数据可以再校准。

- 首次独立正确算答对；明确错误或查看教学帮助算答错。每道题最多记一次；原题重试不重复记。语法无效、无法判断与跳过不记分。
- 估计值达到 80% 即通过（粘性），开放依赖它的技能与等级。第 1、2 级技能第一次答对即可通过；第 3 级起需要两次。
- 达到 85% 为 Ready（粘性）。已通过的技能若低于 60% 进入补弱（Rebuilding）：隔两道其他题后安排它的 Basic 题，回到 80% 再解除。未通过的技能答错属于正常学习，不进入补弱。
- 约每三题一道 Mixed 题；旧的“诊断所有先修技能”和“两道新题清除补弱”规则已取消。
- 复习时间仍由精确锁定的 `ts-fsrs 5.4.2`（FSRS-6.0）决定：目标保持率 0.9，最大间隔 180 天，关闭随机扰动，学习步 1m/10m、重学步 10m。主技能按首次结果评 Good 或 Again（到期才更新）；答对的组合题也给其中到期的组件技能记一次 Good。
- 若所有可练技能都在等待，结束这次练习，等 FSRS 到期再继续。
- 模拟验收（`tests/simulation.test.ts`、`tests/learning-path.test.ts`，40 名模拟学生，各带一个隐藏薄弱技能）：第一道乘积/商/链式题中位数第 29 题，补救题 10 道，32/40 名学生的薄弱技能得到针对练习；全部答对的学生第 12 题遇到乘积法则。

掌握度估计不是经过校准的成绩，FSRS 保持率也不是；随机变式的学习效果仍需真实课堂观察。

## 在设备之间迁移

1. 原设备点击 Move progress（窗口标题为 Move your progress）→ Export progress。
2. 复制完整代码，或展示二维码；可点 Save QR image 保存原尺寸图片。
3. 手机相机扫新版二维码会直接打开网站：新设备恢复并开始练习，已有本机进度则确认替换；链接数据位于 URL fragment，不发送给服务器，读取后从地址栏清除。也可手动打开同一版站点 → Move progress → Import progress。
4. 粘贴代码、扫描二维码或选择二维码图片。
5. 检查摘要后点击 Replace with this progress。

所有进度入口统一经过 `migrateProgress`：本机启动、备份恢复以及 DSP1／DSP2 导入都会先核对课程、调度器、算法和参数身份，再按已登记路径迁移。未知身份会拒绝且不改动数据；遇到更新版本的存档或 compact profile 会提示 `Reload the page to update`，请先刷新页面加载新版再重试。代码不完整或损坏时提示 `This progress code can’t be read`，请重新复制完整代码，或在原设备重新导出。

进度格式 4（课程 `ap-calculus-1`，2026-12）：每个板块各有一个已解锁等级（`unlocked`），`skillCount` 记录写入时的技能总数。技能表只在末尾增加；技能更多的存档来自更新的网站，会提示刷新页面，所以以后加板块不需要新格式。格式 3 迁移时，原等级成为导数的等级，导数的技能、复习卡、掌握度、连对和日期计数都不变，积分从第 1 级开始；没做完的题保留。1.6 的存档（48 个技能）保留全部数值和没做完的题，极限从第 1 级开始。1.5 或更早的网页还开在另一个标签页时，它存回的旧格式不会盖掉新进度。下次打开时按这个规则取舍：升级后只有旧页面练过，就接着旧页面的进度；两边都练过，就用新页面的进度，旧页面的练习存为备份；旧页面如果已经把练习存到线上，已登录的学生会看到选择窗口。在旧页面登出后，还开着的新页面不再保存，并提示刷新；刷新后不再显示那份进度。每个版本的进度、备份和账号各有自己的记录，名称里有格式号和技能总数（现在是 `state-f4-s64`、`backup-f4-s64`、`account-f4-s64`），旧版网页读不到也改不到；新版第一次打开时，把上一版的记录改成自己的名称。`latest` 只记下这台设备属于哪一版：1.6 的网页看到它就不再保存（见上面「同一个浏览器里可以同时开几个标签页」一段）。

进度格式 3（课程 `ap-derivatives-3`，2026-10-21）：v2 迁移时按原状态给出掌握度初值（Ready 0.92、Basic 已通过 0.82、补弱中 0.55、其余为等级起始值），清空诊断队列，并把已解锁等级提到每个已通过技能在新路径中的等级，保证已通过的技能继续复习；v1 先迁到 v2 再迁到 3。

v1 Ready 技能迁移为 Basic 已通过（标记为 legacy），Mixed 从 0/2 开始。v1 技能若在最近证据窗口中曾 Ready，或其等级低于原先解锁等级，也保留 Basic 通过；当前是否处于补弱、最后一条证据、FSRS 卡、连对数、练习日计数、序号、诊断队列和解锁等级均沿用。v1 本机数据中进行中的 session 会丢弃，下次从新题开始。教师把 `initialUnlockedLevel` 调高时，低等级里练过但从未 Ready 的技能也可能获得 Basic 通过；这项略宽松迁移只影响开放门槛，不代表该技能已经 Ready，因为 Mixed 线仍需从零完成。格式升级会把升级前数据原样放入独立的 `before-update` 键（1.6.1 起；以前是 `pre-migration`，现在只作标记），不占用手动备份；若已有较早的归一化留底，格式升级会用本次 v1 原件替换它。

快照含完整 FSRS 状态／参数／版本、每个技能的掌握度（千分位整数）与观察次数、Basic/Mixed 连对数、粘性通过／补弱／legacy 标记、最近题目的 `q2:` 指纹（SHA-256 前 32 bit，共 8 位十六进制；不含题目公式）、已解锁等级、复习和诊断队列；不含姓名、账号、完整作答历史和当前草稿。换设备从新题开始。本地刷新则可恢复当前题。

代码是自包含数据，不需要服务端短码。profile 1–4 永久保留为旧码解码格式，最新的 profile 5（64 个技能，每个板块一个等级）负责导出；旧 DSP1 也仍可导入。DSP2 使用固定字段顺序、短指纹字典与压缩，保留 FSRS 原始数值精度。二维码在 M 级纠错下不超过第 30 版时使用 M，否则使用 L；直接链接与密集编码两种形式会选版本较小者，超出单码容量的快照才分片：导数 28 个技能加积分 12 个仍是一张；48 个技能全部练过时约需 6 张，64 个约需 9 张。冻结的 26 技能 fixture 迁移后导出为 1,186 字符，单张二维码 28-M；导数 28 个技能全部练过的完整快照为 1,870 字符，单张二维码 31-L（`node --import tsx scripts/qr-size-audit.ts` 实测）。所有分片属于同一快照且收齐后才能导入。禁止自动合并两台设备各自继续练习的历史。显式导入前自动保留本机备份，可用 Restore backup 撤回。代码并非加密，获得代码的人可读取学习状态；不要将其当作正式成绩凭证。

## 学生账号与在线保存

账号是可选的：不登录时一切照旧，进度只存在本机，Move progress 照常可用。

**登录码。** 老师用脚本（见下）给每个学生生成一个登录码，形如 `CALC-K7QM-4ZX9-B2`：前面是班级前缀（2–8 个字母），后面是 10 位随机字符（Crockford Base32，约 50 bit）。输入不分大小写，空格和连字符可有可无，随机部分里的 O 当作 0、I／L 当作 1。同一个码可以在任意多台设备上用；它是钥匙，不锁设备。服务器只保存码的 SHA-256 哈希，不保存码本身，所以码丢了只能由老师换新码（进度保留）。

**登录。** 页眉的 Sign in 打开登录窗口：输入登录码，点 Sign in。窗口里有一句隐私说明（见下）。扫纸条上的二维码会打开 `/#login=<码>`：网站把码填进登录窗口，并立即从地址栏删掉；码在 URL fragment 里，不会发给服务器。码不对时提示 “This code doesn't match a student. Check the code on your slip.”；同一网络 10 分钟内输错 60 次后提示 “Too many attempts. Wait 10 minutes, then try again.”。登录后页眉显示 “Signed in as <姓名>” 和保存状态（Saved online／Saving…／Offline: saved on this device；窄屏上最多折成两行，不截断），页脚显示 “Signed in as <姓名>”。登录窗口的错误提示紧贴输入框下方，iPhone 键盘弹起时也看得到。

**同步规则。** 本机 IndexedDB 仍是主存储，在线副本是第二份。服务器给每次保存一个修订号（revision），设备记下上次同步的修订号和当时的 `updatedAt`；判断哪份更新只看修订号，不看设备时钟（设备时钟可能不准）。“本机有新作答”指 `updatedAt` 与上次同步时不同；只保存当前题目或草稿不算。

| 情况 | 结果 |
|---|---|
| 线上没变，本机没变 | 不做任何事 |
| 线上没变，本机有新作答 | 保存到线上 |
| 线上更新了，本机没变 | 直接用线上副本，不提示 |
| 线上更新了，本机也有新作答 | 弹出 “Two copies of your progress”，学生选一份；两份相同则不提示 |
| 第一次在这台设备登录，账号是空的 | 本机有进度就上传 |
| 第一次在这台设备登录，账号有进度 | 本机没进度就下载；本机也有进度就弹窗（两份相同则不提示） |
| 老师清空了账号 | 本机有进度就重新上传 |

每道题保存一次：进度变化后等 5 秒，没有新变化就保存（答题和 Next 合成一次保存）；切到后台或关闭页面时立即保存（`keepalive`）。这是负责人 2026-10-22 的要求（学生不多，同时尽量节省 Cloudflare 额度）：按 30 名学生、每人每天 40 题估算，每天约 1,200 次写入和 1,300 次请求，约为免费上限的 1.3%。`public/_routes.json` 只让 `/api/*` 运行 Function，静态文件不占请求额度。每个标签页的联网操作一个接一个进行，不会同时发出两次保存；同一浏览器的几个标签页共用上次同步的记录，不是最新进度的标签页不下载，也不弹出 “Two copies of your progress”。等待保存时状态显示 Saving…；浏览器报告离线时显示 Offline: saved on this device。没网时照常练习，联网后再保存。注意：开始练习要读取 `practice-config.json`，所以要先联网打开练习，之后断网也能继续。打开页面、登录后都会先取一次线上副本。两台设备各自离线练习后才会出现弹窗；弹窗里两份各显示最后练习时间、每个练过的板块的已解锁等级和已开始的技能数，按钮 Use the online copy／Keep this device's copy。没选中的那份存为本机备份，Restore backup 可以换回。不弹窗的自动下载不改动本机备份（被替换的那份已经在线上，或者是空的）。网站从不合并两份历史。登录状态下 Reset、Import、Restore 的确认窗口会提示在线进度也会跟着变。

**退出。** 账号窗口里的 Sign out 先把最新进度保存到线上，成功后删除这台设备上的登录码和全部本机进度（含备份），以免共用电脑的下一个学生看到。没网时不退出，并说明原因。退出过程中暂停作答。老师换了码以后，旧码在这台设备上存不了新进度：退出时提示先导出，按钮变成 Remove progress and sign out，学生确认后才删除。Safari 的 7 天清理也会删掉本机保存的登录码，所以学生要保管好纸条。

**隐私（网站上的英文原文由负责人 2026-10-22 批准）。** 登录窗口：“Signing in saves your progress online so you can continue on any device. Your teacher can see your name and your progress. Keep your code private.” 帮助页 Saving online 一节说明：线上保存姓名（老师在名单里输入的文字）、班级、进度快照和保存时间，存放在 Cloudflare；老师能看到；拿到登录码的人也能打开进度；删除线上进度请找老师；不登录则线上什么都不存。服务器日志不记录姓名、登录码或 IP；IP 只以哈希形式存在于输错计数表里；每次有人输错时，服务器删除 20 分钟以前的计数。

**服务器。** `functions/api/` 下三个端点，所有回答都带 `Cache-Control: no-store`：

- `POST /api/session` `{ code }` → 姓名、班级、修订号和在线副本（DSP2 进度代码，空账号为 `null`）。
- `PUT /api/progress` `{ code, baseRevision, progress, updatedAt }` → 新修订号；`baseRevision` 不是当前修订号时返回 409 和当前在线副本。
- `POST /api/teacher` `{ code }`（教师码）→ 所有班级和学生的在线副本。

D1 表（`migrations/0001_accounts.sql`）：`classes`（前缀、班名）、`students`（编号、码哈希、班级、姓名、在线副本、修订号、`updated_at`、`saved_at`）、`teacher`（教师码哈希，只有一行）、`login_failures`（IP 哈希、10 分钟窗口、次数）。服务器只存取进度代码文本，不解码，所以将来进度格式升级不需要改服务器。同一 IP（IPv6 按 /64）10 分钟内输错 60 次后返回 429；输对不计数，所以全班在同一个校园网里登录不会被锁。请求体上限 16 KB。D1 Time Travel 可把数据库恢复到 7 天内任意时刻。

**教师页面。** `/teacher`（不被搜索引擎收录）用教师码打开；码只存在本标签页的 `sessionStorage`，Close 清除。完整网格：每行一个学生，按班级分组；每列一个技能，按学习路径顺序，`practice-config.json` 关闭的技能不显示。每格显示掌握度百分比，并用颜色分档（低于 60%、低于 80%、低于 85%、85% 及以上）；没开始的技能留空。前三列是姓名、最后练习时间、已解锁等级；左右滚动时姓名列固定。可按班级筛选，按姓名或最后练习时间排序。班级筛选旁边的 Topic 选择看哪个板块（Limits、Derivatives 或 Integrals；第一次打开时是 Derivatives），等级列和技能列随之改变；选择在本标签页内保留，Close 清除，改变选择不重新下载。线上副本来自更新的网站版本时该行显示 “Reload the page to update”，读不出的副本只在该行显示 “Can't read”。页面只读。

**建班最简单的办法**：在访达里双击 `scripts/new-class.command`。它列出现有班级，问班级前缀和班名（班级已存在就跳过建班），再让你把名单文件拖进窗口（或直接回车，新建一个名单用文本编辑打开），然后添加学生，并用浏览器打开纸条页供打印（⌘P）。没登录 Cloudflare 时它会提示并帮你运行 `npx wrangler login`。

**教师脚本**（在笔记本上运行，需要先 `npx wrangler login`）：

```sh
npm run accounts -- create-class CALC "AP Calculus AB 2026"
npm run accounts -- add-students CALC names.txt
npm run accounts -- reissue CALC "学生姓名"
npm run accounts -- delete-student CALC "学生姓名"
npm run accounts -- delete-class CALC
npm run accounts -- teacher-code
npm run accounts -- report [CALC]
npm run accounts -- list
```

`names.txt` 每行一个姓名（空行忽略，同班重名拒绝）。`add-students` 生成登录码，先写好打印用的纸条页（每人一张：姓名、班级、登录码、登录二维码和 “Keep this slip. You need the code to sign in on a new device.”）和姓名－登录码 CSV，再把姓名和码哈希写入 D1。`reissue` 换新码并保留进度（学生编号不变）。两个删除命令要输入 DELETE 确认。`teacher-code` 生成新教师码并只显示一次，旧码立即失效。`report` 生成与教师页面相同网格的独立 HTML（样式内嵌，不联网），班里练过的每个板块一张表。打印时（A4 横向）每张表的全部技能都在页宽内，每个板块另起一页。纸条、CSV 和报告写到 `~/Documents/20_Study/AP Calculus/accounts-private/`（可用 `--out` 改），脚本拒绝写进本仓库的任何工作区；文件只有本人可读（权限 600）。姓名只通过 SQL 文件传给 wrangler，不出现在命令行里，并关闭 wrangler 的日志文件。加 `--local` 则操作本机测试数据库。

## 判分边界

使用原始表达式解析、有限白名单、独立的实数定义条件检查和至少 24 个高精度有效采样点。学生额外引入的分母、根式、对数限制必须被原题定义域支持；无法确认时返回无法判定。可精确定位且落在原题有效域内的额外线性分母零点会被拒绝。隐函数仅沿原曲线取点；参数／极坐标检查斜率分母。数值核验用 50 位的 Decimal 数学运算，判错之前先用 80 位复算；浮点容差接受常见等价变形。表达式太复杂或无法可靠判定时不影响学习记录。

数值一致不是任意公式的形式证明，可能有残余误判；受限生成规则与独立数学回归用于降低风险。计算在 Worker 运行：题目一出现就提前加载判分程序，3 秒上限只算判分计算本身，超过返回无法判定；判分程序启动另有 20 秒上限，超过时提示 The checker is still loading（2026-10-22 起；此前首次判分会把下载和启动也算进 3 秒，手机网络慢时正确答案也会显示 Check your input）。

## 测试

```sh
npm test
npm run test:progress
python3.12 -m venv .venv
.venv/bin/pip install -r requirements-test.txt
npm run test:math
npm run build
npx playwright install chromium webkit firefox
npm run test:e2e
npm run test:e2e:accounts
```

`.venv` 用 Python 3.12，与 CI 相同，只装 `requirements-test.txt` 里的包，可以随时删掉重建。主文件夹 `ap-calculus-practice` 里有一份；其他工作区（worktree）不另装，和 `node_modules` 一样链接过去，在工作区根目录运行：

```sh
ln -s ../ap-calculus-practice/node_modules node_modules
ln -s ../ap-calculus-practice/.venv .venv
```

`test:math` 生成固定随机种子 corpus 并使用 SymPy 独立核对：导数题每个模板 100 个种子，独立求导；积分题每个模板 20 个种子，不定积分对答案求导，定积分和收敛的反常积分做数值积分，发散的用 SymPy 自己的原函数取极限，判断不了的算失败；极限题每个模板 20 个种子，只用题目算两侧的极限，再和答案比较。`INTEGRAL_SEEDS=50 npx vitest run tests/integral-templates.test.ts` 和 `LIMIT_SEEDS=50 npx vitest run tests/limit-templates.test.ts` 用 50 个种子检查积分题和极限题的判分（平时 4 个）。`node --import tsx scripts/key-usage.ts` 统计题库答案里各运算和函数出现的比例，数学键盘的布局依据它来取舍。`test:e2e:accounts` 先构建并用 `npm run db:local` 建好本机 D1（测试班级 TEST、学生 Ada Test 和 Ben Test、测试教师码，均为编造的测试值），再在 `wrangler pages dev`（端口 8788）上跑账号、同步和教师页面测试；服务器单元测试在 Node 里直接调用处理函数，D1 用 `node:sqlite` 代替。浏览器测试使用临时测试数据；真机证据与模拟视口证据分别记录在 `docs/acceptance.md`。

`tests/fixtures/dsp1.txt`、`dsp2-profile1.txt`、`dsp2-profile3.txt`、`local-state-v2.json`、`local-state-v1.json`、`generator-1.1.0.json` 是旧格式的冻结样本；`dsp2-profile2.txt` 与 `local-state-v1-q2.json` 是 Phase 2 迁移基线。所有文件一经提交都不得重新生成或手工编辑；`tests/legacy-fixtures.test.ts` 用当前代码解码／校验它们。只需生成新增的两份时，运行 `node --import tsx scripts/capture-fixtures.ts --phase2-only`；该选项只写 profile 2 与 q2 本机状态，退出前不会运行原有四份样本的捕获代码。捕获脚本不在测试或构建中运行。

## 设计规范与发布前设计审核

界面规则（令牌、组件、数学键盘、动效、无障碍、文案）写在 `docs/design/DESIGN.md`。凡是要提升版本号的改动，发布前按 `docs/design/review-workflow.md` 审核：先启动开发服务器，再运行

```sh
npm run design:capture
```

在 `artifacts/design/<版本>/` 生成 390 px（WebKit iPhone 仿真）与 1280 px（Chromium）、浅色与深色的截图矩阵和键盘几何数据，然后按改动范围比对受影响的界面状态（常规审核）。新增界面或组件、修改设计原则或令牌、较大改版时，再做完整审核：派全局子代理 `design-reviewer`（模型和强度见 `~/.claude/models.toml`，运行全局技能 `design-review`），一次完成三个评审视角，流程见 `docs/design/review-workflow.md`。P0 / P1 问题清零后才发布。

## Cloudflare Pages

**版本与更新记录：** `package.json` 的 `version` 是网站版本号，构建时注入页面。每次发布学生可见的变化，都要提升版本号，并在 `src/whats-new.ts` 顶部新增同版本条目（英文，2–6 条要点）；单元测试要求两者一致。纯重构、测试或内部文档不改版本、不加条目。

静态页面加 `functions/api/` 下的 Pages Functions 和一个 D1 数据库（绑定名 `DB`，见 `wrangler.toml`），都在现有账号的免费计划内（每天 100,000 次 Function 请求、100,000 行 D1 写入；静态页面不计数）。不在仓库保存 token。

第一次启用账号时（只做一次）：

```sh
npx wrangler d1 create ap-calculus-practice
# 把输出的 database_id 写进 wrangler.toml
npx wrangler d1 execute ap-calculus-practice --remote --file migrations/0001_accounts.sql
npm run accounts -- teacher-code
```

2026-10-22 已做完：数据库在 APAC 区域，id 已写进 `wrangler.toml`。`d1 migrations apply` 会停下来等确认，所以直接执行建表 SQL（全部是 `CREATE … IF NOT EXISTS`，重复执行无害）。教师码写在 `accounts-private/teacher-code.txt`（权限 600），没有出现在任何日志里。注意：同一个 Cloudflare 账号里还有其他 D1 数据库和 Worker，免费额度是整个账号共用的。

再在 Cloudflare 控制台 Pages 项目的 Settings → Runtime 选择 fail open：每日额度用完时静态页面照常打开，只有在线保存暂停。

部署正式网站只用发布脚本。它必须在 `main` 分支的工作区里运行（主文件夹 `ap-calculus-practice`）：

```sh
npm run release              # 只检查，不部署
npm run release -- --deploy  # 检查全部通过后部署
```

脚本列出每项检查的结果，有一项不通过就不部署：

- 本机状态：当前分支是 `main`，没有未提交或未跟踪的文件，`git fetch` 后与 `origin/main` 相同。
- 软件包：`node_modules` 里安装的版本与 `package-lock.json` 相同。
- GitHub 测试：从最新提交往回找，第一个有 `check.yml` 推送测试记录的提交，它的测试必须全部成功。测试还在运行、失败、取消或没有记录，都不部署。测试偶然失败时，在 GitHub 上点 Re-run failed jobs，成功后再运行脚本。
- 之后的改动：从那个提交到最新提交，只可以改 `docs/` 里的文件和根目录的 Markdown 文件，因为它们不进入网站。改了任何其他文件，都要先推送并等测试通过。

加 `--deploy` 后依次执行：在一个只含该提交文件的临时文件夹里构建；再查一次提交没有变；把班级数据库备份到 `accounts-private/`（只有本人可读，文件名带日期和版本号）；部署；最多等 5 分钟，直到线上的 `/`、`/help`、`/roadmap`、`/teacher` 与构建结果逐字节一致。任何一步失败，后面的步骤都不执行。部署后的核对失败时，脚本不会自动回退：在 Cloudflare 控制台的 Pages 项目 `ap-calculus-practice` → Deployments 里，对上一个版本选 Rollback to this deployment。

需要先 `npx wrangler login` 和 `gh auth login`。Pages 项目已经建好；重建时才运行 `npx wrangler pages project create ap-calculus-practice --production-branch main --force`。

预览版（发布前在真机上检查用）：

```sh
npm run build
npx wrangler pages deploy dist --project-name ap-calculus-practice --branch <分支名>
```

除 `main` 以外的分支都是预览，网址是 `https://<分支名>.ap-calculus-practice.pages.dev/`（分支名里的 `/` 变成 `-`）。预览版用自己的 D1 数据库 `ap-calculus-practice-preview`（`wrangler.toml` 的 `[[env.preview.d1_databases]]`，2026-12-24 创建），里面只有测试班级 TEST 和编造的学生，登录码与本机测试相同（`tests/helpers/account-seed.ts`）；学生的真实登录码在预览版上无效，预览版也读写不到班级数据库。`npm run db:preview` 把预览库恢复成初始的测试数据；它先删除全部行，所以脚本里写死了只对预览库执行。

GitHub 仓库（公开）只用于源码和测试；推送代码不会触发部署。

## 项目改名与旧进度

项目名为 `ap-calculus-practice`，线上地址 <https://ap-calculus-practice.pages.dev/>；当前课程为极限、求导和积分。

旧站 <https://ap-derivative-practice.pages.dev/> 保留进度导出入口。不同域名的 IndexedDB 相互隔离，请在旧站用 Move progress 导出，再到新站导入。旧便携快照及完整 FSRS 状态仍兼容；不重置学习记录。内部数据库名保留 `derivative-studio`，避免同域升级造成记录丢失。

题型对照表：<https://ap-calculus-practice.pages.dev/skill-examples.html>，导数每个技能两道真实生成的示例与答案，积分和极限每个模板一道。

## 连对与今日题数

题头显示 `in a row` 与 `practiced today`，不再显示 Level / 第几题或固定题数进度条。练习连续进行，直到当前没有可学新技能或到期复习；此时显示 All caught up，避免重复刷已经通过且尚未到期的题。

- 连对：每题首次无提示正确加一；首次错误、教学提示或未作答跳过会中断。重试正确不补回连对，语法无效／无法判定不改变。
- 今日题数：按设备本地日历日期，每题首次有效判分或教学提示计一次；重试与跳过不重复加数。保存最近 31 个日历日期的计数，换时区后按新设备当前日期显示。
- 两项计数均随进度快照导出；旧快照没有这些字段时按零处理。
- 连对达到 5 起，每次独立正确都播放轻量动画；达到 10 起，每次再加全屏彩纸。开启“减少动态效果”时停用动画。
