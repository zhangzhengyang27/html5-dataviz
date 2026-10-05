#!/usr/bin/env node
/**
 * 缩略图批量转换 PNG → WebP。
 *
 * 背景：public/chart-thumbs（79MB，单图最大 3.8MB）等缩略图目录体积过大，
 * 列表页网格是全站流量入口。统一转为宽度 640（覆盖 2x DPR）、质量 78 的 WebP，
 * 保留透明通道；转换后删除原 PNG（--prune）。
 *
 * 用法：node scripts/gen-thumbs-webp.mjs [--prune]
 */
import { readdir, readFile, writeFile, stat, unlink } from 'node:fs/promises'
import { join, extname, basename } from 'node:path'
import sharp from 'sharp'

const TARGET_WIDTH = 640
const QUALITY = 78
const DIRS = ['public/chart-thumbs', 'public/echarts-thumbs', 'public/bigscreen-thumbnails', 'public/example-thumbs']
const prune = process.argv.includes('--prune')

const KB = 1024
function fmt(bytes) {
  return `${(bytes / KB / KB).toFixed(1)}MB`
}

let totalSrc = 0
let totalOut = 0
let count = 0

for (const dir of DIRS) {
  let files
  try {
    files = (await readdir(dir)).filter((f) => extname(f).toLowerCase() === '.png')
  } catch {
    console.warn(`跳过（目录不存在）: ${dir}`)
    continue
  }
  let dirSrc = 0
  let dirOut = 0
  for (const file of files) {
    const src = join(dir, file)
    const out = join(dir, `${basename(file, extname(file))}.webp`)
    const input = await readFile(src)
    const output = await sharp(input)
      .resize({ width: TARGET_WIDTH, withoutEnlargement: true })
      .webp({ quality: QUALITY, alphaQuality: 90 })
      .toBuffer()
    await writeFile(out, output)
    if (prune) await unlink(src)
    dirSrc += input.length
    dirOut += output.length
    count++
  }
  totalSrc += dirSrc
  totalOut += dirOut
  console.log(`${dir}: ${files.length} 张, ${fmt(dirSrc)} → ${fmt(dirOut)}`)
}

console.log(`合计: ${count} 张, ${fmt(totalSrc)} → ${fmt(totalOut)}（省 ${fmt(totalSrc - totalOut)}）`)
