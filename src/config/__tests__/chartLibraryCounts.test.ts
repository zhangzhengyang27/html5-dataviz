import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CHART_LIBRARY_COUNTS } from '../chartLibraryCounts'

/** 对外口径：首页、SEO、README 都只认这一个总数（three 四段 625 + webgl 150 + cesium 60） */
const PUBLIC_TOTAL = 835

describe('图表计数口径', () => {
  it('各库计数之和等于对外口径', () => {
    const total = Object.values(CHART_LIBRARY_COUNTS).reduce((sum, n) => sum + n, 0)
    expect(total).toBe(PUBLIC_TOTAL)
  })

  it('three 家族拆分后仍等于 Three.js 实际条目数', () => {
    const { three, threeWebgpu, threeCourse, threeXr } = CHART_LIBRARY_COUNTS
    // 400 基础 + 100 WebGPU + 105 课程 + 20 XR = 625，与 three.json 一致
    expect(three + threeWebgpu + threeCourse + threeXr).toBe(625)
  })

  it('index.html 的 SEO 文案与计数一致（防止再次写死旧数字）', () => {
    // vitest 会把 import.meta.url 改写成 http 协议，这里按仓库根目录取文件
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
    expect(html).toContain(`${PUBLIC_TOTAL} 个示例`)
    expect(html).not.toMatch(/1912\s*个示例/)
  })
})
