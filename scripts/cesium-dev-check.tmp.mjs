import { chromium } from 'playwright'

const BASE = 'http://localhost:5566'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
const external = []
const onlineHost = /arcgisonline|tianditu\.gov|autonavi|bdimg|mars3d|github\.io|mesonet|cesium\.com\/ion/
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 150)))
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 150)) })
page.on('request', (r) => { if (onlineHost.test(r.url())) external.push(r.url()) })

// ① 列表页：等卡片真实渲染（dev 首次按需编译慢）
await page.goto(BASE + '/charts/cesium', { waitUntil: 'domcontentloaded', timeout: 60000 })
try {
  await page.waitForFunction(() => document.querySelectorAll('a[href^="/charts/cesium/"]').length > 10, null, { timeout: 45000 })
} catch {}
const listInfo = await page.evaluate(() => ({
  cards: document.querySelectorAll('a[href^="/charts/cesium/"]').length,
  sidebar: [...document.querySelectorAll('li, [class*=sidebar] *')].map((n) => n.textContent?.trim()).filter((t) => t && t.length < 12 && /基础功能|图层管理|视觉特效|进阶特效|离线应用|工具方法|综合应用/.test(t)),
}))
console.log('① 列表页 链接数:', listInfo.cards, ' 分类可见:', [...new Set(listInfo.sidebar)].slice(0, 7).join('/'))

// ② 纯本地详情 autoRotate：canvas + 零外链
await page.goto(BASE + '/charts/cesium/autoRotate', { waitUntil: 'domcontentloaded', timeout: 60000 })
try { await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 30000 }) } catch {}
await page.waitForTimeout(6000)
const d1 = await page.evaluate(() => ({ canvas: document.querySelectorAll('canvas').length, hint: document.querySelectorAll('.cesium-online-hint').length }))
console.log('② autoRotate canvas:', d1.canvas, '提示条(应0):', d1.hint)

// ③ 在线增强 tiandituLayer：提示条 + 零在线请求
await page.goto(BASE + '/charts/cesium/tiandituLayer', { waitUntil: 'domcontentloaded', timeout: 60000 })
try { await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 30000 }) } catch {}
await page.waitForTimeout(6000)
const d2 = await page.evaluate(() => ({ canvas: document.querySelectorAll('canvas').length, hint: document.querySelectorAll('.cesium-online-hint').length, hintText: document.querySelector('.cesium-online-hint')?.textContent?.slice(0, 42) }))
console.log('③ tiandituLayer canvas:', d2.canvas, '提示条(应1):', d2.hint, '文案:', d2.hintText ?? '(无)')

// ④ transformControls（npm cesium 子集懒 chunk 链路）
await page.goto(BASE + '/charts/cesium/transformControls', { waitUntil: 'domcontentloaded', timeout: 60000 })
try { await page.waitForFunction(() => document.querySelectorAll('canvas').length > 0, null, { timeout: 35000 }) } catch {}
await page.waitForTimeout(6000)
const d3 = await page.evaluate(() => ({ canvas: document.querySelectorAll('canvas').length }))
console.log('④ transformControls canvas:', d3.canvas)

console.log('页错误/console error:', errors.length ? errors.slice(0, 8) : '无')
console.log('在线域请求:', external.length ? external.slice(0, 5) : '无（零外链 ✓）')
await browser.close()
