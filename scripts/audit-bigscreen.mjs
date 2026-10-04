#!/usr/bin/env node
/**
 * 大屏逐屏质量审计。
 *
 * 逐个打开 /bigscreen/:id 采集运行时质量信号：
 * - 页面异常（pageerror）与 console error/warning
 * - 失败请求（HTTP >= 400 / requestfailed）——定位资源缺失
 * - 外链请求（内网离线部署硬前提：不允许任何运行时外链）
 * - 破图（img.complete && naturalWidth === 0）
 * - canvas 数量（echarts/three 渲染证据）与 DOM 文本量（空壳启发式）
 * - 截图存 /tmp/bigscreen-audit/<id>.png 供目检
 *
 * 用法：node scripts/audit-bigscreen.mjs [--only id1,id2]
 * 前置：dev 服务（默认 http://localhost:5566）已启动。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:5566'
const CONFIG = 'src/config/bigscreenData.ts'
const PNG_DIR = '/tmp/bigscreen-audit'
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 6000)
// 与 smoke.mjs 同口径：内网/离线部署硬前提
const EXTERNAL_HOST = /jsdelivr\.net|aliyun\.com|youbao\.xyz|alipayobjects\.com/

const onlyArg = process.argv.indexOf('--only')
const only = onlyArg > -1 ? process.argv[onlyArg + 1].split(',') : null

const configSource = await readFile(CONFIG, 'utf8')
const entries = [...configSource.matchAll(/id: '([\w-]+)'[\s\S]*?title: '([^']+)'/g)].map(
  (m) => ({ id: m[1], title: m[2] }),
)
const targets = only ? entries.filter((e) => only.includes(e.id)) : entries
if (targets.length === 0) {
  console.error(`--only 未匹配任何 id，可用: ${entries.map((e) => e.id).join(', ')}`)
  process.exit(1)
}

await mkdir(PNG_DIR, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })

const results = []
for (const { id, title } of targets) {
  const consoleMsgs = []
  const pageErrors = []
  const failedRequests = []
  const externalRequests = []
  const onConsole = (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      consoleMsgs.push(`[${msg.type()}] ${msg.text().slice(0, 220)}`)
    }
  }
  const onPageError = (err) => pageErrors.push(err.message.slice(0, 220))
  const onResponse = (resp) => {
    if (resp.status() >= 400) failedRequests.push(`${resp.status()} ${resp.url()}`)
  }
  const onRequest = (req) => {
    if (EXTERNAL_HOST.test(req.url())) externalRequests.push(req.url())
  }
  const onRequestFailed = (req) => {
    const err = req.failure()?.errorText ?? ''
    if (err !== 'ERR_ABORTED') failedRequests.push(`NETFAIL ${err} ${req.url()}`)
  }
  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  page.on('response', onResponse)
  page.on('request', onRequest)
  page.on('requestfailed', onRequestFailed)

  let httpStatus = 0
  let canvas = 0
  let brokenImgs = []
  let textLen = 0
  try {
    const resp = await page.goto(`${BASE}/bigscreen/${id}`, {
      waitUntil: 'networkidle',
      timeout: 60000,
    })
    httpStatus = resp?.status() ?? 0
    await page.waitForTimeout(SETTLE_MS)
    canvas = await page.locator('canvas').count()
    ;({ brokenImgs, textLen } = await page.evaluate(() => ({
      brokenImgs: [...document.images]
        .filter((img) => img.complete && img.naturalWidth === 0 && img.src)
        .map((img) => img.src),
      textLen: document.body.innerText.replace(/\s/g, '').length,
    })))
    await page.screenshot({ path: join(PNG_DIR, `${id}.png`), type: 'png' })
  } catch (err) {
    pageErrors.push(`NAVIGATE: ${err.message.split('\n')[0]}`)
  }

  page.off('console', onConsole)
  page.off('pageerror', onPageError)
  page.off('response', onResponse)
  page.off('request', onRequest)
  page.off('requestfailed', onRequestFailed)

  results.push({
    id,
    title,
    httpStatus,
    canvas,
    textLen,
    pageErrors,
    consoleErrors: consoleMsgs.filter((m) => m.startsWith('[error]')),
    consoleWarnings: consoleMsgs.filter((m) => m.startsWith('[warning]')),
    failedRequests: [...new Set(failedRequests)],
    externalRequests: [...new Set(externalRequests)],
    brokenImgs: [...new Set(brokenImgs)],
  })
  console.log(`✓ ${id} (canvas=${canvas}, text=${textLen}, err=${pageErrors.length + consoleMsgs.filter((m) => m.startsWith('[error]')).length}, 404=${failedRequests.length}, 破图=${brokenImgs.length})`)
}

await browser.close()
await writeFile('/tmp/bigscreen-audit/report.json', JSON.stringify(results, null, 2))
console.log(`\n明细已写入 /tmp/bigscreen-audit/report.json`)
