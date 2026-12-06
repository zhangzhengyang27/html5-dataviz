/**
 * 轻量遥测：默认完全 no-op，只有显式配置 VITE_TELEMETRY_ENDPOINT 才发请求。
 *
 * 设计取舍：
 *  - 不引入第三方脚本，不采集 IP / UA / 用户标识；
 *  - 事件名与字段都在白名单内，业务代码不能顺手把整份表单传上去；
 *  - 开发环境写 localStorage 环形缓冲，生产环境默认不写，避免把排查数据留在用户机器上。
 */
import { pushEvent, sanitizePayload, type TelemetryEvent } from '@/utils/telemetryBuffer'

export type TelemetryPayload = Record<string, unknown>

function envEndpoint(): string {
  const env = import.meta.env as Record<string, string | undefined>
  return (env.VITE_TELEMETRY_ENDPOINT ?? '').trim()
}

/** 只允许同源或 HTTPS 端点，避免构建变量被误填成 http 外链后明文外发。 */
export function resolveEndpoint(raw = envEndpoint()): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw, typeof location !== 'undefined' ? location.href : 'https://local')
    if (url.protocol === 'https:') return url.toString()
    if (
      url.protocol === 'http:' &&
      typeof location !== 'undefined' &&
      url.origin === location.origin
    ) {
      return url.toString()
    }
    return null
  } catch {
    return null
  }
}

export function isTelemetryEnabled(): boolean {
  return !!resolveEndpoint() || import.meta.env.DEV
}

export function track(name: string, payload: TelemetryPayload = {}): void {
  const cleanName = name.trim().slice(0, 60)
  if (!cleanName) return
  const event: TelemetryEvent = {
    name: cleanName,
    at: new Date().toISOString(),
    payload: sanitizePayload(payload),
  }

  // 开发环境保留本地缓冲；生产只有配置端点时才缓冲（便于端点失败后排查）
  const endpoint = resolveEndpoint()
  if (import.meta.env.DEV || endpoint) pushEvent(event)
  if (!endpoint) return

  const body = JSON.stringify(event)
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon(endpoint, blob)) return
    }
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // 网络失败不影响用户操作
    })
  } catch {
    // ignore
  }
}
