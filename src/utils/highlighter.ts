import { createHighlighterCore, type HighlighterCore } from 'shiki/core'
import { createOnigurumaEngine } from 'shiki/engine/oniguruma'
import type { BundledTheme } from 'shiki'
import { logger } from '@/utils/logger'
import langHtml from 'shiki/dist/langs/html.mjs'
import langCss from 'shiki/dist/langs/css.mjs'
import langJs from 'shiki/dist/langs/javascript.mjs'
import langTs from 'shiki/dist/langs/typescript.mjs'
import langJson from 'shiki/dist/langs/json.mjs'
import langBash from 'shiki/dist/langs/bash.mjs'
import langMarkdown from 'shiki/dist/langs/markdown.mjs'
import langPython from 'shiki/dist/langs/python.mjs'
import langJava from 'shiki/dist/langs/java.mjs'
import langGo from 'shiki/dist/langs/go.mjs'
import langSql from 'shiki/dist/langs/sql.mjs'
import langYaml from 'shiki/dist/langs/yaml.mjs'
import langJsx from 'shiki/dist/langs/jsx.mjs'
import langTsx from 'shiki/dist/langs/tsx.mjs'
import themeGithubDark from 'shiki/dist/themes/github-dark.mjs'
import themeGithubLight from 'shiki/dist/themes/github-light.mjs'

/**
 * 已注册的 Shiki 语言标识。
 * 新增语言时同步更新此类型与 LANGS 数组。
 */
export type BundledLanguage =
  | 'html'
  | 'css'
  | 'javascript'
  | 'typescript'
  | 'json'
  | 'bash'
  | 'markdown'
  | 'python'
  | 'java'
  | 'go'
  | 'sql'
  | 'yaml'
  | 'jsx'
  | 'tsx'

let highlighterInstance: HighlighterCore | null = null
let loadingPromise: Promise<HighlighterCore> | null = null

const SUPPORTED_THEMES: BundledTheme[] = ['github-dark', 'github-light']

const LANGS = [
  langHtml,
  langCss,
  langJs,
  langTs,
  langJson,
  langBash,
  langMarkdown,
  langPython,
  langJava,
  langGo,
  langSql,
  langYaml,
  langJsx,
  langTsx,
]

/**
 * 用户传入的语言别名 → Shiki BundledLanguage。
 * 未命中时回退到 'html'（与历史行为一致）。
 */
const LANGUAGE_ALIASES: Record<string, BundledLanguage> = {
  html: 'html',
  vue: 'html',
  xml: 'html',
  mixed: 'html',
  css: 'css',
  scss: 'css',
  less: 'css',
  js: 'javascript',
  javascript: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  json: 'json',
  json5: 'json',
  bash: 'bash',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  markdown: 'markdown',
  md: 'markdown',
  python: 'python',
  py: 'python',
  java: 'java',
  go: 'go',
  golang: 'go',
  sql: 'sql',
  yaml: 'yaml',
  yml: 'yaml',
  jsx: 'jsx',
  tsx: 'tsx',
}

/**
 * 获取或创建 Shiki highlighter 单例实例。
 * 多次调用会返回同一个实例，避免重复初始化开销。
 */
async function getHighlighter(): Promise<HighlighterCore> {
  if (highlighterInstance) {
    return highlighterInstance
  }

  if (loadingPromise) {
    return loadingPromise
  }

  loadingPromise = createHighlighterCore({
    themes: [themeGithubDark, themeGithubLight],
    langs: LANGS,
    engine: createOnigurumaEngine(import('shiki/wasm')),
  })
    .then((hl) => {
      highlighterInstance = hl
      loadingPromise = null
      return hl
    })
    .catch((e) => {
      // 失败时清理 loadingPromise，允许后续调用重试
      loadingPromise = null
      throw e
    })

  return loadingPromise
}

/**
 * 将语言标识映射为 Shiki 支持的 BundledLanguage。
 * 未知语言返回 null，由 highlightCode 走纯文本降级（避免 < > 被错误解析为 HTML 标签）。
 */
function mapLanguage(language: string): BundledLanguage | null {
  const key = language?.toLowerCase()
  return LANGUAGE_ALIASES[key] ?? null
}

/**
 * 对代码进行语法高亮，返回带有内联样式的 HTML 字符串。
 *
 * 未知语言时降级为纯文本（仅 escapeHtml，不调用 Shiki），避免 `<`、`>` 被错误解析。
 *
 * @param code - 需要高亮的源代码
 * @param language - 代码语言（html / css / js / ts / vue / json / bash / md / python / java / go / sql / yaml / jsx / tsx 等）
 * @param theme - Shiki 主题名称，默认 'github-dark'
 * @returns 高亮后的 HTML 字符串
 */
export async function highlightCode(
  code: string,
  language: string,
  theme: BundledTheme = 'github-dark'
): Promise<string> {
  const lang = mapLanguage(language)
  if (!lang) {
    // 未知语言：返回纯文本 HTML，避免被 Shiki 当 html 解析导致 < > 错乱
    return `<pre class="shiki-plain"><code>${escapeHtml(code)}</code></pre>`
  }

  const hl = await getHighlighter()

  if (!SUPPORTED_THEMES.includes(theme)) {
    logger.warn('highlighter', `Theme "${theme}" is not supported, falling back to "github-dark".`)
    theme = 'github-dark'
  }

  return hl.codeToHtml(code, {
    lang,
    theme,
  }) as string
}

/**
 * 根据应用主题（dark/light）获取对应的 Shiki 主题名称。
 */
export function getShikiTheme(appTheme: 'dark' | 'light'): BundledTheme {
  return appTheme === 'dark' ? 'github-dark' : 'github-light'
}

/**
 * 返回当前已注册支持的语言列表（含别名）。
 * 用于 UI 层显示可选语言、做语言校验等。
 */
export function getSupportedLanguages(): string[] {
  return Object.keys(LANGUAGE_ALIASES)
}

/**
 * 判断给定语言是否被支持（含别名）。
 */
export function isLanguageSupported(language: string): boolean {
  return Boolean(language && LANGUAGE_ALIASES[language.toLowerCase()])
}

/**
 * 简单的 HTML 转义，用于 Shiki 失败时的降级渲染。
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
