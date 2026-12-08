<template>
  <div class="mygrapics-root" ref="mgContainer">
    <div class="block"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'

const mgContainer = ref<HTMLElement | null>(null)
const { runInit, raf } = useGraphicsRuntime()

async function initMyGrapicsExample() {
  {
    const block = mgContainer.value!.querySelector('.block') as HTMLElement;
      let rotation = 0;
      raf(function update() {
        block.style.transform = `rotate(${rotation++}deg)`;
        raf(update);
      });
  }
}

onMounted(() => {
  runInit(initMyGrapicsExample).catch(err => {
    console.error('MyGrapics example init failed:', err)
  })
})

</script>

<style scoped>
.block {
      width: 100px;
      height: 100px;
      top: 100px;
      left: 100px;
      transform-origin: 50% 50%;
      position: absolute;
      background: blue;
    }
</style>