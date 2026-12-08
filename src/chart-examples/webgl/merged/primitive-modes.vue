<!--
  合并示例：WebGL 图元绘制模式（吸收 kaikeba 03-绘制三角形 8 条同构课时）
  原条目：1-绘制多点 / 2-绘制三角面 / 3-线 / 4-独立三角形 / 5-三角带 /
          6-三角带画矩形 / 7-三角扇画矩形 / 8-独立三角形拼矩形
  8 条课时程序完全同构（仅顶点数据与 drawArrays 图元常量不同），此处以切换条
  收敛为一个示例；着色器共享，切换时仅重传顶点缓冲并换图元模式。
-->
<template>
  <div class="merged-root">
    <WebGLExampleScene @ready="onReady" />
    <div class="mode-bar">
      <button
        v-for="v in VARIANTS"
        :key="v.label"
        class="mode-pill"
        :class="{ active: v.label === activeLabel }"
        type="button"
        @click="switchVariant(v.label)"
      >
        {{ v.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import WebGLExampleScene from '@webgl-examples/components/WebGLExampleScene.vue'
import { initShaders } from '@webgl-examples/jsm-compat/webgl/kaikeba-webgl/03-绘制三角形/jsm/Utils.js'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'
const { getGL } = useGraphicsRuntime()

interface Variant {
  label: string
  mode: number
  vertices: number[]
}

const VARIANTS: Variant[] = [
  { label: '点', mode: 0, vertices: [0, 0.2, -0.2, -0.1, 0.2, -0.1, 0.4, 0.2] },
  { label: '线段', mode: 1, vertices: [0, 0.3, -0.2, -0.1, 0.2, -0.1, 0.4, 0.3] },
  { label: '线带', mode: 2, vertices: [0, 0.3, -0.2, -0.1, 0.2, -0.1, 0.4, 0.3] },
  { label: '线圈', mode: 3, vertices: [0, 0.3, -0.2, -0.1, 0.2, -0.1, 0.4, 0.3] },
  { label: '三角面', mode: 4, vertices: [0, 0.3, -0.2, -0.1, 0.2, -0.1] },
  {
    label: '独立三角形',
    mode: 4,
    vertices: [0, 0.3, -0.2, -0.1, 0.2, -0.1, 0.4, 0.3, 0.2, -0.1, 0.6, -0.1],
  },
  {
    label: '三角带',
    mode: 5,
    vertices: [0, 0.3, -0.2, -0.1, 0.2, -0.1, 0.4, 0.3, 0.6, -0.1],
  },
  { label: '三角带矩形', mode: 5, vertices: [-0.2, 0.2, -0.2, -0.2, 0.2, 0.2, 0.2, -0.2] },
  { label: '三角扇矩形', mode: 6, vertices: [-0.2, -0.2, 0.2, -0.2, 0.2, 0.2, -0.2, 0.2] },
  {
    label: '拼矩形',
    mode: 4,
    vertices: [-0.2, 0.2, -0.2, -0.2, 0.2, 0.2, 0.2, 0.2, -0.2, -0.2, 0.2, -0.2],
  },
]

// gl 常量在拿到 gl 上下文后才能引用，变体里存序号，绘制时经 MODE_MAP 取常量
const MODE_MAP = ['POINTS', 'LINES', 'LINE_STRIP', 'LINE_LOOP', 'TRIANGLES', 'TRIANGLE_STRIP', 'TRIANGLE_FAN']

const activeLabel = ref(VARIANTS[0].label)
let gl: WebGLRenderingContext | null = null

async function onReady({ canvas }: { canvas: HTMLCanvasElement }) {
  const glCtx = getGL(canvas)
  if (!glCtx) return
  gl = glCtx

  const vertexShader = `attribute vec4 a_Position;
    void main(){
      gl_Position = a_Position;
      gl_PointSize = 50.0;
    }`
  const fragmentShader = `void main(){
      gl_FragColor = vec4(1, 1, 0, 1);
    }`
  initShaders(gl, vertexShader, fragmentShader)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  const a_Position = gl.getAttribLocation((gl as any).program, 'a_Position')
  gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(a_Position)
  gl.clearColor(0, 0, 0, 1)

  drawVariant(activeLabel.value)
}

function drawVariant(label: string) {
  const v = VARIANTS.find((x) => x.label === label)
  if (!v || !gl) return
  const data = new Float32Array(v.vertices)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays((gl as any)[MODE_MAP[v.mode]], 0, data.length / 2)
}

function switchVariant(label: string) {
  if (!gl || label === activeLabel.value) return
  activeLabel.value = label
  drawVariant(label)
}
</script>

<style scoped>
.merged-root {
  position: relative;
  width: 100%;
  height: 100%;
}

.mode-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 70%;
}

.mode-pill {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  cursor: pointer;
}

.mode-pill.active {
  background: rgba(255, 210, 0, 0.9);
  border-color: transparent;
  color: #222;
}
</style>
