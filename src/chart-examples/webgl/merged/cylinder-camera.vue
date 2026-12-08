<!--
  合并示例：圆柱场景的投影与相机（吸收 mygrapics/3d-camera 3 条课时）
  原条目：cylinder-ortho（正交投影）/ cylinder-perspective（透视投影）/
          cylinder-3d-camera（相机控制）
  三条课时同一 GlRenderer 圆柱几何（顶盖+侧面+ Lambert 侧光），仅投影矩阵与
  相机控制不同。此处合并为正交/透视切换 + 拖拽轨道相机（方位角/仰角球面定位）。
-->
<template>
  <div ref="rootRef" class="merged-root">
    <canvas width="512" height="512"></canvas>
    <div class="mode-bar">
      <button
        v-for="p in PROJECTIONS"
        :key="p"
        class="mode-pill"
        :class="{ active: p === activeProjection }"
        type="button"
        @click="switchProjection(p)"
      >
        {{ p }}
      </button>
      <span class="hint">拖拽旋转视角</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Renderer as GlRenderer } from '@webgl-examples/jsm-compat/mygrapics/common/lib/ogl/core/Renderer.js'
import { Mat4 } from '@webgl-examples/jsm-compat/mygrapics/common/lib/math/Mat4.js'
import { ortho, perspective } from '@webgl-examples/jsm-compat/mygrapics/common/lib/math/functions/Mat4Func.js'
import { cross, subtract, normalize } from '@webgl-examples/jsm-compat/mygrapics/common/lib/math/functions/Vec3Func.js'
import { useGraphicsRuntime } from '@webgl-examples/composables/useGraphicsRuntime'
const { listenWindow } = useGraphicsRuntime()

const activeProjection = ref('透视')
const rootRef = ref<HTMLElement | null>(null)
const PROJECTIONS = ['透视', '正交']
let renderer: any = null

// 顶点/片元与圆柱几何照搬原课时（顶盖+侧面网格，侧面 Lambert 侧光）
const vertex = `
  attribute vec3 a_vertexPosition;
  attribute vec4 color;
  attribute vec3 normal;

  varying vec4 vColor;
  varying float vCos;
  uniform mat4 projectionMatrix;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat3 normalMatrix;

  const vec3 lightPosition = vec3(10, 0, 0);

  void main() {
    gl_PointSize = 1.0;
    vColor = color;
    vec4 pos = viewMatrix * modelMatrix * vec4(a_vertexPosition, 1.0);
    vec4 lp = viewMatrix * vec4(lightPosition, 1.0);
    vec3 invLight = lp.xyz - pos.xyz;
    vec3 norm = normalize(normalMatrix * normal);
    vCos = max(dot(normalize(invLight), norm), 0.0);
    gl_Position = projectionMatrix * pos;
  }
`

const fragment = `
  #ifdef GL_ES
  precision highp float;
  #endif

  uniform vec4 lightColor;
  varying vec4 vColor;
  varying float vCos;

  void main() {
    gl_FragColor.rgb = vColor.rgb + vCos * lightColor.a * lightColor.rgb;
    gl_FragColor.a = vColor.a;
  }
`

function cylinder(radius = 1.0, height = 1.0, segments = 30, colorCap = [0, 0, 1, 1], colorSide = [1, 0, 0, 1]) {
  const positions: any[] = []
  const cells: any[] = []
  const color: any[] = []
  const cap: any[][] = [[0, 0]]
  const h = 0.5 * height
  const normal: any[] = []

  for (let i = 0; i <= segments; i++) {
    const theta = (Math.PI * 2 * i) / segments
    cap.push([radius * Math.cos(theta), radius * Math.sin(theta)])
  }

  positions.push(...cap.map(([x, y]) => [x, y, -h]))
  normal.push(...cap.map(() => [0, 0, -1]))
  for (let i = 1; i < cap.length - 1; i++) cells.push([0, i, i + 1])
  cells.push([0, cap.length - 1, 1])

  let offset = positions.length
  positions.push(...cap.map(([x, y]) => [x, y, h]))
  normal.push(...cap.map(() => [0, 0, 1]))
  for (let i = 1; i < cap.length - 1; i++) cells.push([offset, offset + i, offset + i + 1])
  cells.push([offset, cap.length - 1, offset + 1])
  color.push(...positions.map(() => colorCap))

  const tmp1: any[] = []
  const tmp2: any[] = []
  offset = positions.length
  for (let i = 1; i < cap.length; i++) {
    const a = [...cap[i], h]
    const b = [...cap[i], -h]
    const nextIdx = i < cap.length - 1 ? i + 1 : 1
    const c = [...cap[nextIdx], -h]
    const d = [...cap[nextIdx], h]
    positions.push(a, b, c, d)
    const norm: any[] = []
    cross(norm, subtract(tmp1, b, a), subtract(tmp2, c, a))
    normalize(norm, norm)
    normal.push(norm, norm, norm, norm)
    color.push(colorSide, colorSide, colorSide, colorSide)
    cells.push([offset, offset + 1, offset + 2], [offset, offset + 2, offset + 3])
    offset += 4
  }

  return { positions, cells, color, normal }
}

function projectionMatrixFor(key: string) {
  if (key === 'ortho') return ortho([], -2, 2, -2, 2, -2, 2)
  return perspective([], (45 * Math.PI) / 180, 1, 0.1, 100)
}

// 轨道相机：方位角/仰角球面定位（透视原课时 eye=[0.5,0,0.5] 的泛化）
let azimuth = Math.PI / 4
let elevation = 0.35
let dragging = false
let lastX = 0
let lastY = 0

function updateCamera() {
  const r = 3
  const eye = [
    r * Math.cos(elevation) * Math.sin(azimuth),
    r * Math.sin(elevation),
    r * Math.cos(elevation) * Math.cos(azimuth),
  ]
  const m = new Mat4(
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    eye[0], eye[1], eye[2], 1,
  )
  m.lookAt(eye, [0, 0, 0], [0, 1, 0]).inverse()
  renderer.uniforms.viewMatrix = m
}

function applyProjection(key: string) {
  renderer.uniforms.projectionMatrix = projectionMatrixFor(key)
}

function switchProjection(p: string) {
  activeProjection.value = p
  if (renderer) applyProjection(p === '正交' ? 'ortho' : 'persp')
}

function bindDrag() {
  const canvasEl = rootRef.value!.querySelector('canvas') as HTMLCanvasElement
  const onDown = (e: MouseEvent) => {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
  }
  const onMove = (e: MouseEvent) => {
    if (!dragging) return
    azimuth -= (e.clientX - lastX) * 0.01
    elevation = Math.max(-1.4, Math.min(1.4, elevation + (e.clientY - lastY) * 0.01))
    lastX = e.clientX
    lastY = e.clientY
    updateCamera()
  }
  const onUp = () => {
    dragging = false
  }
  canvasEl.addEventListener('mousedown', onDown)
  listenWindow('mousemove', onMove)
  listenWindow('mouseup', onUp)
}

onMounted(() => {
  const canvasEl = rootRef.value!.querySelector('canvas') as HTMLCanvasElement
  renderer = new GlRenderer(canvasEl, { depth: true })
  const program = renderer.compileSync(fragment, vertex)
  renderer.useProgram(program)

  renderer.uniforms.lightColor = [1, 0, 0, 0.8]
  applyProjection('persp')
  updateCamera()

  const geometry = cylinder(0.5, 1.0, 30, [0, 0, 1, 1], [0.5, 0.5, 0.5, 1])
  renderer.setMeshData([
    {
      positions: geometry.positions,
      attributes: {
        color: geometry.color,
        normal: geometry.normal,
      },
      cells: geometry.cells,
    },
  ])
  renderer.render()

  bindDrag()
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

.mode-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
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

.hint {
  font-size: 11px;
  color: rgba(0, 0, 0, 0.45);
  margin-left: 4px;
}
</style>
