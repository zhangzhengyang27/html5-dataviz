<!--
  合并示例：纹理采样与平铺（吸收 kaikeba 06-颜色与纹理 5 条同构课时）
  原条目：07-纹理 / 08-非二次幂图像 / 09-纹理复制 / 10-纹理镜像复制 / 11-分子贴图
  五条课时同一四边形 + 采样器程序，仅贴图（POT/NPOT）、UV 范围与 wrap/filter
  参数不同。REPEAT/MIRROR 需二次幂贴图（WebGL1 约束），故 POT 图取 erha.jpg
  （256×256），非二次幂课用 erha3.jpg（300×300）演示合规参数。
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
import { initShaders } from '@webgl-examples/jsm-compat/webgl/kaikeba-webgl/06-颜色与纹理/jsm/Utils.js'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'
const { getGL } = useGraphicsRuntime()

interface Variant {
  label: string
  img: 'pot' | 'npot'
  // 四边形 UV 上限：1 = 单次采样，>1 依赖 wrap 模式平铺
  uvMax: number
  wrap: number
  minFilter: number
  mipmap: boolean
}

const VARIANTS: Variant[] = [
  { label: '基础采样', img: 'pot', uvMax: 1, wrap: -1, minFilter: -1, mipmap: false },
  { label: 'REPEAT 平铺', img: 'pot', uvMax: 3, wrap: 1, minFilter: -1, mipmap: false },
  { label: 'MIRROR 镜像', img: 'pot', uvMax: 3, wrap: 2, minFilter: -1, mipmap: false },
  { label: 'MIPMAP 多级', img: 'pot', uvMax: 8, wrap: 1, minFilter: -2, mipmap: true },
  { label: '非二次幂图像', img: 'npot', uvMax: 1, wrap: 0, minFilter: -1, mipmap: false },
]

// wrap/minFilter 用序号映射，ready 拿到 gl 后再取真实常量
const WRAP_MAP = ['CLAMP_TO_EDGE', 'REPEAT', 'MIRRORED_REPEAT']
const MINFILTER_MAP = ['LINEAR', 'NEAREST', 'LINEAR_MIPMAP_LINEAR']

const activeLabel = ref(VARIANTS[0].label)
let gl: WebGLRenderingContext | null = null
let texture: WebGLTexture | null = null
// 交错布局 [x, y, u, v]，类目尺寸 4、系列尺寸各 2（同 07-纹理 原课）
let uvBuffer: WebGLBuffer | null = null
let sourceSize = 0
const images: Record<'pot' | 'npot', HTMLImageElement | null> = { pot: null, npot: null }
let loaded = false

function quadData(uvMax: number): Float32Array {
  return new Float32Array([
    -0.5, 0.5, 0, uvMax,
    -0.5, -0.5, 0, 0,
    0.5, 0.5, uvMax, uvMax,
    0.5, -0.5, uvMax, 0,
  ])
}

async function onReady({ canvas }: { canvas: HTMLCanvasElement }) {
  const glCtx = getGL(canvas)
  if (!glCtx) return
  gl = glCtx

  const vertexShader = `attribute vec4 a_Position;
    attribute vec2 a_Pin;
    varying vec2 v_Pin;
    void main(){
      gl_Position = a_Position;
      v_Pin = a_Pin;
    }`
  const fragmentShader = `precision mediump float;
    uniform sampler2D u_Sampler;
    varying vec2 v_Pin;
    void main(){
      gl_FragColor = texture2D(u_Sampler, v_Pin);
    }`
  initShaders(gl, vertexShader, fragmentShader)
  gl.clearColor(0, 0, 0, 1)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)

  const data = quadData(1)
  sourceSize = data.length / 4
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  const FSIZE = data.BYTES_PER_ELEMENT
  const a_Position = gl.getAttribLocation((gl as any).program, 'a_Position')
  gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 4 * FSIZE, 0)
  gl.enableVertexAttribArray(a_Position)
  const a_Pin = gl.getAttribLocation((gl as any).program, 'a_Pin')
  gl.vertexAttribPointer(a_Pin, 2, gl.FLOAT, false, 4 * FSIZE, 2 * FSIZE)
  gl.enableVertexAttribArray(a_Pin)

  uvBuffer = buffer
  texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  const u_Sampler = gl.getUniformLocation((gl as any).program, 'u_Sampler')
  gl.uniform1i(u_Sampler, 0)

  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  const [pot, npot] = await Promise.all([
    load('/webgl/kaikeba-webgl/06-颜色与纹理/images/erha.jpg'),
    load('/webgl/kaikeba-webgl/06-颜色与纹理/images/erha3.jpg'),
  ])
  images.pot = pot
  images.npot = npot
  loaded = true
  drawVariant(activeLabel.value)
}

function drawVariant(label: string) {
  if (!gl || !loaded) return
  const v = VARIANTS.find((x) => x.label === label)
  const img = v ? images[v.img] : null
  if (!v || !img) return

  // UV 数据随变体重传
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, quadData(v.uvMax), gl.STATIC_DRAW)

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
  if (v.mipmap) {
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  const wrap = v.wrap >= 0 ? (gl as any)[WRAP_MAP[v.wrap]] : gl.CLAMP_TO_EDGE
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
  const minFilter = v.minFilter >= 0 ? (gl as any)[MINFILTER_MAP[v.minFilter]] : gl.LINEAR
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, sourceSize)
}

function switchVariant(label: string) {
  if (label === activeLabel.value) return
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
