#!/usr/bin/env node
/**
 * three 示例库逐条渲染清扫（sweep）。
 *
 * 逐个打开 /charts/three/:id（本地 SFC 方案 B 链路）采集运行时信号：
 * - 页面异常（pageerror）/ console error
 * - 失败请求（HTTP >= 400 / requestfailed）——资产裁剪漏拷会在这里现形
 * - 外链请求（内网离线部署硬前提）
 * - canvas 数量（WebGL 渲染证据）
 * - 截图存 /tmp/three-sweep/<id>.png 供目检
 *
 * 任一条目出现 pageerror / console error / 失败请求 / 外链 → 退出码 1。
 * 用法：node scripts/sweep-three.mjs [--only id1,id2]
 * 前置：preview 服务已启动（默认 http://localhost:4173，build 后需 pkill 重启）。
 */
import { mkdir, writeFile, appendFile, readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'

// webgl 库专用清扫：由 sweep-three.mjs 派生，差异仅数据源/路由/明细目录
const LIB = 'webgl'
const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const PNG_DIR = '/tmp/webgl-sweep'
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 5000)
// 与 audit-bigscreen.mjs / smoke.mjs 同口径：内网/离线部署硬前提
const EXTERNAL_HOST = /jsdelivr\.net|aliyun\.com|youbao\.xyz|alipayobjects\.com/

const onlyArg = process.argv.indexOf('--only')
const only = onlyArg > -1 ? process.argv[onlyArg + 1].split(',') : null
// --ids-file：按 id 清单跑（长跑中断后续跑的精确续接）
const idsFileArg = process.argv.indexOf('--ids-file')
const idsFile = idsFileArg > -1 ? new Set(readFileSync(process.argv[idsFileArg + 1], 'utf8').trim().split('\n')) : null
// --from/--to：按下标分片
const fromArg = process.argv.indexOf('--from')
const from = fromArg > -1 ? Number(process.argv[fromArg + 1]) : 0
const toArg = process.argv.indexOf('--to')
const to = toArg > -1 ? Number(process.argv[toArg + 1]) : Infinity
const CONCURRENCY = Number(process.env.SWEEP_CONCURRENCY ?? 6)
// 明细文件：每轮独立（启动时间戳命名），SWEEP_DETAIL_FILE 可覆盖（heal-sweep 按轮传参）
const DETAIL_FILE = process.env.SWEEP_DETAIL_FILE ?? `detail-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`

const three = JSON.parse(await readFile(`src/data/charts/${LIB}.json`, 'utf8'))
const targets = three
  .map((e, i) => ({ ...e, __i: i }))
  .filter((e) => e.__i >= from && e.__i < to)
  .filter((e) => (only ? only.includes(e.id) : true))
  .filter((e) => (idsFile ? idsFile.has(e.id) : true))
if (targets.length === 0) {
  console.error(`--only 未匹配任何 id（${LIB}.json 共 ${three.length} 条）`)
  process.exit(1)
}

await mkdir(PNG_DIR, { recursive: true })
const browser = await chromium.launch()

/** 单条目检查（每条目独立 page：复用 page 时上一条目的挂起请求会串扰到下一条，
 *  曾把 threejs-official 的 CDN chunk 记到 threejs-lesson 头上造成大面积假阳性） */
async function checkEntry(entry, workerId) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  // 注入 fetch/XHR 拦截：SPA fallback 把 404 变 200+HTML，Playwright 层看不到失败——
  // 在页面里识别"响应是 HTML 但请求的不是页面导航"的加载，记录真实 URL 供资产补拷
  await page.addInitScript(() => {
    window.__badFetch = []
    const origFetch = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input?.url ?? String(input)
      const resp = await origFetch(input, init)
      try {
        const ct = resp.headers.get('content-type') ?? ''
        const isDoc = ct.includes('text/html')
        const looksAsset = /\.(json|gltf|glb|bin|fbx|obj|geojson|csv|txt|wasm|ktx2|basis|draco|mp3|ogg|wav)(\?|$)/i.test(url) || ct.includes('application/json')
        if (isDoc && looksAsset) window.__badFetch.push(resp.status + ' ' + url)
      } catch { /* ignore */ }
      return resp
    }
  })
  const consoleMsgs = []
  const pageErrors = []
  const failedRequests = []
  const externalRequests = []
  const badFetches = []
  const onConsole = (msg) => {
    if (msg.type() === 'error') consoleMsgs.push(msg.text().slice(0, 200))
  }
  const onPageError = (err) => pageErrors.push(err.message.slice(0, 200))
  const onResponse = (resp) => {
    if (resp.status() >= 400) failedRequests.push(`${resp.status()} ${resp.url()}`)
  }
  const onRequest = (req) => {
    if (EXTERNAL_HOST.test(req.url())) externalRequests.push(req.url())
  }
  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  page.on('response', onResponse)
  page.on('request', onRequest)

  let canvasCount = 0
  let canvasSize = null
  const shotIssues = [] // 截图类失败单独归桶：本机负载假阳性（GPU/renderer 冻结），页面 JS 可能零错误
  try {
    await page.goto(`${BASE}/charts/${LIB}/${entry.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    try {
      await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 15000 })
    } catch { /* canvas=0 也如实记录（如 CSS2D 类），由硬信号判定 */ }
    await page.waitForTimeout(SETTLE_MS)
    canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length)
    // 画布实际显示尺寸：B 档“统一画布”用它核对是否仍有贴左上/过小的示例
    canvasSize = await page.evaluate(() => {
      const c = document.querySelector('canvas')
      if (!c) return null
      const r = c.getBoundingClientRect()
      return { w: Math.round(r.width), h: Math.round(r.height), bw: c.width, bh: c.height }
    })
    // 收集页面内拦截到的坏 fetch（SPA fallback 吃掉的漏拷资产）
    try {
      const bad = await page.evaluate(() => [...new Set(window.__badFetch ?? [])])
      badFetches.push(...bad.slice(0, 10))
    } catch { /* 页面已跳转等场景忽略 */ }
    await page.screenshot({ path: join(PNG_DIR, `${entry.id}.png`) })
  } catch (err) {
    const msg = `nav: ${err.message.slice(0, 160)}`
    // 按类别归桶而非消息文本匹配：404 URL/报错文本恰好含 "screenshot" 时文本匹配会把
    // 真失败误降级为假阳性（曾复现 screenshots/ 封面 404 被吞）
    if (/screenshot|captureScreenshot/i.test(err.message)) shotIssues.push(msg)
    else pageErrors.push(msg)
  }

  await page.close()
  // 硬信号 = pageerror/console/404/外链/badFetch；截图类失败不算（假阳性）
  const hardIssues = [...pageErrors, ...consoleMsgs, ...failedRequests, ...externalRequests, ...badFetches.map((b) => `badFetch ${b}`)]
  const issues = [...hardIssues, ...shotIssues]
  // 逐条目即时落盘：默认写 detail-<启动时间戳>.jsonl（每轮独立，杜绝跨轮次追加污染——
  // heal-sweep 按"出现过即已完成"判定，混写会让上一轮失败条目被旧行吞掉）；兼容 SWEEP_DETAIL_FILE 覆盖
  await appendFile(
    join(PNG_DIR, DETAIL_FILE),
    JSON.stringify({ id: entry.id, canvas: canvasCount, canvasSize, pageErrors, consoleMsgs, failedRequests, externalRequests, badFetches, shotIssues }) + '\n'
  )
  return { id: entry.id, title: entry.title, canvas: canvasCount, canvasSize, issues, hardIssues, workerId }
}

// 并发池
const results = []
let next = 0
let failed = 0
async function worker(workerId) {
  while (next < targets.length) {
    const entry = targets[next++]
    const r = await checkEntry(entry, workerId)
    results.push(r)
    if (r.hardIssues.length) {
      failed++
      console.log(`✗ ${r.id}  canvas=${r.canvas}\n    ${r.hardIssues.slice(0, 4).join('\n    ')}`)
    } else {
      if (r.issues.length) console.log(`~ ${r.id}  canvas=${r.canvas}（仅截图失败，非硬信号）`)
      else console.log(`✓ ${r.id}  canvas=${r.canvas}  [w${workerId}]`)
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i)))

await browser.close()
await writeFile(join(PNG_DIR, 'sweep-results.json'), JSON.stringify(results, null, 2))
const ok = results.filter((r) => !r.hardIssues.length).length
console.log(`\n${ok}/${results.length} 干净（硬失败 ${failed}），截图与明细: ${join(PNG_DIR, DETAIL_FILE)}`)
process.exit(failed > 0 ? 1 : 0)
