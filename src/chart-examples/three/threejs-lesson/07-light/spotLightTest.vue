<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[7, 6, 9.5]"
    :camera-look-at="[0, 0.8, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 45 }"
    :clear-color="0x05080f"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="SPOTLIGHT"
        title="聚光灯 · 三色舞台"
        note="三盏聚光灯从不同方向打向中心物体；角度、边缘和阴影可调。"
        :stats="[
          { label: '光源', value: 3 },
          { label: '物体', value: 5 },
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

  scene.background = new THREE.Color(0x05080f)
  scene.fog = new THREE.Fog(0x05080f, 14, 38)
  if (controls) {
    controls.target.set(0, 0.8, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x7f9ac8, 0.3))
  const fill = new THREE.DirectionalLight(0x9ecbff, 0.9)
  fill.position.set(-4, 8, 7)
  scene.add(fill)

  addStudioFloor(scene, { y: -0.7, size: 30, color: 0x07101a, gridColor: 0x1b4963 })

  const objectGroup = new THREE.Group()
  scene.add(objectGroup)

  const materialPresets = [
    { color: 0x22d3ee, emissive: 0x063b49 },
    { color: 0xf472b6, emissive: 0x4a0d2b },
    { color: 0xfbbf24, emissive: 0x4a2c02 },
    { color: 0xa78bfa, emissive: 0x24104e },
    { color: 0xe2e8f0, emissive: 0x1a2433 },
  ]
  const props = [
    { geo: new THREE.SphereGeometry(0.72, 40, 28), x: 0, z: 0 },
    { geo: new THREE.BoxGeometry(1.25, 1.25, 1.25), x: -2.2, z: 0 },
    { geo: new THREE.BoxGeometry(1.1, 1.1, 1.1), x: 2.2, z: 0 },
    { geo: new THREE.IcosahedronGeometry(0.72, 0), x: 0, z: 2.2 },
    { geo: new THREE.TorusKnotGeometry(0.48, 0.16, 120, 18), x: 0, z: -2.2 },
  ]

  props.forEach((prop, index) => {
    const material = new THREE.MeshStandardMaterial({
      color: materialPresets[index].color,
      emissive: materialPresets[index].emissive,
      emissiveIntensity: 0.25,
      roughness: 0.38,
      metalness: 0.28,
    })
    const mesh = new THREE.Mesh(prop.geo, material)
    mesh.position.set(prop.x, 0.75, prop.z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    objectGroup.add(mesh)
  })

  // 三盏灯分别瞄准不同物体；只让第一盏投影，控制成本同时保留可读的阴影。
  const spotPresets = [
    { color: 0x22d3ee, position: [-5, 6.5, -3.5], target: [-2.2, 0.7, 0] },
    { color: 0xf472b6, position: [5, 6.5, -3.5], target: [2.2, 0.7, 0] },
    { color: 0xfbbf24, position: [0, 7.5, 5.5], target: [0, 0.7, 2.2] },
  ]
  const spots: THREE.SpotLight[] = []
  for (const preset of spotPresets) {
    const light = new THREE.SpotLight(preset.color, 34, 24, 0.38, 0.55, 1.6)
    light.position.set(...(preset.position as [number, number, number]))
    light.target.position.set(...(preset.target as [number, number, number]))
    light.castShadow = spots.length === 0
    light.shadow.mapSize.set(1024, 1024)
    scene.add(light, light.target)
    spots.push(light)
  }

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.8, 0.25, 64),
    new THREE.MeshStandardMaterial({ color: 0x101b2b, roughness: 0.45, metalness: 0.3 })
  )
  pedestal.position.y = -0.05
  pedestal.receiveShadow = true
  scene.add(pedestal)

  addDustField(scene, { count: 360, radius: 19, color: 0x5d88ff, size: 0.035, opacity: 0.38 })

  const params = {
    angle: 0.38,
    penumbra: 0.55,
    spin: 0.25,
    intensity: 34,
  }
  gui = new GUI({ title: '聚光灯' })
  gui.add(params, 'angle', 0.12, 0.85, 0.01).name('角度').onChange((value: number) => {
    spots.forEach((light) => {
      light.angle = value
    })
  })
  gui.add(params, 'penumbra', 0, 1, 0.01).name('边缘').onChange((value: number) => {
    spots.forEach((light) => {
      light.penumbra = value
    })
  })
  gui.add(params, 'intensity', 4, 70, 1).name('强度').onChange((value: number) => {
    spots.forEach((light) => {
      light.intensity = value
    })
  })
  gui.add(params, 'spin', 0, 1.2, 0.05).name('物体转动')

  ctx.addUpdateCallback((delta: number) => {
    objectGroup.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
