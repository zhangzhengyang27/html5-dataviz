import { describe, expect, it } from 'vitest'
import echartsData from '@/data/charts/echarts.json'
import { TRUST_RECORDS, getTrust, isVerified, verifiedCount } from '@/data/trust'
import { getChartExamples } from '@/api/chart-examples'

describe('trust index', () => {
  it('覆盖 Top 100 且 key 唯一', () => {
    expect(TRUST_RECORDS).toHaveLength(100)
    expect(new Set(TRUST_RECORDS.map((item) => item.key)).size).toBe(100)
  })

  it('区分已验证与已知问题', () => {
    expect(verifiedCount('echarts')).toBe(20)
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
    const all = await getChartExamples({ library: 'echarts', page: 1, limit: 5 })
    expect(all.pagination.total).toBe(echartsData.length)
    expect(all.pagination.total).toBeGreaterThan(20)

    const verified = await getChartExamples({
      library: 'echarts',
      page: 1,
      limit: 5,
      verifiedOnly: true,
    })
    expect(verified.pagination.total).toBe(20)
    expect(verified.pagination.totalPages).toBe(4)
    expect(verified.data).toHaveLength(5)
    expect(verified.data.every((item) => isVerified('echarts', item.id))).toBe(true)
  })

  it('未收录示例不会被当作已验证', () => {
    const untracked = echartsData.find((item) => !getTrust('echarts', item.id))
    expect(untracked).toBeTruthy()
    expect(isVerified('echarts', untracked!.id)).toBe(false)
  })
})
