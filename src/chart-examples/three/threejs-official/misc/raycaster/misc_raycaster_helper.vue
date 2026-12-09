<template>
  <ExampleScene
    camera="perspective"
    antialias
    :camera-position="[0, 2.2, 8.5]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 52, near: 0.1, far: 120 }"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <div class="ray-hud">
        <div class="ray-kicker">RAYCASTER HELPER</div>
        <div class="ray-count">
          <b>{{ hitCount }}</b><span>/ {{ totalCount }}</span>
        </div>
        <div class="ray-label">当前射线命中胶囊</div>
        <div class="ray-hint">移动鼠标平移射线原点</div>
      </div>
      <div
        class="example-info"
        v-html="infoHtml"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ExampleScene from '@three-examples/ExampleScene.vue'
import * as THREE from 'three'

const hitCount = ref(0)
const totalCount = ref(0)

const infoHtml =
  '<a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> - raycaster - helper<br/>射线保持 +X 方向，鼠标改变 origin 的 y / z；命中环显示 intersection.point。'

/**
 * 本地版 RaycasterHelper：只画一条射线和命中环，避免依赖 jsDelivr 上的外部包。
 * 环形标记使用对象池，移动鼠标时不会反复创建几何体。
 */
class RaycasterHelper extends THREE.Group {
  hits: Array<THREE.Intersection<THREE.Object3D>> = []

  private readonly line: THREE.Line
  private readonly linePositions: Float32Array
  private readonly beam: THREE.Mesh
  private readonly beamStart = new THREE.Vector3()
  private readonly beamEnd = new THREE.Vector3()
  private readonly beamDirection = new THREE.Vector3()
  private readonly rings: THREE.Mesh[]
  private readonly ringMaterial: THREE.MeshBasicMaterial
  private readonly raycaster: THREE.Raycaster
  private readonly camera: THREE.Camera

  constructor(raycaster: THREE.Raycaster, camera: THREE.Camera, poolSize = 12) {
    super()

    this.raycaster = raycaster
    this.camera = camera

    this.linePositions = new Float32Array(6)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3))
    this.line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
      })
    )
    this.line.frustumCulled = false
    this.line.renderOrder = 20
    this.add(this.line)

    // WebGL 的 1px 线在深色地面上几乎不可见，用一根极细圆柱作为射线光束。
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 1, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.48,
        depthTest: false,
        depthWrite: false,
      })
    )
    this.beam.renderOrder = 20
    this.add(this.beam)

    this.ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    })
    const ringGeometry = new THREE.RingGeometry(0.12, 0.2, 24)
    this.rings = []
    for (let i = 0; i < poolSize; i++) {
      const ring = new THREE.Mesh(ringGeometry, this.ringMaterial)
      ring.visible = false
      ring.renderOrder = 21
      this.add(ring)
      this.rings.push(ring)
    }
  }

  update(): void {
    const ray = this.raycaster.ray
    ray.at(0, this.beamStart)
    ray.at(this.raycaster.far, this.beamEnd)

    this.linePositions[0] = this.beamStart.x
    this.linePositions[1] = this.beamStart.y
    this.linePositions[2] = this.beamStart.z
    this.linePositions[3] = this.beamEnd.x
    this.linePositions[4] = this.beamEnd.y
    this.linePositions[5] = this.beamEnd.z
    this.line.geometry.attributes.position.needsUpdate = true

    // 圆柱默认沿 +Y，旋转到射线方向并按长度缩放，避免另建 TubeGeometry。
    this.beamDirection.copy(this.beamEnd).sub(this.beamStart)
    const length = this.beamDirection.length()
    this.beam.position.copy(this.beamStart).add(this.beamEnd).multiplyScalar(0.5)
    this.beam.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      this.beamDirection.normalize()
    )
    this.beam.scale.set(1, length, 1)

    this.rings.forEach((ring, index) => {
      const hit = this.hits[index]
      if (!hit) {
        ring.visible = false
        return
      }
      ring.visible = true
      ring.position.copy(hit.point)
      // RingGeometry 的法线是 +Z，lookAt 相机后正面朝向屏幕。
      ring.lookAt(this.camera.position)
      ring.scale.setScalar(1 + index * 0.015)
    })
  }
}

function onReady(__stage: any) {
  const scene = __stage.scene as THREE.Scene
  const camera = __stage.camera as THREE.PerspectiveCamera
  const controls = __stage.controls

  scene.background = new THREE.Color(0x05070d)
  scene.fog = new THREE.Fog(0x05070d, 8, 28)

  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  const ambient = new THREE.AmbientLight(0x8fb7ff, 0.55)
  scene.add(ambient)

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.6)
  keyLight.position.set(4, 8, 6)
  keyLight.castShadow = true
  keyLight.shadow.camera.left = -8
  keyLight.shadow.camera.right = 8
  keyLight.shadow.camera.top = 8
  keyLight.shadow.camera.bottom = -8
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 30
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)

  const rimLight = new THREE.PointLight(0x22d3ee, 10, 30, 2)
  rimLight.position.set(-5, 2, -4)
  scene.add(rimLight)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshStandardMaterial({ color: 0x0a1424, roughness: 0.9, metalness: 0.1 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -2.15
  floor.receiveShadow = true
  scene.add(floor)

  const grid = new THREE.GridHelper(28, 28, 0x24506e, 0x132838)
  grid.position.y = -2.12
  const gridMaterial = grid.material as THREE.Material
  gridMaterial.transparent = true
  gridMaterial.opacity = 0.55
  scene.add(grid)

  const capsuleGeometry = new THREE.CapsuleGeometry(0.42, 0.9, 6, 20)
  const capsuleLayouts: Array<[number, number, number]> = [
    [-2.6, 0.35, 0],
    [-1.3, -0.35, 0.15],
    [0, 0.25, 0],
    [1.3, -0.35, 0.15],
    [2.6, 0.35, 0],
    [-0.65, 1.1, -0.6],
    [0.65, 1.1, -0.6],
    [0, -0.95, -0.55],
  ]
  const palette = [0x38bdf8, 0x818cf8, 0xf472b6, 0xfacc15, 0x34d399, 0xfb923c, 0xe879f9, 0x60a5fa]

  const capsules: THREE.Mesh[] = []
  capsuleLayouts.forEach(([x, y, z], index) => {
    const color = palette[index % palette.length]
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.1,
      roughness: 0.24,
      metalness: 0.35,
    })
    const capsule = new THREE.Mesh(capsuleGeometry, material)
    capsule.position.set(x, y, z)
    capsule.castShadow = true
    capsule.receiveShadow = true
    capsule.userData.baseY = y
    capsule.userData.phase = index * 0.8
    scene.add(capsule)
    capsules.push(capsule)
  })
  totalCount.value = capsules.length

  const raycaster = new THREE.Raycaster()
  raycaster.near = 0
  raycaster.far = 12
  const helper = new RaycasterHelper(raycaster, camera)
  scene.add(helper)

  // 指针只平移射线 origin，方向固定为 +X，这样射线在屏幕上始终是一条可见的线。
  const restPointer = new THREE.Vector2(0, 0.15)
  const pointer = restPointer.clone()
  const updatePointer = (event: PointerEvent) => {
    const container = __stage.container as HTMLElement | null
    if (!container) return
    const rect = container.getBoundingClientRect()
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  }
  const resetPointer = () => pointer.copy(restPointer)
  __stage.listen(__stage.container, 'pointermove', updatePointer)
  __stage.listen(__stage.container, 'pointerleave', resetPointer)

  const rayOrigin = new THREE.Vector3()
  const rayDirection = new THREE.Vector3(1, 0, 0)

  const defaultEmissive = 0.1
  const hoverEmissive = 1.1

  __stage.addUpdateCallback((_delta: number, elapsed: number) => {
    capsules.forEach((capsule) => {
      const material = capsule.material as THREE.MeshStandardMaterial
      material.emissiveIntensity = defaultEmissive
      capsule.position.y =
        (capsule.userData.baseY as number) +
        Math.sin(elapsed * 1.1 + (capsule.userData.phase as number)) * 0.16
      capsule.rotation.z =
        Math.sin(elapsed * 0.35 + (capsule.userData.phase as number)) * 0.18
    })

    rayOrigin.set(-6, pointer.y * 1.4, pointer.x * 1.4)
    raycaster.set(rayOrigin, rayDirection)
    helper.hits = raycaster.intersectObjects(capsules, false)
    helper.update()

    helper.hits.forEach((hit) => {
      const material = (hit.object as THREE.Mesh).material as THREE.MeshStandardMaterial
      material.emissiveIntensity = hoverEmissive
    })
    if (hitCount.value !== helper.hits.length) {
      hitCount.value = helper.hits.length
    }
  })
}
</script>

<style scoped>
.ray-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 190px;
  padding: 10px 12px 11px;
  color: #dbeafe;
  background: rgba(8, 15, 28, 0.72);
  border: 1px solid rgba(96, 165, 250, 0.24);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
  pointer-events: none;
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
}

.ray-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.ray-count {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-top: 4px;
  line-height: 1;
}

.ray-count b {
  color: #f8fafc;
  font-size: 27px;
  font-weight: 500;
}

.ray-count span {
  color: #64748b;
  font-size: 12px;
}

.ray-label {
  margin-top: 4px;
  color: #cbd5e1;
  font-size: 10px;
}

.ray-hint {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #64748b;
  font-size: 9px;
}

@media (max-width: 720px) {
  .ray-hud {
    display: none;
  }
}
</style>
