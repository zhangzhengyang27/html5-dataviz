<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3.2, 10]"
    :camera-look-at="[0, 0.1, 0]"
    :camera-options="{ fov: 35, near: 0.1, far: 40 }"
    :clear-color="0x070b14"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="MATERIAL LAB"
        title="标准材质 · PBR"
        badge="HDR"
        note="同一环境贴图下，比较粗糙度与金属度对反射的影响。"
        :stats="[
          { label: '球体', value: 3 },
          { label: '参数', value: 'R / M' },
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
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x070b14)
  scene.fog = new THREE.Fog(0x070b14, 10, 30)
  if (controls) {
    controls.target.set(0, 0.1, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x9ebcff, 0.35))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2)
  keyLight.position.set(4, 7, 5)
  keyLight.castShadow = true
  keyLight.shadow.camera.left = -6
  keyLight.shadow.camera.right = 6
  keyLight.shadow.camera.top = 6
  keyLight.shadow.camera.bottom = -6
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 24
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)

  addStudioFloor(scene, { y: -1.25, size: 22, color: 0x09111e, gridColor: 0x21516b })

  // 三档粗糙度 × 金属度组合：铬、缎面、哑光在同一 HDR 下差异明显。
  const sphereGeometry = new THREE.SphereGeometry(0.82, 48, 32)
  const materials: THREE.MeshStandardMaterial[] = []
  const sphereGroup = new THREE.Group()
  const presets = [
    { x: -1.8, roughness: 0.12, metalness: 0.92 },
    { x: 0, roughness: 0.48, metalness: 0.38 },
    { x: 1.8, roughness: 0.95, metalness: 0.04 },
  ]

  for (const preset of presets) {
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: preset.roughness,
      metalness: preset.metalness,
      envMapIntensity: 1.4,
    })
    materials.push(material)

    const sphere = new THREE.Mesh(sphereGeometry, material)
    sphere.position.set(preset.x, 0.1, 0)
    sphere.castShadow = true
    sphereGroup.add(sphere)
  }
  scene.add(sphereGroup)

  // HDR 只提供环境反射；加载失败时仍有基础主光，不至于整页黑掉。
  new RGBELoader()
    .loadAsync('/external-examples/threejs-lesson/06-materials/public/textures/environment/shop.hdr')
    .then((texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = texture
      scene.environmentIntensity = 0.85
    })
    .catch(() => {
      // 保留主光与环境光作为兜底。
    })

  const orbitLight = new THREE.PointLight(0x22d3ee, 8, 9)
  orbitLight.position.set(-4, 2, 3)
  scene.add(orbitLight)

  addDustField(scene, { count: 300, radius: 16, color: 0x4f83ff, size: 0.035, opacity: 0.4 })

  const params = {
    spin: 0.1,
    envIntensity: 1.4,
    lightSpeed: 0.8,
  }
  gui = new GUI({ title: '材质参数' })
  gui.add(params, 'spin', 0, 1.2, 0.05).name('旋转速度')
  gui.add(params, 'envIntensity', 0.2, 3, 0.05).name('环境强度').onChange((value: number) => {
    materials.forEach((material) => {
      material.envMapIntensity = value
    })
  })
  gui.add(params, 'lightSpeed', 0.2, 2, 0.05).name('光源绕行')

  ctx.addUpdateCallback((delta: number) => {
    sphereGroup.rotation.y += delta * params.spin
    const angle = performance.now() * 0.001 * params.lightSpeed
    orbitLight.position.set(Math.cos(angle) * 4.2, 2.2, Math.sin(angle) * 4.2)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
