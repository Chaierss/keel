# AGENTS.md

> 跨工具入口，只做路由，不搬内容。上限 60 行——超过就该删，细节在 `keel/` 与 `docs/wiki/`。

## 开工前按顺序读

1. `keel/README.md` — 唯一真相源目录：规则 / 组件 / Wiki 清单 / 门禁脚本
2. `keel/project.json` — 目标、范围外、里程碑与出口条件
3. `keel/structure.json` — 顶层目录职责；新增目录先在这里登记
4. `docs/wiki/README.md` — 代码地图入口，按架构 → 后端 → 前端 → 运行分流
5. 技能里的 `design/`（装了 keel 技能才有）— 只在**要做新页面或改视觉**时读：形态骨架、令牌档位、四页版式。用不上就别读，它不是项目文档

## 五条硬约定

1. 内容只改 `keel/` 与 `docs/wiki/` 里的文件，页面不写第二份文案。
2. 新增共享组件：先登记 `keel/components.json`，再在同目录加 `*.demo.*`。
3. 新增 Wiki：写 `docs/wiki/*.md`，并在 `keel/wiki.json` 加一行。
4. 新增顶层目录：先在 `keel/structure.json` 写职责，再建目录。
5. 改了源文件刷新就该看到；需要「点同步」说明管道断了，去修管道，别加同步按钮。

## 提交前

```bash
node keel/console-check.mjs --strict
node keel/preflight-scan.mjs --strict
```

发布顺序：四件套体检 → 漏洞扫描 → 依赖审计 → 人工五项 → 产物扫描 → 打 tag。

## 不要做

- 不另建文档站、不在页面里手写规则副本。
- 不用 `NODE_ENV` 或 `?mode=dev` 判可见性，不做模式角标或切换开关。
- 不整目录覆盖 `keel/` 升级——它是拷贝制，覆盖会冲掉项目事实。
- **不要把技能里的 `design/` 拷进项目**。那里是语言（对所有项目都一样），项目里只放项目事实；拷一份进来就多一条会分叉的副本。
- 不在 `AGENTS.md` 里堆结构细节；这里只放路由。
