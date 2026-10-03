#!/usr/bin/env node
/**
 * 大屏封面批量截图生成器。
 *
 * 背景：bigscreenData 22 个大屏的封面路径全部已配置，但 public/bigscreen-thumbnails
 * 长期只有 2 个真实文件，其余卡片封面 404 后回退图标。本脚本用 Playwright 逐个打开
 * /bigscreen/:id（hideHeader 全屏路由，即屏幕本体），按 1920×1080 截图，经 sharp 压成
 * 宽 640 / 质量 78 的 WebP 落盘 public/bigscreen-thumbnails/<id>.webp
 * （规格与 gen-thumbs-webp.mjs 一致）。PNG 原图另存 /tmp/bigscreen-thumbs-png 供视觉验收。
 *
 * 前置：dev 服务（默认 http://localhost:5566）已启动。
 * 用法：node scripts/gen-bigscreen-thumbs.mjs [--only id1,id2]
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const BASE = process.env.BASE_URL ?? 'http://localhost:5566'
const CONFIG = 'src/config/bigscreenData.ts'
const OUT_DIR = 'public/bigscreen-thumbnails'
const PNG_DIR = '/tmp/bigscreen-thumbs-png'
const VIEWPORT = { width: 1920, height: 1080 }
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 3000) // echarts 动画 + 异步组件 + 数据兜底回退
const THUMB_WIDTH = 640
const QUALITY = 78
// 近乎纯色的空屏 PNG 压缩后极小，低于该值大概率白屏/加载失败
const BLANK_PNG_BYTES = 20 * 1024

const onlyArg = process.argv.indexOf('--only')
let only = null
if (onlyArg > -1) {
  const raw = process.argv[onlyArg + 1]
  if (!raw) {
    console.error('--only 需要逗号分隔的大屏 id，例如：node scripts/gen-bigscreen-thumbs.mjs --only dashboard,tea-traceability')
    process.exit(1)
  }
  only = raw.split(',')
}

// id 列表从 bigscreenData.ts 解析，新增大屏无需改本脚本
const configSource = await readFile(CONFIG, 'utf8')
const ids = [...configSource.matchAll(/id: '([\w-]+)'/g)].map((m) => m[1])
const targets = only ? ids.filter((id) => only.includes(id)) : ids
if (targets.length === 0) {
  console.error(`--only 未匹配任何 id，可用: ${ids.join(', ')}`)
  process.exit(1)
}

await mkdir(OUT_DIR, { recursive: true })
await mkdir(PNG_DIR, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: VIEWPORT })

const failures = []
const warnings = []
for (const id of targets) {
  try {
    const resp = await page.goto(`${BASE}/bigscreen/${id}`, {
      waitUntil: 'networkidle',
      timeout: 60000,
    })
    if (!resp?.ok() && resp?.status() !== 304) {
      failures.push(`${id}: HTTP ${resp?.status() ?? '无响应'}`)
      continue
    }
    await page.waitForTimeout(SETTLE_MS)
    const canvasCount = await page.locator('canvas').count()
    const png = await page.screenshot({ type: 'png' })
    await writeFile(join(PNG_DIR, `${id}.png`), png)
    const webp = await sharp(png)
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer()
    await writeFile(join(OUT_DIR, `${id}.webp`), webp)
    const kb = (webp.length / 1024).toFixed(0)
    const flags = []
    if (canvasCount === 0) flags.push('canvas=0')
    if (png.length < BLANK_PNG_BYTES) flags.push(`疑似空屏(${(png.length / 1024).toFixed(0)}KB)`)
    if (flags.length) warnings.push(`${id}: ${flags.join(', ')}`)
    console.log(`✓ ${id} → ${id}.webp (${kb}KB, canvas=${canvasCount})`)
  } catch (err) {
    failures.push(`${id}: ${err.message.split('\n')[0]}`)
  }
}

await browser.close()

if (warnings.length) console.warn(`\n警告:\n${warnings.map((w) => `  - ${w}`).join('\n')}`)
if (failures.length) {
  console.error(`\n失败:\n${failures.map((f) => `  - ${f}`).join('\n')}`)
  process.exit(1)
}
console.log(`\n完成: ${targets.length} 张封面已写入 ${OUT_DIR}`)
