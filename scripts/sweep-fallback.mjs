#!/usr/bin/env node
/**
 * 兜底条目全量渲染清扫：访问全部无本地 SFC 的图表条目详情页，
 * 实测渲染结果（canvas / svg / 错误态），输出逐条成败表。
 *
 * 与 smoke.mjs 的区别：smoke 覆盖关键路径（快），本脚本覆盖兜底长尾全量（约 2-3 分钟），
 * 用于结构性排查。用法：先起 preview/dev，再 BASE_URL=... node scripts/sweep-fallback.mjs
 */
import { chromium } from 'playwright'
import { readdirSync, readFileSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'

function sfcIds(lib) {
  const ids = new Set()
  try {
    const rec = (d) => {
      for (const f of readdirSync(d, { withFileTypes: true })) {
        const p = `${d}/${f.name}`
        if (f.isDirectory()) rec(p)
        else if (f.name.endsWith('.vue')) ids.add(f.name.replace(/\.vue$/, ''))
      }
    }
    rec(`src/chart-examples/${lib}`)
  } catch {
    // 无本地 SFC 目录的库
  }
  return ids
}

const targets = []
for (const lib of ['echarts', 'antv']) {
  const data = JSON.parse(readFileSync(`src/data/charts/${lib}.json`, 'utf8'))
  const ids = sfcIds(lib)
  for (const e of data) {
    if (!ids.has(e.id)) targets.push({ library: lib, id: e.id, kind: e.loaderKind, gl: !!e.requiresGl })
  }
}

console.log(`兜底条目共 ${targets.length} 条，开始清扫 ${BASE} …`)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
const failures = []
let silentFailures = 0
let ok = 0

for (const { library, id, kind, gl } of targets) {
  const url = `${BASE}/charts/${library}/${id}`
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
    let painted = 0
    let errText = null
    // 轮询等渲染证据（canvas 或 svg）或错误态出现；GL 示例纹理加载慢给足窗口
    const budget = gl ? 60000 : 15000
    const step = 1000
    for (let waited = 0; waited < budget; waited += step) {
      await page.waitForTimeout(step)
      painted = await page.locator('canvas, svg').count()
      const errNode = page.locator('.renderer-state--error, .echart-demo__state--error').first()
      if ((await errNode.count()) > 0) {
        errText = ((await errNode.textContent().catch(() => '')) ?? '').trim().slice(0, 140)
        break
      }
      if (painted > 0) break
    }
    if (painted > 0) {
      ok++
      console.log(`✓ ${library}/${id} [${kind}]`)
    } else {
      // 分类：数据缺失 / 残缺脚本（导出剥壳等遗留数据问题，诚实报错即可）
      // / 静默失败（渲染器缺陷，必须修——只有它触发非零退出）
      let reason = errText ?? '无渲染证据（超时，静默失败）'
      let silent = true
      if (/加载资源失败/.test(reason)) {
        reason = '[数据缺失] ' + reason
        silent = false
      } else if (/SyntaxError|is not defined|ReferenceError|Unexpected token/.test(reason)) {
        reason = '[残缺脚本] ' + reason
        silent = false
      }
      failures.push({ library, id, kind, reason })
      console.log(`${silent ? '✗' : '⚠'} ${library}/${id} [${kind}] ${reason}`)
      if (silent) silentFailures++
    }
  } catch (e) {
    failures.push({ library, id, kind, reason: '页面异常: ' + String(e).slice(0, 100) })
    console.log(`✗ ${library}/${id} 页面异常`)
  }
}

await browser.close()
console.log(`\n清扫完成: ${ok}/${targets.length} 成功, ${failures.length} 失败（其中静默失败 ${silentFailures}）`)
if (failures.length) {
  console.log('\n失败清单:')
  for (const f of failures) console.log(`  ${f.library}/${f.id} [${f.kind}] → ${f.reason}`)
}
// 只有静默失败（渲染器可修缺陷）触发非零退出；
// 残缺脚本/数据缺失是已知遗留数据问题，诚实报错即可
if (silentFailures > 0) process.exit(1)
