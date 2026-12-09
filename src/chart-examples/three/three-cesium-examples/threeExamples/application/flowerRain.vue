<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4, 18]"
    :camera-look-at="[0, 4, 0]"
    :camera-options="{ fov: 46, near: 0.1, far: 60 }"
    :clear-color="0x05070f"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="PETAL RAIN"
        title="花瓣雨 · 月夜风场"
        note="三百余片花瓣在月光下缓缓飘落，风力和下落速度都可以现场调节。"
        :stats="[
          { label: '花瓣', value: 360 },
          { label: '光源', value: '月光' },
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

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null

function makePetalTexture(hue: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 96
  const context = canvas.getContext('2d')
  if (context) {
    context.clearRect(0, 0, 96, 96)
    context.translate(48, 48)
    context.rotate(-0.5)
    for (let i = 0; i < 5; i++) {
      context.save()
      context.rotate((Math.PI * 2 / 5) * i)
      context.beginPath()
      context.ellipse(0, -22, 13, 28, 0, 0, Math.PI * 2)
      context.fillStyle = `hsla(${hue + i * 5}, 82%, 70%, 0.92)`
      context.fill()
      context.restore()
    }
    context.beginPath()
    context.arc(0, 0, 9, 0, Math.PI * 2)
    context.fillStyle = 'rgba(255, 245, 190, 0.9)'
    context.fill()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function makeMoonGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(255,255,235,0.95)')
    gradient.addColorStop(0.28, 'rgba(191,219,254,0.5)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(canvas)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls
  const FILE_HOST = props.example?.globals?.FILE_HOST || '/external-examples/3d-file-server/'

  scene.background = new THREE.Color(0x05070f)
  scene.fog = new THREE.Fog(0x05070f, 12, 52)
  if (controls) {
    controls.target.set(0, 4, 0)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -3.6, size: 46, color: 0x05080e, gridColor: 0x142d3f, gridOpacity: 0.22 })

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe })
  )
  moon.position.set(-9, 10, -30)
  scene.add(moon)

  const moonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeMoonGlowTexture(),
      color: 0xc7ddff,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  moonGlow.scale.set(13, 13, 1)
  moonGlow.position.copy(moon.position)
  scene.add(moonGlow)

  addDustField(scene, { count: 400, radius: 28, color: 0x93c5fd, size: 0.035, opacity: 0.32 })

  const textureLoader = new THREE.TextureLoader()
  const fallbackTextures = [0, 1, 2, 3, 4].map((index) => makePetalTexture(330 + index * 12))
  const materials = fallbackTextures.map(
    (texture) =>
      new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        opacity: 0.88,
      })
  )

  for (let i = 0; i < 5; i++) {
    textureLoader.load(
      FILE_HOST + `examples/flowerAndHouse/img/flower${i + 1}.png`,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        materials[i].map = texture
      },
      undefined,
      () => {
        // 外链花瓣缺失时保留程序化纹理，避免整页空白。
      }
    )
  }

  const petalGroup = new THREE.Group()
  scene.add(petalGroup)
  const petals: THREE.Sprite[] = []
  for (let i = 0; i < 360; i++) {
    const sprite = new THREE.Sprite(materials[Math.floor(Math.random() * materials.length)])
    const scale = 0.7 + Math.random() * 1.1
    sprite.scale.set(scale, scale, 1)
    sprite.position.set(
      (Math.random() - 0.5) * 34,
      -2 + Math.random() * 18,
      -22 + Math.random() * 18
    )
    sprite.userData = {
      speed: 0.6 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
    }
    petalGroup.add(sprite)
    petals.push(sprite)
  }

  const params = {
    wind: 0.7,
    fall: 1.1,
    sway: 1.3,
    moonGlow: true,
  }
  gui = new GUI({ title: '风场参数' })
  gui.add(params, 'wind', -2, 2, 0.05).name('风力')
  gui.add(params, 'fall', 0.2, 4, 0.05).name('下落速度')
  gui.add(params, 'sway', 0, 3, 0.05).name('横向摇摆')
  gui.add(params, 'moonGlow').name('月光光晕').onChange((value: boolean) => {
    moonGlow.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    petals.forEach((petal) => {
      const { speed, phase } = petal.userData
      petal.position.y -= delta * params.fall * speed
      petal.position.x += delta * params.wind + Math.sin(time * params.sway + phase) * 0.035
      petal.position.z += Math.cos(time * 0.8 + phase) * 0.012
      petal.material.rotation += delta * (0.25 + speed * 0.2)
      if (petal.position.y < -4) {
        petal.position.y = 16 + Math.random() * 4
        petal.position.x = (Math.random() - 0.5) * 34
        petal.position.z = -22 + Math.random() * 18
      }
      if (petal.position.x > 18) petal.position.x = -18
      if (petal.position.x < -18) petal.position.x = 18
    })
    moonGlow.scale.setScalar(13 + Math.sin(time * 0.7) * 0.35)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
