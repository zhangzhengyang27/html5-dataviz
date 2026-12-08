<template>
  <div class="graphics-root" ref="gContainer">
    <canvas width="512" height="512"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const gContainer = ref<HTMLElement | null>(null)
const gfxLoadedScripts: any[] = []
const { runInit } = useGraphicsRuntime(gfxLoadedScripts)




async function initGraphicsExample() {
  await import('@webgl-examples/jsm-compat/graphics/polygon-fill/app.js');
}

onMounted(() => {
  runInit(initGraphicsExample).catch(err => {
    console.error('Graphics example init failed:', err)
  })
})

// cleanup is handled by useGraphicsRuntime
// onUnmounted not needed
</script>