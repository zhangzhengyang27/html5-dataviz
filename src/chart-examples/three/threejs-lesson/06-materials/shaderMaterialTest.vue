<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.8, 8]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 30 }"
    :clear-color="0x04070d"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="SHADER POINTS"
        title="着色器材质 · 粒子球"
        badge="GLSL"
        note="三层 GPU 点云叠在一起；顶点大小和片元颜色都由着色器实时计算。"
        :stats="[
          { label: '图层', value: 3 },
          { label: '顶点', value: '3 × 3.4k' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '../../ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField } from '@three-examples/shared/lab'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04070d)
  scene.fog = new THREE.Fog(0x04070d, 8, 24)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  const layers: THREE.Points[] = []
  const materials: THREE.ShaderMaterial[] = []
  const particleGroup = new THREE.Group()
  scene.add(particleGroup)

  const geometry = new THREE.SphereGeometry(1.65, 72, 48)
  geometry.computeVertexNormals()

  const palettes = [
    { a: 0x22d3ee, b: 0xf472b6 },
    { a: 0xfbbf24, b: 0x22d3ee },
    { a: 0xa78bfa, b: 0x34d399 },
  ]

  palettes.forEach((palette, index) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 1 },
        uColorA: { value: new THREE.Color(palette.a) },
        uColorB: { value: new THREE.Color(palette.b) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uScale;
        varying vec3 vPosition;

        void main() {
          vPosition = position;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float pulse = 0.5 + 0.5 * sin(uTime * 2.0 + position.y * 7.0);
          gl_PointSize = (pulse * uScale + 0.25) * (34.0 / max(1.5, -mvPosition.z)) + 1.0;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vPosition;

        void main() {
          vec2 point = gl_PointCoord - 0.5;
          float radius = length(point);
          if (radius > 0.5) discard;

          float mixValue = 0.5 + 0.5 * sin(vPosition.x * 2.2 + vPosition.y * 3.4 + uTime * 1.3);
          vec3 color = mix(uColorA, uColorB, mixValue);
          float alpha = pow(1.0 - radius * 2.0, 2.0);
          gl_FragColor = vec4(color, alpha * 0.62);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
    materials.push(material)

    const points = new THREE.Points(geometry, material)
    points.scale.setScalar(1 + index * 0.14)
    points.rotation.set(index * 0.3, index * 0.4, 0)
    particleGroup.add(points)
    layers.push(points)
  })

  const rings = new THREE.Group()
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3 + i * 0.22, 0.028, 8, 120), ringMaterial)
    ring.rotation.x = Math.PI / 2 + i * 0.28
    ring.rotation.y = i * 0.5
    rings.add(ring)
  }
  scene.add(rings)

  addDustField(scene, { count: 320, radius: 15, color: 0x4f83ff, size: 0.03, opacity: 0.36 })

  const params = {
    speed: 1,
    pointScale: 1,
    showRings: true,
  }
  gui = new GUI({ title: '粒子着色器' })
  gui.add(params, 'speed', 0.2, 2.5, 0.05).name('流速')
  gui.add(params, 'pointScale', 0.2, 2, 0.05).name('点尺寸').onChange((value: number) => {
    materials.forEach((material) => {
      material.uniforms.uScale.value = value
    })
  })
  gui.add(params, 'showRings').name('轨道环').onChange((value: boolean) => {
    rings.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    materials.forEach((material) => {
      material.uniforms.uTime.value = time
    })
    particleGroup.rotation.y += delta * 0.25
    particleGroup.rotation.x = Math.sin(time * 0.3) * 0.18
    rings.rotation.y += delta * 0.2
    rings.rotation.z += delta * 0.06
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
