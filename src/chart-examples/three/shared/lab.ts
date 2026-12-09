import * as THREE from 'three'

let dustTexture: THREE.CanvasTexture | null = null

/** 圆形 alpha 贴图；PointsMaterial 默认方形点，在暗背景里会露出小方块。 */
function getDustTexture(): THREE.CanvasTexture {
  if (dustTexture) return dustTexture

  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 16
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(8, 8, 0, 8, 8, 8)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)')
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 16, 16)
  }

  dustTexture = new THREE.CanvasTexture(canvas)
  dustTexture.colorSpace = THREE.SRGBColorSpace
  return dustTexture
}

export interface DustFieldOptions {
  count?: number
  radius?: number
  color?: THREE.ColorRepresentation
  size?: number
  opacity?: number
}

/** 轻量背景尘埃，给暗色示例补空间层次；不影响主体交互。 */
export function addDustField(scene: THREE.Scene, options: DustFieldOptions = {}): THREE.Points {
  const {
    count = 500,
    radius = 18,
    color = 0x5a8cff,
    size = 0.03,
    opacity = 0.38,
  } = options

  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const distance = radius * 0.4 + Math.random() * radius
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * distance
    positions[i * 3 + 1] = Math.cos(phi) * distance * 0.7
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * distance
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({
    color,
    map: getDustTexture(),
    size,
    transparent: true,
    opacity,
    alphaTest: 0.02,
    depthWrite: false,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  return points
}

export interface StudioFloorOptions {
  y?: number
  size?: number
  color?: THREE.ColorRepresentation
  gridColor?: THREE.ColorRepresentation
  gridSecondary?: THREE.ColorRepresentation
  gridOpacity?: number
}

/** 深色地台 + 网格，适合材质/灯光/几何类示例。 */
export function addStudioFloor(
  scene: THREE.Scene,
  options: StudioFloorOptions = {}
): { floor: THREE.Mesh; grid: THREE.GridHelper } {
  const {
    y = -2.2,
    size = 28,
    color = 0x0a1220,
    gridColor = 0x1d4f6b,
    gridSecondary = 0x0d2331,
    gridOpacity = 0.36,
  } = options

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.08 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = y
  floor.receiveShadow = true
  scene.add(floor)

  const grid = new THREE.GridHelper(size, Math.round(size), gridColor, gridSecondary)
  grid.position.y = y + 0.02
  const material = grid.material as THREE.Material
  material.transparent = true
  material.opacity = gridOpacity
  scene.add(grid)

  return { floor, grid }
}

/** 舞台尺寸优先取容器，避免把窗口尺寸写进示例。 */
export function getStageSize(ctx: any): { width: number; height: number } {
  return {
    width: ctx.size?.value?.width || ctx.container?.clientWidth || window.innerWidth,
    height: ctx.size?.value?.height || ctx.container?.clientHeight || window.innerHeight,
  }
}
