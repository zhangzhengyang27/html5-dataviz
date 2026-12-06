/**
 * 可信信息：把“这个示例能不能跑、许可是否清楚”变成可展示字段。
 * verifiedBy 区分自动冒烟与人工评审，避免把自动结果说成官方认证。
 */
export type TrustRuntimeStatus = 'ok' | 'degraded' | 'broken'

export interface TrustA11y {
  keyboard: boolean
  contrast: 'AA' | 'AAA' | 'unchecked'
  colorBlindSafe: boolean
}

export interface TrustRecord {
  library: string
  id: string
  title: string
  verifiedAt: string
  verifiedBy: 'automated' | 'manual'
  runtimeStatus: TrustRuntimeStatus
  libVersion: string
  license: string
  /** 示例依赖的估算体积；构建产物未按示例拆分时为 null，不伪造数字 */
  bundleSizeKb?: number | null
  sourceUrl?: string
  a11y?: TrustA11y
  notes?: string
}

export interface TrustIndexEntry extends TrustRecord {
  key: string
}
