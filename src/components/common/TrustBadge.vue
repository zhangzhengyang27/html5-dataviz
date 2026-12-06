<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { TRUST_STATUS_META, formatVerifiedBy } from '@/config/trust'
import type { TrustRecord } from '@/types/trust'

const props = withDefaults(
  defineProps<{
    record?: TrustRecord | null
    size?: 'sm' | 'md'
    /** 覆盖在缩略图/画布上：加玻璃底，避免白底图上看不清 */
    overlay?: boolean
  }>(),
  { size: 'sm', overlay: false }
)

const meta = computed(() =>
  props.record ? TRUST_STATUS_META[props.record.runtimeStatus] : null
)
const tooltip = computed(() => {
  if (!props.record || !meta.value) return ''
  return (
    `${meta.value.label}｜${formatVerifiedBy(props.record.verifiedBy)} ${props.record.verifiedAt}` +
    (props.record.notes ? `\n${props.record.notes}` : '')
  )
})
</script>

<template>
  <span
    v-if="record && meta"
    class="trust-badge"
    :class="[`trust-badge--${meta.tone}`, `trust-badge--${size}`, { 'trust-badge--overlay': overlay }]"
    :title="tooltip"
    :aria-label="`${meta.label}：${meta.description}`"
  >
    <AppIcon :icon="`ms:${meta.icon}`" :size="size === 'sm' ? 13 : 15" />
    <span>{{ meta.label }}</span>
  </span>
</template>

<style scoped>
.trust-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  border-radius: 999px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid transparent;
}

.trust-badge--sm {
  padding: 3px 7px 3px 6px;
  font-size: 0.625rem;
  letter-spacing: 0.02em;
}

.trust-badge--md {
  padding: 5px 10px 5px 8px;
  font-size: 0.75rem;
}

.trust-badge--success {
  color: rgb(var(--color-success-rgb));
  background: rgb(var(--color-success-rgb) / 0.12);
  border-color: rgb(var(--color-success-rgb) / 0.28);
}

.trust-badge--warning {
  color: rgb(var(--color-warning-rgb));
  background: rgb(var(--color-warning-rgb) / 0.14);
  border-color: rgb(var(--color-warning-rgb) / 0.32);
}

.trust-badge--error {
  color: rgb(var(--color-error-rgb));
  background: rgb(var(--color-error-rgb) / 0.13);
  border-color: rgb(var(--color-error-rgb) / 0.32);
}

.trust-badge--overlay {
  background: rgb(var(--color-surface-rgb) / 0.82);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.08);
}
</style>
