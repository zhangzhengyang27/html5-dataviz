<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.2, 8.5]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 40 }"
    :clear-color="0x02040a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="EARTH SCAN"
        title="地球扫描 · 粒子球壳"
        note="地球纹理之外叠一层经纬点阵；通过时间偏移让扫描点缓慢向两极移动。"
        :stats="[
          { label: '球壳', value: 'GLSL' },
          { label: '点阵', value: '64 × 32' },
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

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null

function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(56,189,248,0.55)')
    gradient.addColorStop(0.42, 'rgba(14,116,144,0.24)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
  }
  return new THREE.CanvasTexture(canvas)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x02040a)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.enableDamping = true
    controls.update()
  }

  // 地球本体使用 StandardMaterial，必须有环境光和主光才能显示贴图细节。
  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.85))
  const sunLight = new THREE.DirectionalLight(0xfff4df, 3.2)
  sunLight.position.set(6, 4, 6)
  scene.add(sunLight)

  addDustField(scene, { count: 720, radius: 19, color: 0x93c5fd, size: 0.028, opacity: 0.42 })

  const earthGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  earthGlow.scale.set(8, 8, 1)
  earthGlow.position.set(0, 0, -1.4)
  scene.add(earthGlow)

  const earthMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.06,
    map: new THREE.TextureLoader().load(
      (props.example?.globals?.FILE_HOST || '/external-examples/3d-file-server/') + 'threeExamples/shader/earth1.jpg'
    ),
  })
  const earth = new THREE.Mesh(new THREE.SphereGeometry(2.5, 64, 48), earthMaterial)
  scene.add(earth)

  sphereAtmosphere(scene)

  const material = new THREE.ShaderMaterial({
    uniforms: {
      iTime: { value: 0 },
      pointNum: { value: new THREE.Vector2(64, 32) },
      uColor: { value: new THREE.Color(0x67e8f9) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      float PI = acos(-1.0);
      uniform vec3 uColor;
      uniform vec2 pointNum;
      uniform float iTime;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv + vec2(0.0, iTime);
        float current = abs(sin(uv.y * PI));
        current = current < 0.99 ? current * 0.5 : current;
        float d = distance(fract(uv * pointNum), vec2(0.5, 0.5));
        if (d > current * 0.2) discard;
        gl_FragColor = vec4(uColor, current * 0.72);
      }
    `,
  })

  const scanShell = new THREE.Mesh(new THREE.SphereGeometry(2.82, 64, 32), material)
  scene.add(scanShell)

  const orbitGroup = new THREE.Group()
  scene.add(orbitGroup)
  const orbitMaterials: THREE.MeshBasicMaterial[] = []
  for (let i = 0; i < 2; i++) {
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: i === 0 ? 0x22d3ee : 0xa855f7,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    orbitMaterials.push(ringMaterial)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.5 + i * 0.35, 0.025, 6, 140), ringMaterial)
    ring.rotation.x = Math.PI / 2 + i * 0.3
    ring.rotation.y = i * 0.55
    orbitGroup.add(ring)
  }

  const params = {
    spin: 0.2,
    scanSpeed: 0.025,
    grid: 64,
    showOrbit: true,
  }
  gui = new GUI({ title: '地球扫描' })
  gui.add(params, 'spin', 0, 0.8, 0.01).name('地球旋转')
  gui.add(params, 'scanSpeed', 0.002, 0.08, 0.002).name('扫描速度')
  gui.add(params, 'grid', 8, 128, 8).name('点阵密度').onChange((value: number) => {
    material.uniforms.pointNum.value.set(value, Math.round(value / 2))
  })
  gui.add(params, 'showOrbit').name('轨道环').onChange((value: boolean) => {
    orbitGroup.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    earth.rotation.y += delta * params.spin
    scanShell.rotation.y += delta * params.spin * 1.25
    material.uniforms.iTime.value += delta * params.scanSpeed
    orbitGroup.rotation.y += delta * 0.12
    orbitGroup.rotation.z += delta * 0.04
    orbitMaterials.forEach((item, index) => {
      item.opacity = 0.16 + Math.sin(time * 1.2 + index * 2) * 0.1
    })
  })
}

function sphereAtmosphere(scene: THREE.Scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x38bdf8) } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float rim = pow(1.0 - abs(dot(vNormal, viewDir)), 3.0);
        gl_FragColor = vec4(uColor, rim * 0.42);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  })
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2.75, 48, 32), material))
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
