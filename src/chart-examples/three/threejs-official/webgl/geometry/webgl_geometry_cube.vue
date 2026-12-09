<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.5, 8]"
    :camera-look-at="[0, -0.2, 0]"
    :camera-options="{ fov: 38, near: 0.1, far: 40 }"
    :clear-color="0x070b12"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="TEXTURE CUBE"
        title="几何体 · 木箱阵列"
        note="同一张 crate 贴图，用不同尺寸、角度和金属度组成一组木箱。"
        :stats="[
          { label: '木箱', value: 5 },
          { label: '贴图', value: 'crate' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x070b12)
  scene.fog = new THREE.Fog(0x070b12, 12, 32)
  if (controls) {
    controls.target.set(0, -0.2, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.35))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  keyLight.position.set(5, 7, 5)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -7
  keyLight.shadow.camera.right = 7
  keyLight.shadow.camera.top = 7
  keyLight.shadow.camera.bottom = -7
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 30
  scene.add(keyLight)

  addStudioFloor(scene, { y: -1.2, size: 24, color: 0x08111a, gridColor: 0x1a4c63 })

  const assetHost = props.example?.globals?.ASSET_HOST || '/threejs-official/'
  const texture = new THREE.TextureLoader().load(`${assetHost}textures/crate.gif`)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.55,
    metalness: 0.12,
  })
  const materials = [material]
  const crates = new THREE.Group()
  scene.add(crates)

  const presets = [
    { x: 0, y: 0.35, z: 0, size: 1.55, rotation: 0.12 },
    { x: -2.05, y: -0.55, z: 0.4, size: 1.05, rotation: -0.4 },
    { x: 2.05, y: -0.62, z: 0.1, size: 0.95, rotation: 0.55 },
    { x: -0.7, y: -0.75, z: -2.2, size: 0.8, rotation: 0.8 },
    { x: 1.5, y: -0.8, z: -1.8, size: 0.72, rotation: -0.7 },
  ]

  for (const preset of presets) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(preset.size, preset.size, preset.size), material)
    mesh.position.set(preset.x, preset.y, preset.z)
    mesh.rotation.y = preset.rotation
    mesh.castShadow = true
    mesh.receiveShadow = true
    crates.add(mesh)
  }

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.56, 1.56, 1.56)),
    new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32 })
  )
  edges.position.set(0, 0.35, 0)
  edges.rotation.y = 0.12
  crates.add(edges)

  const orbitLight = new THREE.PointLight(0x22d3ee, 8, 10)
  orbitLight.position.set(-4, 2.5, 3)
  scene.add(orbitLight)

  addDustField(scene, { count: 300, radius: 17, color: 0x4f83ff, size: 0.03, opacity: 0.35 })

  const params = {
    spin: 0.22,
    metalness: 0.12,
    lightSpeed: 0.7,
  }
  gui = new GUI({ title: '木箱参数' })
  gui.add(params, 'spin', 0, 1, 0.02).name('旋转速度')
  gui.add(params, 'metalness', 0, 0.7, 0.01).name('金属度').onChange((value: number) => {
    materials.forEach((item) => {
      item.metalness = value
    })
  })
  gui.add(params, 'lightSpeed', 0.2, 2, 0.05).name('光源绕行')

  ctx.addUpdateCallback((delta: number) => {
    crates.rotation.y += delta * params.spin
    const angle = performance.now() * 0.001 * params.lightSpeed
    orbitLight.position.set(Math.cos(angle) * 4, 2.4, Math.sin(angle) * 4)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
