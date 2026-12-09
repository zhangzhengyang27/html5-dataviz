<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.8, 9.5]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 38, near: 0.1, far: 30 }"
    :clear-color="0x070b12"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="LIGHT PROBE"
        title="光照探针 · 环境球"
        note="从立方体环境贴图生成探针；三个球体使用同一环境，只改变粗糙度和金属度。"
        :stats="[
          { label: '立方体面', value: 6 },
          { label: '球体', value: 3 },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '../../ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import * as THREE from 'three'
import { LightProbeGenerator } from 'three/examples/jsm/lights/LightProbeGenerator.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x070b12)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.15))

  const lightProbe = new THREE.LightProbe()
  scene.add(lightProbe)

  const sphereGroup = new THREE.Group()
  scene.add(sphereGroup)

  const sphereGeometry = new THREE.SphereGeometry(0.78, 48, 32)
  const materials: THREE.MeshStandardMaterial[] = [
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0,
      metalness: 0.95,
      envMapIntensity: 2,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xbfe8ff,
      roughness: 0.32,
      metalness: 0.65,
      envMapIntensity: 1.6,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.08,
      envMapIntensity: 1.2,
    }),
  ]

  materials.forEach((material, index) => {
    const sphere = new THREE.Mesh(sphereGeometry, material)
    sphere.position.x = (index - 1) * 2
    sphere.position.y = index === 1 ? 0.15 : 0
    sphereGroup.add(sphere)
  })

  const urls = [
    'px', 'nx', 'py', 'ny', 'pz', 'nz',
  ].map((face) => `/external-examples/threejs-lesson/07-light/public/textures/pisa/${face}.png`)

  new THREE.CubeTextureLoader().load(
    urls,
    (cubeTexture) => {
      cubeTexture.colorSpace = THREE.SRGBColorSpace
      scene.background = cubeTexture
      scene.backgroundBlurriness = 0
      lightProbe.copy(LightProbeGenerator.fromCubeTexture(cubeTexture))
      materials.forEach((material) => {
        material.envMap = cubeTexture
        material.needsUpdate = true
      })
    },
    undefined,
    () => {
      // 立方体贴图缺失时仍保留深色背景与三个可辨识的球体。
    }
  )

  const params = {
    spin: 0.08,
    probeIntensity: 1,
    envIntensity: 2,
  }
  gui = new GUI({ title: '探针参数' })
  gui.add(params, 'spin', 0, 1.2, 0.05).name('旋转速度')
  gui.add(params, 'probeIntensity', 0.2, 2.5, 0.05).name('探针强度').onChange((value: number) => {
    lightProbe.intensity = value
  })
  gui.add(params, 'envIntensity', 0.2, 3, 0.05).name('反射强度').onChange((value: number) => {
    materials.forEach((material) => {
      material.envMapIntensity = value
    })
  })

  ctx.addUpdateCallback((delta: number) => {
    sphereGroup.rotation.y += delta * params.spin
    sphereGroup.position.y = Math.sin(performance.now() * 0.0008) * 0.12
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
