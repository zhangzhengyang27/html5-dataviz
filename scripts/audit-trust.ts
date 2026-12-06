/**
 * Top 100 可信度审计：用真实浏览器逐页打开代表性示例，记录
 * 是否渲染出 canvas、是否出现渲染失败文案、console/page error。
 *
 * 结果只作为“自动冒烟”证据，不等同于人工设计评审；因此 UI 上
 * 显示“自动验证”而不是“官方认证”。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, type Page } from 'playwright'
import { bigscreenList } from '../src/config/bigscreenData'

interface ChartItem {
  id: string
  title: string
  category: string
  sourceUrl?: string | null
}

type Library = 'echarts' | 'antv' | 'three' | 'webgl' | 'cesium' | 'bigscreen'

interface Target {
  library: Library
  id: string
  title: string
  category: string
  sourceUrl?: string | null
  path: string
}

const root = resolve(import.meta.dirname, '..')
const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
const OUT = resolve(root, 'scripts/trust-audit-results.json')

function load(library: Exclude<Library, 'bigscreen'>): ChartItem[] {
  const file = resolve(root, 'src/data/charts', `${library}.json`)
  return JSON.parse(readFileSync(file, 'utf8')) as ChartItem[]
}

/** 按分类轮转取样，保证 20 条覆盖尽量多的图表类型，而不是全挤在折线图。 */
function pickDiverse(items: ChartItem[], count: number): ChartItem[] {
  const groups = new Map<string, ChartItem[]>()
  for (const item of items) {
    const key = item.category || '未分类'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }
  const queues = [...groups.values()]
  const picked: ChartItem[] = []
  let round = 0
  while (picked.length < count) {
    let added = false
    for (const queue of queues) {
      const item = queue[round]
      if (item && picked.length < count) {
        picked.push(item)
        added = true
      }
    }
    round += 1
    if (!added) break
  }
  return picked
}

const targets: Target[] = []
for (const library of ['echarts', 'antv', 'three', 'webgl', 'cesium'] as const) {
  const count = library === 'echarts' || library === 'antv' || library === 'three' ? 20 : 15
  for (const item of pickDiverse(load(library), count)) {
    targets.push({
      library,
      id: item.id,
      title: item.title,
      category: item.category,
      sourceUrl: item.sourceUrl ?? null,
      path: `/charts/${library}/${encodeURIComponent(item.id)}`,
    })
  }
}
for (const item of bigscreenList.slice(0, 10)) {
  targets.push({
    library: 'bigscreen',
    id: item.id,
    title: item.title,
    category: item.category,
    path: `/bigscreen/${encodeURIComponent(item.id)}`,
  })
}

interface AuditResult extends Target {
  runtimeStatus: 'ok' | 'degraded' | 'broken'
  canvasCount: number
  graphicCount: number
  consoleErrors: string[]
  pageErrors: string[]
  renderErrorText: boolean
  auditedAt: string
}

async function audit(page: Page, target: Target): Promise<AuditResult> {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const onConsole = (message: { type(): string; text(): string }) => {
    if (message.type() !== 'error') return
    const text = message.text()
    // favicon/HMR 噪声与内容质量无关
    if (/favicon|\[vite\]/i.test(text)) return
    consoleErrors.push(text.slice(0, 240))
  }
  const onPageError = (error: Error) => pageErrors.push(error.message.slice(0, 240))
  page.on('console', onConsole)
  page.on('pageerror', onPageError)

  let renderErrorText = false
  let canvasCount = 0
  let graphicCount = 0
  try {
    const response = await page.goto(BASE + target.path, {
      waitUntil: 'domcontentloaded',
      timeout: 45_000,
    })
    if (!response || !response.ok()) {
      throw new Error(`HTTP ${response?.status() ?? 'no response'}`)
    }
    // 固定 sleep 对 Cesium/Three 冷启动不可靠：改为轮询到首个图形节点，
    // 最多等 20s；仍无图形才判 broken。
    await page.waitForTimeout(1200)
    await page
      .waitForFunction(() => document.querySelectorAll('canvas, svg').length > 0, {
        timeout: target.library === 'cesium' ? 25_000 : 20_000,
      })
      .catch(() => {})
    await page.waitForTimeout(600)
    canvasCount = await page.locator('canvas').count()
    // Three 的 SVG 场景、部分大屏用 <svg> 渲染，不能只看 canvas
    graphicCount = await page.locator('canvas, svg').count()
    renderErrorText =
      (await page.getByText('渲染失败', { exact: false }).count()) > 0 ||
      (await page.getByText('Rendering has stopped', { exact: false }).count()) > 0 ||
      (await page.getByText('An error occurred while rendering', { exact: false }).count()) > 0
  } catch (error) {
    pageErrors.push(error instanceof Error ? error.message.slice(0, 240) : String(error))
  } finally {
    page.off('console', onConsole)
    page.off('pageerror', onPageError)
  }

  const broken = graphicCount === 0 || renderErrorText || pageErrors.length > 0
  const runtimeStatus: AuditResult['runtimeStatus'] = broken
    ? 'broken'
    : consoleErrors.length
      ? 'degraded'
      : 'ok'
  return {
    ...target,
    runtimeStatus,
    canvasCount,
    graphicCount,
    consoleErrors,
    pageErrors,
    renderErrorText,
    auditedAt: new Date().toISOString(),
  }
}

const browser = await chromium.launch()
const results: AuditResult[] = []
let cursor = 0
const workers = Array.from({ length: 2 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  while (cursor < targets.length) {
    const index = cursor
    cursor += 1
    const target = targets[index]
    const result = await audit(page, target)
    results.push(result)
    console.log(
      `${String(index + 1).padStart(3, '0')}/${targets.length} ${result.runtimeStatus.padEnd(8)} ${target.library}/${target.id} canvas=${result.canvasCount}`
    )
    if (result.runtimeStatus === 'broken') {
      await page.screenshot({ path: `/tmp/trust-fail-${target.library}-${index}.png` }).catch(() => {})
    }
  }
  await page.close()
})
await Promise.all(workers)
await browser.close()

results.sort((a, b) => targets.findIndex((item) => item.library === a.library && item.id === a.id) - targets.findIndex((item) => item.library === b.library && item.id === b.id))
writeFileSync(OUT, JSON.stringify(results, null, 2))
const summary = results.reduce<Record<string, number>>((acc, item) => {
  acc[item.runtimeStatus] = (acc[item.runtimeStatus] ?? 0) + 1
  return acc
}, {})
console.log(`\n${results.length} targets -> ${OUT}`)
console.log(summary)
