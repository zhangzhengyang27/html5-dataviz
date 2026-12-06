/**
 * P0-1 搜索评估脚本。
 *
 * 不引入 LLM 或外部服务：用 60 条固定查询检查 Top-10 命中率、零结果率与
 * 客户端检索延迟，作为 Gate 1 的可重复基线。运行：pnpm eval:search
 */
import { loadSearchItems, searchItems } from '../src/api/search'
import evalSet from '../src/data/search/eval-queries.json'

interface Expectation {
  type?: 'chart' | 'bigscreen'
  library?: string
  category?: string
  categoryAny?: string[]
  titleIncludes?: string
  requiresMap?: boolean
}

interface QueryCase {
  scenario: string
  query: string
  expect: Expectation
}

function matches(item: Awaited<ReturnType<typeof loadSearchItems>>[number], expect: Expectation): boolean {
  if (expect.type && item.type !== expect.type) return false
  if (expect.library && item.library !== expect.library) return false
  if (expect.category && item.category !== expect.category) return false
  if (expect.categoryAny && !expect.categoryAny.includes(item.category)) return false
  if (expect.requiresMap !== undefined && item.requiresMap !== expect.requiresMap) return false
  if (expect.titleIncludes) {
    const haystack = `${item.title} ${item.titleEn ?? ''}`.toLowerCase()
    if (!haystack.includes(expect.titleIncludes.toLowerCase())) return false
  }
  return true
}

const items = await loadSearchItems()
const cases = evalSet.queries as QueryCase[]
const failures: Array<{ query: string; scenario: string; top: string[] }> = []
let zero = 0
let pass = 0

for (const entry of cases) {
  const result = searchItems(items, entry.query)
  if (result.total === 0) zero += 1
  const top10 = result.hits.slice(0, 10)
  if (top10.some((hit) => matches(hit.item, entry.expect))) {
    pass += 1
  } else {
    failures.push({
      query: entry.query,
      scenario: entry.scenario,
      top: top10.map((hit) => `${hit.item.title}（${hit.item.library}/${hit.item.category}）`),
    })
  }
}

// 延迟：先热身，再对 60 条查询跑 10 轮，取 p95（纯客户端计算，不含网络）。
for (let i = 0; i < 2; i += 1) {
  for (const entry of cases) searchItems(items, entry.query)
}
const durations: number[] = []
for (let i = 0; i < 10; i += 1) {
  for (const entry of cases) {
    const start = performance.now()
    searchItems(items, entry.query)
    durations.push(performance.now() - start)
  }
}
durations.sort((a, b) => a - b)
const p95 = durations[Math.floor(durations.length * 0.95)] ?? 0
const top10Rate = pass / cases.length
const zeroRate = zero / cases.length

console.log(
  JSON.stringify(
    {
      queries: cases.length,
      top10Rate: Number(top10Rate.toFixed(4)),
      zeroRate: Number(zeroRate.toFixed(4)),
      p95Ms: Number(p95.toFixed(2)),
      failed: failures,
    },
    null,
    2
  )
)

if (top10Rate < 0.8 || zeroRate >= 0.05) {
  process.exitCode = 1
}
