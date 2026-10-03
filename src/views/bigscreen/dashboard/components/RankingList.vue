<template>
  <div class="flex flex-col gap-2 py-2">
    <div
      v-for="(item, index) in sortedData"
      :key="item.name"
      class="flex items-center gap-2 text-[13px] text-[#d3d6dd]"
    >
      <span class="w-5 text-center text-[#257dff] font-bold">{{ index + 1 }}</span>
      <span class="w-[60px] shrink-0">{{ item.name }}</span>
      <span class="flex-1 h-[6px] bg-white/5 rounded overflow-hidden">
        <i
          class="block h-full rounded transition-[width] duration-600 ease"
          :style="{
            width: `${(item.value / maxValue) * 100}%`,
            background: 'linear-gradient(90deg, #257dff, #50e3c2)',
          }"
        ></i>
      </span>
      <span class="w-12 text-right" style="font-variant-numeric: tabular-nums"
        >{{ item.value }}{{ props.config.unit || '' }}</span
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  config: {
    data: { name: string; value: number }[]
    unit?: string
  }
}>()

const sortedData = computed(() => {
  return [...props.config.data].sort((a, b) => b.value - a.value)
})

const maxValue = computed(() => {
  return Math.max(...sortedData.value.map((item) => item.value), 1)
})
</script>
