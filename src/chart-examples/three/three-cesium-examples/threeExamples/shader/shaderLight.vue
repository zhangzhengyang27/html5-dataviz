<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 8, 17]"
    :camera-look-at="[0, 3.2, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 70 }"
    :clear-color="0x03050c"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="SHADER LIGHT"
        title="光球星座 · 伪光源"
        note="用 Canvas 径向渐变伪造柔光，14 颗光球挂在同一张网络上；没有真实灯源，却保留了发光层次。"
        :stats="[
          { label: '光球', value: 14 },
          { label: '连线', value: 14 },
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

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03050c)
  scene.fog = new THREE.Fog(0x03050c, 15, 42)
  controls.target.set(0, 3.2, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 30, color: 0x050a14, gridColor: 0x173b63, gridOpacity: 0.26 })
  addDustField(scene, { count: 700, radius: 20, color: 0x93c5fd, size: 0.03, opacity: 0.32 })

  scene.add(new THREE.AmbientLight(0x1b2942, 1.8))
  const key = new THREE.DirectionalLight(0xe0f2fe, 1.6)
  key.position.set(6, 10, 8)
  scene.add(key)

  const glowTexture = makeGlowTexture()
  const palette = [0x22d3ee, 0x38bdf8, 0xa855f7, 0xf472b6, 0xfbbf24, 0x34d399]
  const orbRoot = new THREE.Group()
  scene.add(orbRoot)

  const orbs: Array<{ group: THREE.Group; halo: THREE.Sprite; core: THREE.Mesh; base: number; phase: number }> = []
  const count = 14

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    const radius = 5.4 + Math.sin(i * 1.7) * 1.1
    const height = 2.4 + Math.sin(i * 1.3 + 0.5) * 1.8
    const color = palette[i % palette.length]

    const group = new THREE.Group()
    group.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius)
    orbRoot.add(group)

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.24, 2),
      new THREE.MeshBasicMaterial({ color })
    )
    group.add(core)

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
    halo.scale.setScalar(2.6 + (i % 4) * 0.55)
    group.add(halo)

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, height - 0.3, 5),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 })
    )
    stem.position.set(group.position.x, -(height - 0.3) / 2, group.position.z)
    orbRoot.add(stem)

    orbs.push({ group, halo, core, base: halo.scale.x, phase: i * 0.7 })
  }

  const linePositions: number[] = []
  for (let i = 0; i < count; i++) {
    const current = orbs[i].group.position
    const next = orbs[(i + 1) % count].group.position
    linePositions.push(current.x, current.y, current.z, next.x, next.y, next.z)
  }
  const lineGeometry = new THREE.BufferGeometry()
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
  const networkMaterial = new THREE.LineBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const network = new THREE.LineSegments(lineGeometry, networkMaterial)
  orbRoot.add(network)

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.4, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1a2a,
      metalness: 0.6,
      roughness: 0.1,
      transmission: 0.55,
      thickness: 1.6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.25,
    })
  )
  crystal.position.y = 3.3
  orbRoot.add(crystal)

  const crystalEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(crystal.geometry),
    new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.9 })
  )
  crystal.add(crystalEdges)

  const crystalLight = new THREE.PointLight(0x38bdf8, 40, 18, 2)
  crystalLight.position.y = 3.3
  orbRoot.add(crystalLight)

  const params = { spin: 0.12, pulse: 1, size: 1, showLines: true, running: true }
  gui = new GUI({ title: '光球星座' })
  gui.add(params, 'spin', 0, 0.7, 0.01).name('公转速度')
  gui.add(params, 'pulse', 0, 2, 0.05).name('呼吸强度')
  gui.add(params, 'size', 0.6, 2.2, 0.05).name('光晕大小')
  gui.add(params, 'showLines').name('显示连线').onChange((value: boolean) => {
    network.visible = value
  })
  gui.add(params, 'running').name('播放')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    if (!params.running) return
    time += delta
    orbRoot.rotation.y += delta * params.spin
    crystal.rotation.y += delta * 0.4
    crystalLight.intensity = 32 + Math.sin(time * 2.2) * 8
    orbs.forEach((orb) => {
      const pulse = 1 + Math.sin(time * 1.8 + orb.phase) * 0.16 * params.pulse
      orb.halo.scale.setScalar(orb.base * pulse * params.size)
      orb.core.scale.setScalar(1 + Math.sin(time * 2.4 + orb.phase) * 0.1)
      orb.group.position.y += Math.sin(time * 1.2 + orb.phase) * 0.0009
    })
  })
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.18, 'rgba(255,255,255,0.82)')
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.24)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
