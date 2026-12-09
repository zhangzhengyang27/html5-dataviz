<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3.4, 8]"
    :camera-look-at="[0, 0.5, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 30 }"
    :clear-color="0x03060c"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="3D CIRCLE"
        title="三维圆 · 扩散波"
        note="半圆核心、轨道环和不断向外扩散的波面，构成一组同心圆结构。"
        :stats="[
          { label: '轨道', value: 3 },
          { label: '波面', value: 3 },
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

let gui: GUI | null = null

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(34,211,238,0.95)')
    gradient.addColorStop(0.3, 'rgba(34,211,238,0.35)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(canvas)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060c)
  scene.fog = new THREE.Fog(0x03060c, 12, 30)
  if (controls) {
    controls.target.set(0, 0.5, 0)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -1.4, size: 20, color: 0x06101a, gridColor: 0x153b50 })
  addDustField(scene, { count: 360, radius: 15, color: 0x4f83ff, size: 0.03, opacity: 0.35 })

  scene.add(new THREE.AmbientLight(0x7f9dd8, 0.5))
  const keyLight = new THREE.PointLight(0x22d3ee, 8, 16, 2)
  keyLight.position.set(0, 2.4, 2)
  scene.add(keyLight)
  const warmLight = new THREE.PointLight(0xf472b6, 5, 14, 2)
  warmLight.position.set(-4, 1, -3)
  scene.add(warmLight)

  const circleGroup = new THREE.Group()
  circleGroup.position.y = 0.6
  scene.add(circleGroup)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 40, 28, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  )
  circleGroup.add(core)

  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  coreGlow.scale.set(3.2, 3.2, 1)
  circleGroup.add(coreGlow)

  const rings: THREE.Mesh[] = []
  const ringColors = [0x22d3ee, 0xa855f7, 0xf472b6]
  ringColors.forEach((color, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.75 + index * 0.42, 0.035, 8, 120),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.62 - index * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    ring.rotation.x = Math.PI / 2 + index * 0.16
    ring.rotation.y = index * 0.38
    circleGroup.add(ring)
    rings.push(ring)
  })

  const waveRings: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const wave = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.025, 6, 120),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x67e8f9 : 0x818cf8,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    wave.rotation.x = Math.PI / 2
    wave.position.y = 0.02
    circleGroup.add(wave)
    waveRings.push(wave)
  }

  const orbitParticles = new THREE.BufferGeometry()
  const positions: number[] = []
  for (let i = 0; i < 260; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 2.1 + Math.random() * 2.2
    const y = -0.05 + Math.random() * 0.4
    positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
  }
  orbitParticles.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const particleCloud = new THREE.Points(
    orbitParticles,
    new THREE.PointsMaterial({
      color: 0xa5f3fc,
      size: 0.035,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  circleGroup.add(particleCloud)

  const params = {
    spin: 0.26,
    waveSpeed: 0.7,
    showParticles: true,
  }
  gui = new GUI({ title: '圆环参数' })
  gui.add(params, 'spin', 0, 1.2, 0.05).name('轨道旋转')
  gui.add(params, 'waveSpeed', 0.1, 2, 0.05).name('扩散速度')
  gui.add(params, 'showParticles').name('轨道粒子').onChange((value: boolean) => {
    particleCloud.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    circleGroup.rotation.y += delta * params.spin
    rings.forEach((ring, index) => {
      ring.rotation.z += delta * (0.08 + index * 0.03)
    })
    waveRings.forEach((wave, index) => {
      const progress = (time * params.waveSpeed + index / waveRings.length) % 1
      wave.scale.setScalar(0.35 + progress * 2.3)
      ;(wave.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.38
    })
    coreGlow.scale.setScalar(3.0 + Math.sin(time * 2) * 0.24)
    core.rotation.y += delta * 0.4
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
