/**
 * 生成 sitemap.xml（以及给 robots.txt 追加 Sitemap 行）。
 *
 * 为什么需要 SITE_URL：sitemap 的 <loc> 必须是绝对地址，仓库没有正式域名时
 * 不能写 example.com 之类的假地址。未设置时只打印提示并正常退出，不产出文件。
 *
 * 用法：
 *   SITE_URL=https://dataviz.example.com pnpm sitemap
 *   SITE_URL=https://dataviz.example.com pnpm build   # build 末尾自动执行
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { bigscreenList } from '../src/config/bigscreenData'

const LIBRARIES = ['echarts', 'antv', 'three', 'webgl', 'cesium'] as const

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '&': return '&amp;'
      case "'": return '&apos;'
      default: return '&quot;'
    }
  })
}

function routeSegment(value: string): string {
  // 中文/空格 id 在浏览器里会被编码；sitemap 里必须给编码后的稳定形式
  return encodeURIComponent(value)
}

async function main() {
  const rawSite = process.env.SITE_URL?.trim()
  if (!rawSite) {
    console.warn('[sitemap] 未设置 SITE_URL，跳过生成（不写入假域名）。')
    return
  }

  let origin: string
  try {
    const parsed = new URL(rawSite)
    if (!/^https?:$/.test(parsed.protocol)) throw new Error('仅支持 http(s)')
    origin = parsed.origin
    if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
      console.warn('[sitemap] SITE_URL 只使用 origin，路径部分已忽略。')
    }
  } catch {
    throw new Error(`SITE_URL 不是合法 URL：${rawSite}`)
  }

  const outDir = resolve(process.env.OUT_DIR || 'dist')
  const routes = new Set<string>([
    '/',
    '/bigscreen',
    ...LIBRARIES.map((library) => `/charts/${library}`),
  ])

  for (const library of LIBRARIES) {
    const file = resolve(`src/data/charts/${library}.json`)
    const items = JSON.parse(await readFile(file, 'utf8')) as Array<{ id?: string }>
    for (const item of items) {
      if (item.id) routes.add(`/charts/${library}/${routeSegment(item.id)}`)
    }
  }

  for (const screen of bigscreenList) {
    routes.add(`/bigscreen/${routeSegment(screen.id)}`)
  }

  const urls = [...routes].sort().map((path) => `  <url><loc>${escapeXml(`${origin}${path}`)}</loc></url>`)
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')

  await mkdir(outDir, { recursive: true })
  await writeFile(resolve(outDir, 'sitemap.xml'), xml)

  const robotsPath = resolve(outDir, 'robots.txt')
  let robots = 'User-agent: *\nAllow: /\n'
  try {
    robots = await readFile(robotsPath, 'utf8')
  } catch {
    // 没有 public/robots.txt 时用默认内容兜底
  }
  const sitemapLine = `Sitemap: ${origin}/sitemap.xml`
  if (!robots.includes(sitemapLine)) {
    robots = `${robots.trimEnd()}\n${sitemapLine}\n`
    await writeFile(robotsPath, robots)
  }

  console.log(`[sitemap] 已生成 ${routes.size} 条 URL → ${outDir}/sitemap.xml`)
}

main().catch((error) => {
  console.error('[sitemap] 生成失败：', error instanceof Error ? error.message : error)
  process.exitCode = 1
})
