import { describe, expect, it } from 'vitest'
import threeData from '@/data/charts/three.json'
import { TRUST_RECORDS, getTrust, isVerified, verifiedCount } from '@/data/trust'
import { getChartExamples } from '@/api/chart-examples'

describe('trust index', () => {
  it('覆盖 Top 60（三个 3D 库各 20 / 15 / 15 + 10 个大屏）且 key 唯一', () => {
    expect(TRUST_RECORDS).toHaveLength(60)
    expect(new Set(TRUST_RECORDS.map((item) => item.key)).size).toBe(60)
    const byLibrary = new Map<string, number>()
    for (const item of TRUST_RECORDS) {
      byLibrary.set(item.library, (byLibrary.get(item.library) ?? 0) + 1)
    }
    expect(Object.fromEntries(byLibrary)).toEqual({ three: 20, webgl: 15, cesium: 15, bigscreen: 10 })
  })

  it('区分已验证与已知问题', () => {
    expect(verifiedCount('three')).toBe(20)
    const broken = TRUST_RECORDS.filter((item) => item.runtimeStatus === 'broken')
    expect(broken.map((item) => `${item.library}/${item.id}`)).toEqual([
      'cesium/transformControls',
    ])
    expect(isVerified('cesium', 'transformControls')).toBe(false)
    expect(getTrust('cesium', 'transformControls')?.notes).toContain('顶点纹理')
  })
})

describe('verifiedOnly filter', () => {
  it('在分页前过滤，total 使用全库口径', async () => {
    const all = await getChartExamples({ library: 'three', page: 1, limit: 5 })
    expect(all.pagination.total).toBe(threeData.length)
    expect(all.pagination.total).toBeGreaterThan(20)

    const verified = await getChartExamples({
      library: 'three',
      page: 1,
      limit: 5,
      verifiedOnly: true,
    })
    expect(verified.pagination.total).toBe(20)
    expect(verified.pagination.totalPages).toBe(4)
    expect(verified.data).toHaveLength(5)
    expect(verified.data.every((item) => isVerified('three', item.id))).toBe(true)
  })

  it('未收录示例不会被当作已验证', () => {
    const untracked = threeData.find((item) => !getTrust('three', item.id))
    expect(untracked).toBeTruthy()
    expect(isVerified('three', untracked!.id)).toBe(false)
  })
})
