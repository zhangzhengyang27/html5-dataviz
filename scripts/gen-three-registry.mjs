#!/usr/bin/env node
/**
 * curio → html5-dataviz three 示例库迁移脚本。
 *
 * 从 curio 仓库读取示例注册表（TS 分片，JSON.parse 剥壳）并完成四件事：
 *  1. 组件拷贝：curio 的 {PascalCase(id)}Example.vue → 本项目 {id}.vue
 *     （对齐 echarts/antv 既有 SFC 命名约定，findLocalModule/瘦身脚本/守恒测试零改动）；
 *     目录布局镜像 curio（three/{source}/{category}/），使组件内
 *     `../../ExampleScene.vue` 与 `../messageData` 等相对导入原样生效；
 *     文件保持与 curio 字节一致（不注入头注释），溯源见 src/chart-examples/three/README.md。
 *  2. 数据生成：按 ChartExample schema 生成 src/data/charts/three.json
 *     （全量本地 SFC：无代码字段，loaderKind='local'），按 source 合并可幂等重跑。
 *  3. 资产裁剪拷贝：扫描拷入源码里的静态路径字面量（含模板串静态前缀），
 *     只拷贝 curio public 下真实命中的文件/目录 → 本项目 public 同路径，
 *     缩略图同理。未引用的模型/纹理不进仓库（用户拍板：引用裁剪后再入库）。
 *  4. 一致性校验：id 跨库唯一、组件文件存在、缩略图存在，失败退出码 1。
 *
 * 用法：
 *   node scripts/gen-three-registry.mjs --source threejs-lesson,granary-3d
 *   node scripts/gen-three-registry.mjs --source threejs-official --curio /path/to/curio --dry-run
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, statSync, readdirSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CURIO_DEFAULT = '/Users/zhangzhengyang/Desktop/curio' // 本机迁移源（一次性迁移脚本的输入）
const SOURCES_ALL = ['threejs-official', 'three-cesium-examples', 'three-project', 'threejs-lesson', 'earth-lessons', 'granary-3d']

// source → curio registry 分片文件名（各源命名不统一，显式映射）
const REGISTRY_FILES = {
  'threejs-official': 'threejsOfficialExamples.ts',
  'three-cesium-examples': 'threeCesiumExamples.ts',
  'three-project': 'threeProjectExamples.ts',
  'threejs-lesson': 'threejsLesson.ts',
  'earth-lessons': 'earthLessons.ts',
  'granary-3d': 'granary3dExamples.ts',
}

// 注册表之外需要随源一起拷入的共享文件/目录（相对 components/{source}/；目录以 / 结尾或含 / 亦可，按 stat 判定）
const EXTRA_FILES = {
  'granary-3d': ['messageData.ts'],
  'earth-lessons': ['earth-lessons/useEarthLessonsBaseUrl.ts'],
  'threejs-official': ['webgl/worker/offscreen-scene.ts', 'webgl/worker/offscreen.worker.ts'],
  'three-project': [
    '_shared/PageLayout.vue',
    '_shared/useThreeScene.ts',
    'city-realtime/config.ts',
    'city-realtime/utils.ts',
    'city-realtime/effect',
  ],
}

// curio 仓库内部别名导入 → 本项目 @three-examples 别名（拷贝时逐文件改写；
// 深度无关，别名注册在 vite.config.ts / tsconfig.json；引号用捕获组保持原样）
const IMPORT_REWRITES = [
  [/from (['"])@\/examples\/components\/(ExampleScene|WebGPUExampleScene|WebXRExampleScene|CSS3DExampleScene|SVGExampleScene)\.vue\1/g, "from $1@three-examples/$2.vue$1"],
  [/from (['"])@\/examples\/components\/three-project\/_shared\//g, "from $1@three-examples/three-project/_shared/"],
  [/from (['"])@\/examples\/composables\/usePrototypePatch\1/g, "from $1@three-examples/shared/usePrototypePatch$1"],
  [/from (['"])@\/examples\/jsm-compat\/tsl\/utils\/SoftParticles\.js\1/g, "from $1three/examples/jsm/tsl/utils/SoftParticles.js$1"],
]

// 明确排除的条目（不拷组件、不写 JSON、不扫资产）
const EXCLUDE_IDS = new Set([
  // 暗用 Cesium（运行时 import cesium/vue-cesium，本站不装该依赖）——P2 再决议去留
  'textParticle',
  'personFirstMove',
  // 重依赖且与可视化定位无关/本地化成本过高：monaco 编辑器×2、mediapipe 人脸识别 wasm
  'webgpu_tsl_editor',
  'webgpu_tsl_transpiler',
  'webgl_morphtargets_webcam',
  // 依赖实验性 HTML-in-canvas 浏览器 API + three-html-render polyfill（polyfill 的
  // texElementImage2D 包装器对 3 参调用直接 throw，polyfill 自身缺陷），无法稳定渲染
  'webgl_materials_texture_html',
  // 转换稿基于 0.185 及更早的 Volume/VolumeSlice API（loaders 内置），0.186 把 Volume
  // 移至 misc/ 并重构，extractSlice 交互路径不兼容（slice.mesh 为 null），上游同样损坏
  'webgl_loader_nrrd',
])

// curio 的展示元数据覆盖层（tsx 一次性转换的 JSON）：精修文案 + hidden 调试页
const DISPLAY_OVERRIDES = JSON.parse(
  readFileSync(join(REPO, 'src/chart-examples/three/metadata/display-overrides.json'), 'utf8')
)
const MANIFEST_OUT = join(REPO, 'src/chart-examples/three-manifest.ts')

const args = process.argv.slice(2)
function argOf(name, fallback) {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const curioRoot = resolve(argOf('--curio', CURIO_DEFAULT))
const dryRun = args.includes('--dry-run')
const overwrite = args.includes('--overwrite')
const sources = (argOf('--source', SOURCES_ALL.join(','))).split(',').map((s) => s.trim()).filter(Boolean)

for (const s of sources) {
  if (!REGISTRY_FILES[s]) {
    console.error(`未知 source: ${s}（可选：${SOURCES_ALL.join(', ')}）`)
    process.exit(1)
  }
}

function idToPascal(id) {
  return id
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('')
}

/** curio registry TS 分片 → JS 对象（文件体即 JSON 字面量；granary 等手写分片有尾随逗号，需容忍） */
function parseRegistry(source) {
  const file = join(curioRoot, 'src/examples/registry', REGISTRY_FILES[source])
  const raw = readFileSync(file, 'utf8')
  const body = raw.slice(raw.indexOf('export default') + 'export default'.length).trim()
  const data = JSON.parse(body.replace(/,\s*([}\]])/g, '$1').replace(/;\s*$/, ''))
  if (!Array.isArray(data.examples)) throw new Error(`${file}: examples 数组缺失`)
  return data
}

function copyFilePreserve(relPath, fromRoot, toRoot, copied) {
  if (copied.has(relPath)) return true
  const from = join(fromRoot, relPath)
  const to = join(toRoot, relPath)
  if (!existsSync(from)) return false
  // 跳过 socket/fifo 等非常规文件（curio 资产树里混有 stray socket）
  if (!statSync(from).isFile()) return false
  if (!dryRun) {
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(from, to)
  }
  copied.add(relPath)
  return true
}

/** 递归拷目录（保留相对路径） */
function copyDirPreserve(relDir, fromRoot, toRoot, copied) {
  if (copied.has(relDir)) return true
  const from = join(fromRoot, relDir)
  if (!existsSync(from)) return false
  const rec = (abs, rel) => {
    for (const f of readdirSync(abs, { withFileTypes: true })) {
      const r = `${rel}/${f.name}`
      if (f.isDirectory()) rec(join(abs, f.name), r)
      else copyFilePreserve(r, fromRoot, toRoot, copied)
    }
  }
  rec(from, relDir)
  return true
}

const SIBLING_EXTS = ['.glsl', '.vert', '.frag', '.comp', '.wgsl', '.js', '.ts', '.json', '.mjs']

/** 组件相对导入的兄弟资源文件跟随拷贝（如 5-DeepShader 的 ./shader/deep/vertex.glsl?raw、
 *  11-NewYearScene 的 "./firework" 无扩展名模块）。
 *  dirRel：导入方相对 compRoot 的目录；specRaw：原始导入 spec（可带 ?raw 等查询）。
 *  spec 先按原样解析，未命中再按 SIBLING_EXTS 逐个探测扩展名；镜像落位。 */
function copyRelativeSiblings(compRel, compText, compRoot, toRoot, copied) {
  const specRe = /(?:from\s+|import\s*\(\s*|import\s+)['"](\.\.?\/[^'"]+)['"]/g
  const walk = (dirRel, specRaw, depth) => {
    const base = specRaw.split('?')[0]
    const candidates = SIBLING_EXTS.some((e) => base.endsWith(e)) ? [base] : SIBLING_EXTS.map((e) => base + e)
    for (const spec of candidates) {
      if (spec.endsWith('.vue')) continue
      const fromAbs = join(compRoot, dirRel, spec)
      if (!existsSync(fromAbs) || !statSync(fromAbs).isFile()) continue
      copyFilePreserve(join(dirRel, spec), compRoot, toRoot, copied)
      // .ts/.js 兄弟文件可能还有自己的相对导入，递归
      if (depth < 5 && (spec.endsWith('.ts') || spec.endsWith('.js'))) {
        const subRe = /(?:from\s+|import\s*\(\s*|import\s+)['"](\.\.?\/[^'"]+)['"]/g
        const subText = readFileSync(fromAbs, 'utf8')
        let m2
        while ((m2 = subRe.exec(subText))) {
          walk(join(dirRel, dirname(spec)), m2[1], depth + 1)
        }
      }
    }
  }
  const dirRel = dirname(compRel)
  let m
  while ((m = specRe.exec(compText))) {
    walk(dirRel, m[1], 0)
  }
}

/** 从源码文本抽取静态路径字面量 + globals.HOST 拼接引用：
 *  1. '/xxx/...' 绝对路径字面量（含模板串取 ${ 前静态前缀）
 *  2. `HOST + 'relative'` 字符串拼接（HOST ∈ entry.globals 键，如 ASSET_HOST/FILE_HOST/HOST）
 *  3. `` `${HOST}relative` `` 模板串引用
 */
function extractAssetPaths(text, hosts = {}) {
  const paths = new Set()
  const hostNames = Object.keys(hosts)
  const literal = /['"`](\/[A-Za-z0-9_-][^'"`\n]*?)['"`]/g
  let m
  while ((m = literal.exec(text))) {
    let p = m[1]
    const dyn = p.indexOf('${')
    if (dyn >= 0) p = p.slice(0, dyn)
    p = p.split('?')[0] // 剥掉 ?url/?raw 等查询后缀（如 import '/xxx.js?url'），否则文件永远扫不到
    if (p.length > 1) paths.add(p)
  }
  for (const name of hostNames) {
    const concat = new RegExp(`\\b${name}\\b\\s*\\+\\s*['"\`]([^'"\`\\n]+)['"\`]`, 'g')
    while ((m = concat.exec(text))) paths.add(`${hosts[name]}${m[1]}`.replace(/([^/])\/\//, '$1/'))
    const tpl = new RegExp(`\\$\\{${name}\\}([^'"\`\\\\\\n]*)`, 'g')
    while ((m = tpl.exec(text))) paths.add(`${hosts[name]}${m[1]}`.replace(/([^/])\/\//, '$1/'))
  }
  return paths
}

function sizeOf(abs) {
  try {
    const st = statSync(abs)
    return st.isDirectory() ? 0 : st.size
  } catch {
    return 0
  }
}

// ── 主流程 ────────────────────────────────────────────────────────────────
const now = new Date().toISOString()
const outJsonPath = join(REPO, 'src/data/charts/three.json')
const existing = existsSync(outJsonPath) ? JSON.parse(readFileSync(outJsonPath, 'utf8')) : []

// 跨库 id 唯一性校验的数据集
const foreignIds = new Set()
for (const lib of ['echarts', 'antv']) {
  const p = join(REPO, `src/data/charts/${lib}.json`)
  if (existsSync(p)) for (const e of JSON.parse(readFileSync(p, 'utf8'))) foreignIds.add(e.id)
}

const newEntries = []
const copiedComponents = new Set()
const copiedAssets = new Set()
const sourceMap = new Map() // id → source（剥离进 sidecar，见写盘处注释）
const errors = []
const excluded = []
const seenIds = new Set()

for (const source of sources) {
  const reg = parseRegistry(source)
  const compRoot = join(curioRoot, 'src/examples/components')
  const pubRoot = join(curioRoot, 'public')
  // 源级共享文件文本也参与资产扫描（含目录型 EXTRA 下的文本文件——
  // 如 city-realtime/effect/city.ts 引用 /three-project/city-realtime/model/beijing.fbx）；
  // 曾只扫文件型 EXTRA，导致 27M 模型目录整目录漏拷
  const extraTexts = (EXTRA_FILES[source] ?? []).flatMap((rel) => {
    const abs = join(compRoot, source, rel)
    try {
      if (statSync(abs).isFile()) return [readFileSync(abs, 'utf8')]
      if (statSync(abs).isDirectory()) {
        const texts = []
        const rec = (d) => {
          for (const f of readdirSync(d, { withFileTypes: true })) {
            const p = join(d, f.name)
            if (f.isDirectory()) rec(p)
            else if (/\.(ts|js|vue|json)$/.test(f.name)) texts.push(readFileSync(p, 'utf8'))
          }
        }
        rec(abs)
        return texts
      }
    } catch { /* 缺失忽略 */ }
    return []
  })

  for (const [i, e] of reg.examples.entries()) {
    if (seenIds.has(e.id)) errors.push(`${source}: id 重复 ${e.id}`)
    seenIds.add(e.id)
    if (foreignIds.has(e.id)) errors.push(`${source}: id 与 echarts/antv 冲突 ${e.id}`)

    // 排除：暗用 Cesium / curio displayOverrides 标记的调试页
    if (EXCLUDE_IDS.has(e.id)) {
      excluded.push(`${source}/${e.id}（暗用 Cesium）`)
      continue
    }
    const oKey = `${source}|${e.category || ''}|${e.id}`
    const entryOv = DISPLAY_OVERRIDES.entries[oKey]
    const catOv = DISPLAY_OVERRIDES.categories[`${source}|${e.category || ''}`]
    if (entryOv?.hidden) {
      excluded.push(`${source}/${e.id}（curio displayOverrides hidden）`)
      continue
    }

    // 1) 组件拷贝（按候选路径探测 curio 命名约定）
    const catDir = e.category || ''
    const pascal = idToPascal(e.id)
    const candidates = [
      join(source, catDir, `${pascal}Example.vue`),
      join(source, catDir, `${e.id}.vue`),
      join(source, catDir, e.id, 'index.vue'),
    ]
    const hit = candidates.find((rel) => existsSync(join(compRoot, rel)))
    if (!hit) {
      errors.push(`${source}/${e.id}: 组件文件未找到（尝试过 ${candidates.join(' | ')}）`)
      continue
    }
    const targetRel = join('src/chart-examples/three', source, catDir, `${e.id}.vue`)
    const targetAbs = join(REPO, targetRel)
    // 默认不覆盖已落盘组件：增量迁移不会冲掉本地 TS 微修（见 three/README.md）；
    // 需要重置到 curio 原版时显式传 --overwrite
    const srcText0 = readFileSync(join(compRoot, hit), 'utf8')
    if (!existsSync(targetAbs) || overwrite) {
      if (!dryRun) {
        mkdirSync(dirname(targetAbs), { recursive: true })
        // 拷贝时改写 curio 内部别名导入（@/examples/... → @three-examples/...）
        const rewritten = IMPORT_REWRITES.reduce((t, [re, to]) => t.replace(re, to), srcText0)
        writeFileSync(targetAbs, rewritten)
      }
      copiedComponents.add(targetRel)
    }
    // 相对导入的兄弟资源文件跟随拷贝（.glsl/.ts/.json 等；如 5-DeepShader 的 ./shader/deep/vertex.glsl?raw）
    // —— 无论组件是否重拷都执行：补拷规则要在增量重跑时也生效
    if (!dryRun) {
      copyRelativeSiblings(hit, srcText0, compRoot, join(REPO, 'src/chart-examples/three'), copiedComponents)
    }

    // 2) 源码静态路径扫描 → 资产/缩略图裁剪拷贝（含源级共享文件文本；globals.HOST 拼接感知）。
    //    裸 HOST 根引用（如单独的 `${ASSET_HOST}`）跳过——那是整棵资产树，裁剪就失去意义；
    //    动态拼出的文件名（`${HOST}${name}.glb`）静态扫不到，由 sweep 的 404 检测兜底补拷。
    const srcText = readFileSync(join(compRoot, hit), 'utf8') + extraTexts.join('')
    const hostRoots = new Set(Object.values(e.globals ?? {}).map((v) => String(v).replace(/\/$/, '')))
    for (const p of extractAssetPaths(srcText, e.globals ?? {})) {
      if (hostRoots.has(p.replace(/\/$/, ''))) continue
      const from = join(pubRoot, p)
      if (!existsSync(from)) continue // 非资产路径（路由等），忽略
      if (p.endsWith('/')) copyDirPreserve(p.replace(/\/$/, ''), pubRoot, join(REPO, 'public'), copiedAssets)
      else copyFilePreserve(p, pubRoot, join(REPO, 'public'), copiedAssets)
    }
    if (e.thumbnail) {
      const thumbRel = e.thumbnail.replace(/^\//, '')
      // curio 有 17 个缩略图字段是 URL 编码的中文文件名，磁盘上是解码名——编码找不到时按解码名补拷
      if (!copyFilePreserve(thumbRel, pubRoot, join(REPO, 'public'), copiedAssets) && thumbRel.includes('%')) {
        copyFilePreserve(decodeURIComponent(thumbRel), pubRoot, join(REPO, 'public'), copiedAssets)
      }
    }

    // 3) schema 映射（curio displayOverrides 精修文案：逐条 > 分类 > registry 原文）
    newEntries.push({
      id: e.id,
      library: 'three',
      title: entryOv?.title ?? e.title,
      titleEn: e.titleEn ?? null,
      description: entryOv?.description ?? catOv?.description ?? e.description ?? null,
      category: e.categoryLabel || String(e.category || '').replace(/^threeExamples\//, ''),
      loaderKind: 'local',
      tags: entryOv?.tags ? ['Three.js', ...entryOv.tags] : ['Three.js', ...(e.tags ?? [])],
      difficulty: null,
      sourceUrl: null,
      sortOrder: i,
      status: 'published',
      requiresGl: false,
      requiresMap: false,
      thumbnail: e.thumbnail || null,
      createdAt: now,
      updatedAt: now,
      ...(e.globals ? { globals: e.globals } : {}),
      __source: source,
    })
    sourceMap.set(e.id, source)
  }

  // 4) 源级共享文件/目录（目录整体递归拷）
  for (const rel of EXTRA_FILES[source] ?? []) {
    const targetRel = join('src/chart-examples/three', source, rel)
    const fromAbs = join(compRoot, source, rel)
    if (!dryRun) {
      const toAbs = join(REPO, targetRel)
      if (statSync(fromAbs).isDirectory()) {
        copyDirPreserve(rel, compRoot, join(REPO, 'src/chart-examples/three', source), copiedComponents)
      } else {
        mkdirSync(dirname(toAbs), { recursive: true })
        copyFileSync(fromAbs, toAbs)
      }
    }
    copiedComponents.add(targetRel)
  }
}

// 按 id 集合替换式合并：本次重新生成的 id 覆盖旧条目，其余保留；
// 旧条目里的已排除 id（EXCLUDE_IDS）顺带清除（下架要连 JSON 一起删）
const newIds = new Set(newEntries.map((e) => e.id))
const otherEntries = existing
  .filter((e) => !newIds.has(e.id))
  .filter((e) => !EXCLUDE_IDS.has(e.id))
const all = [...otherEntries, ...newEntries]
const dup = all.length - new Set(all.map((e) => e.id)).size
if (dup) errors.push(`three.json 内部 id 重复 ${dup} 处`)

if (errors.length) {
  console.error(`✗ ${errors.length} 处错误：`)
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}

if (!dryRun) {
  // __source 剥离到 sidecar：three.json 经动态 import 进客户端 bundle，
  // 内部溯源字段（989 条 ×~30B）不该让用户下载；合并按 id 集合替换（见下），不依赖 __source
  writeFileSync(
    join(REPO, 'scripts/_three_source_map.json'),
    JSON.stringify(Object.fromEntries(sourceMap), null, 2) + '\n'
  )
  const clean = all.map(({ __source, ...rest }) => rest)
  writeFileSync(outJsonPath, JSON.stringify(clean, null, 2) + '\n')
  // manifest 同步生成（manifest.ts 只做 import，不再手改条目）
  const q = (s) => "'" + s + "'"
  const lines = all
    .map((e) => '  {\n    id: ' + q(e.id) + ',\n    title: ' + q(e.title) + ',\n    category: ' + q(e.category) + ',\n    tags: [' + e.tags.map(q).join(', ') + '],'
      + (e.globals ? '\n    globals: ' + JSON.stringify(e.globals) + ',' : '') + '\n  },')
    .join('\n')
  writeFileSync(
    MANIFEST_OUT,
    '// 由 scripts/gen-three-registry.mjs 自动生成（迁移自 curio 示例库），请勿手改。\n'
    + '// 与 src/data/charts/three.json 的对齐由 three-data.test.ts 锁定。\n'
    + "import type { ChartExampleLocalMeta } from './manifest'\n\n"
    + 'export const threeLocalManifest: ChartExampleLocalMeta[] = [\n' + lines + '\n]\n'
    + 'export const threeLocalIds: Set<string> = new Set(threeLocalManifest.map((m) => m.id))\n'
  )
}

const bytes = (list) => list.reduce((s, rel) => s + sizeOf(join(REPO, rel)), 0)
console.log(`✓ 来源 [${sources.join(', ')}]：${newEntries.length} 条（three.json 共 ${all.length} 条${dryRun ? '，dry-run 未写盘' : ''}）`)
console.log(`  组件拷贝 ${copiedComponents.size} 个文件；资产拷贝 ${copiedAssets.size} 个文件`)
if (excluded.length) console.log(`  排除 ${excluded.length} 条：\n    ${excluded.join('\n    ')}`)
if (dryRun) {
  console.log(`  [dry-run] 组件：\n    ${[...copiedComponents].slice(0, 10).join('\n    ')}`)
  console.log(`  [dry-run] 资产：\n    ${[...copiedAssets].slice(0, 20).join('\n    ')}`)
}
