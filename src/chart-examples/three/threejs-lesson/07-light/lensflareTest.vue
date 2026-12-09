<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.8, 8]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 40 }"
    :clear-color="0x010308"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="LENS FLARE"
        title="镜头光晕 · 三色光源"
        note="三盏点光源各带一组镜头光斑；光斑大小、遮挡和色温随视角变化。"
        :stats="[
          { label: '光源', value: 3 },
          { label: '光斑', value: 15 },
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
import { Lensflare, LensflareElement } from 'three/examples/jsm/objects/Lensflare.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x010308)
  scene.fog = new THREE.Fog(0x010308, 12, 35)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x6f86b8, 0.18))
  addStudioFloor(scene, { y: -2.2, size: 30, color: 0x03070e, gridColor: 0x123a50, gridOpacity: 0.24 })

  const textureLoader = new THREE.TextureLoader()
  const flareMain = textureLoader.load(
    '/external-examples/threejs-lesson/07-light/public/textures/lensflare/lensflare0.png'
  )
  const flareGhost = textureLoader.load(
    '/external-examples/threejs-lesson/07-light/public/textures/lensflare/lensflare3.png'
  )

  const lightGroup = new THREE.Group()
  scene.add(lightGroup)

  const lightPresets = [
    { color: 0x22d3ee, position: [-4.2, 2.1, -5.5], flareSize: 230 },
    { color: 0xf472b6, position: [0.2, -0.6, -6.5], flareSize: 190 },
    { color: 0xfbbf24, position: [4.1, 2.6, -5.2], flareSize: 205 },
  ]

  const flares: Lensflare[] = []
  for (const preset of lightPresets) {
    const light = new THREE.PointLight(preset.color, 9, 20, 2)
    light.position.set(...(preset.position as [number, number, number]))

    const flare = new Lensflare()
    flare.addElement(new LensflareElement(flareMain, preset.flareSize, 0, light.color))
    flare.addElement(new LensflareElement(flareGhost, 16, 0.2))
    flare.addElement(new LensflareElement(flareGhost, 24, 0.4))
    flare.addElement(new LensflareElement(flareGhost, 34, 0.62))
    flare.addElement(new LensflareElement(flareGhost, 20, 0.8))
    light.add(flare)

    // 额外的柔光 Sprite 保证侧光也有可见色团，而不是只在中心出现一个光点。
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareMain,
        color: preset.color,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    halo.scale.set(2.6, 2.6, 1)
    light.add(halo)

    lightGroup.add(light)
    flares.push(flare)
  }

  // 一颗深色玻璃球作为前景遮挡，强化“光斑被物体切割”的感觉。
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 40, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1826,
      roughness: 0.08,
      metalness: 0.15,
      transmission: 0.65,
      thickness: 1.2,
      ior: 1.35,
      transparent: true,
      envMapIntensity: 1,
    })
  )
  glass.position.set(0, -1.1, 0.4)
  scene.add(glass)

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.035, 8, 160),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = -2.17
  scene.add(ring)

  addDustField(scene, { count: 300, radius: 18, color: 0x5d88ff, size: 0.03, opacity: 0.3 })

  const params = {
    speed: 0.35,
    intensity: 10,
    orbit: false,
  }
  gui = new GUI({ title: '光斑控制' })
  gui.add(params, 'speed', 0, 1.5, 0.05).name('环绕速度')
  gui.add(params, 'intensity', 1, 30, 1).name('光强').onChange((value: number) => {
    lightGroup.children.forEach((child) => {
      if (child instanceof THREE.PointLight) child.intensity = value
    })
  })
  gui.add(params, 'orbit').name('自动环绕')

  let angle = 0
  ctx.addUpdateCallback((delta: number) => {
    if (params.orbit) {
      angle += delta * params.speed
      lightGroup.rotation.y = angle
      ring.rotation.z += delta * 0.08
      glass.position.y = -1.1 + Math.sin(angle * 1.4) * 0.18
    }
    flares.forEach((flare) => {
      flare.visible = true
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
