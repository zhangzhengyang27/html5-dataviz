// 深路径导入，避免 element-plus 根入口把整套组件（Table/DatePicker 等）带进 vendor
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import 'element-plus/es/components/message/style/css'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastOptions {
  /** 展示时长（秒），默认 3 秒 */
  duration?: number
}

/**
 * 全局轻提示。直接调用 ElMessage（并自带样式），
 * 不依赖 main.ts 注册全局 $message——按需引入模式下该全局属性不存在。
 */
function show(type: ToastType, message: string, opts?: ToastOptions) {
  ElMessage({ type, message, duration: (opts?.duration ?? 3) * 1000, grouping: true })
}

export const toast = {
  success: (message: string, opts?: ToastOptions) => show('success', message, opts),
  error: (message: string, opts?: ToastOptions) => show('error', message, opts),
  warning: (message: string, opts?: ToastOptions) => show('warning', message, opts),
  info: (message: string, opts?: ToastOptions) => show('info', message, opts),
}

export function useToast() {
  return { toast }
}
