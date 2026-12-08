<template>
  <WebGLExampleScene @ready="onReady" />
</template>

<script setup lang="ts">
import WebGLExampleScene from '@webgl-examples/components/WebGLExampleScene.vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'
const { getGL } = useGraphicsRuntime()
async function onReady({ canvas, container, addUpdateCallback, resize }: { canvas: HTMLCanvasElement; container: HTMLElement; addUpdateCallback: (fn: () => void) => void; resize: () => void }) {
  
      // 使用canvas 获取webgl 绘图上下文
      const gl = getGL(canvas)!;
      // 指定将要用来清空绘图区的颜色
      gl.clearColor(1, 1, 0, 1);
      // 使用之前指定的颜色，清空绘图区
      gl.clear(gl.COLOR_BUFFER_BIT);
}
</script>

<style scoped>
.webgl-example-scene {
            margin: 0;
            overflow: hidden;
        }
</style>
