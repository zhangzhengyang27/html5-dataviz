<template>
  <div
    ref="containerRef"
    class="webgl-example-scene"
  >
    <canvas
      ref="canvasRef"
      class="webgl-example-canvas"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'
const { raf, cancelRaf } = useGraphicsRuntime()

const props = defineProps({
  /** 是否自动将 canvas 尺寸设为容器大小 */
  fitContainer: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['ready', 'resize'])

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

let resizeObserver: ResizeObserver | null = null
let rafId: number | null = null

function resizeCanvas() {
  const canvas = canvasRef.value
  const container = containerRef.value
  if (!canvas || !container) return

  const rect = container.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)

  if (props.fitContainer) {
    canvas.width = Math.floor(rect.width * dpr)
    canvas.height = Math.floor(rect.height * dpr)
  }

  emitResize(rect, dpr)
}

function emitResize(rect: DOMRect, dpr: number) {
  const canvas = canvasRef.value
  if (!canvas) return
  emit('resize', {
    width: canvas.width,
    height: canvas.height,
    clientWidth: rect.width,
    clientHeight: rect.height,
    dpr,
  })
}

function addUpdateCallback(callback: (time: number) => void) {
  if (rafId) cancelRaf(rafId)

  function loop(time: number) {
    callback(time)
    rafId = raf(loop)
  }

  rafId = raf(loop)
}

function removeUpdateCallback() {
  if (rafId) {
    cancelRaf(rafId)
    rafId = null
  }
}

onMounted(() => {
  resizeCanvas()

  resizeObserver = new ResizeObserver(() => {
    // 容器尺寸变化时同步重算 canvas 缓冲区（含 DPR）：只 emit 不重设缓冲区
    // 会让画布被 CSS 拉伸成模糊图，这是此前 resize 回调“解构了却没人用”的根因。
    resizeCanvas()
  })
  resizeObserver.observe(containerRef.value!)

  emit('ready', {
    canvas: canvasRef.value,
    container: containerRef.value,
    resize: resizeCanvas,
    addUpdateCallback,
    removeUpdateCallback,
  })
})

onUnmounted(() => {
  removeUpdateCallback()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<style scoped>
.webgl-example-scene {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}

.webgl-example-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
