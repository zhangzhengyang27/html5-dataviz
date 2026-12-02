import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import three from '../three.json'
import { threeLocalManifest, threeCategoryOrder } from '@/chart-examples/manifest'
import { CHART_LIBRARY_COUNTS } from '@/config/chartLibraryCounts'

// three 库（迁移自 curio）三方一致性。失配的表现是详情页 404 / 列表破图，
// 构建期零报错——与 bigscreen 双真源一致性测试同思路：
// ① id↔SFC 守恒由 charts-data.test.ts 的通用逻辑覆盖（文件按 {id}.vue 落盘）；
// ② 这里锁 manifest 对齐（含 globals——详情页运行时资产根路径的注入来源）与封面存在性，
//    防 gen-three-registry.mjs 与 manifest 手改漂移。
describe('three 库数据一致性', () => {
  it('three.json 与 manifest 的 id 集合完全一致', () => {
    const jsonIds = three.map((e) => e.id).sort()
    const manifestIds = threeLocalManifest.map((m) => m.id).sort()
    expect(jsonIds).toEqual(manifestIds)
  })

  it('manifest 元信息与 three.json 一致（title/category/tags/globals/section）', () => {
    const byId = new Map(three.map((e) => [e.id, e]))
    for (const m of threeLocalManifest) {
      const e = byId.get(m.id)
      expect(e, `manifest 多出条目 ${m.id}`).toBeDefined()
      expect(e!.title).toBe(m.title)
      expect(e!.category).toBe(m.category)
      expect(e!.tags).toEqual(m.tags)
      // 缺省即主库：两侧都用 'example' 兜底，避免 undefined 与显式 example 漂移
      expect(e!.section ?? 'example').toBe(m.section ?? 'example')
      // globals 是详情页给组件注入资产根路径的唯一通道，两侧漂移 = 运行时 undefined 拼路径
      expect(e!.globals ?? undefined).toEqual(m.globals ?? undefined)
    }
  })

  it('分区计数：主库 400 / WebGPU 100 / 课程 105 / XR 20（总数 625）', () => {
    const count = (section: string) =>
      three.filter((e) => (e.section ?? 'example') === section).length
    expect(count('example')).toBe(400)
    expect(count('webgpu')).toBe(100)
    expect(count('course')).toBe(105)
    expect(count('xr')).toBe(20)
    expect(three).toHaveLength(625)
  })

  it('首页计数配置与数据分区一致', () => {
    expect(CHART_LIBRARY_COUNTS.three).toBe(400)
    expect(CHART_LIBRARY_COUNTS.threeWebgpu).toBe(100)
    expect(CHART_LIBRARY_COUNTS.threeCourse).toBe(105)
    expect(CHART_LIBRARY_COUNTS.threeXr).toBe(20)
  })

  it('section 只允许 webgpu / course / xr，主库保持省略', () => {
    const allowed = new Set(['webgpu', 'course', 'xr'])
    const bad = three.filter((e) => e.section !== undefined && !allowed.has(e.section))
    expect(bad.map((e) => e.id)).toEqual([])
  })

  // curio 上游 threejs-official 的 webgpu_particles_soft 本就无截图（thumbnail 为空），
  // 列表页会回退 /chart-thumbs/<id>.webp 并 404 到占位图标——把"无封面"变成显式决定
  const THUMBNAIL_EXEMPT = new Set(['webgpu_particles_soft'])

  it('每个条目必须有非空 thumbnail（豁免清单除外）', () => {
    const empty = three.filter((e) => !e.thumbnail && !THUMBNAIL_EXEMPT.has(e.id))
    expect(empty.map((e) => e.id)).toEqual([])
  })

  it('每个条目的 thumbnail 都指向 public/ 下真实存在的文件', () => {
    // curio 有 17 个缩略图字段是 URL 编码的中文文件名：磁盘/运行时都用解码名（服务器自动解码请求路径），
    // 唯 fs 不解码——这里按解码名检查；裸 % 非编码序列时 decodeURIComponent 会抛 URIError，按原文降级
    const missing = three
      .filter((e) => e.thumbnail)
      .filter((e) => {
        let decoded: string
        try {
          decoded = decodeURIComponent(e.thumbnail!)
        } catch {
          decoded = e.thumbnail!
        }
        return !existsSync(join(process.cwd(), 'public', decoded))
      })
    expect(missing.map((m) => `${m.id} → ${m.thumbnail}`)).toEqual([])
  })

  it('category 不得残留源内前缀（threeExamples/）', () => {
    const bad = three.filter((e) => /^threeExamples\//.test(e.category))
    expect(bad.map((b) => b.id)).toEqual([])
  })

  // 2026-10-14 分类归并（61 源目录名 → 13 语义分类，从简单到难）后的结构锁：
  // 侧边栏按 threeCategoryOrder 排序、「全部」视图分组条依赖同分类连续成段。
  it('分类归并：threeCategoryOrder 恰好覆盖全部语义分类且无重复', () => {
    const jsonCategories = [...new Set(three.map((e) => e.category))].sort()
    expect(threeCategoryOrder).toHaveLength(new Set(threeCategoryOrder).size)
    expect([...threeCategoryOrder].sort()).toEqual(jsonCategories)
  })

  it('分类归并：每个语义分类在数据顺序里连续成段（分组条每分类只出一次头）', () => {
    const runs: string[] = []
    for (const e of three) {
      if (e.category !== runs[runs.length - 1]) runs.push(e.category)
    }
    expect(runs).toEqual([...new Set(runs)])
    expect(runs).toHaveLength(threeCategoryOrder.length)
  })
})
