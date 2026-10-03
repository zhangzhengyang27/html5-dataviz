import { describe, expect, it } from 'vitest'
import { bigscreenList } from '../bigscreenData'
import { bigscreenComponentMap } from '../bigscreenComponents'

/**
 * bigscreenData.ts（清单/文案/缩略图真源）与 bigscreenComponents.ts（组件加载真源）
 * 是两份手工维护的 id 清单，历史上靠人工同步——新增大屏漏写 componentMap 只会在
 * 运行期落到"该大屏可能尚未迁移"的兜底。此测试锁定两边严格一一对应。
 */
describe('大屏 id 双真源一致性', () => {
  it('bigscreenList 的每个 id 都有对应组件加载器', () => {
    const missing = bigscreenList.filter((s) => !(s.id in bigscreenComponentMap))
    expect(missing.map((s) => s.id)).toEqual([])
  })

  it('componentMap 的每个 key 都来自 bigscreenList（无孤儿加载器）', () => {
    const listIds = new Set(bigscreenList.map((s) => s.id))
    const orphans = Object.keys(bigscreenComponentMap).filter((id) => !listIds.has(id))
    expect(orphans).toEqual([])
  })

  it('清单无重复 id', () => {
    const ids = bigscreenList.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
