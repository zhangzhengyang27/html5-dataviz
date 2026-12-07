<script setup lang="ts">
import { ref } from 'vue'
import { useAutoScroll } from '@/composables/useAutoScroll'

interface ScrollItem {
  level: string
  levelColor: string
  name: string
  case: string
  time: string
}

const props = defineProps<{
  items: ScrollItem[]
  direction?: 'up' | 'down'
  speed?: number
}>()

const scrollContainer = ref<HTMLElement | null>(null)

useAutoScroll({
  container: scrollContainer,
  speed: props.speed ?? 1,
  direction: props.direction ?? 'down',
})
</script>

<template>
  <div ref="scrollContainer" class="w-full h-full overflow-hidden">
    <div class="w-full">
      <div
        v-for="(item, index) in [...items, ...items]"
        :key="index"
        class="flex items-center text-center text-[#00b4ff] text-[12px] leading-[25px]"
      >
        <span class="w-1/4" :style="{ color: item.levelColor }">{{ item.level }}</span>
        <span class="w-1/4">{{ item.name }}</span>
        <span class="w-1/4">{{ item.case }}</span>
        <span class="w-1/4">{{ item.time }}</span>
      </div>
    </div>
  </div>
</template>
