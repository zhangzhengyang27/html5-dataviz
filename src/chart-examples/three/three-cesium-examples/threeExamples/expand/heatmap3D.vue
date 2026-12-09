<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 10, 18]"
    :camera-look-at="[0, 3.2, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 60 }"
    :clear-color="0x03060d"
    shadow-map
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="HEATMAP 3D"
        title="三维热力 · 峰值地形"
        note="高斯热点叠加成高度场，颜色随高度从深蓝过渡到橙红；峰值位置对应热区。"
        :stats="[
          { label: '网格', value: '120 × 90' },
          { label: '热点', value: 3 },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function heatAt(x: number, y: number) {
  const peaks = [
    { x: -6, y: 2, amp: 4.2, spread: 4.6 },
    { x: 4, y: -4, amp: 5.2, spread: 3.2 },
    { x: 9, y: 6, amp: 3.0, spread: 3.8 },
  ]
  let value = 0
  for (const peak of peaks) {
    const dx = x - peak.x
    const dy = y - peak.y
    value += peak.amp * Math.exp(-(dx * dx + dy * dy) / (2 * peak.spread * peak.spread))
  }
  return value
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 22, 48)
  if (controls) {
    controls.target.set(0, 3.2, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.28))
  const keyLight = new THREE.DirectionalLight(0xfff0dd, 2.0)
  keyLight.position.set(6, 14, 10)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -20
  keyLight.shadow.camera.right = 20
  keyLight.shadow.camera.top = 20
  keyLight.shadow.camera.bottom = -20
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 48
  scene.add(keyLight)

  addStudioFloor(scene, { y: -0.7, size: 40, color: 0x07101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 320, radius: 22, color: 0x4f83ff, size: 0.04, opacity: 0.32 })

  const geometry = new THREE.PlaneGeometry(34, 26, 120, 90)
  const position = geometry.attributes.position
  const colors = new Float32Array(position.count * 3)
  const color = new THREE.Color()
  const cold = new THREE.Color(0x0a2a5b)
  const mid = new THREE.Color(0x0e7490)
  const warm = new THREE.Color(0xf59e0b)
  const hot = new THREE.Color(0xf43f5e)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const h = heatAt(x, y)
    position.setZ(i, h)
    const t = Math.min(1, Math.max(0, h / 5.2))
    if (t < 0.5) color.copy(cold).lerp(mid, t * 2)
    else if (t < 0.8) color.copy(mid).lerp(warm, (t - 0.5) / 0.3)
    else color.copy(warm).lerp(hot, (t - 0.8) / 0.2)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.12,
    flatShading: true,
  })
  const terrain = new THREE.Mesh(geometry, material)
  terrain.rotation.x = -Math.PI / 2
  terrain.position.y = 0.1
  terrain.castShadow = true
  terrain.receiveShadow = true
  scene.add(terrain)

  const wire = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    })
  )
  wire.rotation.copy(terrain.rotation)
  wire.position.copy(terrain.position).add(new THREE.Vector3(0, 0.02, 0))
  scene.add(wire)

  const params = {
    height: 1,
    spin: 0.16,
    showWire: true,
  }
  gui = new GUI({ title: '热力地形' })
  gui.add(params, 'height', 0.2, 2.2, 0.01).name('高度倍率').onChange((value: number) => {
    // 地形高度沿局部 z 轴存储，旋转到水平后才是世界 y 轴。
    terrain.scale.z = value
    wire.scale.z = value
  })
  gui.add(params, 'spin', 0, 0.8, 0.02).name('旋转速度')
  gui.add(params, 'showWire').name('线框').onChange((value: boolean) => {
    wire.visible = value
  })

  ctx.addUpdateCallback((delta: number) => {
    terrain.rotation.z += delta * params.spin
    wire.rotation.z = terrain.rotation.z
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
