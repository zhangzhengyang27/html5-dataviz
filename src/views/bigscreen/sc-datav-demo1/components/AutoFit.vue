<script setup lang="ts">
// @ts-nocheck
import { ref, onMounted, onUnmounted } from 'vue'
import autofit from 'autofit.js'

const id = `autofit_${Date.now().toString(36)}`
const wrapperRef = ref<HTMLDivElement | null>(null)

onMounted(() => {
  autofit.init({ el: `#${id}` })
})

onUnmounted(() => {
  autofit.off()
})
</script>

<template>
  <div :id="id" ref="wrapperRef" class="sc-autofit">
    <slot />
  </div>
</template>

<style scoped>
.sc-autofit {
  position: relative;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 100;
  display: flex;
  flex-direction: column;
}
</style>
