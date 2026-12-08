<!--
  合并示例：Canvas 像素处理（吸收 mygrapics/pixels 9 条滤镜课时）
  原条目：index1/index2（灰度化两种写法）/ index2-2（色彩矩阵）/ index2-3（高斯模糊）/
          index3（灰度渐显动画）/ index4（组合滤镜）/ index5（光照贴图叠加）/
          index6（混合贴图采样）/ index7（径向渐隐遮罩）
  同一 getImageData 管线，效果即像素变换函数。原始ImageData 常驻内存，
  切换效果时从原始数据重放，避免累积变换。
-->
<template>
  <div class="merged-root">
    <canvas ref="canvasRef"></canvas>
    <div class="mode-bar">
      <button
        v-for="e in EFFECTS"
        :key="e.label"
        class="mode-pill"
        :class="{ active: e.label === activeLabel }"
        type="button"
        @click="applyEffect(e.label)"
      >
        {{ e.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { loadImage, getImageData, traverse, gaussianBlur, getPixel, getPixelXY } from '@webgl-examples/jsm-compat/mygrapics/pixels/lib/util.js'
import { transformColor, grayscale, saturate, contrast, brightness } from '@webgl-examples/jsm-compat/mygrapics/pixels/lib/color-matrix.js'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'
const { raf, cancelRaf } = useGraphicsRuntime()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const activeLabel = ref('灰度化')
const context = ref<CanvasRenderingContext2D | null>(null)

let original: ImageData | null = null // 原始像素快照，切换效果时重放
let animRaf: number | null = null
const imgDataCache = new Map<string, ImageData>()

async function assetImageData(src: string): Promise<ImageData> {
  if (!imgDataCache.has(src)) {
    const img = await loadImage(src)
    imgDataCache.set(src, getImageData(img as HTMLImageElement))
  }
  return imgDataCache.get(src)!
}

const EFFECTS = [
  { label: '灰度化', run: effectGrayscale },
  { label: '色彩矩阵', run: effectColorMatrix },
  { label: '高斯模糊', run: effectBlur },
  { label: '灰度渐显', run: effectGrayscaleAnim },
  { label: '组合滤镜', run: effectCombo },
  { label: '光照叠加', run: effectLightBlend },
  { label: '混合采样', run: effectTextureBlend },
  { label: '径向渐隐', run: effectRadialFade },
]

function effectGrayscale(target: CanvasRenderingContext2D, data: ImageData) {
  // 0.212/0.714/0.074 加权灰度（原 index1/index2 两种写法同一公式）
  traverse(data, ({ r, g, b, a }: any) => {
    const v = 0.212 * r + 0.714 * g + 0.074 * b
    return [v, v, v, a]
  })
  target.putImageData(data, 0, 0)
}

function effectColorMatrix(target: CanvasRenderingContext2D, data: ImageData) {
  traverse(data, ({ r, g, b, a }: any) => transformColor([r, g, b, a], grayscale(0.5), saturate(1.4), contrast(1.15), brightness(1.1)))
  target.putImageData(data, 0, 0)
}

function effectBlur(target: CanvasRenderingContext2D, data: ImageData) {
  gaussianBlur(data.data, data.width, data.height)
  target.putImageData(data, 0, 0)
}

function effectGrayscaleAnim(target: CanvasRenderingContext2D, data: ImageData) {
  let percent = 0
  function update() {
    const frame = new ImageData(new Uint8ClampedArray(data.data), data.width, data.height)
    traverse(frame, ({ r, g, b, a }: any) => transformColor([r, g, b, a], grayscale(percent)))
    target.putImageData(frame, 0, 0)
    percent += 0.05
    if (percent <= 1) animRaf = raf(update)
  }
  update()
}

function effectCombo(target: CanvasRenderingContext2D, data: ImageData) {
  gaussianBlur(data.data, data.width, data.height, 4)
  traverse(data, ({ r, g, b, a }: any) => transformColor([r, g, b, a], grayscale(0.5), saturate(1.2), contrast(1.1), brightness(1.2)))
  target.putImageData(data, 0, 0)
}

async function effectLightBlend(target: CanvasRenderingContext2D, data: ImageData) {
  // 光照贴图 alpha 驱动亮度/饱和度矩阵（原 index5 公式）
  const light = await assetImageData('/mygrapics/pixels/assets/sunlight.png')
  traverse(data, ({ r, g, b, a, index }: any) => {
    const tex = getPixel(light, index)
    return transformColor([r, g, b, a], brightness(1 + 0.7 * tex[3]), saturate(2 - tex[3]))
  })
  target.putImageData(data, 0, 0)
}

async function effectTextureBlend(target: CanvasRenderingContext2D, data: ImageData) {
  // 第二张贴图灰度驱动亮度、抬饱和（原 index6 公式）
  const tex = await assetImageData('/mygrapics/pixels/assets/explode.jpg')
  traverse(data, ({ r, g, b, a, x, y }: any) => {
    const c = getPixelXY(tex, x, y)
    const e = 0.212 * c[0] + 0.714 * c[1] + 0.074 * c[2]
    return transformColor([r, g, b, a], brightness(0.3 + e), saturate(1.5))
  })
  target.putImageData(data, 0, 0)
}

function effectRadialFade(target: CanvasRenderingContext2D, data: ImageData) {
  // 以画布中心为原点的 alpha 径向衰减（原 index7）
  traverse(data, ({ r, g, b, a, x, y }: any) => {
    const d = Math.hypot(x - 0.5, y - 0.5)
    return [r, g, b, a * Math.max(0, 1.0 - 2 * d)]
  })
  target.putImageData(data, 0, 0)
}

async function applyEffect(label: string) {
  if (!original || !context.value) return
  if (animRaf != null) {
    cancelRaf(animRaf)
    animRaf = null
  }
  activeLabel.value = label
  const effect = EFFECTS.find((e) => e.label === label)
  if (!effect) return
  // 工作副本：从原始快照重放，避免效果叠加
  const work = new ImageData(new Uint8ClampedArray(original.data), original.width, original.height)
  await effect.run(context.value, work)
}

onMounted(async () => {
  const canvas = canvasRef.value
  if (!canvas) return
  context.value = canvas.getContext('2d')
  const img = (await loadImage('/mygrapics/pixels/assets/girl1.jpg')) as HTMLImageElement
  original = getImageData(img)
  canvas.width = original.width
  canvas.height = original.height
  applyEffect(activeLabel.value)
})
</script>

<style scoped>
.merged-root {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
}

.merged-root canvas {
  max-width: 92%;
  max-height: 88%;
  object-fit: contain;
}

.mode-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 80%;
}

.mode-pill {
  padding: 4px 10px;
  border: 1px solid rgba(0, 0, 0, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #333;
  font-size: 12px;
  cursor: pointer;
}

.mode-pill.active {
  background: #222;
  border-color: transparent;
  color: #fff;
}
</style>
