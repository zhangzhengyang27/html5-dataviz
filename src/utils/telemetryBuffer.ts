/**
 * 本地遥测环形缓冲：只用于开发排查，不参与业务渲染。
 *
 * 生产默认不写 localStorage、不发网络请求；只有调用方显式启用
 * useTelemetry 的上报端点时才发送。缓冲上限 200 条，避免长期驻留占空间。
 */

export interface TelemetryEvent {
  name: string
  at: string
  payload: Record<string, string | number | boolean | null>
}

const STORAGE_KEY = 'devcanvas.telemetry.v1'
const MAX_EVENTS = 200

/** 字段白名单：新增事件时必须显式加到这里，防止误传 PII。 */
export const ALLOWED_PAYLOAD_KEYS = new Set([
  'query',
  'queryLength',
  'results',
  'ms',
  'id',
  'library',
  'type',
  'ok',
  'reason',
  'from',
  'to',
  'count',
])

export function sanitizePayload(
  payload: Record<string, unknown> = {}
): Record<string, string | number | boolean | null> {
  const clean: Record<string, string | number | boolean | null> = {}
  for (const [key, value] of Object.entries(payload)) {
    if (!ALLOWED_PAYLOAD_KEYS.has(key)) continue
    if (value === null || typeof value === 'string' || typeof value === 'boolean') {
      clean[key] = typeof value === 'string' ? value.slice(0, 200) : value
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value
    }
  }
  return clean
}

function readRaw(): TelemetryEvent[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is TelemetryEvent =>
        !!item && typeof item === 'object' && typeof (item as TelemetryEvent).name === 'string'
    )
  } catch {
    return []
  }
}

export function readEvents(): TelemetryEvent[] {
  return readRaw()
}

export function pushEvent(event: TelemetryEvent): TelemetryEvent[] {
  const next = [...readRaw(), event].slice(-MAX_EVENTS)
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // 隐私模式/配额满时静默失败，遥测不能影响主流程
    }
  }
  return next
}

export function clearEvents(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
