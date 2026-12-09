<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 1.6, 16]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 50 }"
    :clear-color="0x03070d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="PROCEDURAL GRID"
        title="自定义网格 · 隧道"
        note="同一份手写线段几何体复制成多层；线宽、颜色和间距都由 BufferGeometry 控制。"
        :stats="[
          { label: '网格', value: '25 × 25' },
          { label: '层数', value: 5 },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField } from '@three-examples/shared/lab'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03070d)
  scene.fog = new THREE.Fog(0x03070d, 14, 34)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  const width = 12
  const height = 12
  const step = 1
  const colorA = new THREE.Color(0x22d3ee)
  const colorB = new THREE.Color(0x2563eb)
  const vertices: number[] = []
  const colors: number[] = []

  for (let i = -width / 2; i <= width / 2; i += step) {
    vertices.push(i, -height / 2, 0, i, height / 2, 0)
    const color = i === 0 ? colorA : colorB
    colors.push(...color.toArray(), ...color.toArray())
  }
  for (let j = -height / 2; j <= height / 2; j += step) {
    vertices.push(-width / 2, j, 0, width / 2, j, 0)
    const color = j === 0 ? colorA : colorB
    colors.push(...color.toArray(), ...color.toArray())
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))

  const gridGroup = new THREE.Group()
  scene.add(gridGroup)

  const layers: THREE.LineSegments[] = []
  const materials: THREE.LineBasicMaterial[] = []
  const layerPositions = [-12, -8, -4, 0, 4]
  for (let i = 0; i < layerPositions.length; i++) {
    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.4 + i * 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    materials.push(material)

    const grid = new THREE.LineSegments(geometry, material)
    grid.position.z = layerPositions[i]
    grid.userData.baseZ = layerPositions[i]
    gridGroup.add(grid)
    layers.push(grid)
  }

  // 地面网格给隧道一个可见的“地面”，避免所有线条悬空。
  const floorGeometry = geometry.clone()
  const floorMaterial = new THREE.LineBasicMaterial({
    color: 0x1d4f6b,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const floor = new THREE.LineSegments(floorGeometry, floorMaterial)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -4.2
  floor.scale.setScalar(2.2)
  scene.add(floor)

  addDustField(scene, { count: 420, radius: 22, color: 0x4f83ff, size: 0.03, opacity: 0.38 })

  const params = {
    speed: 0.8,
    opacity: 0.55,
    tilt: 0,
  }
  gui = new GUI({ title: '网格隧道' })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('隧道速度')
  gui.add(params, 'opacity', 0.1, 0.9, 0.01).name('线条亮度').onChange((value: number) => {
    materials.forEach((material, index) => {
      material.opacity = value * (0.7 + index * 0.18)
    })
  })
  gui.add(params, 'tilt', -0.5, 0.5, 0.01).name('俯仰')

  let distance = 0
  ctx.addUpdateCallback((delta: number) => {
    distance += delta * params.speed
    layers.forEach((layer) => {
      layer.position.z = ((layer.userData.baseZ + distance + 12) % 20) - 12
      layer.rotation.z = Math.sin(distance * 0.1 + layer.userData.baseZ) * 0.03
    })
    gridGroup.rotation.x = params.tilt
    floor.rotation.z += delta * 0.04
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
