<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="512px" height="512px"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit, loadScript } = useGraphicsRuntime()

async function initMyGrapicsExample() {
  await loadScript("/mygrapics/assets/external/d3-color.v1.min.js");
  await import('@webgl-examples/jsm-compat/mygrapics/color-hints/app-cubehelix.js');
}

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>

<style scoped>
canvas {
      background: #000;
    }
</style>