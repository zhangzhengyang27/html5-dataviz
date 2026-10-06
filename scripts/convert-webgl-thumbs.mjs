#!/usr/bin/env node
/**
 * webgl 库封面 → WebP（640/q78）一次性转换。
 * 三个来源根：threejs-official/screenshots（583）、example-thumbs（157）、
 * external-examples/**（250，保留原图——thumbnail 与示例资产混居同一树，逐文件改
 * JSON 引用价值低且裁剪体积收益小）。
 * 输出 <id>.webp 与原 jpg 同目录；three.json 与 three-manifest.ts 的 thumbnail
 * 字段同步改写；原 jpg 删除（--prune 默认开，--keep-jpg 保留）。
 */
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'
import sharp from 'sharp'

const PRUNE = !process.argv.includes('--keep-jpg')
const TARGET_WIDTH = 640
const QUALITY = 78

const data = JSON.parse(readFileSync('src/data/charts/webgl.json', 'utf8'))
let converted = 0
let skipped = 0
let missing = 0

for (const e of data) {
  if (!e.thumbnail || !e.thumbnail.endsWith('.jpg')) continue
  // curio 侧 URL 编码中文路径：磁盘是解码名，字段同步也落解码 webp 路径
  let rel = e.thumbnail.replace(/^\//, '')
  try { rel = decodeURIComponent(rel) } catch { /* 原样 */ }
  const src = join('public', rel)
  const webpRel = rel.replace(/\.jpg$/, '.webp')
  // jpg 缺失但 webp 已在（此前轮次已转换）：只需改字段
  if (!existsSync(src)) {
    if (existsSync(join('public', webpRel))) {
      e.thumbnail = '/' + webpRel
      converted++
    } else missing++
    continue
  }
  const dst = join('public', webpRel)
  if (!existsSync(dst)) {
    const buf = await sharp(src).resize({ width: TARGET_WIDTH, withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer()
    writeFileSync(dst, buf)
  }
  if (PRUNE) unlinkSync(src)
  e.thumbnail = '/' + webpRel
  converted++
}

writeFileSync('src/data/charts/webgl.json', JSON.stringify(data, null, 2) + '\n')

// manifest 同步（gen 脚本不含 thumbnail；这里直接改路径字符串）
const mf = 'src/chart-examples/webgl-manifest.ts'
if (existsSync(mf)) {
  let ts = readFileSync(mf, 'utf8')
  ts = ts.replace(/(\/(?:threejs-official\/screenshots|example-thumbs)\/[^'"]+)\.jpg/g, '$1.webp')
  writeFileSync(mf, ts)
}

const fmt = (n) => `${(n / 1048576).toFixed(1)}MB`
console.log(`转换 ${converted} 张（跳过非 jpg ${skipped}，源缺失 ${missing}）`)
