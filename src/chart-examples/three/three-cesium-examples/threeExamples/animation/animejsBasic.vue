<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 8, 18]"
    :camera-look-at="[0, 2.6, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 80 }"
    :clear-color="0x04070f"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="ANIME.JS"
        title="轨道剧场 · 关键帧动画"
        note="anime.js 驱动三条轨道与中心核心，旋转、呼吸和错峰缩放全部由时间轴编排。"
        :stats="[
          { label: '轨道', value: 3 },
          { label: '动画', value: 'anime.js' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { animate } from 'animejs'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let animations: any[] = []

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04070f)
  scene.fog = new THREE.Fog(0x04070f, 18, 48)
  controls.target.set(0, 2.6, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 34, color: 0x060d18, gridColor: 0x164e63, gridOpacity: 0.32 })
  addDustField(scene, { count: 620, radius: 20, color: 0x7dd3fc, size: 0.032, opacity: 0.34 })

  scene.add(new THREE.AmbientLight(0x223143, 2.2))
  const key = new THREE.DirectionalLight(0xf8fbff, 2.6)
  key.position.set(7, 12, 8)
  scene.add(key)
  const rim = new THREE.PointLight(0x8b5cf6, 28, 26, 2)
  rim.position.set(-7, 5, -5)
  scene.add(rim)

  const root = new THREE.Group()
  scene.add(root)

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.2, 2.2),
    new THREE.MeshStandardMaterial({
      color: 0x0c1b2c,
      metalness: 0.75,
      roughness: 0.28,
      emissive: 0x0e7490,
      emissiveIntensity: 0.35,
      wireframe: false,
    })
  )
  core.position.y = 2.8
  root.add(core)

  const coreEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(core.geometry),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.9 })
  )
  core.add(coreEdges)

  const coreGlow = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  core.add(coreGlow)

  const orbits = [
    { radius: 5.4, color: 0x22d3ee, duration: 12000, tilt: 0.25, y: 2.8 },
    { radius: 7.2, color: 0xf472b6, duration: 19000, tilt: -0.55, y: 2.8 },
    { radius: 4.2, color: 0xfbbf24, duration: 8000, tilt: 1.05, y: 2.8 },
  ]

  const orbitRoots: THREE.Group[] = []
  orbits.forEach((orbit, index) => {
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(orbit.radius, 0.02, 8, 180),
      new THREE.MeshBasicMaterial({ color: orbit.color, transparent: true, opacity: 0.18, depthWrite: false })
    )
    track.rotation.x = Math.PI / 2 + orbit.tilt
    track.position.y = orbit.y
    root.add(track)

    const pivot = new THREE.Group()
    pivot.position.y = orbit.y
    pivot.rotation.z = orbit.tilt
    root.add(pivot)
    orbitRoots.push(pivot)

    const body = new THREE.Mesh(
      index === 0
        ? new THREE.SphereGeometry(0.85, 32, 20)
        : index === 1
          ? new THREE.TorusGeometry(0.9, 0.3, 16, 48)
          : new THREE.OctahedronGeometry(1.05, 0),
      new THREE.MeshStandardMaterial({
        color: orbit.color,
        emissive: orbit.color,
        emissiveIntensity: 0.5,
        metalness: 0.4,
        roughness: 0.25,
      })
    )
    body.position.x = orbit.radius
    pivot.add(body)

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowTexture(orbit.color),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
    halo.scale.setScalar(3.2)
    body.add(halo)

    // 三条轨道错峰旋转，避免视觉上同步成一条线。
    animations.push(
      animate(pivot.rotation, {
        y: Math.PI * 2,
        duration: orbit.duration,
        delay: index * 600,
        ease: 'linear',
        loop: true,
      })
    )
    animations.push(
      animate(body.scale, {
        x: [1, 1.35, 1],
        y: [1, 1.35, 1],
        z: [1, 1.35, 1],
        duration: 2600,
        delay: index * 900,
        ease: 'inOutSine',
        loop: true,
      })
    )
  })

  animations.push(
    animate(core.rotation, {
      y: Math.PI * 2,
      x: Math.PI * 0.35,
      duration: 14000,
      ease: 'linear',
      loop: true,
    })
  )
  animations.push(
    animate(coreGlow.scale, {
      x: [0.8, 1.18, 0.8],
      y: [0.8, 1.18, 0.8],
      z: [0.8, 1.18, 0.8],
      duration: 3200,
      ease: 'inOutSine',
      loop: true,
    })
  )
  animations.push(
    animate(root.rotation, { y: Math.PI * 2, duration: 48000, ease: 'linear', loop: true })
  )

  const params = { playing: true, speed: 1 }
  gui = new GUI({ title: '动画编排' })
  gui.add(params, 'playing').name('播放').onChange((value: boolean) => {
    animations.forEach((animation) => (value ? animation.play() : animation.pause()))
  })
  gui.add(params, 'speed', 0, 2, 0.05).name('速度').onChange((value: number) => {
    animations.forEach((animation) => animation.speed = value)
  })

  ctx.addUpdateCallback(() => {
    if (!params.playing) return
    coreEdges.rotation.y -= 0.004
    orbitRoots.forEach((pivot, index) => {
      pivot.children[0].rotation.y += 0.006 + index * 0.002
    })
  })
}

function makeGlowTexture(color: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  const css = `#${color.toString(16).padStart(6, '0')}`
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)')
  gradient.addColorStop(0.25, css)
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

onUnmounted(() => {
  animations.forEach((animation) => animation.pause())
  animations = []
  gui?.destroy()
  gui = null
})
</script>
