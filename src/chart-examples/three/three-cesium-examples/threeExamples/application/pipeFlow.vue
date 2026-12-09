<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[8, 6, 13]"
    :camera-look-at="[0.4, 2.4, 0]"
    :camera-options="{ fov: 44, near: 0.1, far: 55 }"
    :clear-color="0x03060c"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="TUBE FLOW"
        title="管道流动 · 程序化贴图"
        note="CatmullRom 曲线生成弯管，沿管长重复的箭头贴图持续偏移；四颗流动粒子沿曲线采样，给静止管线补上速度。"
        :stats="[
          { label: '管径', value: '0.55' },
          { label: '流动', value: '4 节点' },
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
  scene.fog = new THREE.Fog(0x03060c, 15, 42)
  controls.target.set(0.4, 2.4, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 28, color: 0x050b14, gridColor: 0x155e75, gridOpacity: 0.3 })
  addDustField(scene, { count: 500, radius: 17, color: 0x67e8f9, size: 0.028, opacity: 0.26 })

  scene.add(new THREE.AmbientLight(0x26364d, 2))
  const key = new THREE.DirectionalLight(0xe3f2ff, 2.8)
  key.position.set(6, 10, 7)
  scene.add(key)
  const rim = new THREE.PointLight(0xa855f7, 26, 20, 2)
  rim.position.set(-5, 5, -5)
  scene.add(rim)

  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-3.2, 0.8, 0),
      new THREE.Vector3(-1.2, 1, 0),
      new THREE.Vector3(-1.2, 4.1, 0),
      new THREE.Vector3(0.8, 4.9, 0.8),
      new THREE.Vector3(2.9, 4, 0.8),
      new THREE.Vector3(3.5, 1.2, 0.6),
      new THREE.Vector3(2, 0.65, 0),
      new THREE.Vector3(0.2, 1.1, 0),
      new THREE.Vector3(-1.2, 2.8, 0),
    ],
    false,
    'catmullrom',
    0.35
  )

  const flowCanvas = document.createElement('canvas')
  flowCanvas.width = 256
  flowCanvas.height = 64
  const flowContext = flowCanvas.getContext('2d')!
  flowContext.fillStyle = '#071521'
  flowContext.fillRect(0, 0, 256, 64)
  for (let i = 0; i < 4; i++) {
    flowContext.fillStyle = 'rgba(34, 211, 238, 0.86)'
    flowContext.beginPath()
    flowContext.moveTo(i * 64 + 10, 18)
    flowContext.lineTo(i * 64 + 44, 32)
    flowContext.lineTo(i * 64 + 10, 46)
    flowContext.closePath()
    flowContext.fill()
    flowContext.fillStyle = 'rgba(168, 85, 247, 0.38)'
    flowContext.fillRect(i * 64 + 48, 27, 14, 10)
  }
  const flowTexture = new THREE.CanvasTexture(flowCanvas)
  flowTexture.colorSpace = THREE.SRGBColorSpace
  flowTexture.wrapS = THREE.RepeatWrapping
  flowTexture.wrapT = THREE.RepeatWrapping
  flowTexture.repeat.set(4, 1)

  const pipeGroup = new THREE.Group()
  scene.add(pipeGroup)

  const tubeGeometry = new THREE.TubeGeometry(curve, 260, 0.55, 20, false)
  const tube = new THREE.Mesh(
    tubeGeometry,
    new THREE.MeshStandardMaterial({
      color: 0x8fb6c8,
      map: flowTexture,
      emissive: 0x0891b2,
      emissiveMap: flowTexture,
      emissiveIntensity: 0.9,
      metalness: 0.45,
      roughness: 0.3,
    })
  )
  pipeGroup.add(tube)

  // 叠加一层加法混合的贴图，让箭头不被金属底色吞掉。
  const flowSurface = new THREE.Mesh(
    tubeGeometry,
    new THREE.MeshBasicMaterial({
      map: flowTexture,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  )
  flowSurface.scale.setScalar(1.012)
  pipeGroup.add(flowSurface)

  const glowTube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 260, 0.72, 12, false),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  pipeGroup.add(glowTube)

  const packets: THREE.Mesh[] = []
  const packetMaterial = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  for (let i = 0; i < 4; i++) {
    // 环状流标套在管壁外侧，既不会被管体遮住，也能读出移动方向。
    const packet = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 8, 32), packetMaterial)
    pipeGroup.add(packet)
    packets.push(packet)
  }

  const nozzleMaterial = new THREE.MeshStandardMaterial({
    color: 0x0c1b28,
    metalness: 0.7,
    roughness: 0.3,
    emissive: 0x0891b2,
    emissiveIntensity: 0.25,
  })
  for (const t of [0.02, 0.98]) {
    const point = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 10, 32), nozzleMaterial)
    ring.position.copy(point)
    ring.lookAt(point.clone().add(tangent))
    pipeGroup.add(ring)
  }

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(3.8, 3.84, 96),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  )
  marker.rotation.x = -Math.PI / 2
  marker.position.y = 0.02
  scene.add(marker)

  const params = { speed: 0.42, spin: 0.1, glow: 0.07 }
  gui = new GUI({ title: '管道流动' })
  gui.add(params, 'speed', 0, 1.5, 0.01).name('流速')
  gui.add(params, 'spin', 0, 0.5, 0.01).name('整体旋转')
  gui.add(params, 'glow', 0, 0.3, 0.005).name('外发光').onChange((value: number) => {
    ;(glowTube.material as THREE.MeshBasicMaterial).opacity = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    flowTexture.offset.x = -time * 1.8
    packets.forEach((packet, index) => {
      const t = (time * 0.22 + index / packets.length) % 1
      const point = curve.getPointAt(t)
      const tangent = curve.getTangentAt(t)
      packet.position.copy(point)
      packet.lookAt(point.clone().add(tangent))
      packet.scale.setScalar(1 + Math.sin(time * 4 + index) * 0.06)
    })
    pipeGroup.rotation.y += delta * params.spin
    marker.rotation.z += delta * 0.08
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>