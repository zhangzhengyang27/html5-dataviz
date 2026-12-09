<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[11, 13, 15]"
    :camera-look-at="[0, 1.2, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 50 }"
    :clear-color="0x04070d"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="POINT SHADOW"
        title="点光源 · 放射阴影"
        note="一圈立柱围绕移动点光源；点光从中心向四周投射阴影。"
        :stats="[
          { label: '立柱', value: 6 },
          { label: '阴影贴图', value: '1024' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '../../ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04070d)
  scene.fog = new THREE.Fog(0x04070d, 18, 42)
  if (controls) {
    controls.target.set(0, 1.2, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x7f9ac8, 0.26))

  addStudioFloor(scene, { y: -0.7, size: 30, color: 0x060d16, gridColor: 0x184157 })

  const light = new THREE.PointLight(0xffe2b0, 26, 30, 1.8)
  light.position.set(0, 4.8, 0)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  light.shadow.camera.near = 0.5
  light.shadow.camera.far = 32
  scene.add(light)

  const objectGroup = new THREE.Group()
  scene.add(objectGroup)

  const pillarMaterial = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.45,
    metalness: 0.2,
  })
  const pillarCount = 6
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2
    const height = 3 + (i % 3) * 0.9
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, height, 0.8),
      pillarMaterial
    )
    mesh.position.set(Math.cos(angle) * 3.2, height / 2 - 0.65, Math.sin(angle) * 3.2)
    mesh.castShadow = true
    mesh.receiveShadow = true
    objectGroup.add(mesh)
  }

  const center = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.45, 48),
    new THREE.MeshStandardMaterial({ color: 0x15324a, roughness: 0.35, metalness: 0.4 })
  )
  center.position.y = -0.45
  center.receiveShadow = true
  scene.add(center)

  addDustField(scene, { count: 300, radius: 17, color: 0x5d88ff, size: 0.032, opacity: 0.36 })

  const params = {
    speed: 0.8,
    intensity: 26,
    height: 4.8,
    spin: 0.15,
  }
  gui = new GUI({ title: '点光源' })
  gui.add(params, 'speed', 0, 2.2, 0.05).name('绕行速度')
  gui.add(params, 'intensity', 2, 40, 1).name('强度').onChange((value: number) => {
    light.intensity = value
  })
  gui.add(params, 'height', 2.5, 9, 0.1).name('高度').onChange((value: number) => {
    params.height = value
  })
  gui.add(params, 'spin', 0, 0.8, 0.02).name('立柱转动')

  ctx.addUpdateCallback((delta: number) => {
    const angle = performance.now() * 0.001 * params.speed
    light.position.set(Math.cos(angle) * 2.4, params.height, Math.sin(angle) * 2.4)
    objectGroup.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
