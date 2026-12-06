import { getAllChartExamples } from '@/api/chart-examples'
import { bigscreenList, type BigScreenConfig } from '@/config/bigscreenData'
import type { ChartExample } from '@/types/chart-examples'
import { getGroupOrder, SEARCH_GROUP_LABELS } from './groups'
import { parseIntent } from './intent'
import { splitQueryTerms } from './normalize'
import { compareHits, scoreItem } from './score'
import type { SearchGroup, SearchHit, SearchItem, SearchResponse } from './types'

const THREE_LIBS = new Set(['three', 'webgl', 'cesium'])

export function toChartSearchItem(item: ChartExample): SearchItem {
  const text = `${item.title} ${item.description ?? ''} ${(item.tags ?? []).join(' ')}`
  // 旧数据里的 requiresMap 并不完整（不少地图/地球示例没填），先用标题、分类
  // 和描述补一层可解释的启发式；P0.5 元数据补齐后可以逐步收敛到显式字段。
  const mapHint =
    /地图|地理|地球|飞线|轨迹|迁徙|行政区|省份|城市|world|geo|globe/i.test(text) ||
    item.category.includes('地图')
  return {
    id: item.id,
    type: 'chart',
    library: item.library,
    title: item.title,
    titleEn: item.titleEn ?? undefined,
    description: item.description ?? undefined,
    category: item.category,
    tags: item.tags ?? [],
    difficulty: item.difficulty ?? undefined,
    requiresGl:
      item.requiresGl === true || ['three', 'webgl', 'cesium'].includes(item.library),
    requiresMap: item.requiresMap === true || mapHint,
    section: item.section,
    thumbnail: item.thumbnail,
  }
}

export function toBigScreenSearchItem(item: BigScreenConfig): SearchItem {
  const text = `${item.title} ${item.description}`.toLowerCase()
  return {
    id: item.id,
    type: 'bigscreen',
    library: 'bigscreen',
    title: item.title,
    description: item.description,
    category: item.category,
    tags: [item.category],
    requiresMap: /地图|地理|区域|全国|省市|城市|四川|分布/.test(text),
    requiresGl: /3d|三维|three|模型/.test(text) || item.category.includes('3D'),
    thumbnail: item.thumbnail,
  }
}

let cache: Promise<SearchItem[]> | null = null

/**
 * 搜索面板专用索引：22 条大屏 + 1,332 条图表示例。
 * 只在首次打开 ⌘K 时加载；失败时清空缓存，允许下次重试。
 */
export function loadSearchItems(): Promise<SearchItem[]> {
  if (cache) return cache
  cache = getAllChartExamples()
    .then((charts) => [
      ...bigscreenList.map(toBigScreenSearchItem),
      ...charts.map(toChartSearchItem),
    ])
    .catch((error: unknown) => {
      cache = null
      throw error
    })
  return cache
}

function applyStrictFilters(
  items: SearchItem[],
  intent: ReturnType<typeof parseIntent>
): SearchItem[] {
  let candidates = items

  // 逐条应用严格过滤；某一条过滤后为 0 时保留上一步结果，避免“大屏 + 地图”
  // 这种组合词因为其中一个条件没命中而直接空结果。
  const apply = (predicate: (item: SearchItem) => boolean) => {
    const next = candidates.filter(predicate)
    if (next.length > 0) candidates = next
  }

  if (intent.strictOutput && intent.output) {
    apply((item) => item.type === intent.output)
  }
  // 库名是强信号：即使用户没说“只要 ECharts”，提到 ECharts/地球/Cesium
  // 也先把候选收窄到对应库；若收窄后为空，apply 会保留上一步结果。
  if (intent.libraries.length > 0) {
    apply((item) => intent.libraries.includes(item.library))
  }
  if (intent.strictMap) {
    apply((item) => item.requiresMap)
  }
  if (intent.strictGl) {
    apply((item) => item.requiresGl || THREE_LIBS.has(item.library))
  }

  return candidates
}

function buildGroups(hits: SearchHit[], output: SearchItem['type'] | undefined): SearchGroup[] {
  return getGroupOrder(output)
    .map((key) => ({
      key,
      label: SEARCH_GROUP_LABELS[key] ?? key,
      hits: hits.filter((hit) => (hit.item.type === 'bigscreen' ? 'bigscreen' : hit.item.library) === key),
    }))
    .filter((group) => group.hits.length > 0)
}

export function searchItems(items: SearchItem[], query: string): SearchResponse {
  const trimmed = query.trim()
  const intent = parseIntent(trimmed)

  if (!trimmed) {
    return { query, intent, hits: [], groups: [], total: 0 }
  }

  const terms = splitQueryTerms(intent.residual)
  const candidates = applyStrictFilters(items, intent)
  const scored = candidates
    .map((item) => scoreItem(item, intent, terms, trimmed))
    .filter((hit): hit is SearchHit => hit !== null)
    .sort(compareHits)

  // 有残余查询词时，优先保留真正命中字段的结果；“3D 风力发电机”不应该
  // 因为“3D”意图把 600 多个 Three 示例全倒出来。若字段命中为空（如“好看的大屏”），
  // 再退回意图结果，避免搜索直接空掉。
  // 分类/库/地图等意图命中的条目即使没有残余词字段分，也不能被“残余词优先”
  // 一刀切掉；否则“产品销售占比饼图”会把饼图排除，只剩标题含“产品”的图例。
  const fieldHits = scored.filter(
    (hit) =>
      hit.fieldScore > 0 ||
      intent.categories.includes(hit.item.category) ||
      intent.libraries.includes(hit.item.library)
  )
  const hits = intent.residual && fieldHits.length > 0 ? fieldHits : scored

  return {
    query,
    intent,
    hits,
    groups: buildGroups(hits, intent.output),
    total: hits.length,
  }
}

export type { SearchGroup, SearchHit, SearchIntent, SearchItem, SearchResponse } from './types'
