<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3, 10]"
    :camera-look-at="[0, 0.1, 0]"
    :camera-options="{ fov: 35, near: 0.1, far: 40 }"
    :clear-color="0x070b12"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="PHYSICAL LAB"
        title="物理材质 · 三种表面"
        badge="PBR"
        note="清漆、透射、虹彩三种物理材质并排对照；参数可实时拖动。"
        :stats="[
          { label: '球体', value: 3 },
          { label: '模型', value: 'Physical' },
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

  scene.background = new THREE.Color(0x070b12)
  scene.fog = new THREE.Fog(0x070b12, 11, 32)
  if (controls) {
    controls.target.set(0, 0.1, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x9ebcff, 0.3))
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.8)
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

  addStudioFloor(scene, { y: -1.25, size: 22, color: 0x081018, gridColor: 0x1b4c63 })

  const sphereGeometry = new THREE.SphereGeometry(0.82, 56, 36)
  const sphereGroup = new THREE.Group()
  scene.add(sphereGroup)

  const clearcoatMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  })
  const transmissionMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    roughness: 0.1,
    metalness: 0,
    transmission: 0.92,
    thickness: 1.2,
    ior: 1.45,
    envMapIntensity: 1.6,
    transparent: true,
  })
  const iridescenceMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.28,
    iridescence: 1,
    iridescenceIOR: 1.65,
    iridescenceThicknessRange: [120, 420],
    envMapIntensity: 1.5,
  })

  const presets = [
    { x: -1.8, material: clearcoatMaterial },
    { x: 0, material: transmissionMaterial },
    { x: 1.8, material: iridescenceMaterial },
  ]
  for (const preset of presets) {
    const sphere = new THREE.Mesh(sphereGeometry, preset.material)
    sphere.position.set(preset.x, 0.1, 0)
    sphere.castShadow = preset.material !== transmissionMaterial
    sphereGroup.add(sphere)
  }

  new RGBELoader()
    .loadAsync('/external-examples/threejs-lesson/06-materials/public/textures/environment/shop.hdr')
    .then((texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping
      scene.environment = texture
      scene.environmentIntensity = 0.85
    })
    .catch(() => {
      // 环境贴图失败时保留基础主光，材质仍可辨识。
    })

  const orbitA = new THREE.PointLight(0x22d3ee, 6, 10)
  const orbitB = new THREE.PointLight(0xf472b6, 5, 9)
  scene.add(orbitA, orbitB)

  addDustField(scene, { count: 260, radius: 15, color: 0x4f83ff, size: 0.03, opacity: 0.35 })

  const params = {
    spin: 0.08,
    clearcoat: 1,
    transmission: 0.92,
    iridescence: 1,
  }
  gui = new GUI({ title: '物理材质' })
  gui.add(params, 'spin', 0, 1, 0.05).name('旋转速度')
  gui.add(params, 'clearcoat', 0, 1, 0.01).name('清漆').onChange((value: number) => {
    clearcoatMaterial.clearcoat = value
  })
  gui.add(params, 'transmission', 0, 1, 0.01).name('透射').onChange((value: number) => {
    transmissionMaterial.transmission = value
  })
  gui.add(params, 'iridescence', 0, 1, 0.01).name('虹彩').onChange((value: number) => {
    iridescenceMaterial.iridescence = value
  })

  ctx.addUpdateCallback((delta: number) => {
    sphereGroup.rotation.y += delta * params.spin
    const angle = performance.now() * 0.001
    orbitA.position.set(Math.cos(angle) * 4, 2, Math.sin(angle) * 4)
    orbitB.position.set(Math.cos(angle + Math.PI) * 3.6, 1.4, Math.sin(angle + Math.PI) * 3.6)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
