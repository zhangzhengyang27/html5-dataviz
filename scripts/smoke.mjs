import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5566'
const PAGES = [
  { path: '/', name: 'home' },
  { path: '/charts/echarts', name: 'charts-echarts' },
  { path: '/charts/antv', name: 'charts-antv' },
  { path: '/charts/three', name: 'charts-three' },
  { path: '/charts/webgl', name: 'charts-webgl' },
  { path: '/charts/cesium', name: 'charts-cesium' },
  { path: '/bigscreen', name: 'bigscreen-list' },
  { path: '/bigscreen/sales-analysis', name: 'bigscreen-sales' },
  { path: '/bigscreen/business-dashboard', name: 'bigscreen-business' },
  { path: '/bigscreen/dashboard', name: 'bigscreen-dashboard' },
  { path: '/charts/echarts/area-simple', name: 'chart-detail' },
  { path: '/charts/three/machineRoom', name: 'chart-three-detail' },
  { path: '/charts/webgl/1-刷底色', name: 'chart-webgl-detail' },
  // cesium 详情挑纯本地一条（autoRotate：基础功能/自转，无任何在线依赖）
  { path: '/charts/cesium/autoRotate', name: 'chart-cesium-detail' },
]

// 内网/离线部署硬前提：不允许任何运行时外链请求。
// 不维护域名黑名单（曾漏掉 fonts.googleapis.com）：只要请求 origin 与 BASE 不同即失败。
// 例外仅 data:/blob:，它们不产生网络请求。
const BASE_ORIGIN = new URL(BASE).origin
function isExternalRequest(rawUrl) {
  try {
    const url = new URL(rawUrl)
    return /^https?:$/.test(url.protocol) && url.origin !== BASE_ORIGIN
  } catch {
    return false
  }
}
const externalRequests = []

mkdirSync('smoke-shots', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
page.on('request', (req) => {
  if (isExternalRequest(req.url())) externalRequests.push(req.url())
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

// 图表详情页必须有 canvas（本地 SFC 渲染证据）且不允许出现渲染失败文案。
// echarts-vendor 冷启动加载 + 实例初始化可能超过固定等待，用显式轮询而非 sleep。
await page.goto(BASE + '/charts/echarts/area-simple', { waitUntil: 'networkidle', timeout: 60000 })
let detailCanvas = 0
try {
  await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, {
    timeout: 20000,
  })
} catch {
  // 超时后仍读取实际数量，给出准确失败信息
}
detailCanvas = await page.locator('canvas').count()
if (detailCanvas === 0) failures.push('图表详情页未渲染出 canvas')
const renderFailCount = await page.getByText('渲染失败').count()
if (renderFailCount > 0) failures.push('图表详情页出现"渲染失败"文案（图表未成功初始化）')
console.log(`图表详情 canvas 数: ${detailCanvas}, 渲染失败文案: ${renderFailCount}`)

// 详情页：「实时预览」标签条已移除；右上保留本地源码入口，不再跳占位 GitHub。
if ((await page.locator('.chart-panel__head').count()) > 0) failures.push('详情页仍渲染「实时预览」标签条（应已移除）')
const sourceBtn = page.locator('.detail-actions button')
if ((await sourceBtn.count()) === 0) {
  failures.push('详情页缺少本地「查看源码」入口')
} else {
  await sourceBtn.first().click()
  try {
    await page.locator('.scm').waitFor({ state: 'visible', timeout: 15000 })
    // 高亮是异步的：弹窗先出现，Shiki grammar 加载完后才有 .shiki 节点
    await page.locator('.scm .shiki').first().waitFor({ state: 'visible', timeout: 20000 })
  } catch {
    failures.push('源码弹窗未渲染 Shiki 高亮结果')
  }
  await page.keyboard.press('Escape')
}
console.log('详情页精简态 + 本地源码弹窗正常')

// three/webgl 详情沉浸态：整页即示例——顶部导航/页头/按钮组全部移除，
// 右下角「查看源码」打开本地弹窗（不再依赖 GitHub 占位仓库）
for (const detailPath of ['/charts/three/machineRoom', '/charts/webgl/1-刷底色']) {
  await page.goto(BASE + detailPath, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1500)
  if ((await page.locator('header').count()) > 0) failures.push(`${detailPath} 沉浸态仍渲染顶部导航`)
  if ((await page.locator('.detail-header').count()) > 0) failures.push(`${detailPath} 沉浸态仍渲染页头`)
  if ((await page.locator('.detail-actions').count()) > 0) failures.push(`${detailPath} 沉浸态仍渲染按钮组`)
  // 源码入口在右下角工具条（ExampleToolbar immersive 态）里；独立的 .immersive-code 按钮已移除
  const codeButton = page.locator('.tb--immersive button.tb__btn[title="查看源码"]')
  if ((await codeButton.count()) === 0) {
    failures.push(`${detailPath} 缺少右下角「查看源码」按钮`)
  } else {
    await codeButton.click()
    try {
      await page.locator('.scm').waitFor({ state: 'visible', timeout: 15000 })
      await page.locator('.scm .shiki').first().waitFor({ state: 'visible', timeout: 20000 })
    } catch {
      failures.push(`${detailPath} 源码弹窗未渲染 Shiki 高亮结果`)
    }
    await page.keyboard.press('Escape')
  }
}
console.log('沉浸详情页（three/webgl）: 导航/页头已移除，本地源码弹窗正常')

// JSON 兜底链路（GL + 运行时取数）：globe 示例必须有 canvas 且无渲染失败
// （该条目覆盖"api-async 求值 + echarts-gl 预载 + $ 垫片取数"整条兜底通路；原 gl-lines3d-airline-on-globe 为 echarts-gl 2.1.0 存量兼容问题，转换前后均坏）
await page.goto(BASE + '/charts/echarts/gl-animating-contour-on-globe', {
  waitUntil: 'networkidle',
  timeout: 60000,
})
let globeCanvas = 0
try {
  await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, {
    timeout: 20000,
  })
} catch {
  // 超时后仍读取实际数量
}
globeCanvas = await page.locator('canvas').count()
const globeFail = await page.getByText('渲染失败').count()
const globeLoadFail = await page.getByText(/加载资源失败/).count()
if (globeCanvas === 0) failures.push('GL globe 兜底示例未渲染出 canvas')
if (globeFail > 0) failures.push('GL globe 兜底示例出现渲染失败文案')
if (globeLoadFail > 0) failures.push('GL globe 兜底示例数据文件加载失败（缺失 /echarts-data 资产）')
console.log(`GL globe canvas: ${globeCanvas}, 渲染失败: ${globeFail}, 资源缺失: ${globeLoadFail}`)

if (externalRequests.length) {
  failures.push(`检测到运行时外链请求（内网部署会失败）:\n  ${externalRequests.slice(0, 5).join('\n  ')}`)
}
await browser.close()
if (failures.length) {
  console.error('冒烟失败:\n' + failures.join('\n'))
  process.exit(1)
}
console.log('冒烟全部通过')
