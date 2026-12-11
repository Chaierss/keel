# Wiki 文档

## 定义

**仓库里的 `.md` 文件，被应用以"改文件即生效"的方式渲染出来。**

三个要件缺一不可：

| 要件 | 具体做法 | 缺了会怎样 |
|---|---|---|
| 源文件在仓库 | `docs/wiki/*.md` 与代码同仓库、同 PR 审阅 | 文档在别处（飞书/Notion），改代码的人不知道要改它 |
| 运行时挂载 | 后端静态挂载该目录 | 文档被打进前端 bundle，改一个字要重新发版 |
| 禁缓存 | `Cache-Control: no-store` + 前端 `fetch(..., {cache:'no-store'})` | 改了看不到，开始怀疑人生 |

**Wiki 和"用户手册"不是一回事。** 这里的 Wiki 是给开发者看的代码地图：架构、后端地图、前端地图、运行与扩展。用户手册属于产品。

## 最小可用方案（别一上来就自建文档站）

```
docs/wiki/
├── README.md          # 总览与导航
├── architecture.md    # 整体架构与关键决策
├── backend.md         # 后端代码地图（哪个目录管什么）
├── frontend.md        # 前端代码地图
└── operations.md      # 怎么跑、怎么验证、怎么扩展
```

五篇就够。**目录结构 = 新人接手的路径**：先看架构，再按前后端分流，最后看怎么跑起来。

判据：**新人只靠这五篇，能不能把项目跑起来并改对第一个需求。** 不能，说明 `operations.md` 写得太省。

## 服务端挂载

```python
# FastAPI 示例：目录存在才挂，禁缓存
class NoCacheStaticFiles(StaticFiles):
    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        response.headers['Cache-Control'] = 'no-store, must-revalidate'
        return response

if os.path.isdir(wiki_dir):
    app.mount('/wiki', NoCacheStaticFiles(directory=wiki_dir), name='wiki')
```

其他栈同理：Nest `ServeStaticModule`、Express `express.static` + 中间件覆写头、Go `http.FileServer`。

挂载路径与前端拉取路径必须一致（`/wiki/<file>.md`），别一个 `/docs` 一个 `/wiki` 混着来。

## 前端渲染

```ts
const res = await fetch(`/wiki/${activeFile}`, { cache: 'no-store' })
const html = marked.parse(await res.text())
```

三个细节：

1. **导航清单只在一处**（`wiki.json`）：文件列表、标题、排序。新增文档只加一行。
2. **链接拦截**：正文里的 `[架构](architecture.md)` 要在应用内切文件，不是整页跳走。用 `isWikiFile()` 判断，不认识的文件名忽略（保持当前页，不要跳 404）。
3. **渲染安全**：markdown 里的 HTML 要过消毒（`DOMPurify` 或 marked 的 sanitize 选项）。Wiki 虽然是内部文档，但它在应用同源下渲染，一个 `<script>` 就是 XSS。

## 导航清单

```jsonc
// keel/wiki.json
[
  { "name": "README.md",      "title": "总览与导航" },
  { "name": "architecture.md", "title": "整体架构" },
  { "name": "backend.md",      "title": "后端代码地图" },
  { "name": "frontend.md",     "title": "前端代码地图" },
  { "name": "operations.md",   "title": "运行、验证与扩展" }
]
```

体检脚本会校验：清单里每个文件真实存在、内容非空、目录里新增的 `.md` 有没有漏登记（漏登记 = 页面看不到 = 等于没写）。

## 贴代码：引用式内联，不手粘贴

Wiki 最值钱的部分往往是「这个算法到底怎么算的」。但那也是最容易过期的东西：手粘 40 行进去，三个月后它就是错的，**而且没有任何东西会报错**——它只是安静地骗下一个人。

所以：**真实实现一律用引用，页面按行号内联渲染。**

### 语法

```
<!-- keel:code src/core/rank.ts 12-40 -->
```

- 路径相对项目根，正斜杠。
- 行号可省略（整文件），只建议用于 120 行以内的小文件。
- 它是一条 HTML 注释，任何 markdown 渲染器都当它不存在——所以文档在 GitHub、编辑器里都还能正常读。

### 渲染成什么

```
┌ src/core/rank.ts:12-40 · 引用自仓库，改了自动变              [复制]
│ 12  export function rank(items: Item[], weight: Weight) {
│ 13    return items
│ …
```

四条硬要求：

1. **行号用源文件的真实行号**，不是从 1 重新数——否则读者照行号去源码里找会找错。
2. **顶部显示出处与区间**，可点击跳到仓库对应位置。
3. **复制按钮复制的是当前内容**，不是当年粘贴的那份。
4. **引用失效时明确报错**：「引用失效：src/core/rank.ts 只有 88 行」，不要留空白。空白会让人以为文档就长这样。

### 为什么不用「代码块 + 手粘贴」

| | 引用式 | 手粘贴 |
|---|---|---|
| 会不会过期 | 不会 | 一定会 |
| 过期后有没有人知道 | 体检脚本 `WIKI-03` 报 error | 没人知道，直到有人按它写出了错的实现 |
| 能否跳到实现 | 一点就到 | 自己去搜 |

### 什么时候仍然用普通代码块

- **伪代码、流程示意、配置示例**——这些东西不在仓库里，没有可引用的对象。
- **反例**——展示"错误写法"时，那段代码本来就不该存在于仓库。

判据一句话：**这段代码如果哪天变了，读者会看到旧版本吗？会 → 必须用引用。**

### 校验（机器能确定的那部分）

`console-check` 的 `WIKI-03`：

- 指向的文件不存在 → **error**
- 行号越界（文件变短了、行号打错）→ **error**
- 单次引用超过 120 行 → **warn**（太长读者会直接跳过，改成"核心片段 + 完整路径"）

这一条值得设成 error，因为引用失效是**静默失败**：页面照样能打开，只是内容错了或空了。静默失败比报错危险得多。

### 前端渲染要点

```ts
const CODE_REF = /<!--\s*keel:code\s+([^\s>]+)(?:\s+(\d+)\s*-\s*(\d+))?\s*-->/g
```

- 在 markdown 渲染之后、消毒之前替换成 `<figure data-src data-from data-to>`，由组件去拉内容。
- 拉取接口由后端提供（`/repo-file?path=…&from=…&to=…`），**只读**、**限定仓库根**、并且必须校验路径不含 `..`——否则这就是一个任意文件读取漏洞（见 `preflight.md` 的路径穿越）。
- 不要把仓库整个暴露成静态目录，那是用一个大洞换一个小便利。

## 与"规则页"的边界

两者容易混，划清楚：

| | 规则页 | Wiki |
|---|---|---|
| 回答什么问题 | **不许做什么、叫什么** | **东西在哪、怎么跑起来** |
| 形态 | 结构化数据（可筛选、可导出给 AI） | 长文（要读、可跳转） |
| 变更频率 | 低，但必须权威 | 高，随代码结构变 |
| 能否自动派生 | 能（JSON → Markdown） | 不能（要人写，但可脚本检查遗漏） |

规则里说的"不要直连 UI 库"是禁令；Wiki 里说"组件出口在 `components/ui/index.ts`"是地图。两者互相引用，但不重复内容。

## 反模式

| 反模式 | 后果 |
|---|---|
| 把 md 复制进前端 `public/` 或 `src/assets/` | 改文档要重新构建，等于失去了"自动更新" |
| 用 CMS/在线文档当唯一源 | 与代码不同步，且无法和 PR 一起审 |
| 目录里加文件但没登记清单 | 页面看不到，作者以为写了 |
| 每个模块写一篇，共 40 篇 | 没人读完；该合并成"代码地图"式目录说明 |
| 文档里手粘贴大段代码 | 半年后与真实代码不一致，且没有任何机制会提示它已过期 |
| 引用行号写死又没人看 | 源文件一改就错位 → 所以要有 `WIKI-03` 兜着，别靠自觉 |

## 验收

- [ ] 改 `docs/wiki/*.md` 一个字，刷新页面就变（不重新构建、不重启服务）
- [ ] 新增一篇 md + 清单加一行，导航里出现，正文链接能点进去
- [ ] 正文里的相对链接在应用内打开，不会整页跳走
- [ ] 断网第二次加载（浏览器缓存）仍拿到最新内容
- [ ] 改一处被引用的源码，wiki 里的代码块跟着变了（不是旧内容）
- [ ] 故意把引用行号改成 9999，`console-check` 的 `WIKI-03` 报 error
- [ ] 新人只看这五篇能跑起来

## 相关阅读

- [`pillars.md`](pillars.md) — Wiki 作为四条管道之一的位置
- [`visibility.md`](visibility.md) — 内部 Wiki 绝不能进对外产物
