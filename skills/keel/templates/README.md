# keel · 项目唯一真相源

这个目录是**Keel（龙骨）的唯一真相源**。任何 agent / 新同事接手项目，先读这里，再读代码。

## 里面有什么

| 文件 | 是什么 | 谁消费 |
|---|---|---|
| `console.config.json` | 扫描范围（源码目录、组件目录、wiki 目录）+ 模板版本 `keelVersion` | 体检脚本 |
| `structure.json` | 顶层目录登记：每层管什么、哪些生成目录不计入 | 体检脚本（`DIR-01/02`）；设置页如需展示目录树，直接读它，不要另写一份 |
| `project.json` | 项目章程：目标、范围外、里程碑与出口条件 | 体检脚本（`PRJ-01/02`）；设置页如需项目概览，直接读它 |
| `rules.json` | 项目规则 + 页面形态术语 | 设置页「规则」→ 也会被导出成 AI 上下文 |
| `components.json` | 前端组件注册表 | 设置页「组件」+ 体检脚本 |
| `wiki.json` | wiki 导航清单 | 设置页「Wiki 文档」 |
| `console-check.mjs` | 四件套 + 目录 + 项目章程体检 | 本地钩子 / CI |
| `preflight-scan.mjs` | 上线前漏洞扫描 | 发布门禁 / CI |

`AGENTS.md` 拷到**项目根**，不放 `keel/`：它是跨工具入口，只做路由（≤60 行），内容分别指向 `keel/README.md`、`keel/project.json`、`keel/structure.json` 与 `docs/wiki/README.md`。

接口文档**不在这里**：它的真相源是后端路由与类型定义，由框架自动生成 OpenAPI，页面直接内嵌。

设计语言**也不在这里**。`design/`（令牌、形态骨架、四页版式、图鉴）属于技能本体，**不要拷进项目**：项目里只留「这个项目自己的事实」——规则条目、组件登记、目录、章程。形态怎么画、令牌取哪一档，去技能安装目录里读那一份（`~/.workbuddy/skills/keel/design/`，或项目内的 `.workbuddy/skills/keel/design/`）。拷一份进来，就又是一条会分叉的副本——这也正是这套库存在的理由。

## 四条不能破的约定

1. **改内容只改这里的文件**，页面里不写任何文案副本。页面出现与这里不一致的内容，视为 bug。
2. **新增组件必须登记 `components.json`**，否则体检脚本报错、设置页出告警条。
3. **改了源文件刷新就能看到**。如果需要"点一下同步"才能看到，说明管道断了，去修管道而不是加同步按钮。
4. **不要整目录覆盖升级**。这个目录是拷贝制，升级时按 `references/upgrading.md` 的版本区间逐条改——`rules.json` 和 `components.json` 是你的项目事实，覆盖掉就没了。
5. **新增顶层目录先登记 `structure.json`**，新增共享组件先登记 `components.json`——登记是准入，不是搬家。

## 日常命令

```bash
node keel/console-check.mjs           # 四件套体检
node keel/console-check.mjs --strict  # 提交前后跑，未登记组件直接拦
node keel/console-check.mjs --json    # 给页面 / CI 消费

node keel/preflight-scan.mjs          # 漏洞扫描报告
node keel/preflight-scan.mjs --strict # 发布前：error 必须为零
node keel/preflight-scan.mjs --include-dist  # 连 dist/ 一起扫，查前端泄露密钥
```

**发布顺序**：四件套体检 → 漏洞扫描 → 依赖审计 → 人工五项（越权/权限/逻辑/上传/SSRF）+ 边界四问 → 产物扫描 → 打 tag。顺序不可颠倒：产物发出去就收不回来。详见 `references/preflight.md` 与 `references/visibility.md`。

## 加东西的流程

**加一条规则** → 改 `rules.json` 的 `rules` 数组 → 刷新设置页。注意填 `source`（指向真实文件），否则没人敢执行这条规则。

> 两条必带：**P-01 设计优雅原则**（判定"什么叫做好"）和 **S-01 上线前漏洞扫描**（判定"什么时候能发"）。删掉它们，其余规则都只是细节堆砌。

**加一个术语** → 改 `rules.json` 的 `pageModes` / `terms`。四个字段别省：`definition`（是什么）、`signal`（怎么一眼认出）、`codeHint`（代码落点）、`avoid`（最容易混的说法）。旧称放进 `aliases` 保留，别删。

**加一个页面形态** → 先去技能里的 `design/patterns.md` 点单（专注 / 沉浸 / 设置中枢 / 操作条 / 折叠边栏 / 批量操作条）。它给了六个契约字段，照着填进 `pageModes`，再回去补代码——**先写词条，后写代码**；反过来做，代码里那套就会成为事实上的定义。

> 模板默认只带 4 条形态（专注 / 沉浸 / 主从 / 看板），因为**每个项目真实有的都不一样**。没用到就别留，`pageModes` 里躺着一个不存在的形态，等于给自己留了个假选项。

**加一个组件** → 写组件 → 同目录写 `Xxx.demo.vue` → 在 `components.json` 加一条。**不要修改任何已存在的文件**（这是设计是否成立的自检点）。

**加一篇 wiki** → 写 `docs/wiki/xxx.md` → `wiki.json` 加一行 → 刷新即可见。

**加一个顶层目录** → 先改 `structure.json` 写清职责，再建目录。不登记的话 `DIR-02` 会报 warn——可能是该登记的模块，也可能是该进 `ignore` 的生成物，由人判断。

**调整项目目标 / 里程碑** → 改 `project.json`。里程碑的 `exit` 必须是别人能复核的句子，`PRJ-02` 会盯着它有没有。

## 为什么用 JSON 而不是 TS

跨 agent、跨语言可读。新接手的 agent 不需要理解 Vue/Python 就能读懂约束，脚本也不用解析源码。需要类型安全就加一层薄包装，但真相源仍是 JSON。
