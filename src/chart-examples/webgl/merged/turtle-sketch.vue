<!--
  合并示例：海龟绘图笔迹集（吸收 graphics/sketch 10 条课时）
  原条目：index1-sketch ~ index10（同一 doodle 海龟库的 10 组笔迹脚本）
  十条课时引擎完全相同，仅笔迹命令序列不同（其中 IX≈II、X≈VII 为参数变体），
  且多张封面近空白（笔迹过短）。此处内联海龟引擎（可重置状态，原库为模块级
  单例无法复位），10 组笔迹脚本原样移植为切换项。
-->
<template>
  <div ref="rootRef" class="merged-root">
    <div class="stage"></div>
    <div class="mode-bar">
      <button
        v-for="s in SCRIPTS"
        :key="s.label"
        class="mode-pill"
        :class="{ active: s.label === activeLabel }"
        type="button"
        @click="runScript(s.label)"
      >
        {{ s.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const activeLabel = ref('彩虹旋转方')
const rootRef = ref<HTMLElement | null>(null)
let canvas: HTMLCanvasElement | null = null

/* ── 海龟引擎（移植自 curio sketch/lib/doodle.js，增加 reset） ─────────── */
type Command = { command: string; args: any }
let commandList: Command[] = []
const position = [0, 0]
const direction = [1, 0]

function rotate(deg: number) {
  const rad = (deg * Math.PI) / 180
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  const [x, y] = direction
  direction[0] = x * c + y * -s
  direction[1] = x * s + y * c
}

function pen(lineWidth: number, color = 'black') {
  commandList.push({ command: 'pen', args: { color, lineWidth } })
  put(position[0], position[1])
}

function put(x: number, y: number) {
  position[0] = x
  position[1] = y
  commandList.push({ command: 'put', args: { x, y } })
}

function left(deg: number) {
  rotate(deg)
}

function right(deg: number) {
  rotate(-deg)
}

function forward(length: number) {
  position[0] += length * direction[0]
  position[1] += length * direction[1]
  commandList.push({ command: 'forward', args: { x: position[0], y: position[1] } })
}

function render(parser: (commands: Command[]) => void) {
  parser([...commandList])
  commandList = []
}

function resetTurtle() {
  commandList = []
  position[0] = 0
  position[1] = 0
  direction[0] = 1
  direction[1] = 0
}

/* ── 10 组笔迹脚本（原样移植） ──────────────────────────────────────────── */

function scriptColorSquare() {
  pen(1, 'black')
  put(0, 0)
  forward(0.5)
  right(90)
  pen(2, 'red')
  forward(0.5)
  right(90)
  pen(3, 'blue')
  forward(0.5)
  right(90)
  pen(4, 'green')
  forward(0.5)
}

function scriptRainbowSquare() {
  for (let i = 0; i < 180; i++) {
    pen(1, `hsl(${2 * i},50%,50%)`)
    put(0, 0)
    forward(0.5)
    right(90)
    forward(0.5)
    right(90)
    forward(0.5)
    right(90)
    forward(0.5)
    right(90)
    right(2)
  }
}

function scriptKoch() {
  const dep = 5
  pen(1)
  function fractal(length: number, depth: number) {
    if (depth <= 0) return forward(length)
    const l = length / 3
    fractal(l, depth - 1)
    left(60)
    fractal(l, depth - 1)
    right(120)
    fractal(l, depth - 1)
    left(60)
    fractal(l, depth - 1)
  }
  left(60)
  fractal(0.8, dep)
}

function scriptStar() {
  const c = 1 / Math.cos((Math.PI * 18) / 180)
  pen(1)
  put(0, 0.5)
  right(72)
  for (let i = 0; i < 5; i++) {
    forward(c)
    right(144)
  }
}

function scriptCircle() {
  const radius = 0.5
  const theta = (0.5 * Math.PI) / 180
  const step = 2 * radius * Math.sin(theta)
  pen(1)
  put(0, radius)
  for (let i = 0; i < 360; i++) {
    forward(step)
    right(1)
  }
}

function scriptRainbowRects() {
  const r = 0.8
  for (let i = 0; i < 180; i++) {
    pen(1, `hsl(${2 * i},50%,50%)`)
    put(0, 0)
    right(-90)
    forward(0.5 * r)
    right(90)
    forward(0.5 * r)
    right(90)
    forward(r)
    right(90)
    forward(r)
    right(90)
    forward(r)
  }
}

function scriptTree(depth = 9) {
  pen(1, '#3a7')
  put(0, -1)
  left(90)
  forward(1)
  function tree(d: number) {
    const l = 0.1
    if (d <= 0) return
    forward(l)
    tree(d - 1)
    forward(-l)
    left(30)
    forward(l)
    tree(d - 1)
    forward(-l)
    right(60)
    forward(l)
    tree(d - 1)
    forward(-l)
    left(30)
    forward(-l)
  }
  tree(depth)
}

function scriptPolygon() {
  const radius = 0.5
  const edges = 200
  const angle = ((edges - 2) * 180) / edges
  const step = 2 * radius * Math.cos((Math.PI * angle) / 360)
  pen(1)
  put(0, radius)
  left(90 - 0.5 * angle)
  for (let i = 0; i < edges; i++) {
    right(180 - angle)
    forward(step)
  }
}

const SCRIPTS = [
  { label: '彩色方块', run: scriptColorSquare },
  { label: '彩虹旋转方', run: scriptRainbowSquare },
  { label: '科赫雪花', run: scriptKoch },
  { label: '五角星', run: scriptStar },
  { label: '圆周', run: scriptCircle },
  { label: '彩虹矩形阵', run: scriptRainbowRects },
  { label: '分形树', run: scriptTree },
  { label: '正多边形', run: scriptPolygon },
]

function drawCommands(commands: Command[]) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.lineCap = 'round'
  function project({ x, y }: { x: number; y: number }) {
    return {
      x: 0.5 * (x + 1) * canvas!.width,
      y: 0.5 * (1 - y) * canvas!.height,
    }
  }
  commands.forEach(({ command, args }, idx) => {
    if (command === 'pen') {
      if (idx > 0) ctx.stroke()
      ctx.strokeStyle = args.color
      ctx.lineWidth = args.lineWidth
      ctx.beginPath()
    } else if (command === 'put') {
      const { x, y } = project(args)
      ctx.moveTo(x, y)
    } else if (command === 'forward') {
      const { x, y } = project(args)
      ctx.lineTo(x, y)
    }
  })
  ctx.stroke()
}

function runScript(label: string) {
  const script = SCRIPTS.find((s) => s.label === label)
  if (!script) return
  activeLabel.value = label
  resetTurtle()
  script.run()
  render(drawCommands)
}

onMounted(() => {
  canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  rootRef.value!.querySelector('.stage')!.appendChild(canvas)
  runScript(activeLabel.value)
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
  background: #fafafa;
}

.stage {
  display: flex;
  align-items: center;
  justify-content: center;
}

.stage :deep(canvas) {
  max-width: 92%;
  max-height: 88%;
  background: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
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
