<template>
  <component :is="borderBox" :type="12">
    <div class="datav-panel w-full h-full flex flex-col">
      <div
        class="datav-panel__header flex items-center gap-3 px-4 py-3 mb-3 shrink-0 relative overflow-hidden"
      >
        <!-- 左侧强调条 -->
        <div
          class="datav-panel__accent absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] rounded-r bg-gradient-to-b from-[#257dff] to-[#00d4ff]"
        />

        <slot name="icon">
          <SvgIcon v-if="icon" :name="icon" />
        </slot>

        <span
          class="datav-panel__title shrink-0 text-[16px] font-semibold text-white tracking-wide whitespace-nowrap"
        >
          {{ title }}
        </span>

        <div class="min-w-0 shrink overflow-hidden flex items-center">
          <slot name="decoration" />
        </div>
      </div>

      <div class="datav-panel__content flex-1 min-h-0 px-4 pb-4">
        <slot />
      </div>
    </div>
  </component>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import SvgIcon from './DatavSvgIcon.vue'

defineOptions({ name: 'DatavPanel' })

defineProps<{
  title: string
  icon?: string
  borderBox: Component | string
}>()
</script>

<style scoped>
.datav-panel__header {
  background: linear-gradient(90deg, rgba(37, 125, 255, 0.08) 0%, transparent 100%);
  border-bottom: 1px solid rgba(37, 125, 255, 0.1);
}

.datav-panel__title {
  text-shadow: 0 0 10px rgba(37, 125, 255, 0.3);
}
</style>
