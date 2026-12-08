<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="512" height="512"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit } = useGraphicsRuntime()

async function initMyGrapicsExample() {
    const canvas = mgContainer.value!.querySelector('canvas') as HTMLCanvasElement
  const { mountCubicBezier } = await import('@webgl-examples/jsm-compat/mygrapics/bezier/app2.js')
  mountCubicBezier(canvas)
}

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>