import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import webgl from '../webgl.json'
import { webglLocalManifest, webglCategoryOrder } from '@/chart-examples/manifest'

// webgl 库（迁移自 curio 的 webgl/graphics/mygrapics/city-realtime-webgl 四源）三方一致性。
// 与 three-data.test 同思路：id↔SFC 守恒由 charts-data.test 通用逻辑覆盖，这里锁
// manifest 对齐与封面文件存在性，防 gen-webgl-registry.mjs 与 manifest 手改漂移。
describe('webgl 库数据一致性', () => {
  it('webgl.json 与 manifest 的 id 集合完全一致', () => {
    const jsonIds = webgl.map((e) => e.id).sort()
    const manifestIds = webglLocalManifest.map((m) => m.id).sort()
    expect(jsonIds).toEqual(manifestIds)
  })

  it('manifest 元信息与 webgl.json 一致（title/category/tags）', () => {
    const byId = new Map(webgl.map((e) => [e.id, e]))
    for (const m of webglLocalManifest) {
      const e = byId.get(m.id)
      expect(e, `manifest 多出条目 ${m.id}`).toBeDefined()
      expect(e!.title).toBe(m.title)
      expect(e!.category).toBe(m.category)
      expect(e!.tags).toEqual(m.tags)
    }
  })

  it('每个条目的 thumbnail 都指向 public/ 下真实存在的文件', () => {
    // curio 侧存在 URL 编码中文文件名：磁盘/运行时用解码名，唯 fs 不解码——按解码名检查
    const missing = webgl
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

  // 2026-10-07 分类归并（57 个源目录名 → 11 个语义分类）后的结构锁：
  // 侧边栏按 webglCategoryOrder 排序、「全部」视图分组条依赖同分类连续成段。
  it('分类归并：webglCategoryOrder 恰好覆盖全部语义分类且无重复', () => {
    const jsonCategories = [...new Set(webgl.map((e) => e.category))].sort()
    expect(webglCategoryOrder).toHaveLength(new Set(webglCategoryOrder).size)
    expect([...webglCategoryOrder].sort()).toEqual(jsonCategories)
  })

  it('分类归并：每个语义分类在数据顺序里连续成段（分组条每分类只出一次头）', () => {
    const runs: string[] = []
    for (const e of webgl) {
      if (e.category !== runs[runs.length - 1]) runs.push(e.category)
    }
    expect(runs).toEqual([...new Set(runs)])
    expect(runs).toHaveLength(webglCategoryOrder.length)
  })
})
