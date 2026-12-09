<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.2, 8.2]"
    :camera-look-at="[0, 1.5, 0]"
    :camera-options="{ fov: 43, near: 0.1, far: 30 }"
    :clear-color="0x050609"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="TWEEN FIRE"
        title="柴堆余烬 · 补间火焰"
        note="220 个加色精灵从柴堆向上漂升，TWEEN 负责火光强度的呼吸；粒子越大越接近核心，升到顶端后回收。"
        :stats="[
          { label: '余烬', value: 220 },
          { label: '补间', value: 'TWEEN' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import TWEEN from 'three/examples/jsm/libs/tween.module.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x050609)
  scene.fog = new THREE.Fog(0x050609, 9, 24)
  controls.target.set(0, 1.5, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 22, color: 0x0a0c10, gridColor: 0x3f2a16, gridOpacity: 0.2 })
  addDustField(scene, { count: 380, radius: 10, color: 0xfbbf24, size: 0.026, opacity: 0.25 })

  scene.add(new THREE.AmbientLight(0x2b2118, 1.4))
  const key = new THREE.DirectionalLight(0xffb37a, 1.3)
  key.position.set(3, 5, 4)
  scene.add(key)

  const logMaterial = new THREE.MeshStandardMaterial({ color: 0x2d1b12, roughness: 0.85, metalness: 0.02 })
  const logs: THREE.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 10), logMaterial)
    const angle = (i / 6) * Math.PI * 2
    log.position.set(Math.cos(angle) * 0.55, 0.65, Math.sin(angle) * 0.55)
    log.rotation.z = Math.PI / 2.8
    log.rotation.y = angle
    scene.add(log)
    logs.push(log)
  }

  const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0x1a2026, roughness: 0.9, metalness: 0.05 })
  for (let i = 0; i < 14; i++) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.18, 0), stoneMaterial)
    const angle = (i / 14) * Math.PI * 2
    stone.position.set(Math.cos(angle) * 2.2, 0.12, Math.sin(angle) * 2.2)
    stone.rotation.set(Math.random(), Math.random(), Math.random())
    scene.add(stone)
  }

  const glowTexture = makeGlowTexture()
  const particles: THREE.Sprite[] = []
  for (let i = 0; i < 220; i++) {
    const color = new THREE.Color().setHSL(0.045 + Math.random() * 0.06, 0.95, 0.55)
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
    const angle = Math.random() * Math.PI * 2
    const radius = Math.random() * 0.9
    sprite.position.set(Math.cos(angle) * radius, 0.5 + Math.random() * 2.4, Math.sin(angle) * radius)
    const baseScale = 0.5 + Math.random() * 1.2
    sprite.scale.setScalar(baseScale)
    sprite.userData = {
      speed: 0.55 + Math.random() * 0.65,
      base: baseScale,
      wobble: Math.random() * Math.PI * 2,
      radius,
      angle,
    }
    scene.add(sprite)
    particles.push(sprite)
  }

  const flameCore = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xff9d3c,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  flameCore.position.y = 1
  flameCore.scale.set(2.8, 3.8, 1)
  scene.add(flameCore)

  const flicker = { intensity: 34, scale: 1 }
  new TWEEN.Tween(flicker)
    .to({ intensity: 54, scale: 1.12 }, 520)
    .yoyo(true)
    .repeat(Infinity)
    .easing(TWEEN.Easing.Sinusoidal.InOut)
    .start()
  const fireLight = new THREE.PointLight(0xff7a18, 34, 12, 2)
  fireLight.position.set(0, 1.2, 0)
  scene.add(fireLight)

  const params = { size: 1, speed: 1, spread: 1, light: 1, running: true }
  gui = new GUI({ title: '柴堆火焰' })
  gui.add(params, 'size', 0.4, 1.8, 0.01).name('粒子大小')
  gui.add(params, 'speed', 0.2, 2, 0.01).name('上升速度')
  gui.add(params, 'spread', 0.4, 1.8, 0.01).name('扩散范围')
  gui.add(params, 'light', 0, 2, 0.01).name('火光强度').onChange((value: number) => {
    fireLight.intensity = flicker.intensity * value
  })
  gui.add(params, 'running').name('播放')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    if (!params.running) {
      TWEEN.update()
      return
    }
    TWEEN.update()
    time += delta
    fireLight.intensity = flicker.intensity * params.light
    flameCore.scale.set(2.8 * flicker.scale, 3.8 * flicker.scale, 1)
    particles.forEach((particle) => {
      const data = particle.userData
      particle.position.y += delta * data.speed * params.speed
      particle.position.x += Math.sin(time * 2 + data.wobble) * delta * 0.12 * params.spread
      particle.position.z += Math.cos(time * 1.7 + data.wobble) * delta * 0.1 * params.spread
      if (particle.position.y > 4.4) {
        const angle = Math.random() * Math.PI * 2
        const radius = Math.random() * 0.75
        particle.position.set(Math.cos(angle) * radius, 0.55, Math.sin(angle) * radius)
        data.wobble = Math.random() * Math.PI * 2
      }
      const heightRatio = THREE.MathUtils.clamp((particle.position.y - 0.5) / 4, 0, 1)
      const scale = data.base * (1 - heightRatio * 0.65) * params.size
      particle.scale.setScalar(scale)
      ;(particle.material as THREE.SpriteMaterial).opacity = (1 - heightRatio) * 0.78
    })
    logs.forEach((log) => {
      log.position.y = 0.65 + Math.sin(time * 0.8 + log.rotation.y) * 0.01
    })
  })
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.8)')
  gradient.addColorStop(0.65, 'rgba(255,255,255,0.18)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

onUnmounted(() => {
  TWEEN.removeAll()
  gui?.destroy()
  gui = null
})
</script>