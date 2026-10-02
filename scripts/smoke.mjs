import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5566'
const PAGES = [
  { path: '/', name: 'home' },
  { path: '/charts/echarts', name: 'charts-echarts' },
  { path: '/charts/antv', name: 'charts-antv' },
  { path: '/bigscreen', name: 'bigscreen-list' },
  { path: '/bigscreen/sales-analysis', name: 'bigscreen-sales' },
]

mkdirSync('smoke-shots', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
const failures = []
for (const { path, name } of PAGES) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  const resp = await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 })
  if (!resp?.ok() && resp?.status() !== 304) failures.push(`${path} HTTP ${resp?.status()}`)
  if (errors.length) failures.push(`${path} 页面异常: ${errors[0]}`)
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `smoke-shots/${name}.png` })
  console.log(`✓ ${path}`)
}
// 大屏详情必须有 canvas（echarts 渲染证据）
await page.goto(BASE + '/bigscreen/sales-analysis', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(3000)
const canvasCount = await page.locator('canvas').count()
if (canvasCount === 0) failures.push('大屏详情页未渲染出任何 canvas')
console.log(`大屏 canvas 数: ${canvasCount}`)
await browser.close()
if (failures.length) {
  console.error('冒烟失败:\n' + failures.join('\n'))
  process.exit(1)
}
console.log('冒烟全部通过')
