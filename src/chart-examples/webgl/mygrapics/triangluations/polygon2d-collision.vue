<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="512" height="512"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit } = useGraphicsRuntime()
let dispose: (() => void) | null = null

async function initMyGrapicsExample() {
  const canvas = mgContainer.value!.querySelector('canvas') as HTMLCanvasElement
  const { mountTriangulationCollision } = await import('@webgl-examples/jsm-compat/mygrapics/triangluations/app-collision.js')
  dispose = mountTriangulationCollision(canvas)
}

onUnmounted(() => dispose?.())

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>