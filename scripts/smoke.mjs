import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:5566'
const PAGES = [
  { path: '/', name: 'home' },
  { path: '/charts/three', name: 'charts-three' },
  { path: '/charts/webgl', name: 'charts-webgl' },
  { path: '/charts/cesium', name: 'charts-cesium' },
  { path: '/bigscreen', name: 'bigscreen-list' },
  { path: '/bigscreen/sales-analysis', name: 'bigscreen-sales' },
  { path: '/bigscreen/business-dashboard', name: 'bigscreen-business' },
  { path: '/bigscreen/dashboard', name: 'bigscreen-dashboard' },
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

// 三个库的详情页都是沉浸态：整页即示例——顶部导航/页头/按钮组全部移除，
// 右下角工具条的「查看源码」打开本地弹窗；页面必须真的渲染出 canvas。
// 2026-12-06 echarts/antv 示例下架后不再有非沉浸态详情页。
const MODAL_CHECK_PATHS = new Set(['/charts/three/machineRoom', '/charts/webgl/1-刷底色'])
for (const detailPath of [
  '/charts/three/machineRoom',
  '/charts/webgl/1-刷底色',
  '/charts/cesium/autoRotate',
]) {
  await page.goto(BASE + detailPath, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1500)
  if ((await page.locator('header').count()) > 0) failures.push(`${detailPath} 沉浸态仍渲染顶部导航`)
  if ((await page.locator('.detail-header').count()) > 0) failures.push(`${detailPath} 沉浸态仍渲染页头`)
  if ((await page.locator('.detail-actions').count()) > 0) failures.push(`${detailPath} 沉浸态仍渲染按钮组`)

  // 本地 SFC 渲染证据：vendor 冷启动加载 + 实例初始化可能超过固定等待，用显式轮询而非 sleep
  try {
    await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, {
      timeout: 30000,
    })
  } catch {
    // 超时后仍读取实际数量，给出准确失败信息
  }
  const detailCanvas = await page.locator('canvas').count()
  if (detailCanvas === 0) failures.push(`${detailPath} 详情页未渲染出 canvas`)
  const loadFailCount = await page.getByText('加载失败').count()
  if (loadFailCount > 0) failures.push(`${detailPath} 详情页出现"加载失败"文案`)
  console.log(`${detailPath} canvas 数: ${detailCanvas}, 加载失败文案: ${loadFailCount}`)

  // 源码入口在右下角工具条里；独立的 .immersive-code 按钮已移除
  const codeButton = page.locator('.tb button.tb__btn[title="查看源码"]')
  if ((await codeButton.count()) === 0) {
    failures.push(`${detailPath} 缺少右下角「查看源码」按钮`)
  } else if (MODAL_CHECK_PATHS.has(detailPath)) {
    // 弹窗只在 three / webgl 两页实测：三个库共用同一个工具条组件，差异只在页面负载；
    // 无头浏览器的软件 WebGL 下 Cesium 渲染循环会占满主线程，弹窗要 15–20 秒才出现，
    // 放进固定超时只会得到与功能无关的超时。
    await codeButton.click()
    try {
      await page.locator('.scm').waitFor({ state: 'visible', timeout: 15000 })
      // 高亮是异步的：弹窗先出现，Shiki grammar 加载完后才有 .shiki 节点
      await page.locator('.scm .shiki').first().waitFor({ state: 'visible', timeout: 20000 })
    } catch {
      failures.push(`${detailPath} 源码弹窗未渲染 Shiki 高亮结果`)
    }
    await page.keyboard.press('Escape')
  }
}
console.log('沉浸详情页检查完成（导航/页头/按钮组、canvas、源码弹窗）')

// 可信徽章不得被示例自带的调试面板遮挡：lil-gui 默认钉在右上角（z-index 1001），
// tank 的场景图开关面板也钉在同一角。elementFromPoint 验证徽章中心点真的可点。
{
  await page.goto(BASE + '/charts/three/tank', { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForSelector('button.immersive-trust-toggle', { timeout: 30000 })
  await page.waitForTimeout(1500)
  const hit = await page.evaluate(() => {
    const btn = document.querySelector('button.immersive-trust-toggle')
    if (!btn) return 'missing'
    const r = btn.getBoundingClientRect()
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return el === btn || btn.contains(el) ? 'hit' : `covered by ${el?.className ?? el?.tagName}`
  })
  if (hit !== 'hit') failures.push(`/charts/three/tank 可信徽章被遮挡: ${hit}`)
  console.log(`/charts/three/tank 可信徽章命中: ${hit}`)
}

// 大屏放映：纯净契约 + 键盘切换 + Esc 回详情（规格 §3.2/§3.3）
{
  await page.goto(BASE + '/bigscreen/sales-analysis/present', {
    waitUntil: 'networkidle',
    timeout: 60000,
  })
  // 屏组件可能自带页内 <header> 标记；站点导航只认 .app-header
  if ((await page.locator('.app-header').count()) > 0) failures.push('放映页仍渲染顶部导航')
  if ((await page.locator('.bigscreen-control').count()) > 0)
    failures.push('放映页仍渲染站点控制按钮')
  if ((await page.locator('.trust-badge').count()) > 0) failures.push('放映页仍渲染可信徽章')
  const urlBefore = page.url()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(1500)
  if (page.url() === urlBefore) failures.push('放映页 ArrowRight 未切换到大屏')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)
  if (!/\/bigscreen\/[^/]+$/.test(page.url())) failures.push(`Esc 未回详情页: ${page.url()}`)
  console.log('大屏放映检查完成（纯净契约 / 键盘切换 / Esc 退出）')
}

if (externalRequests.length) {
  failures.push(`检测到运行时外链请求（内网部署会失败）:\n  ${externalRequests.slice(0, 5).join('\n  ')}`)
}
await browser.close()
if (failures.length) {
  console.error('冒烟失败:\n' + failures.join('\n'))
  process.exit(1)
}
console.log('冒烟全部通过')
