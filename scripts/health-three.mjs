#!/usr/bin/env node
/**
 * Three.js 示例渲染健康度快扫（只读，不截图）。
 *
 * 与 sweep-three.mjs 的硬信号口径一致：pageerror / console error /
 * HTTP >= 400 / 外链 / SPA fallback 伪 200 都算失败；canvas 数只作参考。
 * 为长跑设计：按 JSONL 跳过已完成 id，支持中断后续跑。
 *
 * 用法：
 *   node scripts/health-three.mjs
 *   HEALTH_DETAIL=/tmp/.../health.jsonl HEALTH_CONCURRENCY=8 node scripts/health-three.mjs
 */
import { mkdir, appendFile, readFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const OUT_DIR = process.env.HEALTH_OUT_DIR ?? '/tmp/three-sweep'
const DETAIL = process.env.HEALTH_DETAIL ?? 'health.jsonl'
const DETAIL_PATH = join(OUT_DIR, DETAIL)
const SETTLE_MS = Number(process.env.HEALTH_SETTLE_MS ?? 1200)
const CONCURRENCY = Number(process.env.HEALTH_CONCURRENCY ?? 8)
const EXTERNAL_HOST = /jsdelivr\.net|aliyun\.com|youbao\.xyz|alipayobjects\.com/

const three = JSON.parse(await readFile('src/data/charts/three.json', 'utf8'))
const done = new Set()
if (existsSync(DETAIL_PATH)) {
  for (const line of readFileSync(DETAIL_PATH, 'utf8').trim().split('\n')) {
    if (!line) continue
    try {
      const row = JSON.parse(line)
      const hard = row.hardIssues ?? [
        ...(row.pageErrors ?? []),
        ...(row.consoleMsgs ?? []),
        ...(row.failedRequests ?? []),
        ...(row.externalRequests ?? []),
        ...(row.badFetches ?? []).map((b) => `badFetch ${b}`),
      ]
      if (!hard.length) done.add(row.id)
    } catch { /* ignore */ }
  }
}
const ONLY_IDS = new Set(
  (process.env.HEALTH_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean),
)
const targets = three.filter((e) => (!ONLY_IDS.size || ONLY_IDS.has(e.id)) && !done.has(e.id))
if (!targets.length) {
  console.log(`已完成 ${done.size}/${three.length}，无待跑条目`)
  process.exit(0)
}

await mkdir(OUT_DIR, { recursive: true })
const browser = await chromium.launch()
let next = 0
let finished = 0
let failed = 0

async function check(entry) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript(() => {
    window.__badFetch = []
    const origFetch = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input?.url ?? String(input)
      const resp = await origFetch(input, init)
      try {
        const ct = resp.headers.get('content-type') ?? ''
        const looksAsset = /\.(json|gltf|glb|bin|fbx|obj|geojson|csv|txt|wasm|ktx2|basis|draco|mp3|ogg|wav)(\?|$)/i.test(url) || ct.includes('application/json')
        if (ct.includes('text/html') && looksAsset) window.__badFetch.push(resp.status + ' ' + url)
      } catch { /* ignore */ }
      return resp
    }
  })
  const pageErrors = []
  const consoleMsgs = []
  const failedRequests = []
  const externalRequests = []
  page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 160)))
  page.on('console', (m) => { if (m.type() === 'error') consoleMsgs.push(m.text().slice(0, 160)) })
  page.on('response', (r) => { if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`) })
  page.on('request', (r) => { if (EXTERNAL_HOST.test(r.url())) externalRequests.push(r.url()) })
  let canvas = 0
  try {
    await page.goto(`${BASE}/charts/three/${entry.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(SETTLE_MS)
    canvas = await page.evaluate(() => document.querySelectorAll('canvas').length)
  } catch (err) {
    pageErrors.push(`nav: ${err.message.slice(0, 160)}`)
  }
  let badFetches = []
  try { badFetches = await page.evaluate(() => [...new Set(window.__badFetch ?? [])]) } catch { /* ignore */ }
  await page.close()
  const hardIssues = [
    ...pageErrors,
    ...consoleMsgs,
    ...failedRequests,
    ...externalRequests,
    ...badFetches.map((b) => `badFetch ${b}`),
  ]
  return { id: entry.id, section: entry.section ?? 'example', canvas, pageErrors, consoleMsgs, failedRequests, externalRequests, badFetches, hardIssues }
}

async function worker() {
  while (next < targets.length) {
    const entry = targets[next++]
    const row = await check(entry)
    finished++
    if (row.hardIssues.length) failed++
    await appendFile(DETAIL_PATH, JSON.stringify(row) + '\n')
    const mark = row.hardIssues.length ? '✗' : '✓'
    console.log(`${mark} ${entry.id}  canvas=${row.canvas}${row.hardIssues.length ? '  ' + row.hardIssues[0] : ''}`)
    if (finished % 50 === 0) console.log(`--- ${finished}/${targets.length}，失败 ${failed} ---`)
  }
}

console.log(`待跑 ${targets.length} 条（已完成 ${done.size}），并发 ${CONCURRENCY}，输出 ${DETAIL_PATH}`)
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
await browser.close()
console.log(`完成 ${finished} 条，硬失败 ${failed}`)
