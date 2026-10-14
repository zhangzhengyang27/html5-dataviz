import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

/**
 * 把 Cesium 运行时静态资源拷进 dist，保持与 dev 相同的 URL 路径。
 *
 * cesium 示例库（迁移自 curio）的引擎加载模式：共享壳 CesiumExampleScene.vue
 * 动态注入 <script src="/node_modules/cesium/Build/Cesium/Cesium.js"> 用 window.Cesium，
 * 不经 npm 打包、无需 CESIUM_BASE_URL（Build 产物按自身 src 推导 Workers/Assets 基址）。
 * dev 下 Vite 直接从项目根伺服该路径；prod 构建后 dist 里没有 node_modules，
 * 由本脚本按原路径补齐，否则 cesium 全部示例黑屏。
 *
 * cesium-transform-controls 同理：仅 TransformControlsExample 一条引用，其裸 'cesium'
 * 导入打包进懒加载 chunk（与 curio 行为一致），dist 侧只需要它的 dist 产物可被
 * 动态 import 命中——Vite 会把 npm 包打进 bundle，这里拷 dist 仅保留与源仓库
 * 相同的兜底（该包的 sourcemap/类型不进产物，体量可忽略）。
 *
 * 用法：vite build 后自动执行（build script 已接）；支持 --outDir=X 配合 vite build --outDir。
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')
const nodeModules = path.join(projectRoot, 'node_modules')

const eqArg = process.argv.find((a) => a.startsWith('--outDir='))
const eqIdx = process.argv.indexOf('--outDir')
const outDirArg = eqArg ? eqArg.split('=')[1] : eqIdx > -1 ? process.argv[eqIdx + 1] : null
const dist = outDirArg ? path.resolve(outDirArg) : path.join(projectRoot, 'dist')
const distNodeModules = path.join(dist, 'node_modules')

const deps = [
  ['cesium/Source', 'cesium/Source'],
  ['cesium/Build/Cesium', 'cesium/Build/Cesium'],
  ['cesium/package.json', 'cesium/package.json'],
  ['cesium-transform-controls/dist', 'cesium-transform-controls/dist'],
  ['cesium-transform-controls/package.json', 'cesium-transform-controls/package.json'],
]

function copy(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`[copy-cesium-deps] 源不存在: ${src}`)
    return
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const stat = fs.statSync(src)
  if (stat.isDirectory()) {
    fs.cpSync(src, dest, { recursive: true, force: true })
  } else {
    fs.copyFileSync(src, dest)
  }
}

if (!fs.existsSync(dist)) {
  console.error('[copy-cesium-deps] dist 目录不存在，请先运行 vite build')
  process.exit(1)
}

deps.forEach(([srcRel, destRel]) => {
  copy(path.join(nodeModules, srcRel), path.join(distNodeModules, destRel))
})

console.log(`[copy-cesium-deps] Cesium 运行时资源已复制到 ${distNodeModules}`)
