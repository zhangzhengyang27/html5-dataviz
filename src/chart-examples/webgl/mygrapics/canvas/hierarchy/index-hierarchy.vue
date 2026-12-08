<template>
  <div class="mygrapics-root" ref="mgContainer">
    <canvas width="1600" height="1600"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit, loadScript } = useGraphicsRuntime()

async function initMyGrapicsExample() {
  await loadScript("/mygrapics/assets/external/d3-hierarchy.v1.min.js");
  await loadScript("/mygrapics/canvas/hierarchy/app.js");
}

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>

<style scoped>
canvas {
            width: 800px;
            height: 800px;
        }
</style>