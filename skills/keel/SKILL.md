---
name: keel
version: 2.5.0
author: chaierss
homepage: https://www.chaierss.fun
repository: https://github.com/Chaierss/keel
license: MIT
agent_created: true
description: 给项目装一套不会过期的内部文档：规则、组件注册表、接口文档、Wiki 四件套收进同一个设置页，每页直接读仓库源文件、禁止手写副本；再定清「可见性边界」（哪些产物带上它 / 谁能打开 / 哪些字段不能给），用两个零依赖只读脚本钉成 CI 门禁。用在项目开荒、接手陌生代码、多 AI 接力、组件统一管理、发版前自查。触发词：keel、龙骨、可见性边界、设置页、系统设置、规则页、术语表、命名约定、页面形态、专注模式、沉浸模式、主从模式、组件未登记、组件未使用、接口文档、wiki、单一真相源、漏洞扫描、上线检查、项目体检、内部页面外泄。
description_zh: 让规则、组件、接口文档、Wiki 不再靠手抄第二份：四页各读一份仓库源文件，用可见性边界定清哪些产物带它、谁能打开、哪些字段不能给，两个零依赖脚本钉成 CI 门禁。
description_en: Internal docs that can't go stale — rules, a component registry, API reference and a wiki, each read straight from the repo, plus a visibility-boundary model (artifact / identity / field) instead of dev-vs-prod modes, and a pre-release security gate. Zero dependencies, read-only.
---

# Keel · 龙骨

> **龙骨**是船底那根贯穿首尾的脊梁。它不生成动力、不挂帆、在甲板上看不见——但整条船靠它不散。
>
> 这个技能就是项目的龙骨：规则定对错、术语定叫法、注册表定准入、门禁定何时能发。没有一条会多出一个业务按钮，缺一条项目就散架。

一个项目要能被**不同 AI、不同人**接力开发，必须先有三样东西：**边界定清楚、单一真相源、自更新骨架**。

技能做的事很具体：先在设置页装齐**规则 / 组件 / 接口文档 / Wiki** 四件套，四者全部从仓库源文件自动反映最新事实；再用**可见性边界**定清这些东西该出现在哪个产物里、给谁看、哪些字段不能给；最后用两个脚本把它们钉成门禁。

来源项目是 `chaierss`（Vue3 + Arco + FastAPI），但技能**不绑定该仓库、不绑定 Vue、不绑定 Python**。它约束"什么算合格"，落地手法按目标栈替换。

## 先看效果（30 秒，不用装）

打开 `templates/preview/console-demo.html`，双击即可。右下角有个**演示对照**——它故意做在页面框外，因为真实项目里不该有这种东西：

- **完整视角**：未登记告警条、组件源码路径、待下架清单全都在。
- **对外视角**：这些全部消失，接口文档整块变成"这一页对外不可达"。

差别是真的，值得先看清楚要防什么。但别学那个开关——真实项目里让它们消失的，是构建期剔除或服务端鉴权，而不是有人记得去点一下。**这也正是 2.0 删掉「开发模式/线上模式」的原因**，见 `references/visibility.md`。

## 它治的三个具体病

| 症状 | 真实代价 |
|---|---|
| 换一个 agent 就重新解释一遍术语 | 每次半天，且解释得一次比一次不准 |
| 同一个卡片写了三遍，谁都不确定哪份是准的 | 改一次要改三处，漏一处就是线上样式不一致 |
| 文档写完就过期，三个月后没人敢信 | 等于没有文档，新人只能读代码 |

## 开荒 + 五步落地（不许跳步）

跳步的代价：先做视觉、后补地基，四件套一定半残。

| 步骤 | 做什么 | 读哪份 |
|---|---|---|
| 0 | 开荒：登记顶层目录、写 `AGENTS.md`、定目标与里程碑 | `references/bootstrap.md` |
| 1 | 定边界：写清四问（哪些产物 / 谁能开 / 哪些字段 / 最坏后果），力度按后果选层 | `references/visibility.md` |
| 2 | 建四件套骨架：先定唯一真相源在哪个文件，再写页面。**初始规则必须含 P-01 优雅原则与 S-01 上线门禁**；形态、版式、数值一律从设计库取，不在这里发明 | `references/pillars.md`、`elegance.md`、`design/index.json` |
| 3 | 逐页实现：规则 → 组件 → 接口文档 → Wiki（顺序有讲究，规则定术语，后面三页才有共同语言） | `references/rules.md`、`components.md`、`api-docs.md`、`wiki.md` |
| 4 | 挂门禁：脚本体检 + CI/提交前钩子 | `references/adoption.md`、`scripts/console-check.mjs` |
| 5 | 发布前预检：漏洞扫描 + 依赖审计 + 五项人工，全绿才发版 | `references/preflight.md`、`scripts/preflight-scan.mjs` |

开荒只建三个小文件，不是第三套文档：`structure.json`（顶层目录职责）、`project.json`（目标 / 范围外 / 里程碑出口）、`AGENTS.md`（≤60 行，只做路由）。目录登记由 `DIR-01/02` 对账，项目章程由 `PRJ-01/02` 对账——手写的目录说明一定会过期。

只想先做一半？看 `references/quickstart.md`（15 分钟，只装规则 + 组件，接口文档先用现成 Swagger 顶）。

## 四件套的判据：**有 ≠ 能用**

每一行都要能回答"它凭什么不落后于代码"。

| 项 | 唯一真相源（必须在仓库里） | "自动更新"怎么成立 | 不合格的信号 |
|---|---|---|---|
| **规则** | 结构化数据文件 `rules.json` | 页面直接读同一份；另可导出 Markdown 给 AI | 页面里内联文案；改规则要同步改三处 |
| **组件** | 注册表 + 目录扫描 | 构建期扫描真实文件与注册表对比，**多出来的直接告警**；样式预览来自同目录 demo 文件 | 手写组件清单；预览是截图；没人知道哪些已废弃 |
| **接口文档** | 代码本身（路由 + 类型） | 框架生成 OpenAPI 并内嵌，**能填 token 试调** | 手写 Markdown 接口清单；有 Swagger 但没 Authorize |
| **Wiki** | 仓库里的 `.md` | 无缓存挂载 + 前端 `no-store`，**改文件刷新即生效** | 文档打进前端产物，改一句要重新构建 |

一句共同判据：**改动源文件后，页面不需要任何"同步文档"的额外动作就能看到新事实。** 需要第二步的，一律算违规。

## 七条铁律

1. **边界只有一处声明，且修在该在的那一层。** 「该不该给看」写在一个可定位的地方，不散落在 `v-if` 里。「不好看」只动前端，「泄露内部」必须动服务端，「收不回来」必须动构建期——跨层修等于没修。**界面里不许出现模式角标或切换开关**：需要角标，说明这个决定被推到了运行时。
2. **四件套禁止手写副本。** 页面上每一条内容都要能追溯到一个仓库文件。手写清单是"过期"的唯一来源。
3. **规则页首先是给 AI 看的。** 验收标准不是"人觉得清楚"，而是"新 agent 只读导出的 Markdown 就不误解术语"。所以每条术语必须写清**它不是什么**。
4. **组件未登记就不存在。** 注册表是准入名单，不是说明书。目录里有、注册表没有 = 构建告警。
5. **接口文档只能由代码生成。** 判定"有文档"的标准是能授权试调，不是页面上有字。
6. **"优雅"必须能回答是/否。** 优雅不是好看，是"少了它会觉得不方便"。所有取舍过一遍十条判定问题，评审时不许用"我觉得"下结论。
7. **上线门禁不可跳过。** 顺序是"先扫、后发"——扫描永远在打包之前，因为产物一旦出去就收不回来。工具查不出的那五项才是真实事故集中地。

## 上线前门禁

```bash
node keel/console-check.mjs --strict        # 1 四件套完整
node keel/preflight-scan.mjs --strict       # 2 静态漏洞（17 条规则）
npm audit --audit-level=high                       # 3 依赖
# 4 人工五项：越权 IDOR / 权限只在前端 / 逻辑绕过 / 上传 / SSRF
#   + 边界四问：哪些产物 / 谁能开 / 哪些字段 / 最坏后果
node keel/preflight-scan.mjs --include-dist # 5 产物无密钥、无内部页面
# 6 打 tag / 发版 —— 必须在最后
```

**"上线时扫一遍"单独存在时必然失效**：它是一次性仪式，赶进度时第一个被跳过。所以脚本得挂进 CI，平时就跑。

工具查不出的那五项才是真实事故集中地，每项 5 分钟，比跑十个扫描器有用。详见 `references/preflight.md`。

## 不要做的事

- ❌ 不要为四件套另做一套文档站 —— 两份必然分叉。
- ❌ 不要把设置做成弹窗 —— 四件套是页面级内容，需要深链、刷新保持。
- ❌ 不要用 `NODE_ENV` 判可见性 —— 它表达构建方式，不表达读者身份。同一个 prod 包要给两种人看时，它给不出答案。
- ❌ 不要在界面上做模式角标或切换开关 —— 需要角标，说明这个决定被推到了运行时；`?mode=dev` 更是一个可被扫到的入口。
- ❌ 不要让组件预览靠巨型 `v-if` 列举 —— 新增组件得回去改预览文件，必然漏。用同目录 demo。
- ❌ 不要为了"优雅"砍掉正确性、可访问性、可维护性 —— 那三种情况该说"错了"，不是"不够优雅"。
- ❌ 不要写没有原因的 `.preflightignore` 豁免 —— 等于关掉检测。

## 验收

- [ ] 边界声明可定位、四问都有答案；每条「不给看」都写了最坏后果，且修法与后果同层
- [ ] 页面里没有任何「模式 / 形态」角标或切换开关
- [ ] 无权限身份请求接口文档，返回 401/404，而不是前端看不见
- [ ] 四件套每页都能回答"改了源文件之后，这里为什么会自动变"
- [ ] 组件页能列出**未登记**与**未被引用**两类名单
- [ ] 新增一个共享组件，不改任何已存在的文件，页面上就能看到它
- [ ] 导出规则 Markdown，交给一个没读过代码的 agent，它能正确使用"专注模式"这个词
- [ ] 初始 `rules.json` 含 **P-01 设计优雅原则** 与 **S-01 上线前扫描**
- [ ] 两个脚本 `--strict` 退出码为 0，`.preflightignore` 每条都写了原因

## 资源

**先看**
- `templates/preview/console-demo.html` — 单文件演示，双击打开，右下角对照两种视角
- `references/quickstart.md` — 15 分钟最小版（只装两件）
- `references/vs-alternatives.md` — 和 Storybook / Docusaurus / Notion 的边界，同类 agent 技能的分工，以及本项目的**已知局限**

**方法与约束**
- `references/bootstrap.md` — 开荒：目录登记 / AGENTS.md / 项目章程 / wiki 五篇；与 PM 类技能的分工
- `references/visibility.md` — 可见性边界：三层 / 四问 / 力度按后果定 / 各层骨架 / 从 1.x 迁移
- `references/pillars.md` — 四件套总纲、自动更新的三个成立条件、各栈实现对照
- `references/elegance.md` — 设计优雅原则：十条可判定条款、代价与收益的天平
- `references/adoption.md` — 四步接入、脚本用法、分阶段验收、按栈常见坑

**词汇表**
- `references/page-modes.md` — 11 种布局形态 + 9 种交互模式 + 选型决策树

**逐页实现**
- `references/rules.md` / `components.md` / `api-docs.md` / `wiki.md`

**发布**
- `references/preflight.md` — 四层机器扫描 + 五项人工检查

**维护**
- `references/upgrading.md` — 版本对照表 / 怎么知道有新版（`VER-01`）/ 升级的三种姿势。**没有自动升级**：`keel/` 是拷贝制，覆盖率会冲掉项目事实

**设计库（`design/`，随包分发，不绑定任何项目）**
这是「做成什么样」的唯一出处，和 `references/` 的「怎么做」不重复。先读 `index.json`，按 `useWhen` 命中一条，只展开它指向的那一节——不要通读。**不要拷进项目**：它属于技能本体，项目按技能路径引用；拷一份就又是一条会分叉的副本。
- `index.json` — 28 条索引（令牌 / 语法 / 6 种模式 / 11 种骨架 / 四页 / 动词 / 材质 / 措辞 / 图鉴），每条带 `useWhen` 与 `avoid`
- `tokens.json` — 语义色 15 档（含 on-primary）、字号 6 档、间距 11 档、圆角 5 档、布局常量、对比度实测、五档动效、材质规则，深浅双套。规则 V-01/V-02 说「只用令牌」，令牌清单就是它
- `patterns.md` — **6 种交互模式**，每个六字段（进入 / 壳层 / 状态 / 出口 / 边界 / 验收）。「这个模块做专注模式」说到这里就够，剩下的契约跟着来
- `layouts.md` — 11 种骨架的骨架图与尺寸（`page-modes.md` 定选哪个，`patterns.md` 定壳层怎么变，这里定画成什么样）
- `pages.md` — 四件套四页的信息架构与小屏塌陷
- `language.md` — 正名四件套、规则标题句式、禁用词表、术语腐化的四个征兆
- `motion.md` — 五档时长 / 三条缓动 / 十一个动词 / 只动 transform 与 opacity / reduced-motion 降级写在组件层
- `surfaces.md` — 三层表面 / 边框优先于阴影 / 禁玻璃态与界面渐变 / 输入框不套框
- `styleguide.html` — 单文件零依赖图鉴，双击即开，深浅可切

**模板（`templates/`，拷进项目根 / 项目 `keel/`）**
`AGENTS.md` · `console.config.json` · `structure.json` · `project.json` · `rules.json` · `components.json` · `wiki.json` · `wiki/`（五篇骨架） · `README.md` · `SettingsConsole.skeleton.vue` · `ComponentCard.skeleton.vue`

**脚本（`scripts/`，零依赖，Node ≥ 18）**
- `console-check.mjs` — 四件套完整性体检（`--strict` / `--json`）
- `preflight-scan.mjs` — 上线前漏洞预检，17 条规则 + `.preflightignore` 豁免
