<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="512px" height="512px"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit, loadScript } = useGraphicsRuntime()
let dispose: (() => void) | null = null

async function initMyGrapicsExample() {
  await loadScript("/mygrapics/assets/external/d3-color.v1.min.js");
  const canvas = mgContainer.value!.querySelector('canvas') as HTMLCanvasElement
  const { mountCubehelix } = await import('@webgl-examples/jsm-compat/mygrapics/color-hints/app-cubehelix.js')
  dispose = mountCubehelix(canvas)
}

onUnmounted(() => dispose?.())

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