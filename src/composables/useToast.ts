import type { AppContext } from 'vue'
import { getCurrentInstance } from 'vue'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastOptions {
  duration?: number
}

// 模块顶层缓存 appContext，解决 getCurrentInstance() 在事件回调/async/setTimeout 中返回 null 的问题
let cachedAppContext: AppContext | null = null

/**
 * 初始化 toast 模块（在 main.ts 中 app.mount 之前调用）。
 * 缓存 appContext 后，toast 可在任意上下文中使用（事件回调/Promise/setTimeout）。
 */
export function initToast(appContext: AppContext): void {
  cachedAppContext = appContext
}

function resolveAppContext(): AppContext | null {
  // 优先使用缓存的 appContext（覆盖事件回调/async/setTimeout 场景）
  if (cachedAppContext) return cachedAppContext
  // 回退到 getCurrentInstance（覆盖 setup 同步执行场景）
  const instance = getCurrentInstance()
  return instance?.appContext ?? null
}

interface MessageApi {
  success(content: string, duration?: number): void
  error(content: string, duration?: number): void
  warning(content: string, duration?: number): void
  info(content: string, duration?: number): void
}

function show(
  severity: 'success' | 'info' | 'warn' | 'error',
  message: string,
  opts?: ToastOptions
) {
  const appContext = resolveAppContext()
  if (!appContext) return
  const $message = (appContext.config.globalProperties as { $message?: MessageApi }).$message
  if (!$message) return

  const method = severity === 'warn' ? 'warning' : severity
  const duration = opts?.duration ?? 3
  $message[method](message, duration)
}

export const toast = {
  success: (message: string, opts?: ToastOptions) => show('success', message, opts),
  error: (message: string, opts?: ToastOptions) => show('error', message, opts),
  warning: (message: string, opts?: ToastOptions) => show('warn', message, opts),
  info: (message: string, opts?: ToastOptions) => show('info', message, opts),
}

export function useToast() {
  return { toast }
}
