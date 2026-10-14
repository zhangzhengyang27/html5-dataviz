#!/usr/bin/env node
/**
 * 图表库呈现质量审计（2026-10-07，用户报 path-intersection-record「有问题」后全库排查）。
 *
 * 在 sweep（sweep-webgl.mjs / sweep-three.mjs）硬信号之外，补充三类"低级呈现问题"：
 * ① 可见但空 src 的 video/audio —— 加载即裸露空播放器（path-intersection-record 原始缺陷）
 * ② 加载失败的可见 <img>（naturalWidth=0 破图）
 * ③ 2D canvas 加载后零绘制像素（"死画布"候选——交互型示例必然误报，仅出清单人工甄别）
 *
 * 硬信号（pageerror/console/HTTP≥400/外链）→ 退出码 1；截图超时归 shotIssues 软桶
 * （本机 GPU/负载假阳性，同 sweep-webgl 口径）；呈现疑点（pres）不算失败。
 *
 * 用法：node scripts/audit-webgl-presentation.mjs [webgl|three] [--only id1,id2]
 * 前置：preview 服务已启动（默认 http://localhost:4173，build 后需 pkill 重启）。
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const LIB = process.argv[2] ?? 'webgl'
const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const PNG_DIR = `/tmp/${LIB}-pres-audit`
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 5000)
const CONCURRENCY = Number(process.env.SWEEP_CONCURRENCY ?? 6)
// 与 smoke.mjs / sweep-cesium.mjs 同口径（cesium 迁移 2026-10-14 扩容）
const EXTERNAL_HOST = /jsdelivr\.net|aliyun\.com|youbao\.xyz|alipayobjects\.com|arcgisonline|tianditu\.gov|autonavi|amap\.com|bdimg\.com|github\.io|mars3d|mesonet\.agron|iastate\.edu|39\.107\.182\.155|guangfus|cesium\.com\/ion|ion\.cesium/
// 在线增强豁免集（与 sweep-cesium.mjs / cesium-data.test.ts 三处一致）：仅放宽外链信号
const ONLINE_OK = new Set([
  'tiandituLayer', 'wmts', 'boundBorder', 'switchView',
  'cesiumAndThree', 'wms', 'terrainLayer', 'cesium_three',
])
// headless Chromium（swiftshader）渲染伪象，dev 单页复测正常（与 sweep-cesium 同口径）
const HEADLESS_RENDER_NOISE = /Vertex texture fetch support|reading '_target'/

const onlyArg = process.argv.indexOf('--only')
const only = onlyArg > -1 ? process.argv[onlyArg + 1].split(',') : null

const data = JSON.parse(await readFile(`src/data/charts/${LIB}.json`, 'utf8'))
const targets = only ? data.filter((e) => only.includes(e.id)) : data
if (targets.length === 0) {
  console.error(`--only 未匹配任何 id（${LIB}.json 共 ${data.length} 条）`)
  process.exit(1)
}
await mkdir(PNG_DIR, { recursive: true })
const browser = await chromium.launch()

async function checkEntry(entry) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const consoleMsgs = []
  const pageErrors = []
  const failedRequests = []
  const shotIssues = []
  page.on('console', (m) => { if (m.type() === 'error') consoleMsgs.push(m.text().slice(0, 160)) })
  page.on('pageerror', (err) => pageErrors.push(err.message.slice(0, 160)))
  page.on('response', (r) => { if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url().slice(-100)}`) })
  page.on('request', (r) => { if (EXTERNAL_HOST.test(r.url()) && !ONLINE_OK.has(entry.id)) failedRequests.push(`EXT ${r.url().slice(-100)}`) })

  let signals = { emptyMedia: [], brokenImgs: [], dead2d: [] }
  let canvasCount = 0
  try {
    await page.goto(`${BASE}/charts/${LIB}/${entry.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    try {
      await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 15000 })
    } catch { /* canvas=0 如实记录 */ }
    await page.waitForTimeout(SETTLE_MS)
    canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length)
    signals = await page.evaluate(() => {
      const out = { emptyMedia: [], brokenImgs: [], dead2d: [] }
      for (const v of document.querySelectorAll('video, audio')) {
        const st = getComputedStyle(v)
        const visible = st.display !== 'none' && st.visibility !== 'hidden' && v.offsetParent !== null
        const empty = !v.currentSrc && !v.getAttribute('src') && !v.querySelector('source')
        if (visible && empty) out.emptyMedia.push(`${v.tagName.toLowerCase()}${v.id ? '#' + v.id : ''}`)
      }
      for (const img of document.querySelectorAll('img')) {
        if (img.complete && img.naturalWidth === 0 && img.offsetWidth > 0) {
          // 必须查可见性含祖先链（granary-3d 信息面板 visibility:hidden 内的空 src 图标
          // offsetWidth>0，曾误报）：checkVisibility 连祖先一起算，旧内核回退 manual
          let visible = typeof img.checkVisibility === 'function'
            ? img.checkVisibility({ visibilityProperty: true })
            : (() => { let n = img; while (n && n.nodeType === 1) { if (getComputedStyle(n).visibility === 'hidden') return false; n = n.parentElement } return true })()
          if (visible) out.brokenImgs.push(img.src.slice(-90))
        }
      }
      for (const c of document.querySelectorAll('canvas')) {
        if (!c.width || !c.height) { out.dead2d.push('zero-size'); continue }
        const ctx = c.getContext('2d')
        if (!ctx) continue // WebGL canvas 无法可靠读像素，跳过
        const d = ctx.getImageData(0, 0, c.width, c.height).data
        let painted = 0
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) { painted++; if (painted > 8) break }
        if (painted === 0) out.dead2d.push(`2d-empty ${c.width}x${c.height}`)
      }
      return out
    })
    await page.screenshot({ path: join(PNG_DIR, `${entry.id}.png`) })
  } catch (err) {
    const msg = `nav: ${err.message.slice(0, 140)}`
    if (/screenshot|captureScreenshot/i.test(err.message)) shotIssues.push(msg)
    else pageErrors.push(msg)
  }
  await page.close()
  const noise = (x) => HEADLESS_RENDER_NOISE.test(x)
  const hard = [...pageErrors.filter((e) => !noise(e)), ...consoleMsgs.filter((m) => !noise(m)), ...failedRequests]
  const pres = []
  if (signals.emptyMedia.length) pres.push(`空媒体: ${signals.emptyMedia.join(',')}`)
  if (signals.brokenImgs.length) pres.push(`破图: ${signals.brokenImgs.join(' | ')}`)
  if (signals.dead2d.length) pres.push(`2D零绘制: ${signals.dead2d.join(',')}`)
  return { id: entry.id, title: entry.title, canvas: canvasCount, hard, pres, shotIssues }
}

const results = []
let next = 0
async function worker() {
  while (next < targets.length) {
    const entry = targets[next++]
    const r = await checkEntry(entry)
    results.push(r)
    const tag = r.hard.length ? '✗' : r.pres.length ? '?' : '✓'
    console.log(`${tag} ${r.id}  canvas=${r.canvas}${r.hard.length ? '\n    硬失败: ' + r.hard.slice(0, 3).join(' / ') : ''}${r.pres.length ? '\n    ' + r.pres.join(' / ') : ''}${r.shotIssues.length ? '\n    ~ 截图超时（软信号）' : ''}`)
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
await browser.close()
await writeFile(join(PNG_DIR, 'results.json'), JSON.stringify(results, null, 2))
const hardN = results.filter((r) => r.hard.length).length
const presN = results.filter((r) => r.pres.length).length
const shotN = results.filter((r) => r.shotIssues.length).length
console.log(`\n[${LIB}] 共 ${results.length}：硬失败 ${hardN}，呈现疑点 ${presN}，截图超时(软) ${shotN}，截图: ${PNG_DIR}`)
process.exit(hardN > 0 ? 1 : 0)
