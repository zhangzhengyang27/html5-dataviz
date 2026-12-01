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
 * 这样不用给每个模板单独传 prop，也不会把 fit 状态写进 URL 或全局 store。
 */
export const BIGSCREEN_FIT_KEY: InjectionKey<Ref<BigScreenFitMode>> = Symbol('bigscreen-fit')
