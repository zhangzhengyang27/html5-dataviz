<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0, 10]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 30 }"
    :clear-color="0x03040b"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="WAVE SCAN"
        title="环波扫描 · 脉冲通道"
        note="极坐标片元着色器反复发射同心波环，三道实体轨与 320 个粒子负责前景；波速、频率和色相都可实时调。"
        :stats="[
          { label: '波环', value: 3 },
          { label: '粒子', value: 320 },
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
import { addDustField } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03040b)
  controls.target.set(0, 0, 0)
  controls.enableDamping = true
  controls.update()

  addDustField(scene, { count: 650, radius: 16, color: 0x8b5cf6, size: 0.026, opacity: 0.28 })

  const uniforms = {
    uTime: { value: 0 },
    uFrequency: { value: 24 },
    uColorA: { value: new THREE.Color(0x6d28d9) },
    uColorB: { value: new THREE.Color(0x22d3ee) },
    uIntensity: { value: 1 },
  }

  const portalMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uFrequency;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float angle = atan(p.y, p.x);
        float wave = sin(r * uFrequency - uTime * 4.2 + sin(angle * 4.0) * 0.6);
        float ring = smoothstep(0.78, 1.0, wave);
        float slow = sin(r * 11.0 - uTime * 1.3) * 0.5 + 0.5;
        vec3 color = mix(uColorA, uColorB, ring * 0.8 + slow * 0.22);
        color += uColorB * pow(ring, 2.0) * 0.85;
        color += vec3(0.9, 0.95, 1.0) * smoothstep(0.06, 0.0, r) * 0.8;
        float alpha = smoothstep(0.78, 0.05, r) * (0.12 + ring * 0.66 + slow * 0.1);
        alpha *= uIntensity;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })

  const portal = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), portalMaterial)
  scene.add(portal)

  const rings: THREE.Mesh[] = []
  ;[2.2, 3.1, 4.0].forEach((radius, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.032, 8, 150),
      new THREE.MeshBasicMaterial({
        color: index === 1 ? 0x22d3ee : 0xa78bfa,
        transparent: true,
        opacity: 0.32 + index * 0.08,
        blending: THREE.AdditiveBlending,
      })
    )
    ring.position.z = 0.15
    scene.add(ring)
    rings.push(ring)
  })

  const orbs = new THREE.Group()
  scene.add(orbs)
  const count = 320
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const radius = 2.1 + Math.random() * 3.9
    const angle = Math.random() * Math.PI * 2
    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 1] = Math.sin(angle) * radius
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.4
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.055,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      map: makeDotTexture(),
      alphaTest: 0.02,
    })
  )
  orbs.add(points)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  )
  scene.add(core)

  const params = { speed: 1, frequency: 24, intensity: 1, spin: 0.12 }
  gui = new GUI({ title: '环波扫描' })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('波速')
  gui.add(params, 'frequency', 4, 48, 1).name('波频').onChange((value: number) => {
    uniforms.uFrequency.value = value
  })
  gui.add(params, 'intensity', 0, 2, 0.01).name('强度').onChange((value: number) => {
    uniforms.uIntensity.value = value
  })
  gui.add(params, 'spin', 0, 0.8, 0.01).name('粒子环转速')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    uniforms.uTime.value = time
    orbs.rotation.z += delta * params.spin
    rings.forEach((ring, index) => {
      ring.rotation.z += delta * (0.1 + index * 0.08) * params.spin
      ring.scale.setScalar(1 + Math.sin(time * 1.3 + index) * 0.02)
    })
    core.scale.setScalar(1 + Math.sin(time * 2) * 0.12)
  })
}

function makeDotTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.65)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(canvas)
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>