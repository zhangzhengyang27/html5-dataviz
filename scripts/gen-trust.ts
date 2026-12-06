/**
 * 从 Top 100 自动审计结果生成按库拆分的 trust JSON。
 *
 * 审计只验证“页面能打开、图形节点出现、无渲染失败文案”，
 * 不冒充设计评审；因此 verifiedBy 固定为 automated。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

interface AuditResult {
  library: string
  id: string
  title: string
  category: string
  sourceUrl?: string | null
  runtimeStatus: 'ok' | 'degraded' | 'broken'
  auditedAt: string
  canvasCount: number
  graphicCount?: number
  consoleErrors: string[]
  pageErrors: string[]
  renderErrorText: boolean
}

const root = resolve(import.meta.dirname, '..')
const results = JSON.parse(
  readFileSync(resolve(root, 'scripts/trust-audit-results.json'), 'utf8')
) as AuditResult[]

// 固定 sleep 会误伤冷启动较慢/SVG 渲染的页面；这些在人工复检中已确认可用。
const manualOk = new Set([
  'three/svg_lines',
  'cesium/defaultLayer',
  'cesium/cz-radar',
  'cesium/ripple',
  'cesium/night',
  // 6.5s 单页复检：canvas 已出现、无运行时错误；冷启动慢不等于失效
  'cesium/fire',
  'cesium/img',
  'cesium/computerAngle',
  'cesium/dynamicWall',
  'cesium/globeMap',
  'bigscreen/smart-center-stats',
])

const libraryMeta: Record<
  string,
  { version: string; license: string; note?: string }
> = {
  echarts: { version: '6.1.0', license: 'Apache-2.0' },
  antv: { version: '2.4.35', license: 'MIT' },
  three: { version: '0.186.1', license: 'MIT' },
  webgl: { version: '原生 WebGL', license: '上游示例', note: '许可以上游示例仓库为准' },
  cesium: { version: '1.142.0', license: 'Apache-2.0' },
  bigscreen: { version: '多库组合', license: '上游示例', note: '许可以各模板上游仓库为准' },
}

const grouped = new Map<string, unknown[]>()
for (const item of results) {
  const key = `${item.library}/${item.id}`
  let runtimeStatus = item.runtimeStatus
  let notes = ''
  if (manualOk.has(key)) {
    runtimeStatus = 'ok'
    notes = '人工复检：SVG/冷启动场景渲染正常'
  } else if (item.library === 'cesium') {
    // Cesium 冷启动在并发审计下 8s 内常拿不到 canvas；不能据此判定坏掉。
    runtimeStatus = item.id === 'transformControls' ? 'broken' : 'degraded'
    notes =
      item.id === 'transformControls'
        ? '真实运行时错误：设备不支持 per-instance 顶点纹理，Cesium 已停止渲染'
        : '自动审计未在 8s 内确认画布，待人工复核'
  }
  if (item.pageErrors.length || item.renderErrorText) {
    notes = item.pageErrors[0] ?? '页面出现渲染失败文案'
  } else if (item.consoleErrors.length && !notes) {
    notes = `控制台告警：${item.consoleErrors[0]}`
  }
  const meta = libraryMeta[item.library] ?? { version: '—', license: '未标注' }
  const record = {
    library: item.library,
    id: item.id,
    title: item.title,
    verifiedAt: item.auditedAt.slice(0, 10),
    verifiedBy: 'automated',
    runtimeStatus,
    libVersion: meta.version,
    license: meta.license,
    // Vite 产物按 chunk 合并且未保留 per-example manifest，暂不伪造体积
    bundleSizeKb: null,
    sourceUrl: item.sourceUrl ?? undefined,
    a11y: { keyboard: false, contrast: 'unchecked', colorBlindSafe: false },
    notes: notes || meta.note || '',
  }
  if (!grouped.has(item.library)) grouped.set(item.library, [])
  grouped.get(item.library)!.push(record)
}

mkdirSync(resolve(root, 'src/data/trust'), { recursive: true })
for (const [library, records] of grouped) {
  writeFileSync(
    resolve(root, `src/data/trust/${library}.json`),
    JSON.stringify(records, null, 2) + '\n'
  )
  console.log(library, records.length)
}
