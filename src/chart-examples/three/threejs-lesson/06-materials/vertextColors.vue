<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.4, 5.4]"
    :camera-look-at="[0, 0.1, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 40 }"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <div class="vc-hud">
        <div class="vc-kicker">VERTEX COLORS</div>
        <div class="vc-title">顶点色 · HSL 映射</div>
        <div class="vc-stats">
          <span>顶点 <b>{{ stats.vertices }}</b></span>
          <span>三角面 <b>{{ stats.faces }}</b></span>
        </div>
        <div class="vc-legend">
          <span><i class="swatch a" />色相环</span>
          <span><i class="swatch b" />高度</span>
          <span><i class="swatch c" />片元插值</span>
        </div>
      </div>
      <div
        class="example-info"
        v-html="infoHtml"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { reactive, onUnmounted } from 'vue'
import ExampleScene from '../../ExampleScene.vue'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

const stats = reactive({ vertices: 0, faces: 0 })

const infoHtml =
  '<a href="https://threejs.org/examples/#webgl_geometry_colors" target="_blank" rel="noopener">three.js</a> - vertex colors<br/>顶点属性里的 color 会由片元阶段自动插值；这里把色相环和高度混成 HSL，再写回每个顶点。'

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x060a14)
  scene.fog = new THREE.Fog(0x060a14, 10, 28)
  if (controls) {
    controls.target.set(0, 0.1, 0)
    controls.update()
  }

  const ambient = new THREE.AmbientLight(0x8197ff, 0.45)
  scene.add(ambient)

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6)
  keyLight.position.set(4, 7, 6)
  keyLight.castShadow = true
  keyLight.shadow.camera.left = -6
  keyLight.shadow.camera.right = 6
  keyLight.shadow.camera.top = 6
  keyLight.shadow.camera.bottom = -6
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 24
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)

  const rimLight = new THREE.PointLight(0x22d3ee, 12, 18, 2)
  rimLight.position.set(-4, 2, -4)
  scene.add(rimLight)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.92, metalness: 0.08 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -2.3
  floor.receiveShadow = true
  scene.add(floor)

  const grid = new THREE.GridHelper(18, 18, 0x224666, 0x112331)
  grid.position.y = -2.28
  const gridMaterial = grid.material as THREE.Material
  gridMaterial.transparent = true
  gridMaterial.opacity = 0.38
  scene.add(grid)

  // 低多边形二十面体：面少、颜色插值明显，适合观察顶点色而不是被贴图盖住。
  const radius = 1.35
  const geometry = new THREE.IcosahedronGeometry(radius, 1)
  geometry.computeVertexNormals()

  const positions = geometry.attributes.position
  const colors = new Float32Array(positions.count * 3)
  const colorAttribute = new THREE.BufferAttribute(colors, 3)
  geometry.setAttribute('color', colorAttribute)
  const color = new THREE.Color()

  const applyColors = (hueShift = 0) => {
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i) / radius
      const y = positions.getY(i) / radius
      const angle = Math.atan2(positions.getZ(i), x) / (Math.PI * 2) + 0.5
      const height = (y + 1) * 0.5
      const hue = (angle * 0.72 + height * 0.28 + hueShift + 1) % 1
      color.setHSL(hue, 0.82, 0.56)
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    }
    colorAttribute.needsUpdate = true
  }
  applyColors(0)

  const objectGroup = new THREE.Group()
  objectGroup.rotation.x = 0.18
  scene.add(objectGroup)

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.06,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  objectGroup.add(mesh)

  const wire = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      wireframe: true,
      color: 0x9fc7ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  )
  wire.scale.setScalar(1.002)
  objectGroup.add(wire)

  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xffffff,
      vertexColors: true,
      size: 0.055,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
    })
  )
  objectGroup.add(points)

  const triangleCount = geometry.index ? geometry.index.count / 3 : positions.count / 3
  stats.vertices = positions.count
  stats.faces = Math.round(triangleCount)

  const params = {
    hueShift: 0,
    speed: 0.35,
    wireframe: true,
    points: true,
  }
  gui = new GUI({ title: '顶点颜色' })
  gui.add(params, 'hueShift', -0.5, 0.5, 0.01).name('色相偏移').onChange((value: number) => {
    applyColors(value)
  })
  gui.add(params, 'speed', 0, 1.5, 0.05).name('旋转速度')
  gui.add(params, 'wireframe').name('线框').onChange((value: boolean) => {
    wire.visible = value
  })
  gui.add(params, 'points').name('顶点云').onChange((value: boolean) => {
    points.visible = value
  })

  ctx.addUpdateCallback((delta: number) => {
    objectGroup.rotation.y += delta * params.speed
    objectGroup.rotation.x = 0.18 + Math.sin(performance.now() * 0.0004) * 0.06
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>

<style scoped>
.vc-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 214px;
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

.vc-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.vc-title {
  margin-top: 3px;
  color: #f8fafc;
  font-size: 18px;
}

.vc-stats {
  display: flex;
  gap: 14px;
  margin-top: 8px;
  color: #94a3b8;
  font-size: 9px;
}

.vc-stats b {
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
}

.vc-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 9px;
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #94a3b8;
  font-size: 9px;
}

.vc-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.swatch {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.swatch.a {
  background: #22d3ee;
}

.swatch.b {
  background: #f472b6;
}

.swatch.c {
  background: #fbbf24;
}

@media (max-width: 720px) {
  .vc-hud {
    display: none;
  }
}
</style>
