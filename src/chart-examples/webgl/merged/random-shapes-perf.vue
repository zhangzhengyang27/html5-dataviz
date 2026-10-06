<!--
  合并示例：Canvas2D 随机图形渲染性能（吸收 graphics/performance_canvas 8 条策略课时）
  原条目：random-shapes（基线）/ random-shapes-cache（离屏缓存）/ random-shapes-path2d
  （Path2D）/ random-shapes-filter（滤镜）/ random-shapes-filter-pass（滤镜合成）/
  layers（分层）/ random-shapes-worker（Worker 离屏）/ random-shapes-optimized（综合）
  每帧绘制 1000 个随机多边形；切换条换渲染策略，右上角实时 FPS 对比各策略开销。
  Worker 策略会 transferControlToOffscreen，切换进出该策略时重建 canvas 元素。
-->
<template>
  <div class="merged-root">
    <canvas ref="canvasRef" width="600" height="600"></canvas>
    <div class="mode-bar">
      <button
        v-for="v in STRATEGIES"
        :key="v.label"
        class="mode-pill"
        :class="{ active: v.label === activeLabel }"
        type="button"
        @click="switchStrategy(v.label)"
      >
        {{ v.label }}
      </button>
    </div>
    <div class="fps-badge">{{ fps }} FPS</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const activeLabel = ref('基线')
const fps = ref(0)

const TAU = Math.PI * 2
const COUNT = 1000
const SHAPE_TYPES = [3, 4, 5, 6, -1] // -1 表示圆

let rafId: number | null = null
let worker: Worker | null = null

function regularShape(x: number, y: number, r: number, edges: number): number[][] {
  const points: number[][] = []
  const delta = TAU / edges
  for (let i = 0; i < edges; i++) {
    const theta = i * delta
    points.push([x + r * Math.sin(theta), y + r * Math.cos(theta)])
  }
  return points
}

function pathShape(context: CanvasRenderingContext2D, points: number[][]) {
  context.fillStyle = 'red'
  context.strokeStyle = 'black'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(points[0][0], points[0][1])
  for (let i = 1; i < points.length; i++) context.lineTo(points[i][0], points[i][1])
  context.closePath()
  context.stroke()
  context.fill()
}

function circleShape(context: CanvasRenderingContext2D, x: number, y: number) {
  context.fillStyle = 'red'
  context.strokeStyle = 'black'
  context.lineWidth = 2
  context.beginPath()
  context.arc(x, y, 10, 0, TAU)
  context.stroke()
  context.fill()
}

// 每帧随机取一个形状类型，返回 [type, x, y]
function randomPlacement(): [number, number, number] {
  return [
    SHAPE_TYPES[Math.floor(Math.random() * SHAPE_TYPES.length)],
    Math.random() * 600,
    Math.random() * 600,
  ]
}

/* ── 策略实现（移植自各原条目） ────────────────────────────────────────── */

// 基线：每帧逐形状重算路径（圆用 100 边形近似，同原 random-shapes）
function strategyBaseline(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < COUNT; i++) {
      const [type, x, y] = randomPlacement()
      pathShape(ctx, regularShape(x, y, 10, type === -1 ? 100 : type))
    }
    rafId = requestAnimationFrame(draw)
  }
  draw()
}

// 综合：路径重算 + 圆走 arc 快捷分支（同原 random-shapes-optimized）
function strategyOptimized(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < COUNT; i++) {
      const [type, x, y] = randomPlacement()
      if (type > 0) pathShape(ctx, regularShape(x, y, 10, type))
      else circleShape(ctx, x, y)
    }
    rafId = requestAnimationFrame(draw)
  }
  draw()
}

// 离屏缓存：5 种形状预渲染成 20×20 精灵，每帧 drawImage
function createSprites(): OffscreenCanvas[] {
  return SHAPE_TYPES.map((type) => {
    const sprite = new OffscreenCanvas(20, 20)
    const c = sprite.getContext('2d')!
    if (type > 0) pathShape(c as unknown as CanvasRenderingContext2D, regularShape(10, 10, 10, type))
    else circleShape(c as unknown as CanvasRenderingContext2D, 10, 10)
    return sprite
  })
}

function strategyCache(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  const sprites = createSprites()
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < COUNT; i++) {
      const sprite = sprites[Math.floor(Math.random() * sprites.length)]
      ctx.drawImage(sprite, Math.random() * canvas.width, Math.random() * canvas.height)
    }
    rafId = requestAnimationFrame(draw)
  }
  draw()
}

// Path2D：路径对象复用，避免每帧重算顶点
function strategyPath2d(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  const shapes = SHAPE_TYPES.map((type) => {
    if (type > 0) {
      const p = new Path2D()
      const points = regularShape(10, 10, 10, type)
      p.moveTo(points[0][0], points[0][1])
      for (let i = 1; i < points.length; i++) p.lineTo(points[i][0], points[i][1])
      p.closePath()
      return p
    }
    const p = new Path2D()
    p.arc(10, 10, 10, 0, TAU)
    return p
  })
  ctx.fillStyle = 'red'
  ctx.strokeStyle = 'black'
  ctx.lineWidth = 2
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < COUNT; i++) {
      const shape = shapes[Math.floor(Math.random() * shapes.length)]
      ctx.save()
      ctx.translate(Math.random() * canvas.width, Math.random() * canvas.height)
      ctx.fill(shape)
      ctx.stroke(shape)
      ctx.restore()
    }
    rafId = requestAnimationFrame(draw)
  }
  draw()
}

// 滤镜：缓存 + ctx.filter 逐形状模糊（开销大，作对比基线）
function strategyFilter(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  const sprites = createSprites()
  ctx.filter = 'blur(5px)'
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < COUNT; i++) {
      const sprite = sprites[Math.floor(Math.random() * sprites.length)]
      ctx.drawImage(sprite, Math.random() * canvas.width, Math.random() * canvas.height)
    }
    rafId = requestAnimationFrame(draw)
  }
  draw()
}

// 滤镜合成：模糊在离屏画布做一次，每帧仅一次 drawImage 回主画布
function strategyFilterPass(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  const sprites = createSprites()
  const ofc = new OffscreenCanvas(canvas.width, canvas.height)
  const octx = ofc.getContext('2d')!
  octx.filter = 'blur(5px)'
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    octx.clearRect(0, 0, ofc.width, ofc.height)
    for (let i = 0; i < COUNT; i++) {
      const sprite = sprites[Math.floor(Math.random() * sprites.length)]
      octx.drawImage(sprite, Math.random() * ofc.width, Math.random() * ofc.height)
    }
    ctx.drawImage(ofc, 0, 0)
    rafId = requestAnimationFrame(draw)
  }
  draw()
}

// 分层：静态背景画一次，前景位图独立层位移动画
async function strategyLayers(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
  // 背景层：2000 个静态三角形一次性画入离屏，每帧贴回
  const bg = new OffscreenCanvas(canvas.width, canvas.height)
  const bgCtx = bg.getContext('2d')!
  bgCtx.fillStyle = '#ed7'
  const tri = new Path2D('M0,0L0,10L8.66,5z')
  for (let i = 0; i < 2000; i++) {
    bgCtx.save()
    bgCtx.translate(Math.random() * bg.width, Math.random() * bg.height)
    bgCtx.fill(tri)
    bgCtx.restore()
  }

  const img = new Image()
  img.src = '/graphics/assets/external/t015b85b72445154fe0.png'
  await new Promise((resolve) => {
    img.onload = resolve
    img.onerror = resolve
  })

  function draw(t: number) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bg, 0, 0)
    const p = (t % 3000) / 3000
    const x = canvas.width * p
    const y = 0.1 * canvas.height * Math.sin(3 * Math.PI * p)
    ctx.drawImage(img, x, y)
    rafId = requestAnimationFrame(draw)
  }
  rafId = requestAnimationFrame(draw)
}

// Worker：transferControlToOffscreen，绘制全部移交 worker 线程（复用原 public worker 脚本）
function strategyWorker(canvas: HTMLCanvasElement) {
  worker = new Worker('/graphics/performance_canvas/random_shapes_worker.js')
  const ofc = canvas.transferControlToOffscreen()
  worker.postMessage({ canvas: ofc, type: 'init' }, [ofc])
}

/* ── 策略注册与切换 ──────────────────────────────────────────────────────── */

const STRATEGIES = [
  { label: '基线', run: strategyBaseline },
  { label: '离屏缓存', run: strategyCache },
  { label: 'Path2D', run: strategyPath2d },
  { label: '滤镜', run: strategyFilter },
  { label: '滤镜合成', run: strategyFilterPass },
  { label: '分层', run: strategyLayers },
  { label: 'Worker', run: null }, // 特殊：接管整个 canvas
  { label: '综合', run: strategyOptimized },
]

let ctx: CanvasRenderingContext2D | null = null
let canvas: HTMLCanvasElement | null = null
// Worker 策略 transferControlToOffscreen 后旧 canvas 永久失控，切走时需换新
let transferred = false
let frames = 0
let fpsTimer = 0
let fpsRaf = 0

function stopCurrent() {
  if (rafId != null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  if (worker) {
    worker.terminate()
    worker = null
  }
}

function replaceCanvas(): HTMLCanvasElement {
  const fresh = canvas!.cloneNode() as HTMLCanvasElement
  canvas!.replaceWith(fresh)
  canvas = fresh
  ctx = fresh.getContext('2d')
  transferred = false
  return fresh
}

function startStrategy(label: string) {
  stopCurrent()
  if (!canvas) return
  const entry = STRATEGIES.find((s) => s.label === label)
  if (!entry) return
  if (label === 'Worker') {
    if (!transferred) replaceCanvas()
    transferred = true
    strategyWorker(canvas)
    return
  }
  if (transferred) replaceCanvas()
  ctx!.filter = 'none'
  entry.run!(ctx!, canvas)
}

function switchStrategy(label: string) {
  if (label === activeLabel.value) return
  activeLabel.value = label
  startStrategy(label)
}

function measureFps(now: number) {
  frames++
  if (!fpsTimer) fpsTimer = now
  if (now - fpsTimer >= 1000) {
    fps.value = frames
    frames = 0
    fpsTimer = now
  }
  fpsRaf = requestAnimationFrame(measureFps)
}

onMounted(() => {
  canvas = canvasRef.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  startStrategy(activeLabel.value)
  fpsRaf = requestAnimationFrame(measureFps)
})

onUnmounted(() => {
  stopCurrent()
  cancelAnimationFrame(fpsRaf)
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
  background: #fff;
}

.merged-root canvas {
  max-width: 100%;
  max-height: 100%;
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
  border: 1px solid rgba(0, 0, 0, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  color: #333;
  font-size: 12px;
  cursor: pointer;
}

.mode-pill.active {
  background: #222;
  border-color: transparent;
  color: #fff;
}

.fps-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 10;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.65);
  color: #7f7;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
</style>
