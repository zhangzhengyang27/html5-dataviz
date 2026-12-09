<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[16, 12, 17]"
    :camera-look-at="[0, 1.2, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 60 }"
    :clear-color="0x070b12"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="SUN SHADOW"
        title="平行光 · 城市阴影"
        note="低角度太阳扫过一排体块；平行光的阴影方向和长度随高度变化。"
        :stats="[
          { label: '体块', value: 7 },
          { label: '阴影贴图', value: '2048' },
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

  scene.background = new THREE.Color(0x070b12)
  scene.fog = new THREE.Fog(0x070b12, 20, 48)
  if (controls) {
    controls.target.set(0, 1.2, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.32))

  const sun = new THREE.DirectionalLight(0xffefc8, 4.2)
  sun.position.set(10, 8, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -16
  sun.shadow.camera.right = 16
  sun.shadow.camera.top = 16
  sun.shadow.camera.bottom = -16
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 50
  sun.shadow.bias = -0.0004
  scene.add(sun, sun.target)

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffdd88 })
  )
  scene.add(sunDisc)

  addStudioFloor(scene, { y: -0.7, size: 36, color: 0x081018, gridColor: 0x1b4a5f })

  const city = new THREE.Group()
  scene.add(city)

  const towerPresets = [
    { x: -5.2, z: -1.6, w: 1.2, h: 4.6, color: 0x22d3ee },
    { x: -3.2, z: 1.8, w: 1.1, h: 2.4, color: 0x38bdf8 },
    { x: -1.1, z: -2.7, w: 1.4, h: 3.4, color: 0xf472b6 },
    { x: 1.2, z: 0.5, w: 1.2, h: 6.2, color: 0xe2e8f0 },
    { x: 3.3, z: -1.3, w: 1.5, h: 2.8, color: 0xfbbf24 },
    { x: 5.4, z: 1.7, w: 1.1, h: 4.2, color: 0xa78bfa },
    { x: 0, z: 3.5, w: 1.8, h: 1.8, color: 0x94a3b8 },
  ]

  for (const preset of towerPresets) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(preset.w, preset.h, preset.w),
      new THREE.MeshStandardMaterial({
        color: preset.color,
        roughness: 0.52,
        metalness: 0.18,
        emissive: preset.color,
        emissiveIntensity: 0.08,
      })
    )
    mesh.position.set(preset.x, preset.h / 2 - 0.68, preset.z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    city.add(mesh)
  }

  addDustField(scene, { count: 340, radius: 20, color: 0x638cff, size: 0.035, opacity: 0.38 })

  const params = {
    azimuth: 0.6,
    elevation: 0.6,
    intensity: 4.2,
    auto: true,
  }
  const updateSun = () => {
    const horizontal = Math.cos(params.elevation) * 14
    sun.position.set(
      Math.cos(params.azimuth) * horizontal,
      Math.sin(params.elevation) * 16,
      Math.sin(params.azimuth) * horizontal
    )
    sunDisc.position.copy(sun.position).multiplyScalar(0.55)
  }
  updateSun()

  gui = new GUI({ title: '太阳方向' })
  gui.add(params, 'azimuth', 0, Math.PI * 2, 0.01).name('方位角').onChange(updateSun)
  gui.add(params, 'elevation', 0.12, 1.1, 0.01).name('高度角').onChange(updateSun)
  gui.add(params, 'intensity', 0.5, 8, 0.1).name('强度').onChange((value: number) => {
    sun.intensity = value
  })
  gui.add(params, 'auto').name('自动扫光')

  ctx.addUpdateCallback((delta: number) => {
    if (params.auto) {
      params.azimuth = (params.azimuth + delta * 0.12) % (Math.PI * 2)
      updateSun()
    }
    city.position.y = Math.sin(performance.now() * 0.0006) * 0.04
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
