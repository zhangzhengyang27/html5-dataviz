import { describe, expect, it } from 'vitest'
import { groupContiguousBy } from '../group-contiguous'

// 图表库列表页"全部"视图章节分组条的切分语义：
// 只在「相邻条目分组值变化」处切段，非相邻的同组值不合并（与分页连排浏览一致）。
describe('groupContiguousBy', () => {
  it('空输入返回空数组', () => {
    expect(groupContiguousBy([], (x) => x)).toEqual([])
  })

  it('连续同值切段', () => {
    const out = groupContiguousBy(['a', 'a', 'b', 'b', 'b', 'a'], (x) => x)
    expect(out.map((g) => ({ key: g.key, n: g.items.length }))).toEqual([
      { key: 'a', n: 2 },
      { key: 'b', n: 3 },
      { key: 'a', n: 1 },
    ])
  })

  it('全同值只有一段', () => {
    expect(groupContiguousBy([1, 2, 3].map(String), () => 'k')).toHaveLength(1)
  })

  it('保留条目对象引用', () => {
    const items = [{ id: 1, c: 'x' }, { id: 2, c: 'x' }]
    expect(groupContiguousBy(items, (i) => i.c)[0].items[0]).toBe(items[0])
  })
})
