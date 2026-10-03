import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5566'
const PAGES = [
  { path: '/', name: 'home' },
  { path: '/charts/echarts', name: 'charts-echarts' },
  { path: '/charts/antv', name: 'charts-antv' },
  { path: '/bigscreen', name: 'bigscreen-list' },
  { path: '/bigscreen/sales-analysis', name: 'bigscreen-sales' },
  { path: '/charts/echarts/area-simple', name: 'chart-detail' },
]

// 内网/离线部署硬前提：不允许任何运行时外链请求
const EXTERNAL_HOST = /jsdelivr\.net|aliyun\.com|youbao\.xyz|alipayobjects\.com/
const externalRequests = []

mkdirSync('smoke-shots', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
page.on('request', (req) => {
  if (EXTERNAL_HOST.test(req.url())) externalRequests.push(req.url())
})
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

// 图表详情页必须有 canvas（本地 SFC 渲染证据）
await page.goto(BASE + '/charts/echarts/area-simple', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(3000)
const detailCanvas = await page.locator('canvas').count()
if (detailCanvas === 0) failures.push('图表详情页未渲染出 canvas')
console.log(`图表详情 canvas 数: ${detailCanvas}`)

if (externalRequests.length) {
  failures.push(`检测到运行时外链请求（内网部署会失败）:\n  ${externalRequests.slice(0, 5).join('\n  ')}`)
}
await browser.close()
if (failures.length) {
  console.error('冒烟失败:\n' + failures.join('\n'))
  process.exit(1)
}
console.log('冒烟全部通过')
