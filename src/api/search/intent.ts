import { SYNONYM_GROUPS } from '@/data/search/synonyms'
import { normalizeText, uniqueStrings } from './normalize'
import type { SearchIntent } from './types'

interface TermMatch {
  groupId: string
  label: string
  term: string
  order: number
}

/**
 * 规则意图解析：按词长从长到短匹配，先消费“3D 地图”再消费“地图”，
 * 避免短词把长词拆碎。匹配到的词从 residual 移除，剩余部分交给字段打分。
 */
export function parseIntent(query: string): SearchIntent {
  let residual = normalizeText(query)
  const allTerms: TermMatch[] = []

  SYNONYM_GROUPS.forEach((group, order) => {
    for (const rawTerm of group.terms) {
      const term = normalizeText(rawTerm)
      if (!term) continue
      allTerms.push({ groupId: group.id, label: group.label, term, order })
    }
  })

  allTerms.sort((a, b) => b.term.length - a.term.length || a.order - b.order)

  const matched = new Map<string, (typeof SYNONYM_GROUPS)[number]>()
  const consumedTerms: string[] = []
  const modifierTerms: string[] = []
  for (const entry of allTerms) {
    if (!residual.includes(entry.term)) continue
    const group = SYNONYM_GROUPS.find((candidate) => candidate.id === entry.groupId)
    if (!group) continue
    if (!matched.has(group.id)) {
      matched.set(group.id, group)
      ;(group.modifier === true ? modifierTerms : consumedTerms).push(entry.term)
    }
    residual = residual.split(entry.term).join(' ')
  }

  const groups = [...matched.values()]
  const output = groups.find((group) => group.output)?.output
  const difficulty = groups.find((group) => group.difficulty)?.difficulty

  return {
    libraries: uniqueStrings(groups.flatMap((group) => group.libraries ?? [])),
    strictLibraries: groups.some((group) => group.strictLibraries === true),
    categories: uniqueStrings(groups.flatMap((group) => group.categories ?? [])),
    tags: uniqueStrings(groups.flatMap((group) => group.tags ?? [])),
    output,
    strictOutput: groups.some((group) => group.strictOutput === true),
    requiresMap: groups.some((group) => group.requiresMap === true) || undefined,
    strictMap: groups.some((group) => group.strictMap === true),
    requiresGl: groups.some((group) => group.requiresGl === true) || undefined,
    strictGl: groups.some((group) => group.strictGl === true),
    difficulty,
    ruleLabels: uniqueStrings(groups.map((group) => group.label)),
    consumedTerms: uniqueStrings(consumedTerms),
    modifierTerms: uniqueStrings(modifierTerms),
    residual: normalizeText(residual),
  }
}
