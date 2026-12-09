<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.8, 13]"
    :camera-look-at="[0, 2.9, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 50 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="WIFI SHADER"
        title="Wi-Fi 信号 · 同心波"
        note="信号弧从发射器向外扩散，背景涟漪和 420 个信号粒子同步推进，形成可视化的无线覆盖。"
        :stats="[
          { label: '信号弧', value: 3 },
          { label: '粒子', value: 420 },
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

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 16, 38)
  if (controls) {
    controls.target.set(0, 2.9, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.45))
  const keyLight = new THREE.DirectionalLight(0xdffaff, 2.6)
  keyLight.position.set(4, 10, 6)
  scene.add(keyLight)

  addStudioFloor(scene, { y: 0, size: 34, color: 0x06101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 240, radius: 18, color: 0x67e8f9, size: 0.03, opacity: 0.28 })

  const waveMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0x22d3ee) },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float d = length(p) * 2.0;
        float waveA = sin(d * 20.0 - uTime * 2.6);
        float waveB = sin(d * 42.0 - uTime * 4.1 + 1.2);
        float ringA = smoothstep(0.055, 0.0, abs(waveA));
        float ringB = smoothstep(0.045, 0.0, abs(waveB));
        float angle = atan(p.y, p.x);
        float spoke = smoothstep(0.02, 0.0, abs(mod(angle - uTime * 0.4, 6.28318) - 3.14159));
        float fade = smoothstep(0.76, 0.22, d);
        float alpha = (ringA * 0.35 + ringB * 0.18 + spoke * 0.35) * fade;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const wavePlane = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), waveMaterial)
  wavePlane.position.set(0, 3.1, -1.8)
  scene.add(wavePlane)

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.7, 0.65, 32),
    new THREE.MeshStandardMaterial({ color: 0x10202a, metalness: 0.6, roughness: 0.3 })
  )
  pedestal.position.y = 0.32
  scene.add(pedestal)

  const emitter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 1.1, 16),
    new THREE.MeshStandardMaterial({ color: 0x173243, metalness: 0.6, roughness: 0.2, emissive: 0x0e7490, emissiveIntensity: 0.5 })
  )
  emitter.position.y = 1.35
  scene.add(emitter)

  const source = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xd9feff })
  )
  source.position.y = 2.25
  scene.add(source)

  const sourceHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  sourceHalo.position.copy(source.position)
  scene.add(sourceHalo)

  const arcs: THREE.Mesh[] = []
  const arcMaterials: THREE.MeshBasicMaterial[] = []
  const arcRadii = [0.9, 1.5, 2.1]
  arcRadii.forEach((radius, index) => {
    const material = new THREE.MeshBasicMaterial({
      color: [0x67e8f9, 0x22d3ee, 0x34d399][index],
      transparent: true,
      opacity: 0.8 - index * 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const arc = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.07, 64, 1, Math.PI / 5, Math.PI * 3 / 5), material)
    arc.position.set(0, 2.25, 0.2)
    scene.add(arc)
    arcs.push(arc)
    arcMaterials.push(material)
  })

  const particleCount = 420
  const particleGeometry = new THREE.BufferGeometry()
  const positions = new Float32Array(particleCount * 3)
  const angles = new Float32Array(particleCount)
  const radii = new Float32Array(particleCount)
  const speeds = new Float32Array(particleCount)
  for (let i = 0; i < particleCount; i++) {
    angles[i] = Math.random() * Math.PI * 2
    radii[i] = Math.random() * 3.4
    speeds[i] = 0.35 + Math.random() * 0.8
    positions[i * 3] = Math.cos(angles[i]) * radii[i]
    positions[i * 3 + 1] = 2.25 + Math.sin(angles[i]) * radii[i]
    positions[i * 3 + 2] = 0.35
  }
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const particles = new THREE.Points(
    particleGeometry,
    new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.055,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  scene.add(particles)

  const params = { speed: 1, pulse: 1, showParticles: true }
  gui = new GUI({ title: 'Wi-Fi 信号' })
  gui.add(params, 'speed', 0.2, 2.5, 0.05).name('扩散速度')
  gui.add(params, 'pulse', 0.2, 1.6, 0.01).name('弧线亮度')
  gui.add(params, 'showParticles').name('信号粒子').onChange((value: boolean) => {
    particles.visible = value
  })

  let time = 0
  const updateParticles = (delta: number) => {
    const array = particleGeometry.attributes.position.array as Float32Array
    for (let i = 0; i < particleCount; i++) {
      radii[i] += speeds[i] * delta * params.speed
      if (radii[i] > 4.2) radii[i] = 0.2
      const angle = angles[i] + time * 0.04
      array[i * 3] = Math.cos(angle) * radii[i]
      array[i * 3 + 1] = 2.25 + Math.sin(angle) * radii[i]
      array[i * 3 + 2] = 0.35
    }
    particleGeometry.attributes.position.needsUpdate = true
  }

  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    waveMaterial.uniforms.uTime.value = time
    arcs.forEach((arc, index) => {
      const phase = time * 0.8 + index * 0.35
      const pulse = 0.9 + Math.sin(phase) * 0.1
      arc.scale.setScalar(pulse)
      arcMaterials[index].opacity = (0.45 + Math.sin(phase) * 0.25) * params.pulse
    })
    updateParticles(delta)
    sourceHalo.scale.setScalar(1 + Math.sin(time * 2.2) * 0.12)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
