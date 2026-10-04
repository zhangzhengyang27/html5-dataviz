#!/usr/bin/env node
/**
 * 图表示例全量渲染清扫：逐条访问详情页，实测渲染结果（canvas / svg / 错误态），
 * 输出逐条成败表。三分类：静默失败（渲染器缺陷，非零退出）/ 残缺脚本 / 数据缺失。
 *
 * 用法：先起 preview/dev，再 BASE_URL=... node scripts/sweep-fallback.mjs
 *   --all            扫描全部条目（含本地 SFC）；默认仅扫无 SFC 的兜底条目
 *   --lib=antv       只扫指定库（可与其他参数组合）
 *   --concurrency=3  并发页面数（--all 时建议 3）
 */
import { chromium } from 'playwright'
import { readdirSync, readFileSync } from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const SCAN_ALL = process.argv.includes('--all')
const LIB_ARG = process.argv.find((a) => a.startsWith('--lib='))?.split('=')[1]
const CONCURRENCY = Number(process.argv.find((a) => a.startsWith('--concurrency='))?.split('=')[1] ?? 1)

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

const libs = LIB_ARG ? [LIB_ARG] : ['echarts', 'antv']
const targets = []
for (const lib of libs) {
  const data = JSON.parse(readFileSync(`src/data/charts/${lib}.json`, 'utf8'))
  const ids = sfcIds(lib)
  for (const e of data) {
    const isFallback = !ids.has(e.id)
    if (SCAN_ALL || isFallback) {
      targets.push({ library: lib, id: e.id, kind: e.loaderKind, gl: !!e.requiresGl })
    }
  }
}

console.log(`条目共 ${targets.length} 条（${SCAN_ALL ? '全量' : '仅兜底'}${LIB_ARG ? `，库=${LIB_ARG}` : ''}），并发 ${CONCURRENCY}，开始清扫 ${BASE} …`)
const browser = await chromium.launch()
const failures = []
let silentFailures = 0
let ok = 0
let done = 0

async function sweepOne(browser, { library, id, kind, gl }) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
  // 顶层未捕获异常（如本地 SFC setup 阶段的 ReferenceError——组件挂不上、无错误 UI、纯白屏）
  const pageErrors = []
  page.on('pageerror', (e) => {
    const msg = String(e.message ?? e).slice(0, 140)
    if (!/ResizeObserver/.test(msg)) pageErrors.push(msg)
  })
  const url = `${BASE}/charts/${library}/${id}`
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
    let painted = 0
    let errText = null
    // 轮询等渲染证据（canvas 或 svg）或错误态出现；GL 纹理/WebGL 编译与
    // 沙箱编译（并发下首个编译条目要拉编译器 chunk）都偏慢，给足窗口
    const budget = gl ? 60000 : 20000
    const step = 800
    for (let waited = 0; waited < budget; waited += step) {
      await page.waitForTimeout(step)
      painted = await page.locator('canvas, svg').count()
      // 错误态节点：必须"可见"——antv SFC 的错误元素用 v-show（恒在 DOM），
      // 不过滤可见性会把隐藏的空错误元素误判为错误态、把加载中的页面判死。
      // 详情页错误边界渲染的是 EmptyState（本地 SFC setup 抛错的白屏救援路径）。
      const errNode = page
        .locator(
          '.renderer-state--error, .echart-demo__state--error, .chart-state--error, .empty-state'
        )
        .filter({ visible: true })
        .first()
      if ((await errNode.count()) > 0) {
        errText = ((await errNode.textContent().catch(() => '')) ?? '').trim().slice(0, 140)
        break
      }
      if (pageErrors.length > 0) {
        errText = pageErrors[0]
        break
      }
      if (painted > 0) break
    }
    if (errText === null && pageErrors.length > 0) errText = pageErrors[0]
    if (painted > 0) {
      ok++
      console.log(`✓ ${library}/${id} [${kind}]`)
    } else {
      // 分类：数据缺失 / 残缺脚本（导出剥壳，语法级）/ 版本兼容（运行时 TypeError，
      // 示例高级特性与当前 g2plot/echarts 版本不兼容）/ 静默失败（渲染器缺陷，必须修）
      let reason = errText ?? '无渲染证据（超时，静默失败）'
      let silent = true
      if (/加载资源失败/.test(reason)) {
        reason = '[数据缺失] ' + reason
        silent = false
      } else if (/SyntaxError|Unexpected token|missing \)|Invalid regular expression/.test(reason)) {
        reason = '[残缺脚本] ' + reason
        silent = false
      } else if (/is not a constructor|TypeError/.test(reason)) {
        reason = '[版本兼容] ' + reason
        silent = false
      } else if (/is not defined|ReferenceError/.test(reason)) {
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
  } finally {
    done++
    if (done % 25 === 0) console.log(`… ${done}/${targets.length}`)
    await page.close()
  }
}

// 简单并发池：CONCURRENCY 个 worker 轮消费 targets
let cursor = 0
async function worker() {
  while (cursor < targets.length) {
    const t = targets[cursor++]
    await sweepOne(browser, t)
  }
}
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, targets.length) }, worker))

await browser.close()
console.log(`\n清扫完成: ${ok}/${targets.length} 成功, ${failures.length} 失败（其中静默失败 ${silentFailures}）`)
if (failures.length) {
  console.log('\n失败清单:')
  for (const f of failures) console.log(`  ${f.library}/${f.id} [${f.kind}] → ${f.reason}`)
}
// 只有静默失败（渲染器可修缺陷）触发非零退出；
// 残缺脚本/数据缺失是已知遗留数据问题，诚实报错即可
if (silentFailures > 0) process.exit(1)
