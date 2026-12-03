#!/usr/bin/env node
/**
 * 把构建产物拆成“应用壳”和“大资产”两层，便于分开上传与缓存。
 *
 * 背景：public 里约 850 MB 是示例模型/贴图，每次发版都跟着 dist 全量覆盖。
 * 这些目录的文件名稳定、内容很少变，适合单独发布并配长缓存；应用壳仍走
 * 默认的 `vite build`。本脚本只搬运文件，不改任何 URL，因此运行时仍是
 * 同源请求，符合“内网零外链”的部署前提。
 *
 * 用法：
 *   node scripts/split-dist-assets.mjs [--dry-run] [--force]
 *   node scripts/split-dist-assets.mjs --dist=/tmp/dist --out=/tmp/dist-assets
 *
 * 边界：
 *  - 默认只处理 dist/ -> dist-assets/；输出目录已存在时必须 --force；
 *  - 任一目录搬运失败会回滚已移动的目录，避免留下半拆状态；
 *  - 不会删除源文件；--dry-run 只打印计划。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const hasFlag = (name) => args.includes(name)
const argValue = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`${name}=`))
  return hit ? hit.slice(name.length + 1) : fallback
}

const distDir = path.resolve(argValue('--dist', path.join(root, 'dist')))
const outDir = path.resolve(argValue('--out', path.join(root, 'dist-assets')))
const dryRun = hasFlag('--dry-run')
const force = hasFlag('--force')

// 只搬“体积大、文件名稳定、示例按需加载”的目录；缩略图与字体留在应用壳里，
// 避免列表首屏为了图片再发一轮跨目录请求。
const HEAVY_DIRS = [
  'threejs-official',
  'external-examples',
  'three-project',
  'echarts-data',
  'graphics',
  'sc-datav',
  'map-geojson',
  'granary-3d',
  'vendor-rhino3dm',
]

const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}
const statDir = (dir) => {
  const files = walk(dir)
  return { files: files.length, bytes: files.reduce((s, f) => s + fs.statSync(f).size, 0) }
}
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`

if (!fs.existsSync(distDir)) {
  console.error(`找不到构建目录：${distDir}，先执行 vite build。`)
  process.exit(1)
}
if (fs.existsSync(outDir) && fs.readdirSync(outDir).length > 0 && !force) {
  console.error(`输出目录非空：${outDir}；确认可覆盖后加 --force。`)
  process.exit(1)
}

const plan = HEAVY_DIRS.map((name) => ({ name, from: path.join(distDir, name), to: path.join(outDir, name) })).filter(
  (item) => fs.existsSync(item.from)
)

console.log(`应用壳：${distDir}`)
console.log(`大资产：${outDir}`)
console.log(`待搬运 ${plan.length} 个目录：${plan.map((p) => p.name).join(', ') || '(无)'}`)

if (dryRun) {
  let total = 0
  for (const item of plan) {
    const s = statDir(item.from)
    total += s.bytes
    console.log(`  ${item.name.padEnd(20)} ${String(s.files).padStart(5)} 个 / ${mb(s.bytes)}`)
  }
  console.log(`合计 ${mb(total)}；--dry-run 未移动任何文件。`)
  process.exit(0)
}

fs.mkdirSync(outDir, { recursive: true })
const moved = []
try {
  for (const item of plan) {
    if (fs.existsSync(item.to)) {
      if (!force) throw new Error(`目标已存在：${item.to}`)
      // --force 表示重建发布目录：先删旧资产再搬，避免两次构建混在一起
      fs.rmSync(item.to, { recursive: true, force: true })
    }
    fs.renameSync(item.from, item.to)
    moved.push(item)
    console.log(`  moved ${item.name}`)
  }
} catch (error) {
  console.error(`搬运失败，回滚 ${moved.length} 个目录：${String(error)}`)
  for (const item of moved.reverse()) {
    try {
      fs.renameSync(item.to, item.from)
    } catch {
      console.error(`  回滚失败，请手工移回：${item.to} -> ${item.from}`)
    }
  }
  process.exit(1)
}

const heavy = plan.reduce((s, item) => s + statDir(item.to).bytes, 0)
const app = statDir(distDir)
const manifest = {
  generatedAt: new Date().toISOString(),
  appDir: path.basename(distDir),
  assetsDir: path.basename(outDir),
  dirs: plan.map((item) => ({ name: item.name, ...statDir(item.to) })),
}
fs.writeFileSync(path.join(distDir, 'asset-layers.json'), JSON.stringify(manifest, null, 2) + '\n')

console.log('')
console.log(`应用壳剩余 ${app.files} 个 / ${mb(app.bytes)}；大资产 ${mb(heavy)}。`)
console.log(`分层清单：${path.join(distDir, 'asset-layers.json')}`)
console.log('部署时把 dist/ 作为站点根、dist-assets/ 挂到同源同名路径即可，参考 deploy/nginx.conf.example。')
