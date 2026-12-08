<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="512" height="256"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit, loadScript } = useGraphicsRuntime()

async function initMyGrapicsExample() {
  await loadScript("/mygrapics/assets/external/rough.umd.js");
  await loadScript("/mygrapics/coordinates/app.js");
}

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>