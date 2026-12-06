import type { TrustRecord, TrustRuntimeStatus } from '@/types/trust'

/** 三种状态共用一套文案/图标，列表徽章与详情面板不会各说各话。 */
export const TRUST_STATUS_META: Record<
  TrustRuntimeStatus,
  { label: string; icon: string; tone: 'success' | 'warning' | 'error'; description: string }
> = {
  ok: {
    label: '已验证',
    icon: 'check_circle',
    tone: 'success',
    description: '自动冒烟通过：页面可打开，图形节点正常渲染',
  },
  degraded: {
    label: '部分验证',
    icon: 'warning',
    tone: 'warning',
    description: '自动审计未完全确认，需人工复核',
  },
  broken: {
    label: '已知问题',
    icon: 'error',
    tone: 'error',
    description: '存在可复现的运行时错误',
  },
}

export function formatVerifiedBy(value: TrustRecord['verifiedBy']): string {
  return value === 'manual' ? '人工复核' : '自动冒烟'
}

/** 无障碍字段目前多为默认值，统一折叠成一句话，避免三个“未验”制造噪音。 */
export function a11ySummary(record: TrustRecord): string {
  const a11y = record.a11y
  if (!a11y) return '尚未审计'
  // 三个字段都还是默认值时，说明没做过人工抽查，不能写成“键盘未验”冒充结论
  if (!a11y.keyboard && a11y.contrast === 'unchecked' && !a11y.colorBlindSafe) {
    return '尚未审计（键盘 / 对比度 / 色盲）'
  }
  const parts: string[] = []
  parts.push(a11y.keyboard ? '键盘可用' : '键盘未验')
  parts.push(
    a11y.contrast === 'unchecked' ? '对比度未测' : `对比度 ${a11y.contrast}`
  )
  parts.push(a11y.colorBlindSafe ? '色盲友好' : '色盲未验')
  return parts.join(' · ')
}
