#!/usr/bin/env node
/**
 * Three.js 共享资产运行时画像（只读，不删除文件）。
 *
 * 逐条打开 /charts/three/:id，采集页面实际请求到的 public 资产路径，
 * 输出 JSONL 供后续与磁盘清单做差集。用于回答“哪些纹理/模型从未被
 * 保留示例请求过”，而不是凭文件名猜。
 *
 * 用法：
 *   node scripts/audit-three-assets.mjs                 # 全量，默认 6 并发
 *   node scripts/audit-three-assets.mjs --limit 20      # 先试跑
 *   node scripts/audit-three-assets.mjs --only id1,id2
 *   RESUME=0 node scripts/audit-three-assets.mjs        # 忽略已有结果重跑
 *
 * 前置：preview 已启动（默认 http://localhost:4173，build 后需重启）。
 * 输出：/tmp/three-asset-audit/requests.jsonl（每个 id 一行，含 ok 标记）。
 * 注意：交互后才加载的资产不会被 3 秒静置捕获；差集只能作为候选，
 * 真正删除前还要做静态引用复核，不能把“本次没请求”直接当成“无用”。
 */
import { mkdir, appendFile, readFile } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const OUT_DIR = process.env.AUDIT_OUT_DIR ?? '/tmp/three-asset-audit'
const OUT_FILE = join(OUT_DIR, 'requests.jsonl')
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 2500)
const CONCURRENCY = Number(process.env.AUDIT_CONCURRENCY ?? 6)
const RESUME = process.env.RESUME !== '0'
const ASSET_PREFIXES = [
  '/threejs-official/',
  '/external-examples/',
  '/three-project/',
  '/granary-3d/',
  '/example-thumbs/',
]

const args = process.argv.slice(2)
function argValue(name) {
  const i = args.indexOf(name)
  return i > -1 ? args[i + 1] : null
}
const only = argValue('--only')?.split(',') ?? null
const limit = Number(argValue('--limit') ?? 0)
const from = Number(argValue('--from') ?? 0)
const to = Number(argValue('--to') ?? Infinity)

const three = JSON.parse(await readFile('src/data/charts/three.json', 'utf8'))
const all = three
  .map((e, i) => ({ ...e, __i: i }))
  .filter((e) => e.__i >= from && e.__i < to)
  .filter((e) => (only ? only.includes(e.id) : true))

await mkdir(OUT_DIR, { recursive: true })

/** 已成功的条目不再重跑；失败条目允许再试一次，避免一次崩溃把资产画像永久截断。 */
const done = new Set()
if (RESUME && existsSync(OUT_FILE)) {
  for (const line of readFileSync(OUT_FILE, 'utf8').trim().split('\n')) {
    if (!line) continue
    try {
      const row = JSON.parse(line)
      if (row.ok) done.add(row.id)
    } catch { /* 半行/坏行忽略，交给重跑 */ }
  }
}
const targets = all.filter((e) => !done.has(e.id))
if (limit > 0) targets.splice(limit)
if (targets.length === 0) {
  console.log(`没有待跑条目（已完成 ${done.size}）`)
  process.exit(0)
}

const browser = await chromium.launch()
let next = 0
let finished = 0
let failed = 0

async function auditEntry(entry) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const assets = new Map()
  const errors = []
  const onResponse = (resp) => {
    const url = new URL(resp.url())
    if (url.origin !== new URL(BASE).origin) return
    const path = url.pathname
    if (!ASSET_PREFIXES.some((p) => path.startsWith(p))) return
    assets.set(path, resp.status())
  }
  page.on('response', onResponse)
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 160)}`))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 160)}`)
  })
  let ok = true
  try {
    await page.goto(`${BASE}/charts/three/${entry.id}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 8000 }).catch(() => {})
    await page.waitForTimeout(SETTLE_MS)
    // performance 资源条目能补上 response 事件漏掉的缓存命中/早于监听的请求。
    const perf = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))
    for (const raw of perf) {
      try {
        const url = new URL(raw)
        if (url.origin !== location.origin) continue
        if (!['/threejs-official/', '/external-examples/', '/three-project/', '/granary-3d/', '/example-thumbs/'].some((p) => url.pathname.startsWith(p))) continue
        if (!assets.has(url.pathname)) assets.set(url.pathname, 0)
      } catch { /* ignore malformed */ }
    }
  } catch (err) {
    ok = false
    errors.push(`nav: ${err.message.slice(0, 160)}`)
  }
  await page.close()
  if (errors.length) ok = false
  const row = {
    id: entry.id,
    section: entry.section ?? 'example',
    ok,
    assets: [...assets.entries()].map(([path, status]) => ({ path, status })).sort((a, b) => a.path.localeCompare(b.path)),
    errors: errors.slice(0, 8),
  }
  await appendFile(OUT_FILE, JSON.stringify(row) + '\n')
  return row
}

async function worker() {
  while (next < targets.length) {
    const entry = targets[next++]
    const row = await auditEntry(entry)
    finished++
    if (!row.ok) failed++
    const prefix = row.ok ? '✓' : '✗'
    console.log(`${prefix} ${entry.id}  assets=${row.assets.length}${row.errors.length ? '  ' + row.errors[0] : ''}`)
    if (finished % 25 === 0) console.log(`--- ${finished}/${targets.length}，失败 ${failed} ---`)
  }
}

console.log(`待跑 ${targets.length} 条（已完成 ${done.size}），并发 ${CONCURRENCY}，输出 ${OUT_FILE}`)
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
await browser.close()
console.log(`完成 ${finished} 条，失败 ${failed}。用 aggregate-three-assets.mjs 做差集。`)
process.exit(failed > 0 ? 1 : 0)
