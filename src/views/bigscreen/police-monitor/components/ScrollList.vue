<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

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

const scrollContainer = ref<HTMLElement>()
let animationId: number | null = null
let scrollTop = 0

onMounted(() => {
  if (!scrollContainer.value) return
  const container = scrollContainer.value
  const speed = props.speed ?? 1

  const animate = () => {
    if (!container) return
    const direction = props.direction ?? 'down'
    if (direction === 'down') {
      scrollTop += speed
      if (scrollTop >= container.scrollHeight / 2) {
        scrollTop = 0
      }
    } else {
      scrollTop -= speed
      if (scrollTop <= 0) {
        scrollTop = container.scrollHeight / 2
      }
    }
    container.scrollTop = scrollTop
    animationId = requestAnimationFrame(animate)
  }

  animationId = requestAnimationFrame(animate)
})

onUnmounted(() => {
  if (animationId) cancelAnimationFrame(animationId)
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
