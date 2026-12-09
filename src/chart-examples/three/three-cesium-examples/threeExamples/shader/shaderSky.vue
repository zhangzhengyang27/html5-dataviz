<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.5, 16]"
    :camera-look-at="[0, 7, -20]"
    :camera-options="{ fov: 45, near: 0.1, far: 2000 }"
    :clear-color="0x071426"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="SHADER SKY"
        title="着色器天空 · 日落"
        note="渐变天穹、太阳光晕、程序化云带和三层远山，组成一片可以旋转观察的黄昏。"
        :stats="[
          { label: '天穹', value: 'GLSL' },
          { label: '远山', value: '3 层' },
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
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function makeSunGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(255,248,218,0.95)')
    gradient.addColorStop(0.18, 'rgba(255,214,150,0.66)')
    gradient.addColorStop(0.55, 'rgba(255,140,70,0.2)')
    gradient.addColorStop(1, 'rgba(255,100,40,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(canvas)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x071426)
  scene.fog = new THREE.Fog(0xc08362, 45, 190)
  if (controls) {
    controls.target.set(0, 12, -20)
    controls.enableDamping = true
    controls.update()
  }

  const sunPosition = new THREE.Vector3(15, 27, -78)
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x3b82f6) },
      bottomColor: { value: new THREE.Color(0xf29a64) },
      offset: { value: 14 },
      exponent: { value: 0.45 },
      sunDirection: { value: sunPosition.clone().normalize() },
      uTime: { value: 0 },
      uCloud: { value: 0.42 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      uniform vec3 sunDirection;
      uniform float uTime;
      uniform float uCloud;
      varying vec3 vWorldPosition;

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = normalize(vWorldPosition + offset).y;
        vec3 color = mix(bottomColor, topColor, pow(max(h, 0.0), exponent));

        // 方向空间的三组正弦叠加出缓慢漂移的云带，避免使用矩形 Sprite。
        float n = sin(dir.x * 8.0 + sin(dir.z * 5.0) + uTime * 0.05);
        n *= sin(dir.z * 6.0 + sin(dir.x * 4.0) - uTime * 0.035);
        n += 0.5 * sin(dir.x * 17.0 + dir.z * 12.0 + uTime * 0.02);
        float clouds = smoothstep(0.08, 0.72, n) * smoothstep(0.02, 0.22, dir.y);
        color = mix(color, vec3(1.0, 0.88, 0.78), clouds * uCloud);

        float sun = pow(max(dot(dir, sunDirection), 0.0), 96.0);
        color += vec3(1.0, 0.6, 0.26) * sun * 1.8;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 32), skyMaterial)
  scene.add(sky)

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(4.0, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff6cf, toneMapped: false })
  )
  sun.position.copy(sunPosition)
  scene.add(sun)

  const sunGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSunGlowTexture(),
      color: 0xffc07a,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  sunGlow.scale.set(38, 38, 1)
  sunGlow.position.copy(sunPosition)
  scene.add(sunGlow)

  const reflection = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSunGlowTexture(),
      color: 0xff9b5c,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  reflection.scale.set(12, 4, 1)
  reflection.position.set(sunPosition.x, -2.6, -22)
  scene.add(reflection)

  const mountainLayers = [
    { z: -46, color: 0x0b2033, height: 13, count: 13 },
    { z: -66, color: 0x081827, height: 20, count: 11 },
    { z: -86, color: 0x06111d, height: 27, count: 9 },
  ]
  mountainLayers.forEach((layer) => {
    const group = new THREE.Group()
    const material = new THREE.MeshBasicMaterial({ color: layer.color })
    for (let i = 0; i < layer.count; i++) {
      const radius = 7 + Math.random() * 12
      const height = layer.height + Math.random() * layer.height
      const mountain = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 5), material)
      mountain.position.set(-88 + i * (176 / layer.count) + Math.random() * 8, -3, layer.z)
      mountain.rotation.y = Math.random() * Math.PI
      group.add(mountain)
    }
    scene.add(group)
  })

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600),
    new THREE.MeshBasicMaterial({ color: 0x071827 })
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = -3.1
  scene.add(water)

  const params = {
    sunHeight: 27,
    cloudStrength: 0.42,
    cloudSpeed: 1,
  }
  gui = new GUI({ title: '天空参数' })
  gui.add(params, 'sunHeight', 10, 60, 1).name('太阳高度').onChange((value: number) => {
    sunPosition.y = value
    sun.position.y = value
    sunGlow.position.y = value
    reflection.position.y = -2.6 + (value - 10) * 0.02
    skyMaterial.uniforms.sunDirection.value.set(sunPosition.x, value, sunPosition.z).normalize()
  })
  gui.add(params, 'cloudStrength', 0, 1, 0.01).name('云带强度').onChange((value: number) => {
    skyMaterial.uniforms.uCloud.value = value
  })
  gui.add(params, 'cloudSpeed', 0, 2.5, 0.05).name('云带速度')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.cloudSpeed
    skyMaterial.uniforms.uTime.value = time
    sunGlow.scale.setScalar(38 + Math.sin(time * 0.6) * 0.7)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
