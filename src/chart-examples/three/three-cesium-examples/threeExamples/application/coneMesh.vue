<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 1.4, 12]"
    :camera-look-at="[0, 0.4, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 40 }"
    :clear-color="0x02040a"
    antialias
    custom-render
    @resize="onResize"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="NEON CONE"
        title="锥体 · 能量塔"
        note="渐变锥体 + 轨道环 + 粒子，经 UnrealBloom 合成一条霓虹光柱。"
        :stats="[
          { label: '核心', value: 4 },
          { label: '后期', value: 'Bloom' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField } from '@three-examples/shared/lab'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let composer: EffectComposer | null = null
let bloomPass: UnrealBloomPass | null = null

function onResize(size: { width: number; height: number }) {
  composer?.setSize(size.width, size.height)
}

function makeGradientTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 512
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 512)
    gradient.addColorStop(0, '#22d3ee')
    gradient.addColorStop(0.45, '#a855f7')
    gradient.addColorStop(1, '#f472b6')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 512)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 62)
    gradient.addColorStop(0, 'rgba(168,85,247,0.9)')
    gradient.addColorStop(0.35, 'rgba(34,211,238,0.36)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(canvas)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x02040a)
  if (controls) {
    controls.target.set(0, 0.4, 0)
    controls.enableDamping = true
    controls.update()
  }

  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(ctx.container?.clientWidth || 1, ctx.container?.clientHeight || 1),
    0.5,
    0.4,
    0.32
  )
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())

  const tower = new THREE.Group()
  scene.add(tower)

  const gradient = makeGradientTexture()
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.45, 4.8, 4),
    new THREE.MeshBasicMaterial({ map: gradient, color: 0x8aa4ff, side: THREE.DoubleSide })
  )
  cone.position.y = 0.1
  tower.add(cone)

  const coneEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.ConeGeometry(2.47, 4.82, 4)),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.5 })
  )
  coneEdges.position.copy(cone.position)
  tower.add(coneEdges)

  const ringGroup = new THREE.Group()
  scene.add(ringGroup)
  const ringColors = [0x22d3ee, 0xa855f7, 0xf472b6]
  const rings: THREE.Mesh[] = []
  ringColors.forEach((color, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.9 + index * 0.55, 0.035, 8, 120),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    ring.rotation.x = 1.15 + index * 0.14
    ring.rotation.y = index * 0.45
    ring.position.y = 0.2
    ringGroup.add(ring)
    rings.push(ring)
  })

  const particles = new THREE.BufferGeometry()
  const points: number[] = []
  for (let i = 0; i < 700; i++) {
    const angle = Math.random() * Math.PI * 2
    const radius = 2.6 + Math.random() * 2.3
    const y = -2 + Math.random() * 4.5
    points.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
  }
  particles.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  const particleMaterial = new THREE.PointsMaterial({
    color: 0x67e8f9,
    size: 0.045,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const particleCloud = new THREE.Points(particles, particleMaterial)
  scene.add(particleCloud)

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0xb46cff,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  glow.scale.set(7, 7, 1)
  glow.position.set(0, 0.3, -0.6)
  scene.add(glow)

  addDustField(scene, { count: 340, radius: 15, color: 0x5d88ff, size: 0.03, opacity: 0.35 })

  const params = {
    spin: 0.35,
    bloom: 0.5,
    pulse: 0.5,
  }
  gui = new GUI({ title: '能量塔参数' })
  gui.add(params, 'spin', 0, 1.5, 0.05).name('旋转速度')
  gui.add(params, 'bloom', 0.2, 2.2, 0.05).name('Bloom 强度').onChange((value: number) => {
    if (bloomPass) bloomPass.strength = value
  })
  gui.add(params, 'pulse', 0, 1, 0.01).name('呼吸幅度')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    tower.rotation.y += delta * params.spin
    ringGroup.rotation.y -= delta * params.spin * 0.55
    particleCloud.rotation.y += delta * 0.1
    cone.scale.setScalar(1 + Math.sin(time * 2.2) * 0.02 * params.pulse)
    glow.material.opacity = 0.36 + Math.sin(time * 1.6) * 0.12 * params.pulse
    rings.forEach((ring, index) => {
      ring.rotation.z += delta * (0.1 + index * 0.03)
    })
    composer?.render()
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  composer?.dispose()
  composer = null
  bloomPass = null
})
</script>
