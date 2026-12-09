<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.4, 11]"
    :camera-look-at="[0, 2.2, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 40 }"
    :clear-color="0x03060d"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="ENERGY SPHERE"
        title="能量球 · 城市反应堆"
        note="冷暖两色在球面流动，外围环和城市剪影衬托出反应堆的尺度。"
        :stats="[
          { label: '球体', value: 'Shader' },
          { label: '建筑', value: 64 },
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

function makeRadialTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(34,211,238,0.8)')
    gradient.addColorStop(0.4, 'rgba(14,116,144,0.35)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(canvas)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 12, 34)
  if (controls) {
    controls.target.set(0, 2.2, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x6b7ba8, 0.4))
  const reactorLight = new THREE.PointLight(0x22d3ee, 8, 16, 2)
  reactorLight.position.set(0, 2.4, 0)
  scene.add(reactorLight)
  const warmLight = new THREE.PointLight(0xf472b6, 4, 14, 2)
  warmLight.position.set(-4, 3, -2)
  scene.add(warmLight)

  addStudioFloor(scene, { y: 0, size: 34, color: 0x07101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 320, radius: 17, color: 0x4f83ff, size: 0.03, opacity: 0.34 })

  const city = new THREE.Group()
  city.position.z = -2
  scene.add(city)
  const cityMaterial = new THREE.MeshStandardMaterial({
    color: 0x0a1b2b,
    roughness: 0.5,
    metalness: 0.35,
    emissive: 0x06263a,
    emissiveIntensity: 0.55,
  })
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2
    const radius = 3.8 + (i % 4) * 1.1
    const height = 0.45 + (i % 7) * 0.15 + Math.random() * 0.35
    const width = 0.6 + Math.random() * 0.7
    const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, width), cityMaterial)
    building.position.set(Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius)
    building.rotation.y = angle
    city.add(building)
  }

  const glowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      map: makeRadialTexture(),
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  glowPlane.rotation.x = -Math.PI / 2
  glowPlane.position.y = 0.02
  scene.add(glowPlane)

  const energyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 1 },
      uColorA: { value: new THREE.Color(0x22d3ee) },
      uColorB: { value: new THREE.Color(0xf97316) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec3 vNormal;
      varying vec3 vWorld;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 2.2);
        float bands = 0.5 + 0.5 * sin(vWorld.y * 9.0 + uTime * 2.3);
        float hotspot = pow(0.5 + 0.5 * sin(vWorld.x * 7.0 - uTime * 1.5), 6.0);
        vec3 color = mix(uColorA, uColorB, bands * 0.45 + hotspot * 0.35);
        color += vec3(0.35, 0.8, 1.0) * fresnel * 0.7;
        float alpha = 0.18 + fresnel * 0.42 + hotspot * 0.16;
        gl_FragColor = vec4(color, alpha * uPulse);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const energySphere = new THREE.Mesh(new THREE.SphereGeometry(1.65, 72, 48), energyMaterial)
  energySphere.position.set(0, 2.4, 0)
  scene.add(energySphere)

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0x071a2a })
  )
  core.position.copy(energySphere.position)
  scene.add(core)

  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(1.76, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      wireframe: true,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
    })
  )
  wire.position.copy(energySphere.position)
  scene.add(wire)

  const rings = new THREE.Group()
  scene.add(rings)
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35 + i * 0.28, 0.035, 8, 120),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x22d3ee : 0xf472b6,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    ring.position.set(0, 2.4, 0)
    ring.rotation.x = Math.PI / 2 + i * 0.32
    ring.rotation.y = i * 0.6
    rings.add(ring)
  }

  const params = {
    spin: 0.3,
    pulse: 1,
    cityGlow: 0.55,
  }
  gui = new GUI({ title: '反应堆参数' })
  gui.add(params, 'spin', 0, 1.5, 0.05).name('能量旋转')
  gui.add(params, 'pulse', 0, 2, 0.05).name('脉冲强度').onChange((value: number) => {
    energyMaterial.uniforms.uPulse.value = value
  })
  gui.add(params, 'cityGlow', 0, 1.5, 0.05).name('城市辉光').onChange((value: number) => {
    cityMaterial.emissiveIntensity = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    energyMaterial.uniforms.uTime.value = time
    energySphere.rotation.y += delta * params.spin
    wire.rotation.y -= delta * params.spin * 0.6
    rings.rotation.y += delta * 0.12
    rings.rotation.z += delta * 0.05
    reactorLight.intensity = 6 + Math.sin(time * 2) * 2.4 * params.pulse
    glowPlane.material.opacity = 0.3 + Math.sin(time * 1.4) * 0.1
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
