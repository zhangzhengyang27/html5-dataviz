/**
 * SFC 运行时模块解析系统。
 * 管理 npm 包、内部模块的注册、缓存和动态加载。
 */

import * as vue from 'vue'
import type { Component, App } from 'vue'
import { logger } from './logger'

export type ModuleLoader = () => Promise<unknown>

// ─── 组件注册 ──────────────────────────────────────────────────────────

const componentRegistry = new Map<string, Component>()

export function registerSfcComponent(name: string, component: Component): void {
  componentRegistry.set(name, component)
}

export function initSfcComponentRegistry(app: App): void {
  const components = (app as unknown as { _context?: { components?: Record<string, Component> } })
    ._context?.components
  if (!components) return
  for (const [name, comp] of Object.entries(components)) {
    componentRegistry.set(name, comp)
  }
}

export function getComponentRegistry(): Map<string, Component> {
  return componentRegistry
}

// ─── 模块缓存 ─────────────────────────────────────────────────────────

const moduleCache = new Map<string, unknown>()
const moduleLoading = new Map<string, Promise<unknown>>()

// ─── 模块注册表 ────────────────────────────────────────────────────────

const npmModuleRegistry = new Map<string, ModuleLoader>([
  ['vue', async () => vue],
  ['echarts', () => import('echarts')],
  ['echarts-gl', () => import('echarts-gl')],
  ['echarts/extension/bmap/bmap', () => import('echarts/extension/bmap/bmap')],
  ['@antv/g2plot', () => import('@antv/g2plot')],
  ['three', () => import('three')],
  ['gsap', () => import('gsap')],
  ['pinia', () => import('pinia')],
  ['vue-router', () => import('vue-router')],
  [
    'three/examples/jsm/controls/OrbitControls.js',
    () => import('three/examples/jsm/controls/OrbitControls.js'),
  ],
  [
    'three/examples/jsm/loaders/SVGLoader.js',
    () => import('three/examples/jsm/loaders/SVGLoader.js'),
  ],
])

// 可视化项目的 DB 示例（component_code）只依赖上述图表库；
// 主项目注册表中与本站无关的条目（animejs/fabric/pixi.js/useCanvas/svg-lessons 课程模块）已按
// 游戏拆分 D3 原则裁剪，缺失模块走 MissingModuleStub 兜底。
const internalModuleRegistry = new Map<string, ModuleLoader>([
  [
    '@/components/common/code/CommonCodeBlock.vue',
    () => import('@/components/common/code/CommonCodeBlock.vue'),
  ],
])

// ─── 通用别名模块自动发现（覆盖 @/components、@/utils、@/composables、@/views/svg-lessons） ──
// 课程 SFC 常通过相对路径或 @/components、@/utils、@/composables 等别名引用兄弟模块，
// 这些不在固定白名单 / @/transform 体系内，必须按需自动发现才能正常解析。
const aliasVueModules = import.meta.glob('@/components/**/*.vue', { eager: false })
const aliasComponentTsModules = import.meta.glob('@/components/**/*.{ts,js}', { eager: false })
const aliasUtilsModules = import.meta.glob('@/utils/**/*.{ts,js}', { eager: false })
const aliasComposablesModules = import.meta.glob('@/composables/**/*.{ts,js}', { eager: false })
const aliasSvgLessonModules = import.meta.glob('@/views/svg-lessons/**/*.{vue,ts,js}', {
  eager: false,
})
// svg-book 课程的共享组件（DemoFrame / *Shared / *Base 等）位于
// src/views/svg-lessons/by-doc/<章>/ 下，课程里 `./Chapter16DemoFrame`
// 之类的相对 import 需要回退到该目录解析。
const aliasByDocModules = import.meta.glob('@/views/svg-lessons/by-doc/**/*.{vue,ts,js}', {
  eager: false,
})
const aliasModuleMap = new Map<string, ModuleLoader>()
function registerAliasGlob(map: Record<string, unknown>): void {
  for (const [path, loader] of Object.entries(map)) {
    const noExt = path.replace(/^\/src\//, '@/').replace(/\.(ts|vue|js)$/, '')
    const withExt = path.replace(/^\/src\//, '@/')
    aliasModuleMap.set(noExt, loader as ModuleLoader)
    if (!aliasModuleMap.has(withExt)) aliasModuleMap.set(withExt, loader as ModuleLoader)
  }
}
registerAliasGlob(aliasVueModules)
registerAliasGlob(aliasComponentTsModules)
registerAliasGlob(aliasUtilsModules)
registerAliasGlob(aliasComposablesModules)
registerAliasGlob(aliasSvgLessonModules)
registerAliasGlob(aliasByDocModules)

// ─── 资源导入检测 ──────────────────────────────────────────────────────

const ASSET_EXTENSIONS =
  /\.(jpg|jpeg|png|gif|svg|webp|ico|bmp|mp4|webm|ogg|mp3|wav|woff2?|ttf|eot|json)$/i

function isAssetImport(source: string): boolean {
  return ASSET_EXTENSIONS.test(source)
}

function resolveAssetUrl(source: string): string {
  const baseUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/'
  const relativePath = source.replace(/^@\//, '')
  return `${baseUrl}${relativePath}`
}

// ─── 相对路径解析 ──────────────────────────────────────────────────────

// 基于真实 componentPath 的相对解析（不假设 demos/ 前缀），返回 /src/... 绝对路径（含扩展）。
// 用于 svg-lessons 等课程：其相对 import 指向自身所在目录的兄弟文件，
// 例如 /src/views/svg-lessons/Xxx.vue 里的 `./SquareCoordinateArt.vue`
// → /src/views/svg-lessons/SquareCoordinateArt.vue。
function resolveRelativeToAlias(source: string, componentPath?: string): string | null {
  if (!componentPath || (!source.startsWith('./') && !source.startsWith('../'))) return null
  const base = componentPath.replace(/^@\//, '/src/').replace(/\/[^/]*$/, '')
  const parts = base.split('/').filter(Boolean)
  for (const seg of source.split('/')) {
    if (seg === '.' || seg === '') continue
    if (seg === '..') parts.pop()
    else parts.push(seg)
  }
  return '/' + parts.join('/')
}

// 课程源文件与共享组件同处 src/views/svg-lessons/by-doc/<章>/ 下，
// 课程里相对 import（如 ./Chapter16DemoFrame）指向的兄弟组件
// 也位于 by-doc/<章>/。这里按导入文件的章节号（Ch\d+）回退查找。
function resolveByDoc(source: string, componentPath?: string): ModuleLoader | undefined {
  if (!componentPath || (!source.startsWith('./') && !source.startsWith('../'))) return undefined
  const chMatch = componentPath.match(/Ch(\d+)/i)
  if (!chMatch) return undefined
  const chapter = chMatch[1]
  const name = source
    .replace(/^\.\.\//, '')
    .replace(/^\.\//, '')
    .replace(/\.(vue|ts|js)$/, '')
  const base = `@/views/svg-lessons/by-doc/${chapter}/${name}`
  const loader =
    aliasModuleMap.get(base) ||
    aliasModuleMap.get(`${base}.vue`) ||
    aliasModuleMap.get(`${base}.ts`) ||
    aliasModuleMap.get(`${base}.js`)
  if (loader) return loader
  // 大小写不敏感兜底（导入名可能与文件名大小写不一致）
  const lower = name.toLowerCase()
  for (const [key, l] of aliasModuleMap) {
    if (
      key.startsWith(`@/views/svg-lessons/by-doc/${chapter}/`) &&
      key.toLowerCase().endsWith(`/${lower}`)
    ) {
      return l
    }
  }
  return undefined
}

// ─── 模块加载 ──────────────────────────────────────────────────────────

export async function ensureModule(source: string, componentPath?: string): Promise<unknown> {
  if (moduleCache.has(source)) {
    return moduleCache.get(source)
  }

  if (isAssetImport(source)) {
    const url = resolveAssetUrl(source)
    moduleCache.set(source, url)
    return url
  }

  if (moduleLoading.has(source)) {
    return moduleLoading.get(source)
  }

  let resolver = npmModuleRegistry.get(source) || internalModuleRegistry.get(source)

  if (!resolver && componentPath) {
    // 通用别名相对解析（覆盖 svg-lessons 等基于真实 componentPath 的相对 import）
    if (!resolver) {
      const relAlias = resolveRelativeToAlias(source, componentPath)
      if (relAlias) {
        const key = relAlias.replace(/^\/src\//, '@/').replace(/\.(ts|vue|js)$/, '')
        resolver =
          aliasModuleMap.get(key) ||
          aliasModuleMap.get(`${key}.vue`) ||
          aliasModuleMap.get(`${key}.ts`) ||
          aliasModuleMap.get(`${key}.js`)
      }
    }
    // 兄弟目录回退：课程共享组件实际位于 by-doc/<章>/
    if (!resolver) {
      resolver = resolveByDoc(source, componentPath)
    }
  }

  // 最后兜底：任何 @/ 或 /src/ 开头的别名，尝试通用别名表解析
  if (!resolver && (source.startsWith('@/') || source.startsWith('/src/'))) {
    const key = source.replace(/^\/src\//, '@/').replace(/\.(ts|vue|js)$/, '')
    resolver =
      aliasModuleMap.get(key) ||
      aliasModuleMap.get(`${key}.vue`) ||
      aliasModuleMap.get(`${key}.ts`) ||
      aliasModuleMap.get(`${key}.js`)
  }

  if (!resolver) {
    // 共享组件缺失（源文件迁移时未带入仓库）：返回可见的占位组件而非空对象，
    // 既避免静默空白 + 控制台告警刷屏，也诚实标记缺失来源，便于后续补齐。
    logger.warn('sfcRuntime', `缺失模块，使用占位组件: ${source}`)
    const stub = {
      name: 'MissingModuleStub',
      render: () =>
        vue.h(
          'div',
          {
            class: 'sfc-missing-module',
            style:
              'padding:12px 14px;border:1px dashed rgba(255,180,80,.6);border-radius:8px;color:#ffb450;font-size:12px;background:rgba(255,180,80,.06);margin:8px 0;',
          },
          `⚠ 组件缺失：${source}`
        ),
    }
    moduleCache.set(source, stub)
    return stub
  }

  const promise = resolver()
    .then((mod) => {
      moduleCache.set(source, mod)
      moduleLoading.delete(source)
      return mod
    })
    .catch((err) => {
      // 失败时不写入 moduleCache，允许下次请求重试
      // （网络抖动、CDN 临时不可用等场景下，重试可能成功）
      moduleLoading.delete(source)
      logger.error('sfcRuntime', `模块加载失败: ${source}`, err)
      const empty = {}
      return empty
    })

  moduleLoading.set(source, promise)
  return promise
}

// ─── 导入语句解析与重写 ────────────────────────────────────────────────

export function extractImportSources(scriptContent: string): string[] {
  const sources: string[] = []
  const importRe = /import\s+(?:[\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g
  const sideEffectRe = /import\s+['"]([^'"]+)['"]/g
  let match: RegExpExecArray | null
  while ((match = importRe.exec(scriptContent)) !== null) {
    sources.push(match[1])
  }
  while ((match = sideEffectRe.exec(scriptContent)) !== null) {
    if (!sources.includes(match[1])) {
      sources.push(match[1])
    }
  }
  return sources
}

export function extractDynamicImportSources(scriptContent: string): string[] {
  const sources: string[] = []
  const dynamicImportRe = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g
  let match: RegExpExecArray | null
  while ((match = dynamicImportRe.exec(scriptContent)) !== null) {
    sources.push(match[1])
  }
  return sources
}

export function rewriteScriptImports(scriptContent: string): string {
  let result = scriptContent

  const importStatementRe = /^\s*import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm
  const sideEffectImportRe = /^\s*import\s+['"]([^'"]+)['"]\s*;?\s*$/gm

  result = result.replace(importStatementRe, (_match, importClause, source) => {
    const depsAccess = `__deps__["${source}"]`

    const namespaceMatch = importClause.match(/^\*\s+as\s+(\w+)$/)
    if (namespaceMatch) {
      return `const ${namespaceMatch[1]} = ${depsAccess}\n`
    }

    const defaultMatch = importClause.match(/^(\w+)(?:\s*,\s*(\{[\s\S]*\}))?$/)
    if (defaultMatch) {
      const lines: string[] = []
      const defaultName = defaultMatch[1]
      if (defaultName !== 'type' && defaultName !== 'typeof') {
        lines.push(`const ${defaultName} = ${depsAccess}.default ?? ${depsAccess}`)
      }
      if (defaultMatch[2]) {
        const destructuredClause = defaultMatch[2].replace(/\s+as\s+/g, ': ')
        lines.push(`const ${destructuredClause} = ${depsAccess}`)
      }
      return lines.join('\n') + '\n'
    }

    const namedMatch = importClause.match(/^\{([\s\S]*)\}$/)
    if (namedMatch) {
      const destructuredClause = namedMatch[1].replace(/\s+as\s+/g, ': ')
      return `const { ${destructuredClause} } = ${depsAccess}\n`
    }

    return `// [sfcRuntime] 无法解析: import ${importClause} from '${source}'\n`
  })

  result = result.replace(sideEffectImportRe, (_match, source) => {
    return `void __deps__["${source}"]\n`
  })

  return result
}

export function rewriteDynamicImports(scriptContent: string): string {
  return scriptContent.replace(
    /import\s*\(\s*(['"])([^'"]+)\1\s*\)/g,
    (_match, _quote, source) => `__dynamicImport__("${source}")`
  )
}
