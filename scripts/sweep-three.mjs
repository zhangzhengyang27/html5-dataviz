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
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const PNG_DIR = '/tmp/three-sweep'
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 5000)
// 与 audit-bigscreen.mjs / smoke.mjs 同口径：内网/离线部署硬前提
const EXTERNAL_HOST = /jsdelivr\.net|aliyun\.com|youbao\.xyz|alipayobjects\.com/

const onlyArg = process.argv.indexOf('--only')
const only = onlyArg > -1 ? process.argv[onlyArg + 1].split(',') : null

const three = JSON.parse(await readFile('src/data/charts/three.json', 'utf8'))
const targets = only ? three.filter((e) => only.includes(e.id)) : three
if (targets.length === 0) {
  console.error(`--only 未匹配任何 id（three.json 共 ${three.length} 条）`)
  process.exit(1)
}

await mkdir(PNG_DIR, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

const results = []
let failed = 0
for (const entry of targets) {
  const consoleMsgs = []
  const pageErrors = []
  const failedRequests = []
  const externalRequests = []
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
  try {
    await page.goto(`${BASE}/charts/three/${entry.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    // 本地 SFC 为异步 chunk：等 canvas 出现（WebGL 示例必有），给足预算
    try {
      await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 15000 })
    } catch { /* canvas=0 也如实记录（如 CSS2D 类），由硬信号判定 */ }
    await page.waitForTimeout(SETTLE_MS)
    canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length)
    await page.screenshot({ path: join(PNG_DIR, `${entry.id}.png`) })
  } catch (err) {
    pageErrors.push(`nav: ${err.message.slice(0, 160)}`)
  }

  page.off('console', onConsole)
  page.off('pageerror', onPageError)
  page.off('response', onResponse)
  page.off('request', onRequest)

  const issues = [...pageErrors, ...consoleMsgs, ...failedRequests, ...externalRequests]
  if (issues.length) failed++
  results.push({ id: entry.id, title: entry.title, canvas: canvasCount, issues })
  console.log(`${issues.length ? '✗' : '✓'} ${entry.id}  canvas=${canvasCount}${issues.length ? '\n    ' + issues.slice(0, 4).join('\n    ') : ''}`)
}

await browser.close()
await writeFile(join(PNG_DIR, 'sweep-results.json'), JSON.stringify(results, null, 2))
const ok = results.filter((r) => !r.issues.length).length
console.log(`\n${ok}/${results.length} 干净（失败 ${failed}），截图与明细: ${PNG_DIR}`)
process.exit(failed > 0 ? 1 : 0)
