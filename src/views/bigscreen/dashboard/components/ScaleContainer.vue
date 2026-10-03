<template>
  <div ref="wrapRef" class="w-screen h-screen overflow-hidden bg-[#020308]">
    <div class="absolute top-1/2 left-1/2 w-[1920px] h-270" :style="screenStyle">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

const wrapRef = ref<HTMLElement | null>(null)
const scale = ref({ width: 1, height: 1 })

const screenStyle = computed(() => ({
  transform: `scale(${scale.value.width}, ${scale.value.height}) translate(-50%, -50%)`,
  transformOrigin: '0 0',
  backgroundImage: "url('/big-data-platform/bg.png')",
  backgroundSize: 'cover',
  backgroundPosition: 'center',
}))

const BASE_WIDTH = 1920
const BASE_HEIGHT = 1080
const BASE_PROPORTION = BASE_WIDTH / BASE_HEIGHT

let resizeTimer: ReturnType<typeof setTimeout> | null = null

function calcRate() {
  if (!wrapRef.value) return
  const currentRate = window.innerWidth / window.innerHeight
  if (currentRate > BASE_PROPORTION) {
    scale.value.height = window.innerHeight / BASE_HEIGHT
    scale.value.width = (window.innerHeight * BASE_PROPORTION) / BASE_WIDTH
  } else {
    scale.value.width = window.innerWidth / BASE_WIDTH
    scale.value.height = window.innerWidth / BASE_PROPORTION / BASE_HEIGHT
  }
}

function onResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(calcRate, 200)
}

onMounted(() => {
  calcRate()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (resizeTimer) clearTimeout(resizeTimer)
})
</script>
