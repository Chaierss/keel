# 变更记录

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。
这里的「破坏性变更」指**接入方已经拷贝走的文件**：改了 `rules.json` 字段结构、改了脚本退出码语义、删了模板文件，都算 major。

## [2.3.2] — 2026-12-11

去版本号补丁。一行字符串引出的连锁：版本号写在演示页侧栏，每发一版就把两张截图顶成过期，重拍完又被浏览器 `max-age=600` 挡着，看着像没更新。这一版把它拿掉，顺带把这条规矩钉进用例。

### 变更

- **演示页不再写版本号**（`四件套演示（2.3.1）` → `四件套演示`）：版本号该在 `CHANGELOG.md` 与 `SKILL.md` frontmatter 里，不该出现在一份要反复截图的界面上。它带来的只有一件事——每发一版重拍两张图。
- **用例加一条断言**：演示页里再出现 `四件套演示（x.y.z）` 直接红，并写清理由。这类「每次都靠人记得」的约定只写进 checklist 一定会漏：2.3.1 刚放过一个 `package-lock.json`，是同一个病。
- `console.png` / `social-preview.png` 按去掉版本号的页面重拍，此后**跨版本稳定**，不再随发版变动。

## [2.3.1] — 2026-12-11

纯文档与图片补丁。2.3.0 发出去之后才补齐的「读者第一眼看到的东西」：演示页、在线入口、截图、架构图，外加一处被漏了两遍的 `package-lock.json` 版本号。**技能内容一个字节没改**——`templates/` 与两个脚本与 2.3.0 完全一致，已接入的项目不需要动任何 `keel/` 文件。

### 变更

- **演示页与在线入口**：`console-demo.html` 副标题与侧栏补上设计语言图鉴入口，Wiki 的真相源表加「目录 / 章程」行；README 中英首屏各加一行「看设计语言 → 在线图鉴」，并把「装出来长什么样」那节的「双击即开」换成直链。此前 Pages 上两份单文件都能访问，只是没人给地址——在线入口缺的从来不是基础设施，是链接。
- **截图与架构图**：`console.png` 重拍（1088×560 → 1280×680，拍的是带版本号与图鉴入口的演示页，去掉了演示浮条）；`social-preview.png` 重做 1280×640，旧图右半边还嵌着 2.1 的界面；`architecture.svg` 底部加注脚——设计语言不走四件套那条链路，随技能分发、只被读，不进设置页也不拷进项目（1160×710 → 1160×748）。
- **`templates/README.md` 与 `templates/AGENTS.md` 明写 `design/` 不在拷贝清单里**，要读就读技能安装目录里那一份。这两份是**会被拷进项目**的文件，漏掉这句，接入方会把 `design/` 一起拷走，又分叉出一条副本——和 2.0 删掉的那些手抄副本是同一个错。
- `docs/architecture.md` 加 **D9**（随包分发但不拷贝的理由与代价）；`CONTRIBUTING.md` 加「改设计语言去哪里」，写明改颜色必须同步改图鉴、测试逐条比对；`SECURITY.md` 补上 `design/` 无可执行脚本、图鉴纯静态不发网络请求。
- **`package-lock.json` 版本号归位**（2.2.1 → 2.3.1）：2.2.1 修过一次「lock 落后」，2.3.0 又漏了——五处版本号里只有 lock 没被任何用例盯着。本次给「版本号一致」用例补上 lock 的两处断言，用例名从「四处」改成「五处」，`npm ci` 不会再看到两个版本号。
- GitHub 仓库描述从「附开发 / 线上模式」（2.0 就删掉的概念）改成「附设计语言库（令牌 / 形态 / 版式）」，与 `docs/launch.md` 对齐。

## [2.3.0] — 2026-12-11

设计语言版本。2.2 补的是「页面之外的那三件」（目录、agent 入口、章程），这一版补的是**做成什么样**：形态、令牌、措辞此前每个项目各自发明，现在收成一套随包分发的语言。

### 新增

- **`design/` 设计语言库**：四件套只解决了「怎么做」，没解决「做成什么样」。`design/` 补上这一层，随包分发、不绑定任何项目——`tokens.json`（语义色 14 / 字号 6 档 / 间距 11 档 / 圆角 5 档 / 布局常量 / 动效，深浅双套）、`layouts.md`（11 种布局形态的骨架图与尺寸）、`pages.md`（四件套四页的信息架构）、`language.md`（正名四件套、规则标题句式、禁用词表）、`index.json`（20 条索引，按 `useWhen` 取一条、只读那一节）、`styleguide.html`（单文件零依赖图鉴，双击即开）。**刻意不含项目内容**：规则条目、业务术语、表名、权限点一律不收——能跨项目复用的只有语言，不是内容。`SKILL.md` 第 2 步改为「形态、版式、数值从设计库取」，`references/` 继续只管方法，两份不重复。
- **新增 4 条用例**：四条守设计库自己能守的规矩——索引每条 `ref` 与 `section` 可定位、令牌两套齐全且不带 alpha、图鉴展示的色值与令牌逐条一致、`design/` 里不夹带可执行脚本。最后一条堵的是真踩过的坑：图鉴写 `#163022`、令牌写 `#16302250`，肉眼完全看不出来，机器一跑就红。
- 模板 V-01 / V-02 的 `detail` 指向 `design/tokens.json`：此前只说「只用令牌」，却从没说过令牌是哪几档，接入方只能各自发明一套。

### 变更

- **两个脚本对「点开头的目录」处理相反，而且都对**：`preflight-scan` 不再整体跳过点目录，改为把 `.github` / `.husky` / `.gitlab` / `.circleci` / `.buildkite` / `.vscode` / `.idea` 补进扫描清单，只跳过 `.git` 对象库——密钥最先露在 workflow 的 token、hooks 里的凭据、IDE 配置里的路径上，漏掉它们等于留盲区。`console-check` 则相反：点目录默认整体跳过，也不给单个点目录开放行口子——每接一个工具就加一条配置，加漏一次就是一次静默漏检，四件套文件本来就该放在正规目录里。**一个怕漏检危险，一个怕把工具配置当源码**，方向相反，判据是同一个：「这里会不会出现项目事实」。
- 两个脚本在被 `import` 时只导出函数、不打印不退出（`process.argv[1]` 与自身路径比对后才跑 `main`），测试与宿主适配层可以直接复用。`console-check` 的报错改为打印实际读取的配置目录，`--json` 输出多一个 `consoleDir`——`--root` 指错时能一眼看出是路径问题，而不是项目没装。
- `references/` 13 篇补齐「相关阅读」互链：每篇末尾指向下一步该读的那篇，避免 agent 读完一篇就停。

- **发版不再产生产物**：Release 页只留变更说明，不打包、不挂 zip 附件。装技能读的是仓库本身（`npx skills add`），多挂一个压缩包只会让人以为必须下载它。`tools/package-skill.mjs` 保留——往 WorkBuddy / Trae 这类「上传技能」的平台发布时，本地跑一次就够，那是人工动作，不该塞进每次发版。`validate.yml` 也去掉了 `upload-artifact`，CI 产物没人下载。
- **发版说明改由 `CHANGELOG.md` 生成**：新增 `tools/release-notes.mjs`，按 tag 版本号抽出对应段落，加上安装命令与破坏性变更警示，拼成 Release 正文。`.github/workflows/release.yml` 里替换掉 `--generate-notes`——本仓库全走本地直推、没有 PR，自动生成的正文只有一句 compare 链接，发版页等于空着。CHANGELOG 漏写当前版本时打 warning 并退回自动生成，不卡发版。

## [2.2.1] — 2026-11-03

纯一致性补丁：2.2.0 发布后留下的旧版本引用与文档缺口。模板字段与脚本行为一行未改，已接入 2.2.0 的项目不需要改任何 `keel/` 文件。

### 修复

- `package-lock.json` 版本落后（2.1.0 → 2.2.1），与 `package.json` 对齐。
- `references/upgrading.md` 补上 2.1.x → 2.2.0 迁移表与 2.2.0 → 2.2.1 说明；升级提示示例同步到当前版本。原先只写到 2.1.0，用户升级后不知道要补 `structure.json` / `project.json` / `AGENTS.md`。
- `references/quickstart.md` 的接入步数改为「开荒 + 四步」，并说明最小版可以跳过目录与章程（只记 info，不阻断）。
- `skills/keel/README.md` 与 `templates/README.md` 同步 2.2 的模板与检查项清单；纠正「设置页目录树 / 总览」的夸大表述——设置页仍是四页，目录与章程只做登记与对账。
- `console-demo.html` 副标题与真相源表补上 2.2 的目录登记与项目章程；仍保持四页形态。
- `docs/architecture.md` 新增 D8：开荒件为什么不建第五个 tab。

## [2.2.0] — 2026-11-03

开荒版本。四件套解决「页面上的事实不会过期」，这一版补上页面之外那三件同样会过期的东西：仓库目录、agent 入口、项目目标与里程碑。

### 新增

- **开荒骨架**：新增 `templates/AGENTS.md`（跨工具入口，≤60 行只做路由）、`templates/structure.json`（顶层目录职责登记）、`templates/project.json`（目标 / 范围外 / 里程碑出口）、`templates/wiki/` 五篇 Wiki 骨架（直接落到 `docs/wiki/`）。开荒不是再写一套文档，而是三个可对账的小文件。
- **目录对账 `DIR-01/02`**：登记的目录不存在、职责为空、重复登记 = error；顶层目录存在却未登记 = warn。手写的目录说明一定会过期，所以只登记顶层职责，由脚本对账。缺 `structure.json` 只记 info——老项目升级不该因为新检查变红。
- **项目章程对账 `PRJ-01/02`**：必填字段缺失 = error；里程碑缺出口条件 `exit` 或状态 = warn。「没有出口条件的里程碑等于许愿」。
- 新增 `references/bootstrap.md`：五步开荒（目录 → AGENTS.md → 章程 → Wiki → 门禁），以及与 PM 类技能（`.ai/` 契约）的分工——已有 `.ai/` 的项目只加路由，不建第二套状态。

### 变更

- `console-check` 检查项 15 → 19，用例 36 → 39。
- `templates/README.md` 与 `references/adoption.md` 的接入清单同步加入 `AGENTS.md` / `structure.json` / `project.json` / `templates/wiki/`；`SKILL.md` 落地步骤增加第 0 步「开荒」。

## [2.1.0] — 2026-10-28

四件套的「内容密度」版本。2.0 定的是边界在哪，这一版定的是页面到底要展示到什么程度。

### 新增

- **默认规则库扩成能直接用的起点**：15 条规则（六个分类，每类至少一条 must）+ 4 个页面形态（专注 / 沉浸 / 主从 / 看板）+ 8 条术语（单一真相源、可见性边界、响应信封、空态、令牌、壳层、未登记组件、降级）。术语与形态字段要求一致：正名 + 定义 + 识别信号 + 代码落点 + 不要怎么叫。
- **规则自举工作流**：agent 先扫代码事实（目录分层、路由 meta、主题令牌、接口封装、反复出现的「禁止/必须」注释），产出 `status: "draft"` 并强制带 `evidence`；人在页面上逐条采纳或删掉；**只有 `confirmed` 进 AI 上下文导出**。`RULE-05` 盯 draft 有没有出处——没有出处的候选就是幻觉。
- **组件样式矩阵**：注册表新增 `matrix` 字段（变体 × props），页面逐格渲染真实组件并在每格标出生效 props。配套 `templates/ComponentCard.skeleton.vue`，拷走只改一处 glob 前缀就能用。
- **Wiki 引用式内联**：`<!-- keel:code src/core/rank.ts 12-40 -->`，页面按源文件真实行号内联渲染，源码改了页面跟着变。`WIKI-03` 校验引用是否还指得着（文件不存在 / 行号越界 = error，单次超过 120 行 = warn）。
- **接口文档展示重排**：左分组导航 + 右详情（写踩坑点，不复述字段名）+ 下试调（显示当前身份与 scopes），响应示例统一用信封。

### 变更

- `rules.json` 新增 `terms` 数组；`RULE-01` 输出改为「形态 / 术语 / 规则」三个计数，`RULE-03` 同时校验形态与术语的 `avoid`。
- 检查项 13 → 15，用例 32 → 34。

### 关于「为什么不做自动升级」

`VER-01` 只提示版本差，不替人改文件。`rules.json` 与 `components.json` 里是项目事实，工具无权推断该留哪条；整目录覆盖会把用户写过的东西冲掉。

## [2.0.0] — 2026-10-28

概念换掉，不是调整。1.x 的「开发模式 / 线上模式」被整套删除，因为那个词会把人骗到前端。

### 破坏性变更

- **删除 `templates/devMode.ts`**。接入方如果已经拷走，`resolveMode` / `isDev` / `useModeBadge` / `setMode` / `MODE_VISIBILITY` 全部不再提供。迁移表见 `references/visibility.md` 末节。
- **`references/modes.md` → `references/visibility.md`**，内容重写（96 行 → 约 130 行），旧文件名不再存在。
- **`console-check` 的 `MODE-01` 改名 `CFG-01`**。它原本只检查 `console.config.json` 是否存在、是否可解析，和「模式」没有关系——名不副实比没有检查更容易让人误以为已被守住。检查逻辑与退出码语义未变。

### 新增

- **自动对账式升级提示 `VER-01`**：`console.config.json` 记一个 `keelVersion`，体检时与脚本版本比对，落后 / 缺失 / 超前都提示，级别是 **warn**——升级提醒不该让 CI 变红。配套 `references/upgrading.md` 给出版本区间与逐条迁移步骤。
- **`console-check --version`**：打印脚本版本，方便确认项目里跑的是哪一版脚本。脚本、`package.json`、`SKILL.md`、模板四处版本号一致性有测试守着，任一处漂移就红。
- **可见性边界模型**：三层（产物 / 身份 / 字段）、四问（哪些产物、谁能开、哪些字段、最坏后果），力度由第 4 问决定——不好看只动前端、泄露内部必须动服务端、收不回来必须动构建期。
- 三种典型项目（桌面端 + web 双产物、纯 web 带 RBAC、纯内网）各自的边界写法示例，以及每种该修在哪一层。
- 「从 1.x 迁过来」对照表：角标删掉、`canElevate` 与 `?mode=dev` 删掉、`MODE_VISIBILITY` 按后果重新分三列。

### 变更

- **不做模式角标、不做切换**。形态由构建配置决定，读者身份由服务端鉴权决定，两者都不该变成一个页面上的小开关。
- 演示页把左下角徽章换成页面框外的「演示对照」，并写明**真实项目里没有这个开关**；`data-mode` 改为 `data-vis`，避免读者照着抄一个模式开关。
- `SettingsConsole.skeleton.vue` 去掉角标与 `canElevate` 属性，改为「容器不挂权限、权限下沉到每个 tab」的注释说明。
- 发版流程措辞从「切线上模式 / 打 tag」改为「打 tag / 发版」，并把人工项从五项扩到「五项 + 边界四问」。
- `docs/assets/architecture.svg` 第三列整列重画（模式开关 → 三层）。README 两份、`docs/architecture.md`、`docs/launch.md`、`references/` 全部换口径。
- 用例 29 → 32：新增「visibility.md 覆盖三层」「模板里不再有 devMode.ts」「`VER-01` 三种状态」「版本号四处一致」。

### 修复

- `SKILL.md` 铁律第 7 条原写「先扫、后关」——没有「关」这个动作了，改为「先扫、后发」：产物一旦出去就收不回来。
- 技能自己说过「模式管内部事实，权限管业务数据」，却在实现里把两者混成一个开关。这一版把两者彻底分开。

## [1.0.1] — 2026-10-26

门面版本。脚本行为一行未改，只解决一件事：第一次点进来的人，会不会装。

### 新增

- **`README.en.md`**：英文版独立成文件；`README.md` 改为**中文主版**。首屏顺序改成「标语 → 产品图 → 三种零安装入口」，完整版另加常见问题、目录结构、作者与 Star 引导。
- **`docs/assets/icon-512.png`**：512×512 技能图标（深底 + 龙骨符号），WorkBuddy / Trae 上架可直接用，圆形裁切不会切到主体。
- **全仓署名**：作者 `chaierss`、主页 `www.chaierss.fun` 写进 `package.json`（`author` / `homepage`）、两份 `LICENSE`、`SKILL.md` frontmatter、两份 README、市场与社交文案模板。

### 变更

- `docs/assets/social-preview.png` 重做为标准 **1280×640**，中文标语 + 产品截图 + 署名落款。原先是 1088×546，上传后会被平台二次裁切。
- 中文 README 与 English README 顶部互链，替代原先的 `README.md`（英）+ `README.zh-CN.md`（中）双文件方案。
- 用例数表述统一为 29（`CONTRIBUTING.md`、`docs/publishing.md` 原写 27）。

### 修复

- `docs/launch.md`、`docs/publishing.md` 里的社交预览图路径写成 `assets/social-preview.png`，实际文件在 `docs/assets/`——照文档操作会找不到图。
- `docs/launch.md` 的头像项原写「上架前需要单独设计一张」，等于发布流程缺一个必交物料；现已提供成品文件。

## [1.0.0] — 2026-10-26

首个可用版本。目标不是「一个文档页」，而是给项目装一副**可执行的门禁骨架**。

### 新增

- **技能本体 `skills/keel/`**
  - `SKILL.md`：五步落地、四件套「有 ≠ 能用」判据、七条铁律、上线门禁六步、验收清单。139 行，细节全部下沉。
  - `references/` 12 篇：模式边界、四件套总纲、设计优雅原则（10 条可判定问题 + 3 条不可越的线）、页面形态词汇表（11 布局 + 9 交互 + 选型决策树）、逐页实现 4 篇、漏洞预检、15 分钟最小版、接入四步、与同类方案的边界。
  - `templates/`：`rules.json`（含必带的 P-01 优雅原则与 S-01 上线门禁）、`components.json`、`wiki.json`、`console.config.json`、`devMode.ts`、`SettingsConsole.skeleton.vue`。
  - `templates/preview/console-demo.html`：单文件可交互演示，双击即开，无网络依赖，可切开发/线上模式与深浅色。

- **`scripts/console-check.mjs`** — 四件套完整性体检，零依赖。
  - 检查项：`MODE-01` 模式配置、`RULE-01~04` 规则与术语、`COMP-01~04` 注册表 / 未登记 / demo 缺失 / 未使用、`WIKI-01~02` 清单与孤儿文档、`API-01` OpenAPI 生成入口探测。
  - 组件使用检测三路命中：路径导入、具名导入、`manualUsage` 手工登记。
  - 参数：`--root` / `--strict` / `--json` / `--fail-on-unused`。

- **`scripts/preflight-scan.mjs`** — 上线前漏洞扫描，零依赖，17 条规则 + 文件级与产物级检查。
  - `SEC-01~17` 代码模式（私钥、硬编码凭证、云密钥特征、动态执行、命令注入、反序列化、关闭证书校验、XSS、调试残留、CORS 通配、SQL 拼接、默认口令、认证绕过、路径穿越、SSRF、安全头）。
  - `SEC-20~22` 文件级（`.env` 未忽略、缺 `.gitignore`、缺锁文件）、`SEC-30` 构建产物。
  - `.preflightignore` 豁免，每条必须写原因。

- **`tools/package-skill.mjs`** — 纯 Node 按 ZIP 规范写字节，产出根目录即 `SKILL.md` 的上传包；固定时间戳，同输入同字节，可复现。
- **`tools/install-local.mjs`** — 一条命令装到 WorkBuddy / Claude Code / Trae / 开放约定，支持用户级与项目级。
- **`tests/run-tests.mjs`** — 27 个用例，零依赖。夹具从 `templates/` 真实生成，模板写坏直接红；含一条逐字节验证「脚本只读」的用例。
- **CI** — Node 18/20/22 三版本自测、打包、用自家扫描器扫自己、拦 1MB 以上文件。
- `README.md`（英文）+ `README.zh-CN.md`（中文）、`CONTRIBUTING.md`、`docs/architecture.md`、`docs/publishing.md`、架构图 SVG。

### 变更

- 模板目录从 `assets/templates/` 提到根级 `templates/`。**这是上架硬阻塞**：WorkBuddy 只打包技能根级目录，`assets/` 下的内容不会进包，装完等于没有模板。
- `console-check.mjs --fail-on-unused` 现在**隐含 `--strict`**。原先单独使用时退出码仍是 0，是最坏的一类静默失守：以为挂了门禁，其实一直在放行。
- `preflight-scan.mjs` 新增 `--dirs`，覆盖 `console.config.json` 的 `scanDirs`，用于 monorepo 或源码不在 `src` 的项目。
- `preflight-scan.mjs` 扫到 0 个文件时判 `SEC-00` error。原先会报「通过」——目录配错时的假绿灯比报错更危险。
- `rules.json` 与 `components.json` 里的示例从 TS 常量改为 JSON，跨 agent、跨语言可读，不需要先编译。

### 修复

- `console-check.mjs` 与 `preflight-scan.mjs` 读取 JSON 时统一剥离 UTF-8 BOM。Windows 编辑器常写带 BOM 的文件，`JSON.parse` 会直接抛异常，等于整份规则读不出来。
- 演示页在 `data-mode="prod"` 初始状态下徽章仍显示「开发模式」，违反技能自己写的「刷新可保持」。
- 演示页状态标签使用了与业务标签不一致的带边框样式。
- `.preflightignore` 无法豁免根级 `.env`：`collectFiles` 只扫 `scanDirs`，未把根目录的 `.env` 系列纳入。
