<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="600" height="600"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit } = useGraphicsRuntime()

onMounted(() => {
  runInit(async () => {
    await import('@webgl-examples/jsm-compat/mygrapics/webgl_particles/app.js')
  }).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})
</script>