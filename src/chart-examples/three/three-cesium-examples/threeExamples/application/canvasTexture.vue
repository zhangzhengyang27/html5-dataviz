<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 1.2, 8.4]"
    :camera-look-at="[0, 1.9, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 30 }"
    :clear-color="0x03060c"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="CANVAS TEXTURE"
        title="画布仪表 · 2D 转 3D"
        note="用 Canvas 2D 每帧绘制一份动态看板，再把画布作为纹理贴到三维平面上；所有数据、网格和发光都来自同一张画布。"
        :stats="[
          { label: '画布', value: '1024 × 640' },
          { label: '贴图', value: 'CanvasTexture' },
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

  scene.background = new THREE.Color(0x03060c)
  scene.fog = new THREE.Fog(0x03060c, 10, 28)
  controls.target.set(0, 1.9, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 24, color: 0x050b14, gridColor: 0x164e63, gridOpacity: 0.3 })
  addDustField(scene, { count: 520, radius: 14, color: 0x7dd3fc, size: 0.026, opacity: 0.26 })

  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const context = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 4),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
  )
  panel.position.y = 2
  scene.add(panel)

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 5),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float d = length((vUv - 0.5) * vec2(1.0, 1.35));
          float a = smoothstep(0.62, 0.0, d) * 0.22 + smoothstep(0.12, 0.0, d) * 0.12;
          gl_FragColor = vec4(0.02, 0.4, 0.55, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  glow.position.set(0, 2, -0.12)
  scene.add(glow)

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(6.5, 4.1)),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 })
  )
  frame.position.set(0, 2, 0.02)
  scene.add(frame)

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.12, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x0a1622, metalness: 0.4, roughness: 0.6 })
  )
  plinth.position.y = 0.06
  scene.add(plinth)

  scene.add(new THREE.AmbientLight(0x34445c, 1.5))
  const key = new THREE.DirectionalLight(0xe2f4ff, 2)
  key.position.set(4, 8, 6)
  scene.add(key)

  const params = { speed: 1, amplitude: 1, accent: '#22d3ee', running: true }
  const palette = { accent: params.accent }

  function draw(now: number) {
    const w = canvas.width
    const h = canvas.height
    context.clearRect(0, 0, w, h)
    context.fillStyle = 'rgba(4, 13, 24, 0.94)'
    context.fillRect(0, 0, w, h)

    const gradient = context.createLinearGradient(0, 0, w, h)
    gradient.addColorStop(0, 'rgba(14, 116, 144, 0.18)')
    gradient.addColorStop(1, 'rgba(76, 29, 149, 0.08)')
    context.fillStyle = gradient
    context.fillRect(0, 0, w, h)

    context.strokeStyle = 'rgba(34, 211, 238, 0.15)'
    context.lineWidth = 1
    for (let x = 64; x < w - 40; x += 64) {
      context.beginPath()
      context.moveTo(x, 140)
      context.lineTo(x, h - 54)
      context.stroke()
    }
    for (let y = 140; y < h - 54; y += 54) {
      context.beginPath()
      context.moveTo(40, y)
      context.lineTo(w - 40, y)
      context.stroke()
    }

    context.fillStyle = '#67e8f9'
    context.font = '600 22px Menlo, monospace'
    context.fillText('CANVAS TEXTURE', 64, 72)
    context.fillStyle = 'rgba(148, 163, 184, 0.8)'
    context.font = '16px Menlo, monospace'
    context.fillText('LIVE METRICS / RENDER TO TEXTURE', 64, 102)

    const value = 128.4 + Math.sin(now * 0.9) * 8 + Math.cos(now * 1.7) * 3
    context.fillStyle = '#e2e8f0'
    context.font = '600 54px Menlo, monospace'
    context.fillText(value.toFixed(1), 64, 190)
    context.fillStyle = '#22d3ee'
    context.font = '18px Menlo, monospace'
    context.fillText('+12.8%', 320, 188)

    const left = 64
    const right = w - 64
    const top = 240
    const bottom = 470
    const points: Array<[number, number]> = []
    for (let i = 0; i <= 72; i++) {
      const t = i / 72
      const x = left + (right - left) * t
      const base = Math.sin(t * 7.2 + now * params.speed) * 0.5 + Math.sin(t * 15.4 - now * 0.7) * 0.18
      const y = bottom - 108 - base * 68 * params.amplitude - t * 22
      points.push([x, y])
    }

    context.beginPath()
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    })
    context.strokeStyle = palette.accent
    context.lineWidth = 3
    context.stroke()

    context.lineTo(right, bottom)
    context.lineTo(left, bottom)
    context.closePath()
    const area = context.createLinearGradient(0, top, 0, bottom)
    area.addColorStop(0, 'rgba(34, 211, 238, 0.22)')
    area.addColorStop(1, 'rgba(34, 211, 238, 0)')
    context.fillStyle = area
    context.fill()

    const bars = 28
    for (let i = 0; i < bars; i++) {
      const barX = 64 + i * 32
      const barHeight = 12 + Math.abs(Math.sin(now * 1.4 + i * 0.6)) * 62
      context.fillStyle = i % 4 === 0 ? palette.accent : 'rgba(94, 234, 212, 0.35)'
      context.fillRect(barX, h - 62 - barHeight, 14, barHeight)
    }

    context.strokeStyle = 'rgba(34, 211, 238, 0.75)'
    context.lineWidth = 1
    context.strokeRect(16, 16, w - 32, h - 32)
    context.strokeStyle = 'rgba(168, 85, 247, 0.55)'
    context.strokeRect(24, 24, w - 48, h - 48)
  }

  let last = 0
  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    if (!params.running) return
    time += delta
    if (time - last < 0.06) return
    last = time
    draw(time)
    texture.needsUpdate = true
  })

  draw(0)
  texture.needsUpdate = true

  gui = new GUI({ title: '画布看板' })
  gui.add(params, 'speed', 0, 2, 0.05).name('刷新速度')
  gui.add(params, 'amplitude', 0.2, 2, 0.05).name('波形幅度')
  gui.addColor(palette, 'accent').name('主色').onChange((value: string) => {
    params.accent = value
    palette.accent = value
  })
  gui.add(params, 'running').name('播放')
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>