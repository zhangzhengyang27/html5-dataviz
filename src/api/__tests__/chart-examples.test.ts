import { describe, expect, it } from 'vitest'
import { getChartCategories, getChartExample, getChartExamples } from '../chart-examples'

describe('静态图表访问层', () => {
  it('getChartExamples 按 library 过滤并分页', async () => {
    const result = await getChartExamples({ library: 'echarts', page: 1, limit: 20 })
    expect(result.pagination.total).toBe(257)
    expect(result.data).toHaveLength(20)
    expect(result.data.every((item) => item.library === 'echarts')).toBe(true)
    expect(result.pagination.totalPages).toBe(13)
  })

  it('getChartExamples 支持翻页（末页余量正确）', async () => {
    const page1 = await getChartExamples({ library: 'echarts', page: 1, limit: 20 })
    const page13 = await getChartExamples({ library: 'echarts', page: 13, limit: 20 })
    expect(page13.data).toHaveLength(257 - 20 * 12)
    expect(page1.data[0]!.id).not.toBe(page13.data[0]!.id)
  })

  it('category 为精确匹配', async () => {
    const all = await getChartExamples({ library: 'echarts', page: 1, limit: 1 })
    const sample = all.data[0]!.category
    const byCat = await getChartExamples({
      library: 'echarts',
      category: sample,
      page: 1,
      limit: 500,
    })
    expect(byCat.pagination.total).toBeGreaterThan(0)
    expect(byCat.data.every((item) => item.category === sample)).toBe(true)
  })

  it('categories 集合过滤（四库分区展开）', async () => {
    const hit = await getChartExamples({
      library: 'webgl',
      categories: ['生成艺术'],
      page: 1,
      limit: 200,
    })
    expect(hit.pagination.total).toBe(27)
    expect(hit.data.every((item) => item.category === '生成艺术')).toBe(true)
  })

  it('search 不区分大小写匹配 title 与 description', async () => {
    const hit = await getChartExamples({ library: 'echarts', search: 'BAR', page: 1, limit: 500 })
    expect(hit.pagination.total).toBeGreaterThan(0)
    expect(
      hit.data.every(
        (item) =>
          item.title.toLowerCase().includes('bar') ||
          (item.description ?? '').toLowerCase().includes('bar')
      )
    ).toBe(true)
  })

  it('getChartExample 按 id 返回单条，不存在时抛错', async () => {
    const all = await getChartExamples({ library: 'antv', page: 1, limit: 1 })
    const one = await getChartExample(all.data[0]!.id)
    expect(one.id).toBe(all.data[0]!.id)
    await expect(getChartExample('nonexistent-id-xyz')).rejects.toThrow()
  })

  it('getChartExample 传入 library 时只在该库内查找', async () => {
    const all = await getChartExamples({ library: 'echarts', page: 1, limit: 1 })
    const hit = await getChartExample(all.data[0]!.id, 'echarts')
    expect(hit.id).toBe(all.data[0]!.id)
    expect(hit.library).toBe('echarts')
  })

  it('未知 library 返回空集（与原 filterLibrary 语义一致）', async () => {
    const result = await getChartExamples({ library: 'no-such-lib', page: 1, limit: 20 })
    expect(result.data).toHaveLength(0)
    expect(result.pagination.total).toBe(0)
    const cats = await getChartCategories('no-such-lib')
    expect(cats.data).toHaveLength(0)
  })

  it('getChartCategories 返回分类计数且与明细一致', async () => {
    const { data: cats } = await getChartCategories('echarts')
    const total = cats.reduce((sum, c) => sum + c.count, 0)
    expect(total).toBe(257)
    expect(cats.every((c) => typeof c.category === 'string' && c.count > 0)).toBe(true)
  })

  it('three 按 section 过滤：主库 400 / WebGPU 100 / 课程 105 / XR 20', async () => {
    const main = await getChartExamples({ library: 'three', section: 'example', page: 1, limit: 1 })
    const webgpu = await getChartExamples({
      library: 'three',
      section: 'webgpu',
      page: 1,
      limit: 1,
    })
    const course = await getChartExamples({
      library: 'three',
      section: 'course',
      page: 1,
      limit: 1,
    })
    const xr = await getChartExamples({ library: 'three', section: 'xr', page: 1, limit: 1 })
    expect(main.pagination.total).toBe(400)
    expect(webgpu.pagination.total).toBe(100)
    expect(course.pagination.total).toBe(105)
    expect(xr.pagination.total).toBe(20)

    const { data: courseCats } = await getChartCategories('three', 'course')
    expect(courseCats.reduce((sum, c) => sum + c.count, 0)).toBe(105)
    const { data: webgpuCats } = await getChartCategories('three', 'webgpu')
    expect(webgpuCats.reduce((sum, c) => sum + c.count, 0)).toBe(100)
    const all = await getChartExamples({ library: 'three', page: 1, limit: 1 })
    expect(all.pagination.total).toBe(625)
  })

  it('page/limit 钳制与原后端一致（page≥1，limit≤200）', async () => {
    const page1 = await getChartExamples({ library: 'echarts', page: 1, limit: 200 })
    const page0 = await getChartExamples({ library: 'echarts', page: 0, limit: 200 })
    expect(page0.pagination.page).toBe(1)
    expect(page0.data[0]!.id).toBe(page1.data[0]!.id)

    const clamped = await getChartExamples({ library: 'echarts', page: 1, limit: 500 })
    expect(clamped.data).toHaveLength(200)
    expect(clamped.pagination.limit).toBe(200)
    expect(clamped.pagination.totalPages).toBe(2)
  })

  it('search 覆盖 tags（与原后端 ILIKE 语义一致）', async () => {    // 从数据中找一个仅出现在 tags、不被 title/titleEn/description 覆盖的关键词
    const all = await getChartExamples({ library: 'echarts', page: 1, limit: 500 })
    const tagOnly = all.data
      .flatMap((item) => item.tags ?? [])
      .find(
        (tag) =>
          !all.data.some((item) =>
            `${item.title} ${item.titleEn ?? ''} ${item.description ?? ''}`
              .toLowerCase()
              .includes(tag.toLowerCase())
          )
      )
    expect(tagOnly).toBeTruthy()
    const hit = await getChartExamples({
      library: 'echarts',
      search: tagOnly as string,
      page: 1,
      limit: 500,
    })
    expect(hit.pagination.total).toBeGreaterThan(0)
  })
})
