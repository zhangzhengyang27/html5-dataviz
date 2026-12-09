<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 5.2, 15]"
    :camera-look-at="[0, 3, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 50 }"
    :clear-color="0x04030a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="LIGHT ICON"
        title="光之图标 · 全息环"
        note="五个程序化图标悬浮在光柱上，底部脉冲环向外扩散；整体缓慢绕中心旋转。"
        :stats="[
          { label: '图标', value: 5 },
          { label: '光柱', value: 6 },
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

type IconKind = 'pin' | 'chat' | 'heart' | 'star' | 'bolt'

/** 用 Canvas 直接绘制线性图标，避免依赖外部 PNG 和字体图标。 */
function createIconTexture(kind: IconKind) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')!
  context.clearRect(0, 0, 256, 256)
  context.strokeStyle = 'rgba(235,255,255,0.95)'
  context.lineWidth = 12
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.shadowColor = '#67e8f9'
  context.shadowBlur = 22

  if (kind === 'pin') {
    context.beginPath()
    context.arc(128, 96, 44, 0, Math.PI * 2)
    context.stroke()
    context.beginPath()
    context.moveTo(96, 126)
    context.lineTo(128, 205)
    context.lineTo(160, 126)
    context.stroke()
    context.beginPath()
    context.arc(128, 96, 16, 0, Math.PI * 2)
    context.stroke()
  } else if (kind === 'chat') {
    context.beginPath()
    context.moveTo(58, 72)
    context.lineTo(198, 72)
    context.quadraticCurveTo(216, 72, 216, 94)
    context.lineTo(216, 156)
    context.quadraticCurveTo(216, 178, 194, 178)
    context.lineTo(122, 178)
    context.lineTo(78, 212)
    context.lineTo(86, 178)
    context.lineTo(58, 178)
    context.quadraticCurveTo(40, 178, 40, 156)
    context.lineTo(40, 94)
    context.quadraticCurveTo(40, 72, 58, 72)
    context.stroke()
    context.beginPath()
    context.moveTo(86, 118)
    context.lineTo(170, 118)
    context.moveTo(86, 144)
    context.lineTo(144, 144)
    context.stroke()
  } else if (kind === 'heart') {
    context.beginPath()
    context.moveTo(128, 200)
    context.bezierCurveTo(110, 178, 56, 138, 56, 96)
    context.bezierCurveTo(56, 66, 86, 50, 112, 66)
    context.lineTo(128, 82)
    context.lineTo(144, 66)
    context.bezierCurveTo(170, 50, 200, 66, 200, 96)
    context.bezierCurveTo(200, 138, 146, 178, 128, 200)
    context.stroke()
  } else if (kind === 'star') {
    const points: Array<[number, number]> = []
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? 74 : 34
      const angle = -Math.PI / 2 + (i * Math.PI) / 5
      points.push([128 + Math.cos(angle) * radius, 128 + Math.sin(angle) * radius])
    }
    context.beginPath()
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    })
    context.closePath()
    context.stroke()
  } else {
    context.beginPath()
    context.moveTo(142, 38)
    context.lineTo(86, 140)
    context.lineTo(128, 140)
    context.lineTo(112, 218)
    context.lineTo(176, 110)
    context.lineTo(132, 110)
    context.closePath()
    context.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** 竖直渐变光柱贴图；顶部淡出，让全息柱没有硬切边。 */
function createBeamTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 512
  const context = canvas.getContext('2d')!
  const gradient = context.createLinearGradient(0, 512, 0, 0)
  gradient.addColorStop(0, 'rgba(255,255,255,0.7)')
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.18)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(12, 0, 40, 512)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04030a)
  scene.fog = new THREE.Fog(0x04030a, 18, 42)
  if (controls) {
    controls.target.set(0, 3, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x7d8fb8, 0.5))
  const keyLight = new THREE.DirectionalLight(0xdffaff, 2.6)
  keyLight.position.set(5, 12, 8)
  scene.add(keyLight)

  addStudioFloor(scene, { y: 0, size: 36, color: 0x06050d, gridColor: 0x2a1a42 })
  addDustField(scene, { count: 300, radius: 20, color: 0x67e8f9, size: 0.03, opacity: 0.28 })

  const beamTexture = createBeamTexture()
  const iconKinds: IconKind[] = ['pin', 'chat', 'heart', 'star', 'bolt']
  const iconColors = [0x22d3ee, 0xa855f7, 0xf472b6, 0xfacc15, 0x34d399]

  const carousel = new THREE.Group()
  scene.add(carousel)

  const icons: THREE.Sprite[] = []
  const pulses: Array<{ mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; phase: number }> = []

  iconKinds.forEach((kind, index) => {
    const angle = (index / iconKinds.length) * Math.PI * 2
    const radius = 4.4
    const iconGroup = new THREE.Group()
    iconGroup.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius)
    carousel.add(iconGroup)

    const beam = new THREE.Sprite(new THREE.SpriteMaterial({
      map: beamTexture,
      color: iconColors[index],
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
    beam.scale.set(2.7, 10, 1)
    beam.position.y = 5
    iconGroup.add(beam)

    const icon = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createIconTexture(kind),
      color: iconColors[index],
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))
    icon.scale.set(2.3, 2.3, 1)
    icon.position.y = 2.7
    iconGroup.add(icon)
    icons.push(icon)

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.78, 64),
      new THREE.MeshBasicMaterial({
        color: iconColors[index],
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.03
    iconGroup.add(ring)

    const pulse = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.82, 64),
      new THREE.MeshBasicMaterial({
        color: iconColors[index],
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    pulse.rotation.x = -Math.PI / 2
    pulse.position.y = 0.04
    iconGroup.add(pulse)
    pulses.push({ mesh: pulse, material: pulse.material as THREE.MeshBasicMaterial, phase: index / iconKinds.length })
  })

  const centerBeam = new THREE.Sprite(new THREE.SpriteMaterial({
    map: beamTexture,
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }))
  centerBeam.scale.set(1.6, 13, 1)
  centerBeam.position.y = 6.5
  scene.add(centerBeam)

  const centerSource = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xdffaff })
  )
  centerSource.position.y = 0.4
  scene.add(centerSource)

  const params = { orbit: 0.16, pulse: 1, showBeams: true }
  gui = new GUI({ title: '光之图标' })
  gui.add(params, 'orbit', 0, 0.8, 0.01).name('环绕速度')
  gui.add(params, 'pulse', 0.2, 1.6, 0.01).name('脉冲强度')
  gui.add(params, 'showBeams').name('光柱').onChange((value: boolean) => {
    carousel.children.forEach((child) => {
      const beam = child.children[0]
      if (beam) beam.visible = value
    })
    centerBeam.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    carousel.rotation.y += delta * params.orbit
    icons.forEach((icon, index) => {
      icon.position.y = 2.7 + Math.sin(time * 1.3 + index) * 0.12
    })
    pulses.forEach((pulse) => {
      const cycle = (time * 0.7 + pulse.phase) % 1
      const scale = 1 + cycle * 2.8
      pulse.mesh.scale.setScalar(scale)
      pulse.material.opacity = (1 - cycle) * 0.45 * params.pulse
    })
    centerSource.scale.setScalar(1 + Math.sin(time * 3) * 0.1)
    ;(centerBeam.material as THREE.SpriteMaterial).opacity = 0.18 + Math.sin(time * 1.5) * 0.06
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
