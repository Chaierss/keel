#!/usr/bin/env node
/**
 * keel 自测 —— 零依赖，Node >= 18。
 *
 *   node tests/run-tests.mjs              跑全部
 *   node tests/run-tests.mjs preflight    只跑名字含 preflight 的用例
 *   node tests/run-tests.mjs --keep       保留 .tmp 夹具（排查用）
 *
 * 三条原则：
 *   1. 夹具从 templates/ 真实模板生成 —— 模板写坏了，测试直接红，不用等用户踩到。
 *   2. 只断言可判定的东西（退出码、规则 id、计数），不断言中文措辞，改文案不炸测试。
 *   3. 有一条用例专门验证「脚本只读」——这是本项目的安全承诺，必须被机器守着。
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, '..')
const SKILL = join(REPO, 'skills', 'keel')
const TMPL = join(SKILL, 'templates')
const TMP = join(HERE, '.tmp')
const CHECK = join(SKILL, 'scripts', 'console-check.mjs')
const PREFLIGHT = join(SKILL, 'scripts', 'preflight-scan.mjs')

const posix = (p) => p.split('\\').join('/')

// ---------------------------------------------------------------- 迷你测试框架
const tests = []
const test = (name, fn) => tests.push({ name, fn })

function run(script, args = [], cwd) {
  try {
    const stdout = execFileSync(process.execPath, [script, ...args], {
      cwd: cwd || REPO,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return { code: 0, stdout, stderr: '' }
  } catch (error) {
    return { code: error.status ?? 1, stdout: error.stdout ?? '', stderr: error.stderr ?? '' }
  }
}

const checkJson = (root, extra = []) => {
  const r = run(CHECK, ['--root', root, '--json', ...extra])
  let data
  try {
    data = JSON.parse(r.stdout)
  } catch {
    throw new Error(`console-check --json 输出不是合法 JSON：\n${r.stdout}\n${r.stderr}`)
  }
  return { ...r, data, issues: data.issues, stats: data.stats }
}

const scanJson = (root, extra = []) => {
  const r = run(PREFLIGHT, ['--root', root, '--json', ...extra])
  let data
  try {
    data = JSON.parse(r.stdout)
  } catch {
    throw new Error(`preflight-scan --json 输出不是合法 JSON：\n${r.stdout}\n${r.stderr}`)
  }
  return { ...r, data, counts: data.counts, byRule: data.byRule, findings: data.findings ?? [] }
}

const ids = (issues, level) => issues.filter((i) => i.level === level).map((i) => i.id)
const find = (issues, id) => issues.find((i) => i.id === id)

// ---------------------------------------------------------------- 写文件助手
function write(root, rel, content) {
  const abs = join(root, rel)
  mkdirSync(dirname(abs), { recursive: true })
  writeFileSync(abs, content, 'utf8')
  return abs
}

function del(root, rel) {
  rmSync(join(root, rel), { recursive: true, force: true })
}

/** 模板文件原样拷进 keel/ —— 夹具与模板同源，模板一坏测试就红 */
function seedConsole(root, skip = []) {
  for (const f of ['console.config.json', 'rules.json', 'components.json', 'wiki.json']) {
    if (skip.includes(f)) continue
    write(root, `keel/${f}`, readFileSync(join(TMPL, f), 'utf8'))
  }
}

const WIKI_DOCS = {
  'README.md': '# 总览\n\n这份文档解释项目要解决的问题、当前边界，以及新人第一周该读什么。读完应能说清三个模块各自的职责。',
  'architecture.md': '# 整体架构\n\n前端壳层与业务视图分离，后端按领域切分。跨层调用只走契约层，禁止视图直连数据访问代码。',
  'backend.md': '# 后端代码地图\n\n接口层只做参数校验与信封封装，业务规则集中在领域服务，数据访问只出现在仓储层，避免散落。',
  'frontend.md': '# 前端代码地图\n\n页面只组合 patterns 层组件，UI 库经 ui/index 统一出口再导出，页面里不出现第三方组件库的导入语句。',
  'operations.md': '# 运行与验证\n\n本地启动、跑测试、跑 keel 体检、跑上线前扫描的命令都在这里。任何一步失败都不允许发版，先修再提交。',
}

const COMPONENTS = {
  'src/components/ui/index.ts': '// UI 库统一出口：页面只从这里取件，禁止直接 import 第三方组件库\nexport { Button } from \'@arco-design/web-vue\'\n',
  'src/components/ui/AppTag.vue': '<template><span class="tag" :class="`s-${tone}`"><slot /></span></template>\n<script setup lang="ts">\ndefineProps({ tone: { type: String, default: \'neutral\' } })\n</script>\n',
  'src/components/ui/AppTag.demo.vue': '<template><div class="row"><AppTag tone="info">运行中</AppTag></div></template>\n<script setup lang="ts">\nimport AppTag from \'./AppTag.vue\'\n</script>\n',
  'src/components/ui/Button.demo.vue': '<template><div class="row"><Button>保存</Button><Button variant="text">取消</Button></div></template>\n<script setup lang="ts">\nimport { Button } from \'./index\'\n</script>\n',
  'src/components/patterns/EntityCard.vue': '<template><article class="card"><slot /></article></template>\n<script setup lang="ts">\ndefineProps({ selected: Boolean })\n</script>\n',
  'src/components/patterns/EntityCard.demo.vue': '<template><EntityCard selected><AppTag /> 卡片</EntityCard></template>\n<script setup lang="ts">\nimport EntityCard from \'./EntityCard.vue\'\nimport AppTag from \'../ui/AppTag.vue\'\n</script>\n',
  'src/components/patterns/EmptyState.vue': '<template><div class="empty"><slot name="action" /></div></template>\n',
  'src/components/patterns/EmptyState.demo.vue': '<template><EmptyState /></template>\n<script setup lang="ts">\nimport EmptyState from \'./EmptyState.vue\'\n</script>\n',
  'src/components/visualization/GridCanvas.vue': '<template><div class="grid"><slot /></div></template>\n',
}

const APP_VUE = `<template>
  <div>
    <Button>新建</Button>
    <AppTag tone="success">运行中</AppTag>
    <EntityCard v-for="row in rows" :key="row.id" />
    <EmptyState v-if="!rows.length" />
    <GridCanvas v-else />
  </div>
</template>

<script setup lang="ts">
import { Button } from './components/ui'
import { AppTag } from './components/ui/AppTag.vue'
import { EntityCard } from './components/patterns/EntityCard.vue'
import { EmptyState } from './components/patterns/EmptyState.vue'
import { GridCanvas } from './components/visualization/GridCanvas.vue'

const rows: Array<{ id: string }> = []
</script>
`

/** 一个四件套齐全、组件全部已登记且都有引用的项目 —— 体检必须零 error 零 warn */
function healthyProject(name) {
  const root = join(TMP, name)
  rmSync(root, { recursive: true, force: true })
  seedConsole(root)
  for (const [rel, content] of Object.entries(COMPONENTS)) write(root, rel, content)
  for (const [rel, content] of Object.entries(WIKI_DOCS)) write(root, `docs/wiki/${rel}`, content)
  write(root, 'src/App.vue', APP_VUE)
  return root
}

// ---------------------------------------------------------------- console-check
test('healthy：四件套齐全时零 error 零 warn，--strict 退出码 0', () => {
  const root = healthyProject('healthy')
  const r = checkJson(root)
  assert.deepEqual(ids(r.issues, 'error'), [], `不该有 error：${JSON.stringify(ids(r.issues, 'error'))}`)
  assert.deepEqual(ids(r.issues, 'warn'), [], `不该有 warn：${JSON.stringify(ids(r.issues, 'warn'))}`)
  assert.equal(r.stats.coverage, 100)
  assert.equal(run(CHECK, ['--root', root, '--strict']).code, 0)
})

test('CFG-01：console.config.json 缺失时是 error（查的是配置就位，不是可见性边界）', () => {
  const root = healthyProject('no-config')
  del(root, 'keel/console.config.json')
  const r = checkJson(root)
  assert.equal(find(r.issues, 'CFG-01').level, 'error')
  assert.equal(checkJson(root, ['--strict']).code, 1)
})

test('VER-01：模板版本落后 / 缺失 / 超前都只是 warn，不阻断 CI', () => {
  const root = healthyProject('ver-stale')
  const cfgPath = join(root, 'keel/console.config.json')
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'))
  const stamp = (next) => {
    if (next === undefined) delete cfg.keelVersion
    else cfg.keelVersion = next
    write(root, 'keel/console.config.json', JSON.stringify(cfg, null, 2))
    return checkJson(root)
  }

  assert.equal(find(stamp('1.0.1').issues, 'VER-01').level, 'warn', '模板落后应提示升级')
  assert.equal(find(stamp(undefined).issues, 'VER-01').level, 'warn', '缺 keelVersion 应提示补上')
  assert.equal(find(stamp('99.0.0').issues, 'VER-01').level, 'warn', '模板比脚本新也该提示（脚本会漏检）')
  assert.equal(checkJson(root, ['--strict']).code, 0, '版本提醒不该让 --strict 失败 —— 升级不该挡发版')
})

test('DIR-01 / DIR-02：目录登记对账（缺文件只 info；登记缺失 error；未登记 warn）', () => {
  const root = healthyProject('dirs')
  assert.equal(find(checkJson(root).issues, 'DIR-01').level, 'info', '没有 structure.json 时只是提示，不该判红')

  const structure = {
    version: 1,
    dirs: [
      { path: 'src', purpose: '应用源码' },
      { path: 'docs', purpose: '文档与 Wiki' },
      { path: 'keel', purpose: '唯一真相源' },
    ],
  }
  write(root, 'keel/structure.json', JSON.stringify(structure, null, 2))
  const ok = checkJson(root)
  assert.equal(find(ok.issues, 'DIR-01').level, 'ok')
  assert.equal(find(ok.issues, 'DIR-02').level, 'ok')
  assert.deepEqual(ids(ok.issues, 'error'), [])

  // 登记了但目录不存在 → error
  structure.dirs.push({ path: 'packages', purpose: '未来才建' })
  write(root, 'keel/structure.json', JSON.stringify(structure, null, 2))
  const missing = checkJson(root)
  assert.equal(find(missing.issues, 'DIR-01').level, 'error')
  assert.equal(run(CHECK, ['--root', root, '--strict']).code, 1)

  // 目录存在但没登记 → warn，并点名
  structure.dirs.pop()
  write(root, 'keel/structure.json', JSON.stringify(structure, null, 2))
  write(root, 'packages/app/index.ts', 'export const value = 1\n')
  const undeclared = checkJson(root)
  assert.equal(find(undeclared.issues, 'DIR-01').level, 'ok')
  assert.equal(find(undeclared.issues, 'DIR-02').level, 'warn')
  assert.deepEqual(find(undeclared.issues, 'DIR-02').items, ['packages'])
  assert.equal(run(CHECK, ['--root', root, '--strict']).code, 0, '未登记目录是 warn，不该阻断 CI')
})

test('PRJ-01 / PRJ-02：项目章程字段与里程碑出口条件', () => {
  const root = healthyProject('project')
  assert.equal(find(checkJson(root).issues, 'PRJ-01').level, 'info', '没有 project.json 时只是提示')

  write(root, 'keel/project.json', JSON.stringify({ name: 'demo' }, null, 2))
  const broken = checkJson(root)
  assert.equal(find(broken.issues, 'PRJ-01').level, 'error')
  assert.equal(run(CHECK, ['--root', root, '--strict']).code, 1)

  const project = {
    version: 1,
    name: 'demo',
    oneLiner: '给团队解决内部事实分散的问题',
    stage: 'team',
    goals: ['新人只看 wiki 就能改对第一个需求'],
    outOfScope: ['不做移动端'],
    milestones: [{ id: 'M-01', title: '骨架可用', status: 'doing' }],
  }
  write(root, 'keel/project.json', JSON.stringify(project, null, 2))
  const weak = checkJson(root)
  assert.equal(find(weak.issues, 'PRJ-01').level, 'ok')
  assert.equal(find(weak.issues, 'PRJ-02').level, 'warn', '里程碑缺 exit 应提示')
  assert.deepEqual(find(weak.issues, 'PRJ-02').items, ['M-01'])
  assert.equal(run(CHECK, ['--root', root, '--strict']).code, 0, 'warn 不该阻断')

  project.milestones[0].exit = 'console-check --strict 退出码 0'
  write(root, 'keel/project.json', JSON.stringify(project, null, 2))
  assert.equal(find(checkJson(root).issues, 'PRJ-02').level, 'ok')
})

test('开荒模板：AGENTS.md 只做路由（≤60 行），目录 / 章程 / wiki 五篇齐备', () => {
  const agents = readFileSync(join(TMPL, 'AGENTS.md'), 'utf8')
  assert.ok(agents.split(/\r?\n/).length <= 60, 'AGENTS.md 超长：它只该放路由，细节指向 keel/ 与 docs/wiki/')
  for (const needle of ['keel/README.md', 'keel/project.json', 'keel/structure.json', 'docs/wiki/', 'console-check.mjs', 'preflight-scan.mjs']) {
    assert.ok(agents.includes(needle), `AGENTS.md 缺入口：${needle}`)
  }

  for (const f of ['structure.json', 'project.json']) {
    JSON.parse(readFileSync(join(TMPL, f), 'utf8').replace(/^\uFEFF/, ''))
  }
  const structure = JSON.parse(readFileSync(join(TMPL, 'structure.json'), 'utf8'))
  assert.ok(structure.dirs.every((entry) => entry.path && entry.purpose), 'structure.json 每条都要有 path 与 purpose')

  const list = JSON.parse(readFileSync(join(TMPL, 'wiki.json'), 'utf8'))
  for (const item of list) {
    const doc = join(TMPL, 'wiki', item.name)
    assert.ok(existsSync(doc), `模板缺 wiki/${item.name}`)
    const content = readFileSync(doc, 'utf8')
    assert.ok(content.trim().length >= 50, `wiki/${item.name} 太短，拷进项目会被 WIKI-01 判 warn`)
    // 模板里不能出现真实引用指令：拷到别的项目路径必然不存在，WIKI-03 会直接红
    assert.ok(!content.includes('<!-- keel:code'), `wiki/${item.name} 不该带真实代码引用`)
  }
})

test('版本号五处一致：脚本 / package.json / package-lock / SKILL.md / 模板', () => {
  const src = readFileSync(join(SKILL, 'scripts', 'console-check.mjs'), 'utf8')
  const scriptVer = /const KEEL_VERSION = '([^']+)'/.exec(src)?.[1]
  assert.ok(scriptVer, 'console-check.mjs 里找不到 KEEL_VERSION')

  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'))
  assert.equal(pkg.version, scriptVer, 'package.json 版本与脚本不一致')

  // lock 是第五处，而且最容易漏：2.2.1 修过一次「lock 落后」，2.3.0 又漏了。
  // 漏了不影响运行，只让 npm ci 看到两个版本号，所以人不会主动发现。
  const lock = JSON.parse(readFileSync(join(REPO, 'package-lock.json'), 'utf8'))
  assert.equal(lock.version, scriptVer, 'package-lock.json 顶层版本与脚本不一致')
  assert.equal(lock.packages?.['']?.version, scriptVer, 'package-lock.json packages[""].version 与脚本不一致')

  const md = readFileSync(join(SKILL, 'SKILL.md'), 'utf8')
  const fmVer = /^version:\s*(.+)$/m.exec(md)?.[1]?.trim()
  assert.equal(fmVer, scriptVer, 'SKILL.md frontmatter 版本与脚本不一致')

  const tpl = JSON.parse(readFileSync(join(TMPL, 'console.config.json'), 'utf8'))
  assert.equal(tpl.keelVersion, scriptVer, '模板 keelVersion 与脚本不一致')
})

test('COMP-02：目录里有、注册表没有的组件 → error 并点名文件', () => {
  const root = healthyProject('unregistered')
  write(root, 'src/components/ui/StrayButton.vue', '<template><button /></template>\n')
  const r = checkJson(root)
  const issue = find(r.issues, 'COMP-02')
  assert.equal(issue.level, 'error')
  assert.deepEqual(issue.items, ['src/components/ui/StrayButton.vue'])
  assert.equal(r.stats.coverage, 80)
})

test('COMP-04：已登记但无人引用的组件 → warn（默认不阻断，--fail-on-unused 才阻断）', () => {
  const root = healthyProject('unused')
  write(root, 'src/App.vue', APP_VUE.replace("import { EmptyState } from './components/patterns/EmptyState.vue'", ''))
  const r = checkJson(root)
  assert.equal(find(r.issues, 'COMP-04').level, 'warn')
  assert.deepEqual(find(r.issues, 'COMP-04').items, ['empty-state'])
  assert.equal(run(CHECK, ['--root', root, '--strict']).code, 0, 'warn 不该阻断')
  assert.equal(run(CHECK, ['--root', root, '--fail-on-unused']).code, 1, '--fail-on-unused 才阻断')
})

test('COMP-03：声明了 demo 但文件不存在 → warn', () => {
  const root = healthyProject('no-demo')
  del(root, 'src/components/ui/AppTag.demo.vue')
  const r = checkJson(root)
  assert.equal(find(r.issues, 'COMP-03').level, 'warn')
  assert.match(find(r.issues, 'COMP-03').items.join(), /app-tag/)
})

test('RULE-02：规则缺必填字段或 id 重复 → error', () => {
  const root = healthyProject('bad-rules')
  const rules = JSON.parse(readFileSync(join(root, 'keel/rules.json'), 'utf8'))
  rules.rules.push({ id: 'P-01', category: 'principle', severity: 'must', title: '重复 id' })
  write(root, 'keel/rules.json', JSON.stringify(rules, null, 2))
  const r = checkJson(root)
  assert.equal(find(r.issues, 'RULE-02').level, 'error')
})

test('rules.json 带 UTF-8 BOM 仍能解析（Windows 编辑器常见）', () => {
  const root = healthyProject('bom-rules')
  const raw = readFileSync(join(root, 'keel/rules.json'), 'utf8')
  writeFileSync(join(root, 'keel/rules.json'), '\uFEFF' + raw, 'utf8')
  const r = checkJson(root)
  assert.equal(find(r.issues, 'RULE-01').level, 'ok', 'BOM 不该让 JSON 解析失败')
  assert.deepEqual(ids(r.issues, 'error'), [])
})

test('RULE-03：页面形态缺 avoid 字段 → warn（最容易产生误解的字段）', () => {
  const root = healthyProject('no-avoid')
  const rules = JSON.parse(readFileSync(join(root, 'keel/rules.json'), 'utf8'))
  delete rules.pageModes[0].avoid
  write(root, 'keel/rules.json', JSON.stringify(rules, null, 2))
  const r = checkJson(root)
  assert.equal(find(r.issues, 'RULE-03').level, 'warn')
})

test('WIKI-01 / WIKI-02：清单指向不存在的文档是 error，目录里有未登记文档是 warn', () => {
  const missing = healthyProject('wiki-missing')
  del(missing, 'docs/wiki/backend.md')
  assert.equal(find(checkJson(missing).issues, 'WIKI-01').level, 'error')

  const orphan = healthyProject('wiki-orphan')
  write(orphan, 'docs/wiki/extra.md', '# 未登记\n\n这份文档在目录里但没进清单，页面看不到它，等于写给空气。'.repeat(2))
  assert.equal(find(checkJson(orphan).issues, 'WIKI-02').level, 'warn')
})

test('WIKI-03：代码引用指向不存在的文件或越界行号 → error', () => {
  const root = healthyProject('wiki-ref')
  write(root, 'src/core/rank.ts', Array.from({ length: 30 }, (_, i) => `// 第 ${i + 1} 行`).join('\n'))

  // 引用的文档要登记，否则 WIKI-02 会先报一条不相干的 warn
  const list = JSON.parse(readFileSync(join(root, 'keel/wiki.json'), 'utf8'))
  list.push({ name: 'algorithm.md', title: '核心算法' })
  write(root, 'keel/wiki.json', JSON.stringify(list, null, 2))

  const doc = (ref) => `# 核心算法\n\n这段实现是引用进来的，不是粘进来的：\n\n<!-- keel:code ${ref} -->\n\n改了源码这里跟着变。\n`
  const check = (ref) => {
    write(root, 'docs/wiki/algorithm.md', doc(ref))
    return checkJson(root)
  }

  assert.equal(find(check('src/core/rank.ts 5-12').issues, 'WIKI-03').level, 'ok', '合法引用应通过')
  assert.equal(find(check('src/core/rank.ts 5-999').issues, 'WIKI-03').level, 'error', '行号越界应报错')
  assert.equal(find(check('src/core/none.ts 1-10').issues, 'WIKI-03').level, 'error', '文件不存在应报错')
})

test('RULE-05：AI 归纳的 draft 条目缺 evidence → warn', () => {
  const root = healthyProject('rule-draft')
  const rules = JSON.parse(readFileSync(join(root, 'keel/rules.json'), 'utf8'))
  rules.rules.push({
    id: 'C-99', category: 'component', severity: 'must',
    title: '异步状态统一走 useAsync', summary: '候选规则', detail: '由代码归纳', source: 'src/shared/useAsync.ts', status: 'draft',
  })
  write(root, 'keel/rules.json', JSON.stringify(rules, null, 2))
  assert.equal(find(checkJson(root).issues, 'RULE-05').level, 'warn', 'draft 无出处应提示')

  rules.rules[rules.rules.length - 1].evidence = ['src/shared/useAsync.ts:1']
  write(root, 'keel/rules.json', JSON.stringify(rules, null, 2))
  assert.equal(find(checkJson(root).issues, 'RULE-05').level, 'ok', 'draft 带 evidence 应通过')
})

test('API-01：没检测到 OpenAPI 生成入口时是 info，不阻断', () => {
  const root = healthyProject('no-api')
  const r = checkJson(root, ['--strict'])
  assert.equal(find(r.issues, 'API-01').level, 'info')
  assert.equal(r.code, 0)
})

test('manifest：--json 输出可被程序消费（字段齐全）', () => {
  const root = healthyProject('manifest')
  const r = checkJson(root)
  for (const key of ['root', 'issues', 'stats', 'usage']) assert.ok(key in r.data, `缺字段 ${key}`)
  assert.ok(!r.data.root.includes('\\'), 'root 必须是正斜杠，否则前端拼路径会坏')
  assert.ok(r.data.usage.some((u) => u.key === 'entity-card' && u.count === 1))
})

test('只读承诺：两个脚本跑完，夹具目录逐字节不变', () => {
  const root = healthyProject('readonly')
  write(root, 'src/leak.js', 'const apiKey = "sk-abcdefghijklmnopqrstuvwxyz012345"\n')
  const snap = (dir) => {
    const out = []
    const walk = (d) => {
      for (const entry of readdirSync(d, { withFileTypes: true })) {
        const abs = join(d, entry.name)
        if (entry.isDirectory()) walk(abs)
        else {
          const s = statSync(abs)
          out.push(`${posix(relative(root, abs))}|${s.size}|${s.mtimeMs}`)
        }
      }
    }
    walk(dir)
    return out.sort()
  }
  const before = snap(root)
  run(CHECK, ['--root', root, '--json'])
  run(CHECK, ['--root', root, '--strict'])
  run(PREFLIGHT, ['--root', root, '--json'])
  run(PREFLIGHT, ['--root', root, '--strict'])
  assert.deepEqual(snap(root), before, '脚本不得修改、新建、删除项目里的任何文件')
})

// ---------------------------------------------------------------- preflight-scan
const SAFE_PROJECT = {
  '.gitignore': 'node_modules/\ndist/\n.env\n.env.*\n',
  'package.json': '{ "name": "safe-project", "private": true }\n',
  'package-lock.json': '{ "lockfileVersion": 3, "packages": {} }\n',
  'src/app.js': 'export function add(a, b) { return a + b }\n',
}

const VULN_PROJECT = {
  'src/config.js': "export const apiKey = 'sk-abcdefghijklmnopqrstuvwxyz012345'\n",
  'src/run.js': 'export function run(code) { return eval(code) }\n',
  'src/view.vue': '<template><div v-html="userInput" /></template>\n',
  'src/cors.js': "export const cors = { origin: '*', credentials: true }\n",
  'src/auth.py': 'password = "admin"\n',
  'src/cmd.py': 'import subprocess\n\ndef run(cmd):\n    return subprocess.run(cmd, shell=True)\n',
  'src/load.py': 'import pickle\n\ndef load(raw):\n    return pickle.loads(raw)\n',
  'src/net.py': 'import requests\n\ndef fetch(u):\n    return requests.get(u, verify=False)\n',
  'src/db.py': 'def q(uid):\n    return "SELECT * FROM users WHERE id = " + uid\n',
  'src/debug.py': 'DEBUG = True\n',
}

function vulnProject(name, extra = {}) {
  const root = join(TMP, name)
  rmSync(root, { recursive: true, force: true })
  write(root, '.gitignore', SAFE_PROJECT['.gitignore'])
  write(root, 'package.json', SAFE_PROJECT['package.json'])
  write(root, 'package-lock.json', SAFE_PROJECT['package-lock.json'])
  for (const [rel, content] of Object.entries({ ...VULN_PROJECT, ...extra })) write(root, rel, content)
  return root
}

test('preflight：干净项目零 error 零 warn，--strict 退出码 0', () => {
  const root = join(TMP, 'pf-clean')
  rmSync(root, { recursive: true, force: true })
  for (const [rel, content] of Object.entries(SAFE_PROJECT)) write(root, rel, content)
  const r = scanJson(root)
  assert.equal(r.counts.error, 0)
  assert.equal(r.counts.warn, 0, `warn 也不该有：${JSON.stringify(r.byRule)}`)
  assert.equal(run(PREFLIGHT, ['--root', root, '--strict']).code, 0)
})

test('preflight：12 类漏洞夹具逐条命中，--strict 退出码 1', () => {
  const root = vulnProject('pf-vuln')
  const r = scanJson(root)
  const expected = ['SEC-02', 'SEC-03', 'SEC-04', 'SEC-05', 'SEC-06', 'SEC-08', 'SEC-09', 'SEC-10', 'SEC-11', 'SEC-12', 'SEC-13']
  const hit = expected.filter((id) => r.byRule[id])
  assert.deepEqual(hit, expected, `漏报：${expected.filter((id) => !r.byRule[id]).join('、')}`)
  assert.ok(r.counts.error >= 8, `error 应 >= 8，实际 ${r.counts.error}`)
  assert.equal(run(PREFLIGHT, ['--root', root, '--strict']).code, 1)
})

test('preflight：扫到 0 个文件判 error（假绿灯比报错更危险）', () => {
  const root = join(TMP, 'pf-empty')
  rmSync(root, { recursive: true, force: true })
  mkdirSync(root, { recursive: true })
  const r = scanJson(root)
  assert.ok(r.byRule['SEC-00'], `期望 SEC-00，实际 ${JSON.stringify(r.byRule)}`)
  assert.equal(run(PREFLIGHT, ['--root', root, '--strict']).code, 1)
})

test('preflight：点开头的目录照扫（.github/.husky 里的密钥不能漏）', () => {
  // 安全扫描宁可多扫：漏掉 .github/workflows 里硬编码的 token，比多报几条更糟。
  const root = join(TMP, 'pf-dotdir')
  rmSync(root, { recursive: true, force: true })
  for (const [rel, content] of Object.entries(SAFE_PROJECT)) write(root, rel, content)
  write(
    root,
    '.github/workflows/release.yml',
    'jobs:\n  publish:\n    steps:\n      - run: npm publish\n        env:\n          NPM_TOKEN: sk-abcdefghijklmnopqrstuvwxyz012345\n',
  )
  const r = scanJson(root)
  // NPM_TOKEN: sk-… 是 YAML 形式，命中的是「服务商密钥特征串」SEC-03，不是赋值式的 SEC-02
  assert.ok(r.byRule['SEC-03'], `点目录被整体跳过，密钥漏检：${JSON.stringify(r.byRule)}`)
  assert.ok(
    r.findings.some((f) => f.file.includes('.github/')),
    `findings 应指向 .github/ 下的文件，实际：${r.findings.map((f) => f.file).join('、')}`,
  )
})

test('preflight：.git 内部不扫（对象库不是源码，扫它等于刷屏）', () => {
  const root = join(TMP, 'pf-gitdir')
  rmSync(root, { recursive: true, force: true })
  for (const [rel, content] of Object.entries(SAFE_PROJECT)) write(root, rel, content)
  write(root, '.git/config.js', "export const apiKey = 'sk-abcdefghijklmnopqrstuvwxyz012345'\n")
  // --dirs . 从仓库根递归：这时若没有 .git 排除，对象库会被整个吞进来
  const r = scanJson(root, ['--dirs', '.'])
  assert.ok(!r.findings.some((f) => f.file.startsWith('.git/')), 'findings 不该出现 .git/ 路径')
  assert.ok(
    !r.byRule['SEC-03'],
    `.git 里的内容不该被当成项目源码扫描：${JSON.stringify(r.findings.map((f) => f.file))}`,
  )
})

test('console-check：点开头的目录不进组件扫描（.workbuddy 里的文件不算组件）', () => {
  // 与 preflight 相反：体检只认真相源，工具目录里的 .vue 不该被算成"未登记组件"。
  const root = join(TMP, 'check-dotdir')
  rmSync(root, { recursive: true, force: true })
  seedConsole(root)
  const before = checkJson(root)
  write(root, '.vscode/Stray.vue', '<template><div/></template>\n')
  const after = checkJson(root)
  assert.equal(
    after.stats.unregistered,
    before.stats.unregistered,
    `.vscode/ 下的 .vue 被算进了未登记组件：${after.stats.unregistered} vs ${before.stats.unregistered}`,
  )
  assert.ok(!after.issues.some((i) => i.items.some((it) => it.includes('.vscode'))), '报告里不该出现 .vscode 路径')
})

test('脚本可被 import：不打印、不退出，只导出函数', () => {
  // 测试、CI 聚合器、宿主插件适配层都要能复用逻辑。顶层 main() 会让一次 import 打出整份报告。
  const probePath = join(TMP, 'import-probe.mjs')
  writeFileSync(
    probePath,
    `const a = await import(${JSON.stringify(pathToFileURL(CHECK).href)})\n` +
      `const b = await import(${JSON.stringify(pathToFileURL(PREFLIGHT).href)})\n` +
      `process.stdout.write(JSON.stringify({ check: Object.keys(a), preflight: Object.keys(b) }))\n`,
    'utf8',
  )
  const r = run(probePath)
  assert.equal(r.code, 0, `import 后进程非零退出：${r.code}\n${r.stdout}\n${r.stderr}`)
  const out = JSON.parse(r.stdout)
  assert.ok(out.check.includes('main'), 'console-check 应导出 main')
  assert.ok(out.preflight.includes('main'), 'preflight-scan 应导出 main')
  assert.ok(out.preflight.includes('walk'), 'preflight-scan 应导出 walk，供测试直接断言扫描范围')
  // 被人读报告的特征文本不该出现
  assert.ok(!r.stdout.includes('keel 体检 ·'), `import 触发了 main() 打印：${r.stdout.slice(0, 200)}`)
})

test('preflight：--dirs 覆盖扫描目录（monorepo 里源码不在 src）', () => {
  const root = join(TMP, 'pf-dirs')
  rmSync(root, { recursive: true, force: true })
  write(root, '.gitignore', 'node_modules/\n.env\n')
  write(root, 'packages/api/index.js', "const apiKey = 'sk-abcdefghijklmnopqrstuvwxyz012345'\n")
  const off = scanJson(root)
  assert.ok(off.byRule['SEC-00'], '默认目录下扫不到东西，应报 SEC-00')
  const on = scanJson(root, ['--dirs', 'packages'])
  assert.ok(on.byRule['SEC-03'], `--dirs 应能扫到 packages：${JSON.stringify(on.byRule)}`)
  assert.equal(on.byRule['SEC-00'], undefined)
})

test('preflight：SEC-20 提交了 .env 且未被忽略 → error', () => {
  const root = vulnProject('pf-env', { '.env': 'DB_PASSWORD=prod-secret-value\n' })
  // 覆盖成一份没忽略 .env 的 .gitignore —— 这正是真实项目最常见的翻车姿势
  write(root, '.gitignore', 'node_modules/\ndist/\n')
  const r = scanJson(root)
  assert.ok(r.byRule['SEC-20'], `期望 SEC-20，实际 ${JSON.stringify(r.byRule)}`)
})

test('preflight：SEC-21 缺 .gitignore → warn（不阻断）', () => {
  const root = vulnProject('pf-noignore')
  del(root, '.gitignore')
  const r = scanJson(root)
  assert.ok(r.byRule['SEC-21'])
  assert.equal(r.counts.error > 0, true, '本夹具还有别的 error')
})

test('preflight：.preflightignore 生效并计入 ignored（豁免必须留痕）', () => {
  const root = vulnProject('pf-ignore')
  write(root, '.preflightignore', 'SEC-03 src/config.js  # 测试用的假密钥，非真实凭证\nSEC-04 src/run.js  # 沙箱内执行用户脚本，已白名单\n')
  const r = scanJson(root)
  assert.equal(r.byRule['SEC-03'], undefined, 'SEC-03 应被豁免')
  assert.equal(r.byRule['SEC-04'], undefined, 'SEC-04 应被豁免')
  assert.equal(r.data.ignored.length, 2)
  assert.ok(r.byRule['SEC-05'], '未豁免的规则仍须命中')
})

test('两个脚本的 --help 都退出 0（CI 里被误调用不该失败）', () => {
  assert.equal(run(CHECK, ['--help']).code, 0)
  assert.equal(run(PREFLIGHT, ['--help']).code, 0)
})

// ---------------------------------------------------------------- 技能包自身
const SKILL_MD = readFileSync(join(SKILL, 'SKILL.md'), 'utf8')

test('SKILL.md：frontmatter 合法（name 与目录同名、必填字段齐、描述不超长）', () => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(SKILL_MD)
  assert.ok(match, 'SKILL.md 必须以 YAML frontmatter 开头')
  assert.ok(!SKILL_MD.startsWith('\uFEFF'), 'SKILL.md 不能有 BOM，某些 agent 会解析失败')

  const meta = {}
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([a-zA-Z_]+):\s*(.*)$/.exec(line)
    if (kv) meta[kv[1]] = kv[2].trim()
  }
  assert.equal(meta.name, 'keel', 'name 必须等于技能目录名')
  assert.match(meta.name, /^[a-z0-9-]+$/, 'name 只能是小写字母、数字、连字符')
  assert.ok(meta.description, 'description 必填，agent 靠它决定是否加载')
  assert.ok(meta.description.length <= 1024, `description 超长：${meta.description.length} 字符`)
  assert.ok(meta.version, 'version 必填，否则 AI 无法判断规则新旧')
})

test('SKILL.md 保持精简（≤200 行）—— 细节必须下沉到 references/', () => {
  const lines = SKILL_MD.split(/\r?\n/).length
  assert.ok(lines <= 200, `SKILL.md 已 ${lines} 行。入口文件变长会挤占 agent 的上下文预算，把细节挪进 references/`)
})

test('references/ 里的每篇文档都在 SKILL.md 里被引用（不留孤儿文档）', () => {
  const files = readdirSync(join(SKILL, 'references')).filter((f) => f.endsWith('.md'))
  const orphans = files.filter((f) => !SKILL_MD.includes(f))
  assert.deepEqual(orphans, [], `这些文档没人引用，agent 永远读不到：${orphans.join('、')}`)
})

test('templates/ 所有 JSON 可解析，且初始规则必带 P-01 与 S-01', () => {
  for (const f of readdirSync(TMPL).filter((f) => f.endsWith('.json'))) {
    JSON.parse(readFileSync(join(TMPL, f), 'utf8').replace(/^\uFEFF/, ''))
  }
  const rules = JSON.parse(readFileSync(join(TMPL, 'rules.json'), 'utf8'))
  const ruleIds = rules.rules.map((r) => r.id)
  assert.ok(ruleIds.includes('P-01'), '初始规则必须含 P-01（设计优雅原则）')
  assert.ok(ruleIds.includes('S-01'), '初始规则必须含 S-01（上线前安全扫描）')
  assert.ok(rules.pageModes.length >= 2, '至少要有两种页面形态做对照')
  assert.ok(!JSON.stringify(rules).includes('\uFFFD'), '模板里不该有乱码字符')
})

test('scripts/ 真的零依赖（只 import node: 内置模块或相对路径）', () => {
  for (const script of readdirSync(join(SKILL, 'scripts'))) {
    const src = readFileSync(join(SKILL, 'scripts', script), 'utf8')
    const specs = [...src.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
    const external = specs.filter((s) => !s.startsWith('node:') && !s.startsWith('.') && !s.startsWith('/'))
    assert.deepEqual(external, [], `${script} 引入了外部依赖：${external.join('、')}`)
  }
})

test('console-demo.html：不加载任何外部资源（断网双击必须能看）', () => {
  const html = readFileSync(join(TMPL, 'preview/console-demo.html'), 'utf8')
  const external = [...html.matchAll(/(?:src|href)\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map((m) => m[1])
  assert.deepEqual(external, [], `演示页引用了外部资源：${external.join('、')}`)
  for (const label of ['规则', '组件', '接口文档', 'Wiki']) {
    assert.ok(html.includes(label), `演示页缺少「${label}」页签，四个页签是核心主张`)
  }
  // 演示对照必须有，且必须写明它不是产品功能；页内不许再出现模式角标/切换
  assert.ok(/data-vis=/.test(html), '演示页缺少对照控件（data-vis）')
  assert.ok(html.includes('真实项目里没有这个开关'), '演示页必须写明对照开关不是产品功能')
  assert.ok(!/data-mode|modeBtn|mode-badge/.test(html), '演示页里不该再有模式角标或切换按钮（2.0 已删除该概念）')
  // 演示页写版本号，等于每次发版都得重拍 console.png / social-preview.png。
  // 版本号该在 CHANGELOG 和 frontmatter 里，不该在一张要反复截图的 UI 里。
  const ver = /四件套演示（\d+\.\d+\.\d+）/.exec(html)
  assert.ok(!ver, `演示页里出现了版本号「${ver?.[1]}」——发版会逼着重拍两张截图，版本号不写在这里`)
})

test('可见性边界：references/visibility.md 覆盖三层，且模板里不再有 devMode.ts', () => {
  const doc = readFileSync(join(SKILL, 'references', 'visibility.md'), 'utf8')
  for (const layer of ['产物层', '身份层', '字段层']) {
    assert.ok(doc.includes(layer), `visibility.md 缺少「${layer}」`)
  }
  assert.ok(doc.includes('四问'), 'visibility.md 必须给出可照抄的四问')
  assert.ok(!existsSync(join(TMPL, 'devMode.ts')), '2.0 已删除 devMode.ts（模式开关），不该再出现')
  const skill = readFileSync(join(SKILL, 'SKILL.md'), 'utf8')
  assert.ok(skill.includes('references/visibility.md'), 'SKILL.md 没有指向可见性边界文档')
  assert.ok(!skill.includes('resolveMode'), 'SKILL.md 里不该再出现 resolveMode')
})

// ---------------------------------------------------------------- 打包工具
test('tools/package-skill.mjs：产出的 zip 根目录就是 SKILL.md', () => {
  const out = join(TMP, 'dist', 'keel.zip')
  rmSync(dirname(out), { recursive: true, force: true })
  const r = run(join(REPO, 'tools', 'package-skill.mjs'), ['--out', out])
  assert.equal(r.code, 0, r.stderr)
  assert.ok(existsSync(out), '没生成 zip')

  const buf = readFileSync(out)
  // End of Central Directory：定位最后一个 PK\x05\x06
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  assert.ok(eocd > 0, '不是合法 zip（找不到 EOCD）')
  const entries = buf.readUInt16LE(eocd + 10)
  const names = []
  for (let off = 0; off < eocd; ) {
    if (buf.readUInt32LE(off) !== 0x04034b50) { off += 1; continue }
    const nameLen = buf.readUInt16LE(off + 26)
    const extraLen = buf.readUInt16LE(off + 28)
    const compSize = buf.readUInt32LE(off + 18)
    names.push(buf.slice(off + 30, off + 30 + nameLen).toString('utf8'))
    off += 30 + nameLen + extraLen + compSize
  }
  assert.equal(names.length, entries, '中央目录条目数与实际文件数不一致')
  assert.ok(names.includes('SKILL.md'), `zip 根目录必须有 SKILL.md，实际：${names.slice(0, 8).join(', ')}`)
  assert.ok(names.some((n) => n.startsWith('references/')), 'references/ 必须进包，否则 agent 读不到细节')
  assert.ok(names.some((n) => n.startsWith('templates/')), 'templates/ 必须进包')
  assert.ok(names.some((n) => n.startsWith('scripts/')), 'scripts/ 必须进包')
  // 设计库是「任何项目装上就能取用」的承诺：它不进包，这条承诺就是空话
  assert.ok(names.includes('design/index.json') && names.includes('design/styleguide.html'),
    'design/ 必须进包，否则接入方拿不到设计语言')
  assert.ok(!names.some((n) => n.startsWith('keel/')), 'zip 里不能多套一层目录，WorkBuddy 会认不出技能')
})

// ---------------------------------------------------------------- 发版说明
// 发版页正文是从 CHANGELOG 抽的，抽不到就只剩一句 compare 链接。
// 最常见的坏法不是脚本写错，而是版本号改了 CHANGELOG 忘了加段落——tag 已经推上去、
// Release 已经生成，才发现页面是空的。这条用例把这种事故前移到 push 之前。
test('tools/release-notes.mjs：当前版本在 CHANGELOG 有段落，且每个版本都抽得出正文', () => {
  const changelog = readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')
  // 只认语义化版本号：`## [未发布]` 这类待发段落不参与发版说明，也不该被当成版本
  const versions = [...changelog.matchAll(/^## \[([^\]]+)\]/gm)]
    .map((m) => m[1].trim())
    .filter((v) => /^\d+\.\d+\.\d+$/.test(v))
  assert.ok(versions.length >= 2, `CHANGELOG 里只认出 ${versions.length} 个版本，标题格式可能变了`)

  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'))
  assert.ok(
    versions.includes(pkg.version),
    `package.json 是 ${pkg.version}，但 CHANGELOG 里没有这个版本的段落（发版页会是空的）`,
  )

  // 版本列表顺序应与 CHANGELOG 一致（新的在上），否则多处版本会插错位置
  assert.equal(versions[0], pkg.version, `CHANGELOG 第一条应是当前版本 ${pkg.version}，实际 ${versions[0]}`)

  for (const version of versions) {
    const r = run(join(REPO, 'tools', 'release-notes.mjs'), [version])
    assert.equal(r.code, 0, `${version} 生成失败：${r.stderr}`)
    const body = r.stdout
    assert.ok(body.length > 200, `${version} 抽出的正文只有 ${body.length} 字，基本等于空`)
    assert.ok(body.includes('npx skills add'), '正文开头必须给安装命令，否则读者不知道下一步做什么')
    assert.ok(
      body.includes(`## ${version}`),
      `正文里没有 "${version}" 标题，标题拼装逻辑可能坏了`,
    )
    // 段落必须带实际改动条目，只剩一句介绍说明 CHANGELOG 写得敷衍
    assert.ok(/^### /m.test(body), `${version} 的段落没有三级小标题（新增 / 变更 / 修复）`)
  }
})

// 破坏性警示是发版页最容易被无视的一段话，所以它必须精确：
// 挂多了，每个版本都有「⚠️ 含破坏性变更」，读者学会忽略它；挂少了，真升级会踩坑。
// 判据只能是「这个版本有没有 `### 破坏性变更` 这一节」，不能是正文里出没出现这四个字。
test('tools/release-notes.mjs：破坏性警示只在真有 `### 破坏性变更` 节时出现', () => {
  const changelog = readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')
  // `(?![\s\S])` 才是真正的文末：m 模式下的 `$` 只匹配行尾，会把每个段落切成空
  const sections = [...changelog.matchAll(/^## \[([^\]]+)\][^\n]*\n([\s\S]*?)(?=^## \[|(?![\s\S]))/gm)]
  const real = sections.filter(([, v]) => /^\d+\.\d+\.\d+$/.test(v.trim()))
  assert.ok(real.length >= 2, `CHANGELOG 段落解析失败，只认出 ${real.length} 个版本`)

  for (const [, rawVersion, body] of real) {
    const version = rawVersion.trim()
    const hasSection = /^###\s*破坏性变更/m.test(body)
    const r = run(join(REPO, 'tools', 'release-notes.mjs'), [version])
    assert.equal(r.code, 0, `${version} 生成失败：${r.stderr}`)

    const warned = /含破坏性变更/.test(r.stdout)
    assert.equal(
      warned,
      hasSection,
      hasSection
        ? `${version} 有「### 破坏性变更」节，正文却没挂警示`
        : `${version} 没有破坏性变更节，正文却挂了警示（正文里出现这四个字不算）`,
    )
  }
})

// 发版不产生产物：装技能读的是仓库，Release 页只负责说清改了什么。
// zip 只在往「上传技能」的平台发时才临时打一个，属于人工动作。
// 这条用例是防回退——「顺手加个附件」看起来无害，却会让人以为必须下载它。
test('发版流程不打包、不挂附件（zip 只服务于平台上传）', () => {
  const release = readFileSync(join(REPO, '.github', 'workflows', 'release.yml'), 'utf8')
  const validate = readFileSync(join(REPO, '.github', 'workflows', 'validate.yml'), 'utf8')
  // 注释里明说了「不挂 zip」是设计决定，不该被判违规；只查真正会执行的指令
  const commands = (yaml) =>
    yaml
      .split('\n')
      .filter((line) => !/^\s*#/.test(line))
      .join('\n')

  assert.ok(/gh release create/.test(commands(release)), 'release.yml 里找不到 gh release create')
  assert.ok(
    !/dist\/|package-skill|\.zip/.test(commands(release)),
    'release.yml 不该再碰 dist/ 或 zip：发版只推 tag + CHANGELOG 说明',
  )
  assert.ok(
    !/upload-artifact/.test(commands(validate)),
    'validate.yml 不该上传构建产物：那个 zip 没有人会去下载，测试已守过它的结构',
  )
  // 打包工具本身要留着，否则 WorkBuddy / Trae 没法上传
  assert.ok(existsSync(join(REPO, 'tools', 'package-skill.mjs')), '打包工具被误删了，平台上传会没有包可用')
})

// ---------------------------------------------------------------- 门面（断图会直接毁掉转化）
test('README 与 docs 里引用的本地图片都存在（不留断图）', () => {
  const files = ['README.md', 'README.en.md', 'docs/architecture.md', 'docs/launch.md', 'docs/publishing.md']
  for (const rel of files) {
    const abs = join(REPO, rel)
    if (!existsSync(abs)) continue
    const md = readFileSync(abs, 'utf8')
    const imgs = [...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)]
      .map((m) => m[1])
      .filter((p) => !/^https?:/i.test(p))
    for (const img of imgs) {
      assert.ok(existsSync(resolve(dirname(abs), img)), `${rel} 引用了不存在的图片：${img}`)
    }
  }
})

test('README 首屏有钩子、有可试入口（不靠形容词开场）', () => {
  for (const rel of ['README.md', 'README.en.md']) {
    const md = readFileSync(join(REPO, rel), 'utf8')
    const firstScreen = md.split(/\r?\n/).slice(0, 40).join('\n')
    assert.ok(/docs\/assets\/console\.png/.test(firstScreen), `${rel} 首屏缺产品截图，读者无法判断"长什么样"`)
    assert.ok(/console-demo\.html/.test(firstScreen), `${rel} 首屏缺可立即打开的演示入口`)
    assert.ok(/npx skills add|install-local\.mjs|console-check\.mjs/.test(firstScreen), `${rel} 首屏缺可执行命令`)
  }
})

// ---------------------------------------------------------------- 设计库
// design/ 随技能分发，是「做成什么样」的唯一出处。这里只守四件机器能确定的事：
// 索引指得到文件与章节、令牌两套齐全、图鉴与令牌一致、库里不夹带可执行脚本。
const DESIGN = join(SKILL, 'design')
const readJsonFile = (p) => JSON.parse(readFileSync(p, 'utf8'))

test('design: 索引每条 ref 与 section 都能定位', () => {
  const idx = readJsonFile(join(DESIGN, 'index.json'))
  assert.ok(idx.entries.length >= 18, `索引条目太少：${idx.entries.length}`)

  const seen = new Set()
  const cache = new Map()
  for (const entry of idx.entries) {
    for (const field of ['key', 'kind', 'name', 'definition', 'useWhen', 'avoid', 'ref']) {
      assert.ok(entry[field], `${entry.key || '?'} 缺字段 ${field}`)
    }
    assert.ok(!seen.has(entry.key), `索引 key 重复：${entry.key}`)
    seen.add(entry.key)
    assert.ok(idx.kinds[entry.kind], `${entry.key} 的 kind 未在 kinds 里声明：${entry.kind}`)

    const target = join(DESIGN, entry.ref)
    assert.ok(existsSync(target), `${entry.key} 的 ref 不存在：${entry.ref}`)

    // useWhen 写成「通用」就等于没写——它必须是能匹配场景的一句话
    assert.ok(entry.useWhen.length >= 10, `${entry.key} 的 useWhen 太短，匹配不到任何场景`)
    assert.ok(!/^通用|^所有|^any/i.test(entry.useWhen), `${entry.key} 的 useWhen 是空话：${entry.useWhen}`)

    if (entry.section) {
      if (!cache.has(entry.ref)) cache.set(entry.ref, readFileSync(target, 'utf8'))
      assert.ok(cache.get(entry.ref).includes(entry.section),
        `${entry.ref} 里找不到章节「${entry.section}」`)
    }
  }
})

test('design: 令牌两套齐全且不带 alpha', () => {
  const tokens = readJsonFile(join(DESIGN, 'tokens.json'))
  const colors = Object.entries(tokens.color.tokens)
  assert.ok(colors.length >= 12, `语义色太少：${colors.length}`)

  for (const [key, value] of colors) {
    for (const theme of tokens.themes.keys) {
      // 6 位 hex：带 alpha 的令牌叠在不同层上会变成不同颜色，一档悄悄变多档
      assert.match(value[theme] || '', /^#[0-9a-f]{6}$/,
        `${key}.${theme} 必须是 6 位 hex，实际 ${value[theme]}`)
    }
  }

  const px = Object.keys(tokens.typography.scale).map((k) => tokens.typography.scale[k].px)
  assert.equal(px.length, 6, `字号必须是 6 档，实际 ${px.length}`)
  for (let i = 1; i < px.length; i += 1) {
    assert.ok(px[i] < px[i - 1], `字号未按降序排：${px.join(' > ')}`)
  }
})

test('design: 正文类对比度实算 ≥ 4.5（改色不改数字也会红）', () => {
  const tokens = readJsonFile(join(DESIGN, 'tokens.json'))
  const lum = (hex) => {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
    return (x + 0.05) / (y + 0.05)
  }
  const t = tokens.color.tokens
  // 这三档装的全是信息：正文、说明、单位与路径。小字也是正文，也要过 4.5。
  // on-primary 单独守：深色主题的主色是亮绿，配白字只有 1.92:1，等于没有字。
  const pairs = [
    ['text', 'bg'], ['text', 'panel'],
    ['text-2', 'bg'], ['text-2', 'panel'],
    ['text-3', 'bg'], ['text-3', 'panel'], ['text-3', 'panel-2'],
    ['on-primary', 'primary'],
    ['danger', 'danger-bg'], ['warn', 'warn-bg'],
  ]
  for (const theme of tokens.themes.keys) {
    for (const [fg, bg] of pairs) {
      assert.ok(t[fg] && t[bg], `令牌缺 ${fg} 或 ${bg}`)
      const r = ratio(t[fg][theme], t[bg][theme])
      assert.ok(r >= 4.5, `${fg} / ${bg}（${theme}）对比度 ${r.toFixed(2)}:1，低于 AA 4.5`)
    }
  }
})

test('design: 动效五档时长 + 三条缓动，且都带使用场景', () => {
  const { motion } = readJsonFile(join(DESIGN, 'tokens.json'))
  const durations = Object.entries(motion.duration)
  assert.equal(durations.length, 5, `时长必须 5 档，实际 ${durations.length}`)
  const ms = durations.map(([, v]) => parseInt(v, 10))
  assert.deepEqual(ms, [...ms].sort((a, b) => a - b), `时长未按升序：${ms.join(' > ')}`)
  for (const [k, v] of durations) {
    assert.match(v, /^\d+ms$/, `${k} 必须是 ms，实际 ${v}`)
    assert.ok(motion.usage[k], `${k} 没有写用在哪`)
  }
  for (const e of ['out', 'inout', 'spring']) {
    assert.match(motion.easing[e] || '', /^cubic-bezier\(/, `缓动缺 ${e}`)
  }
  for (const k of ['lift', 'rise', 'press', 'cardLift', 'tilt']) {
    assert.equal(typeof motion.shift[k], 'number', `位移常量缺 ${k}`)
  }
})

test('design: 图鉴展示的色值与令牌逐条一致', () => {
  const tokens = readJsonFile(join(DESIGN, 'tokens.json'))
  const html = readFileSync(join(DESIGN, 'styleguide.html'), 'utf8')
  const pairs = [...html.matchAll(/\[\s*"([a-z0-9-]+)",\s*"(#[0-9a-f]{6})",\s*"(#[0-9a-f]{6})"/g)]
  assert.ok(pairs.length >= 12, `图鉴色板没解析到足够条目：${pairs.length}`)

  for (const [, key, light, dark] of pairs) {
    const token = tokens.color.tokens[key]
    assert.ok(token, `图鉴出现了令牌里没有的颜色：${key}`)
    assert.equal(light, token.light, `${key} 浅色不一致：图鉴 ${light} / 令牌 ${token.light}`)
    assert.equal(dark, token.dark, `${key} 深色不一致：图鉴 ${dark} / 令牌 ${token.dark}`)
  }
})

test('design: 每个模式都有六个契约字段', () => {
  // 模式层存在的理由：同一个名字不能长出两种行为。「说了做沉浸模式」到底要落地哪几件事，
  // 必须落成字段，否则它又退化成一句形容。六个字段缺一个就是没写完。
  const md = readFileSync(join(DESIGN, 'patterns.md'), 'utf8')
  const sections = md.split(/^## /m).filter((s) => /^[一二三四五六]、/.test(s))
  assert.equal(sections.length, 6, `模式应为 6 个，实际 ${sections.length} 个`)

  const FIELDS = ['进入', '壳层', '状态', '出口', '边界', '验收']
  for (const section of sections) {
    const title = section.split('\n')[0].trim()
    for (const field of FIELDS) {
      assert.ok(section.includes(`**${field}**`), `「${title}」缺契约字段：${field}`)
    }
  }
})

test('design: 索引里的 pattern 全部指向 patterns.md', () => {
  const idx = readJsonFile(join(DESIGN, 'index.json'))
  const patterns = idx.entries.filter((e) => e.kind === 'pattern')
  assert.equal(patterns.length, 6, `kind=pattern 的条目应为 6 条，实际 ${patterns.length} 条`)
  for (const entry of patterns) {
    assert.equal(entry.ref, 'patterns.md', `${entry.key} 应指向 patterns.md，实际 ${entry.ref}`)
  }
})

test('design: 资产齐全且不夹带可执行脚本', () => {
  for (const file of ['README.md', 'index.json', 'tokens.json', 'language.md', 'layouts.md', 'pages.md', 'patterns.md', 'motion.md', 'surfaces.md', 'styleguide.html']) {
    assert.ok(existsSync(join(DESIGN, file)), `缺文件：design/${file}`)
  }
  const scripts = readdirSync(DESIGN).filter((f) => /\.(mjs|js|cjs|sh|ps1|bat)$/i.test(f))
  assert.deepEqual(scripts, [], `design/ 是只读取材区，不该有可执行脚本：${scripts.join(', ')}`)
})

// ---------------------------------------------------------------- 跑起来
const filters = process.argv.slice(2).filter((a) => !a.startsWith('-'))
const keep = process.argv.includes('--keep')
rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })

let passed = 0
const failures = []
for (const { name, fn } of tests) {
  if (filters.length && !filters.some((f) => name.toLowerCase().includes(f.toLowerCase()))) continue
  try {
    fn()
    passed += 1
    console.log(`  ok    ${name}`)
  } catch (error) {
    failures.push({ name, error })
    console.log(`  FAIL  ${name}`)
    console.log(`        ${String(error.message).split('\n').join('\n        ')}`)
  }
}

console.log('')
if (failures.length) {
  console.log(`失败 ${failures.length} / 通过 ${passed}\n`)
  process.exit(1)
}
console.log(`全部通过：${passed} 个用例\n`)
if (!keep) rmSync(TMP, { recursive: true, force: true })
