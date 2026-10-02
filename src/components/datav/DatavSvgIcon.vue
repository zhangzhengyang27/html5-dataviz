<template>
  <span class="inline-flex items-center justify-center w-[22px] h-[22px] text-[#257dff]">
    <AppIcon :icon="iconMap[props.name] || 'ms:help'" :size="22" />
  </span>
</template>

<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue'

const props = defineProps<{
  name: string
}>()

const iconMap: Record<string, string> = {
  'chart-bar': 'ms:bar_chart',
  'chart-area': 'ms:area-chart',
  'chart-pie': 'ms:pie-chart',
  'chart-line': 'ms:show_chart',
  'align-left': 'ms:align-horizontal-left',
  calendar: 'ms:calendar-today',
  clock: 'ms:schedule',
  warning: 'ms:warning',
  'check-circle': 'ms:check_circle',
  trophy: 'ms:trophy',
}
</script>
