<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0, 11]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 30 }"
    :clear-color="0x03040b"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="VORTEX SHADER"
        title="涡旋通道 · 螺旋场"
        note="片元着色器在极坐标里叠加螺旋臂与噪声，中心形成深孔；外围粒子环与三道能量轨一起旋转。"
        :stats="[
          { label: '涡臂', value: 5 },
          { label: '粒子', value: 480 },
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

  addDustField(scene, { count: 700, radius: 18, color: 0x8b5cf6, size: 0.026, opacity: 0.3 })

  const uniforms = {
    uTime: { value: 0 },
    uStrength: { value: 1 },
    uRadius: { value: 1 },
    uColorA: { value: new THREE.Color(0x312e81) },
    uColorB: { value: new THREE.Color(0x22d3ee) },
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
      uniform float uStrength;
      uniform float uRadius;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float angle = atan(p.y, p.x);
        float arms = sin(angle * 5.0 + 4.2 / max(r * uRadius, 0.08) + uTime * 2.1);
        float spiral = pow(0.5 + 0.5 * arms, 3.0);
        float grain = sin(r * 46.0 - uTime * 5.0) * 0.5 + 0.5;
        vec3 color = mix(uColorA, uColorB, spiral * 0.85 + grain * 0.08);
        color += uColorB * smoothstep(0.38, 0.0, r) * 1.4;
        color *= 0.55 + spiral * 0.85;
        float alpha = smoothstep(0.94, 0.05, r) * (0.18 + spiral * 0.58);
        alpha *= uStrength;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })

  const portal = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), portalMaterial)
  portal.position.z = 0
  scene.add(portal)

  const rings: THREE.Mesh[] = []
  ;[2.7, 3.6, 4.5].forEach((radius, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.035, 8, 140),
      new THREE.MeshBasicMaterial({
        color: [0x22d3ee, 0xa855f7, 0xf472b6][index],
        transparent: true,
        opacity: 0.35 + index * 0.08,
        blending: THREE.AdditiveBlending,
      })
    )
    ring.position.z = -0.3 + index * 0.15
    ring.rotation.x = Math.PI / 2 + (index - 1) * 0.18
    ring.rotation.y = index * 0.25
    scene.add(ring)
    rings.push(ring)
  })

  const particles = new THREE.Group()
  scene.add(particles)
  const count = 480
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const colorA = new THREE.Color(0x67e8f9)
  const colorB = new THREE.Color(0xc084fc)
  for (let i = 0; i < count; i++) {
    const radius = 2.1 + Math.random() * 4.2
    const angle = Math.random() * Math.PI * 2
    const y = (Math.random() - 0.5) * 0.7
    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.45
    const color = colorA.clone().lerp(colorB, Math.random())
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const particleTexture = makeDotTexture()
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.08,
      map: particleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      alphaTest: 0.03,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  particles.add(points)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  )
  scene.add(core)

  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  coreGlow.scale.setScalar(3.2)
  scene.add(coreGlow)

  const params = { strength: 1, radius: 1, speed: 1, spin: 0.35 }
  gui = new GUI({ title: '涡旋参数' })
  gui.add(params, 'strength', 0, 2, 0.01).name('涡旋强度').onChange((value: number) => {
    uniforms.uStrength.value = value
  })
  gui.add(params, 'radius', 0.2, 2, 0.01).name('涡臂半径').onChange((value: number) => {
    uniforms.uRadius.value = value
  })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('旋转速度')
  gui.add(params, 'spin', 0, 1.2, 0.01).name('粒子环转速')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    uniforms.uTime.value = time
    portal.rotation.z -= delta * params.speed * 0.08
    particles.rotation.y += delta * params.spin
    rings.forEach((ring, index) => {
      ring.rotation.z += delta * (0.1 + index * 0.06) * params.spin
    })
    coreGlow.scale.setScalar(2.8 + Math.sin(time * 2.2) * 0.35)
  })
}

function makeDotTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.72)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(canvas)
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>