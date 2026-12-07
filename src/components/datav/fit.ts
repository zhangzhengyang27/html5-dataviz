import type { InjectionKey, Ref } from 'vue'

/**
 * 大屏画布的适配策略。
 * contain：等比完整显示，允许留边（默认，最安全）
 * cover：等比铺满，允许裁切
 * width：宽度优先，高度可能溢出
 * height：高度优先，宽度可能溢出
 */
export type BigScreenFitMode = 'contain' | 'cover' | 'width' | 'height'

export const BIGSCREEN_FIT_MODES: BigScreenFitMode[] = ['contain', 'cover', 'width', 'height']

export const BIGSCREEN_FIT_LABELS: Record<BigScreenFitMode, string> = {
  contain: '等比留边',
  cover: '铺满裁切',
  width: '宽度优先',
  height: '高度优先',
}

/**
 * 由 BigScreenDetailPage 提供，DatavContainer 注入。
 * 这样不用给每个模板单独传 prop；详情页会把非默认值同步到 ?fit= 里，便于分享同一观看方式。
 */
export const BIGSCREEN_FIT_KEY: InjectionKey<Ref<BigScreenFitMode>> = Symbol('bigscreen-fit')


/**
 * 从 URL query 读取适配模式。
 * Vue Router 的 query 可能是 string / string[] / null；只接受第一个合法值，
 * 非法值返回 null，让调用方回退到 localStorage 或默认 contain。
 */
export function parseBigScreenFitMode(value: unknown): BigScreenFitMode | null {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return null
  return BIGSCREEN_FIT_MODES.includes(raw as BigScreenFitMode)
    ? (raw as BigScreenFitMode)
    : null
}

/**
 * 写回 URL 时省略默认值，保持普通链接干净；
 * 非默认模式才带 ?fit=cover / width / height。
 */
export function toBigScreenFitQuery(mode: BigScreenFitMode): string | undefined {
  return mode === 'contain' ? undefined : mode
}

/** 本地偏好存储键；详情页与放映页共用同一份偏好。 */
export const BIGSCREEN_FIT_STORAGE_KEY = 'bigscreen-fit-mode'

/** 读本地偏好；隐私模式或坏值回退 contain。 */
export function readStoredFitMode(): BigScreenFitMode {
  try {
    const saved = localStorage.getItem(BIGSCREEN_FIT_STORAGE_KEY)
    return BIGSCREEN_FIT_MODES.includes(saved as BigScreenFitMode)
      ? (saved as BigScreenFitMode)
      : 'contain'
  } catch {
    return 'contain'
  }
}

/** 写本地偏好；隐私模式下 localStorage 可能不可写，静默失败不阻断放映。 */
export function persistFitMode(mode: BigScreenFitMode): void {
  try {
    localStorage.setItem(BIGSCREEN_FIT_STORAGE_KEY, mode)
  } catch {
    // ignore
  }
}
