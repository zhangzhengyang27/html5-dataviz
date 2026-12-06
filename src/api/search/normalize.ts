/**
 * 搜索文本归一化。
 *
 * 目标不是做完整的中文分词，而是给短查询一个稳定、可解释的匹配层：
 * - NFKC 统一全角/半角；
 * - 保留字母、数字、汉字，其余变空格；
 * - 对连续汉字生成 2/3-gram，弥补没有分词器时的“区域销售”匹配。
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
}

const STOP_WORDS = new Set([
  '的',
  '了',
  '一个',
  '一种',
  '适合',
  '想要',
  '需要',
  '帮我',
  '找',
  '看看',
  '做',
  '带',
  '有',
  '和',
  '与',
  '及',
  '或',
  '在',
  '中',
  '上',
  '下',
  '里',
  '请',
  '我',
  '想',
  '要',
])

export function splitQueryTerms(input: string): string[] {
  const normalized = normalizeText(input)
  if (!normalized) return []

  const base = normalized.split(/\s+/).filter((token) => token.length > 0)
  const terms = new Set<string>()

  for (const token of base) {
    if (STOP_WORDS.has(token)) continue
    terms.add(token)

    // 只对纯汉字串做 n-gram；Latin/数字保持整词，避免 "echarts" 被切成 "ec"。
    if (/^[\p{Script=Han}]+$/u.test(token) && token.length > 1) {
      // 查询通常很短；截断到 16 字，防止超长输入产生组合爆炸。
      const max = Math.min(token.length, 16)
      for (let i = 0; i < max - 1; i += 1) terms.add(token.slice(i, i + 2))
      for (let i = 0; i < max - 2; i += 1) terms.add(token.slice(i, i + 3))
    }
  }

  return [...terms]
}

export function uniqueStrings(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))]
}
