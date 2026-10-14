import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import cesium from '../cesium.json'
import { cesiumLocalManifest, cesiumCategoryOrder } from '@/chart-examples/manifest'

// cesium 库（迁移自 curio 的 cesium-examples 源，2026-10-14）三方一致性。
// 五连锁与 webgl-data.test 同构；第 6 条锁「在线增强清单」与描述文案同步——
// sweep-cesium.mjs 的 ONLINE_OK 豁免集以此为准（两处清单须保持一致）。
describe('cesium 库数据一致性', () => {
  it('cesium.json 与 manifest 的 id 集合完全一致', () => {
    const jsonIds = cesium.map((e) => e.id).sort()
    const manifestIds = cesiumLocalManifest.map((m) => m.id).sort()
    expect(jsonIds).toEqual(manifestIds)
  })

  it('manifest 元信息与 cesium.json 一致（title/category/tags），且条目都带 globals 资产根注入', () => {
    const byId = new Map(cesium.map((e) => [e.id, e]))
    for (const m of cesiumLocalManifest) {
      const e = byId.get(m.id)
      expect(e, `manifest 多出条目 ${m.id}`).toBeDefined()
      expect(e!.title).toBe(m.title)
      expect(e!.category).toBe(m.category)
      expect(e!.tags).toEqual(m.tags)
      expect(m.globals?.HOST).toBe('/external-examples/three-cesium-examples/')
      expect(m.globals?.FILE_HOST).toBe('/external-examples/3d-file-server/')
    }
  })

  it('每个条目的 thumbnail 都指向 public/ 下真实存在的文件', () => {
    const missing = cesium
      .filter((e) => e.thumbnail)
      .filter((e) => !existsSync(join(process.cwd(), 'public', decodeURIComponent(e.thumbnail!))))
    expect(missing.map((m) => `${m.id} → ${m.thumbnail}`)).toEqual([])
  })

  it('cesiumCategoryOrder 恰好覆盖全部语义分类且无重复', () => {
    const jsonCategories = [...new Set(cesium.map((e) => e.category))].sort()
    expect(cesiumCategoryOrder).toHaveLength(new Set(cesiumCategoryOrder).size)
    expect([...cesiumCategoryOrder].sort()).toEqual(jsonCategories)
  })

  it('每个语义分类在数据顺序里连续成段（分组条每分类只出一次头）', () => {
    const runs: string[] = []
    for (const e of cesium) {
      if (e.category !== runs[runs.length - 1]) runs.push(e.category)
    }
    expect(runs).toEqual([...new Set(runs)])
    expect(runs).toHaveLength(cesiumCategoryOrder.length)
  })

  // 在线增强条目（教学点=在线服务本身，无法离线化）：描述必须写明依赖与降级行为，
  // 且与 sweep-cesium.mjs 的 ONLINE_OK 豁免集一致——改清单必须两处同步。
  it('在线增强清单（8 条）的描述都写明了在线依赖与降级说明', () => {
    const ONLINE_OK = [
      'tiandituLayer',
      'wmts',
      'boundBorder',
      'switchView',
      'cesiumAndThree',
      'wms',
      'terrainLayer',
      'cesium_three',
    ]
    const byId = new Map(cesium.map((e) => [e.id, e]))
    for (const id of ONLINE_OK) {
      const e = byId.get(id)
      expect(e, `在线增强条目 ${id} 不在 cesium.json 中`).toBeDefined()
      expect(
        /VITE_TDT_TOKEN|在线|联网/.test(e!.description),
        `${id} 的描述缺少在线依赖/降级说明`
      ).toBe(true)
    }
  })
})
