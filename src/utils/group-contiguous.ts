/**
 * 把已排序的条目按「连续同分组值」切段。
 *
 * 用途：图表库列表页"全部"视图的章节分组条——同章课时在数据顺序里天然连排，
 * 页内凡 category 发生变化处插一条分组头。跨页边界同一分组会在下一页重新出
 * 头部（带页内序号），这是分页浏览下的预期行为。
 */
export interface ContiguousGroup<T> {
  key: string
  items: T[]
}

export function groupContiguousBy<T>(
  items: readonly T[],
  getKey: (item: T) => string
): ContiguousGroup<T>[] {
  const groups: ContiguousGroup<T>[] = []
  for (const item of items) {
    const key = getKey(item)
    const last = groups[groups.length - 1]
    if (last && last.key === key) {
      last.items.push(item)
    } else {
      groups.push({ key, items: [item] })
    }
  }
  return groups
}
