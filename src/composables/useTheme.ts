import { computed, effectScope, watch, type EffectScope } from 'vue'
import { useStorage, usePreferredColorScheme } from '@vueuse/core'

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'devcanvas-theme'

const stored = useStorage<Theme | 'system'>(STORAGE_KEY, 'system')
const preferred = usePreferredColorScheme()

export const theme = computed<Theme>(() => {
  if (stored.value === 'dark' || stored.value === 'light') {
    return stored.value
  }
  return preferred.value === 'light' ? 'light' : 'dark'
})

function applyTheme(value: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  // 同步切换 .dark/.light class（驱动项目自有 --color-*-rgb 变量）
  // 与 data-theme 属性（标记位，供调试工具/外部脚本识别当前主题）
  if (value === 'dark') {
    root.classList.add('dark')
    root.classList.remove('light')
    root.setAttribute('data-theme', 'dark')
  } else {
    root.classList.add('light')
    root.classList.remove('dark')
    root.setAttribute('data-theme', 'light')
  }
}

// 主题 watch 的生命周期必须独立于任何组件：useTheme 的调用方（AppHeader、CodeBlock）
// 都会被路由卸载（如 /bigscreen/:id 隐藏头部），watch 若寄宿在组件作用域内会随卸载
// 永久失效（themeWatchInitialized 标志又挡住重注册），导致主题切换全站失效。
// 用模块级 effectScope 承载 watch：首次调用时创建，作用域不随组件卸载而停止。
let themeScope: EffectScope | null = null

function ensureThemeWatch(): void {
  if (themeScope) return
  // detached=true：useTheme 首次调用发生在组件 setup 期间，非 detached 的 scope 会
  // 挂为组件作用域的子作用域，仍随组件卸载而停止——必须显式脱离。
  const scope = effectScope(true)
  scope.run(() => {
    watch(theme, applyTheme, { immediate: true })
  })
  themeScope = scope
}

export type ThemeSetting = Theme | 'system'

export function useTheme() {
  // 首次调用时注册主题 watch 并立即应用，避免模块 import 时的全局副作用（SSR 友好）
  ensureThemeWatch()

  function toggleTheme() {
    stored.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  function setTheme(value: Theme) {
    stored.value = value
  }

  /** 设置主题偏好（支持 'system' 跟随系统） */
  function setThemeSetting(value: ThemeSetting) {
    stored.value = value
  }

  /** 重新同步当前主题到 DOM（用于外部清理后恢复主题状态） */
  function reapplyTheme() {
    applyTheme(theme.value)
  }

  return {
    theme,
    themeSetting: stored,
    isDark: () => theme.value === 'dark',
    isLight: () => theme.value === 'light',
    toggleTheme,
    setTheme,
    setThemeSetting,
    reapplyTheme,
  }
}
