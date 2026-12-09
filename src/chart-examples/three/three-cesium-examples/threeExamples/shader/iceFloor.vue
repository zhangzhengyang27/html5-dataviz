<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.6, 9.5]"
    :camera-look-at="[0, 0.8, 0]"
    :camera-options="{ fov: 43, near: 0.1, far: 45 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="ICE FLOOR"
        title="冰湖 · 裂纹视差"
        note="冰面用裂纹、烟雾和轨迹三张贴图叠加：视线角度决定视差偏移，冰缝随视角移动，中央冰晶承担主光源反射。"
        :stats="[
          { label: '冰面', value: '20 × 20' },
          { label: '裂纹', value: '2 Layers' },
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

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 12, 34)
  controls.target.set(0, 0.8, 0)
  controls.enableDamping = true
  controls.update()

  addDustField(scene, { count: 600, radius: 18, color: 0x7dd3fc, size: 0.03, opacity: 0.28 })

  const textureLoader = new THREE.TextureLoader()
  const crackMap = textureLoader.load(props.example?.globals?.FILE_HOST + 'images/shader/cracks.png')
  crackMap.wrapS = THREE.RepeatWrapping
  crackMap.wrapT = THREE.RepeatWrapping
  const perlinMap = textureLoader.load(props.example?.globals?.FILE_HOST + 'images/shader/smokeMap.png')
  perlinMap.wrapS = THREE.RepeatWrapping
  perlinMap.wrapT = THREE.RepeatWrapping

  const trailCanvas = document.createElement('canvas')
  trailCanvas.width = 256
  trailCanvas.height = 256
  const trailContext = trailCanvas.getContext('2d')!
  trailContext.fillStyle = '#000'
  trailContext.fillRect(0, 0, 256, 256)
  ;[
    { x: 92, y: 104, rx: 96, ry: 18, a: 0.55 },
    { x: 166, y: 168, rx: 74, ry: 14, a: 0.36 },
  ].forEach((trail) => {
    const g = trailContext.createRadialGradient(trail.x, trail.y, 0, trail.x, trail.y, trail.rx)
    g.addColorStop(0, `rgba(255,255,255,${trail.a})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    trailContext.fillStyle = g
    trailContext.save()
    trailContext.translate(trail.x, trail.y)
    trailContext.scale(1, trail.ry / trail.rx)
    trailContext.translate(-trail.x, -trail.y)
    trailContext.fillRect(trail.x - trail.rx, trail.y - trail.rx, trail.rx * 2, trail.rx * 2)
    trailContext.restore()
  })
  const trailMap = new THREE.CanvasTexture(trailCanvas)

  const uniforms = {
    uCracksMap: { value: crackMap },
    uTrailMap: { value: trailMap },
    uPerlin: { value: perlinMap },
    uParallaxDistance: { value: 1 },
    uTime: { value: 0 },
    uFrost: { value: 0.8 },
  }

  const groundMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uParallaxDistance;
      varying vec2 vParallax;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        vec4 world = modelMatrix * vec4(pos, 1.0);
        mat3 tbn = mat3(vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, -1.0), vec3(0.0, 1.0, 0.0));
        tbn = transpose(tbn);
        vec3 viewDir = normalize(world.xyz - cameraPosition);
        vec3 tbnView = tbn * viewDir;
        vParallax = tbnView.xy * uParallaxDistance / dot(-tbnView, vec3(0.0, 0.0, 1.0));
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform sampler2D uCracksMap;
      uniform sampler2D uTrailMap;
      uniform sampler2D uPerlin;
      uniform float uTime;
      uniform float uFrost;
      varying vec2 vParallax;
      varying vec2 vUv;
      void main() {
        float perlin = texture2D(uPerlin, vUv).r;
        float perlin2 = texture2D(uPerlin, vUv * 9.0 + vParallax * 0.02).r;
        float trail = texture2D(uTrailMap, vUv).r;
        float c1 = texture2D(uCracksMap, vUv * 4.0 + vParallax * 0.04).r;
        float c2 = texture2D(uCracksMap, vUv * 8.5 - vParallax * 0.09).r;
        float cracks = (1.0 - c1) * 0.55 + (1.0 - c2) * 0.32;
        vec3 deep = mix(vec3(0.01, 0.035, 0.075), vec3(0.02, 0.22, 0.32), perlin * 0.8 + trail * 0.4);
        vec3 frost = vec3(0.1, 0.55, 0.68);
        vec3 color = deep + frost * pow(cracks, 2.2) * (0.35 + uFrost * 0.45);
        color += vec3(0.16, 0.9, 0.95) * trail * 0.45;
        color += vec3(0.08, 0.35, 0.45) * perlin2 * 0.35;
        vec2 centered = (vUv - 0.5) * 2.0;
        float edgeDistance = length(centered);
        float alpha = 1.0 - smoothstep(0.78, 1.0, edgeDistance);
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  })

  const groundGeometry = new THREE.PlaneGeometry(20, 20)
  groundGeometry.rotateX(-Math.PI / 2)
  const ground = new THREE.Mesh(groundGeometry, groundMaterial)
  scene.add(ground)

  scene.add(new THREE.AmbientLight(0x6b8ca8, 1.6))
  const key = new THREE.DirectionalLight(0xdffcff, 3.2)
  key.position.set(4, 8, 6)
  scene.add(key)
  const blue = new THREE.PointLight(0x22d3ee, 40, 16, 2)
  blue.position.set(0, 3.4, 0)
  scene.add(blue)

  const crystalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0b2a3c,
    metalness: 0.2,
    roughness: 0.06,
    transmission: 0.72,
    thickness: 1.4,
    emissive: 0x0e7490,
    emissiveIntensity: 0.38,
    transparent: true,
    opacity: 0.96,
  })
  const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), crystalMaterial)
  crystal.position.y = 2.15
  scene.add(crystal)

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  )
  core.position.y = 2.15
  scene.add(core)

  const shards: THREE.Mesh[] = []
  for (let i = 0; i < 7; i++) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 5), crystalMaterial)
    const angle = (i / 7) * Math.PI * 2
    shard.position.set(Math.cos(angle) * 4.2, 0.35 + (i % 3) * 0.18, Math.sin(angle) * 4.2)
    shard.rotation.set(Math.sin(i) * 0.2, angle, Math.cos(i) * 0.2)
    shard.scale.setScalar(0.8 + (i % 4) * 0.14)
    scene.add(shard)
    shards.push(shard)
  }

  const params = { parallax: 1, frost: 0.8, spin: 0.08, float: 0.2 }
  gui = new GUI({ title: '冰湖' })
  gui.add(params, 'parallax', 0, 3, 0.01).name('视差强度').onChange((value: number) => {
    uniforms.uParallaxDistance.value = value
  })
  gui.add(params, 'frost', 0, 1.6, 0.01).name('冰霜亮度').onChange((value: number) => {
    uniforms.uFrost.value = value
  })
  gui.add(params, 'spin', 0, 0.4, 0.01).name('冰晶自转')
  gui.add(params, 'float', 0, 0.6, 0.01).name('上下浮动')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    uniforms.uTime.value = time
    crystal.rotation.y += delta * params.spin
    crystal.position.y = 2.15 + Math.sin(time * 0.8) * params.float
    core.position.y = crystal.position.y
    core.rotation.y -= delta * params.spin * 2
    shards.forEach((shard, index) => {
      shard.rotation.y += delta * (0.08 + index * 0.01)
      shard.position.y += Math.sin(time * 0.7 + index) * 0.0008
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>