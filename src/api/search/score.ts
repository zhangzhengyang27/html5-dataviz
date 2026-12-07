import { splitQueryTerms } from './normalize'
import type { SearchHit, SearchIntent, SearchItem } from './types'

const THREE_LIBS = new Set(['three', 'webgl', 'cesium'])

/** 同分时的库优先序：大屏优先，其次按 three → webgl → cesium。 */
const LIBRARY_ORDER = ['bigscreen', 'three', 'webgl', 'cesium']

function fieldScore(
  item: SearchItem,
  terms: string[]
): { score: number; reasons: string[]; titleHits: number } {
  const title = item.title.toLowerCase()
  const titleEn = item.titleEn?.toLowerCase() ?? ''
  const tags = item.tags.join(' ').toLowerCase()
  const category = item.category.toLowerCase()
  const description = (item.description ?? '').toLowerCase()
  const library = item.library.toLowerCase()
  const id = item.id.toLowerCase()

  let titleScore = 0
  let titleEnScore = 0
  let tagScore = 0
  let categoryScore = 0
  let descriptionScore = 0
  let metaScore = 0
  let titleHits = 0
  const reasons: string[] = []
  const seen = new Set<string>()

  for (const term of terms) {
    if (term.length < 2) continue
    // 长词更可信：2 字 0.8，3 字 1.2，4 字以上 1.6。
    const weight = Math.min(3, term.length) * 0.4
    let matched = false

    if (title.includes(term)) {
      titleScore += 3 * weight
      titleHits += 1
      matched = true
    }
    if (titleEn.includes(term)) {
      titleEnScore += 2 * weight
      matched = true
    }
    if (tags.includes(term)) {
      tagScore += 2.2 * weight
      matched = true
    }
    if (category.includes(term)) {
      categoryScore += 1.8 * weight
      matched = true
    }
    if (description.includes(term)) {
      descriptionScore += 1 * weight
      matched = true
    }
    if (library.includes(term) || id.includes(term)) {
      metaScore += 0.6 * weight
      matched = true
    }

    if (matched && !seen.has(term)) {
      seen.add(term)
      reasons.push(`命中“${term}”`)
    }
  }

  // 同一字段命中很多 n-gram 时封顶，避免标题很长的条目靠重复子串刷分。
  const capped =
    Math.min(titleScore, 14) +
    Math.min(titleEnScore, 6) +
    Math.min(tagScore, 10) +
    Math.min(categoryScore, 8) +
    Math.min(descriptionScore, 6) +
    Math.min(metaScore, 4)

  return { score: capped, reasons, titleHits }
}

export function scoreItem(
  item: SearchItem,
  intent: SearchIntent,
  terms: string[],
  rawQuery = ''
): SearchHit | null {
  const title = item.title.toLowerCase()
  const tags = item.tags.join(' ').toLowerCase()
  const category = item.category.toLowerCase()
  const description = (item.description ?? '').toLowerCase()

  const field = fieldScore(item, terms)
  let score = field.score
  const reasons: string[] = []

  // 纯分类查询（如“折线图”）会被意图解析吃光残余词，导致所有同类目条目同分。
  // 用原始查询给标题命中补一刀，保证“基础折线图”排在“凹凸图”之前。
  const query = rawQuery.trim().toLowerCase()
  if (query.length >= 2) {
    if (title === query) {
      score += 10
      reasons.push('标题完全匹配')
    } else if (title.includes(query)) {
      score += 4
      reasons.push('标题包含查询词')
    }
  }

  // 被意图解析消费掉的词（如“地球”“旭日图”）仍然是内容信号：
  // 标题里出现这些词时给一点分，避免“3D 地球模型”只剩“模型”在排序。
  let titleTermScore = 0
  for (const term of splitQueryTerms(rawQuery)) {
    if (term.length >= 2 && title.includes(term)) {
      titleTermScore += term.length >= 3 ? 1 : 0.6
    }
  }
  score += Math.min(3, titleTermScore)

  // 被内容类同义词组消费掉的词（“3D 地球模型”的“地球”）是查询的语义主题
  // （形态/风格/平台类修饰词在大屏、3D 等组的 modifier 标记下不参与）：标题命中
  // 给与残余词完整命中同级的一次性加分（+6），保证“粒子地球”压过只含“模型”的
  // 通用加载器。没有内容主题的查询（“销售大屏”）维持原有打分不变。
  const subjects = intent.consumedTerms.filter((term) => term.length >= 2)
  const [primarySubject] = subjects
  const primaryHit =
    primarySubject !== undefined && title.includes(primarySubject.toLowerCase())
  if (primaryHit) {
    score += 6
    reasons.push(`主题命中“${primarySubject}”`)
  }

  if (intent.residual && title.includes(intent.residual) && intent.residual.length >= 2) {
    // 残余词命中但语义主题完全不在标题（“地球模型”只匹配到“模型”的通用加载器）
    // 时大幅降权：修饰词单独命中远弱于主题命中。
    score += primaryHit || subjects.length === 0 ? 6 : 1
    reasons.push('标题完整命中')
  } else if (intent.residual && terms.length > 1) {
    const meaningful = terms.filter((term) => term.length >= 2)
    if (meaningful.length > 0 && meaningful.every((term) => title.includes(term))) {
      score += 3
      reasons.push('标题覆盖查询词')
    }
  }

  let intentScore = 0
  const intentReasons: string[] = []

  if (intent.output && item.type === intent.output) {
    intentScore += 3
    intentReasons.push(intent.output === 'bigscreen' ? '大屏场景' : '图表示例')
  }

  if (intent.libraries.includes(item.library)) {
    intentScore += 2
    intentReasons.push(`指定库：${item.library}`)
  }

  if (intent.categories.includes(item.category)) {
    intentScore += 2
    // 查询里直接写了类目名（“旭日图”“饼图”）时再加一刀，避免同类目
    // 被“层级/占比”等残余词带到其他图形上。
    if (query.includes(item.category)) intentScore += 8
    intentReasons.push(`分类：${item.category}`)
  }

  let tagMatches = 0
  for (const rawTag of intent.tags) {
    const tag = rawTag.toLowerCase()
    if (
      tags.includes(tag) ||
      category.includes(tag) ||
      title.includes(tag) ||
      description.includes(tag)
    ) {
      tagMatches += 1
      if (tagMatches <= 2) {
        intentScore += 1.2
        intentReasons.push(`标签：${rawTag}`)
      }
    }
  }

  // “深色/暗色/科技感”没有统一元数据字段，先从标题和描述里找信号；
  // 找不到就不加分，避免把“深色”伪装成硬过滤。
  if (
    intent.ruleLabels.includes('深色') &&
    /深色|暗色|暗黑|黑色|科技感|酷炫|赛博|dark/.test(`${title} ${description}`)
  ) {
    intentScore += 2
    intentReasons.push('深色主题')
  }

  if (intent.requiresMap && item.requiresMap) {
    intentScore += 1.5
    intentReasons.push('需要地图')
  }

  if (intent.requiresGl && (item.requiresGl || THREE_LIBS.has(item.library))) {
    intentScore += 1.5
    intentReasons.push('3D / GL')
  }

  if (intent.difficulty && item.difficulty === intent.difficulty) {
    intentScore += 0.8
    intentReasons.push(`难度：${intent.difficulty}`)
  }

  score += intentScore

  // 纯意图查询（“大屏”“地图”）没有残余词，给一个基础分，
  // 让放宽严格过滤后的候选仍能按意图强弱排序。
  if (!intent.residual) score += 0.5

  if (intent.residual && field.score === 0 && intentScore < 1.5) return null
  if (!intent.residual && intent.ruleLabels.length === 0) return null
  // 纯意图查询但不能命中任何槽位（如“深色”但条目没有深色信号）时宁可不返回，
  // 也不要把全部条目按 0.5 基础分倒出来。
  if (!intent.residual && intentScore <= 0) return null

  return {
    item,
    score,
    fieldScore: field.score,
    reasons: [...intentReasons.slice(0, 2), ...reasons, ...field.reasons].slice(0, 3),
  }
}

export function compareHits(a: SearchHit, b: SearchHit): number {
  if (b.score !== a.score) return b.score - a.score
  if (a.item.type !== b.item.type) return a.item.type === 'bigscreen' ? -1 : 1
  const rankA = LIBRARY_ORDER.indexOf(a.item.library)
  const rankB = LIBRARY_ORDER.indexOf(b.item.library)
  if (rankA !== rankB) return (rankA < 0 ? 99 : rankA) - (rankB < 0 ? 99 : rankB)
  if (a.item.title.length !== b.item.title.length) {
    return a.item.title.length - b.item.title.length
  }
  return a.item.id.localeCompare(b.item.id)
}
