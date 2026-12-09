<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.8, 18]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 48, near: 0.1, far: 80 }"
    custom-render
    @ready="onReady"
    @resize="onResize"
  >
    <template #default>
      <div class="flow-hud">
        <div class="flow-kicker">FLOW FIELD</div>
        <div class="flow-title">流光 · Torus Knot</div>
        <div class="flow-stats">
          <span>粒子 <b>{{ readout.particles }}</b></span>
          <span>Bloom <b>{{ readout.bloom }}</b></span>
        </div>
        <div class="flow-note">沿纽结中心线的 GPU 粒子流 · GLSL + UnrealBloom</div>
      </div>
      <div
        class="example-info"
        v-html="infoHtml"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { reactive, onUnmounted } from 'vue'
import ExampleScene from '@three-examples/ExampleScene.vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let composer: EffectComposer | null = null
let bloomPass: UnrealBloomPass | null = null

const readout = reactive({
  particles: '3.6k',
  bloom: '0.55',
})

const infoHtml =
  '<a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> - flow light<br/>程序化 torus knot 表面 + 沿中心线流动的 GPU 粒子；用 UnrealBloom 放大高光。参考社区 flow-field 项目的视觉方向，未复制其代码。'

function onResize(size: { width: number; height: number }) {
  if (composer) composer.setSize(size.width, size.height)
  if (bloomPass) bloomPass.setSize(size.width, size.height)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x05070d)
  scene.fog = new THREE.Fog(0x05070d, 8, 42)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  const flowGroup = new THREE.Group()
  scene.add(flowGroup)

  const radius = 3.1
  const tube = 0.62
  const knotGeometry = new THREE.TorusKnotGeometry(radius, tube, 420, 32, 2, 3)
  const knotMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x00e5ff) },
      uColorB: { value: new THREE.Color(0xff2d95) },
      uColorC: { value: new THREE.Color(0xffd166) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        float sweep = 0.5 + 0.5 * sin(vUv.x * 8.0 + uTime * 1.1);
        float bands = 0.5 + 0.5 * sin(vUv.x * 96.0 - uTime * 4.0);
        vec3 base = mix(uColorA, uColorB, sweep);
        vec3 accent = uColorC * bands * 0.12;

        // 中心压暗、边缘提亮：形成霓虹玻璃管而不是一整块发光面。
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
        vec3 color = base * (0.38 + fresnel * 1.05) + accent;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  })
  const knot = new THREE.Mesh(knotGeometry, knotMaterial)
  knot.castShadow = true
  flowGroup.add(knot)

  const wire = new THREE.Mesh(
    knotGeometry,
    new THREE.MeshBasicMaterial({
      color: 0x9bd8ff,
      wireframe: true,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    })
  )
  wire.scale.setScalar(1.008)
  wire.visible = false
  flowGroup.add(wire)

  const particleCount = 3600
  const particlePositions = new Float32Array(particleCount * 3)
  const particleT = new Float32Array(particleCount)
  const particleSeed = new Float32Array(particleCount)
  const particleSize = new Float32Array(particleCount)
  const particleColors = new Float32Array(particleCount * 3)
  const color = new THREE.Color()

  for (let i = 0; i < particleCount; i++) {
    const t = i / particleCount
    particleT[i] = t
    particleSeed[i] = Math.random()
    particleSize[i] = 0.16 + Math.random() * 0.3
    color.setHSL((0.52 + t * 0.3) % 1, 0.95, 0.58)
    particleColors[i * 3] = color.r
    particleColors[i * 3 + 1] = color.g
    particleColors[i * 3 + 2] = color.b
  }

  const particleGeometry = new THREE.BufferGeometry()
  // position 在 vertex shader 里按 torus knot 公式重算，这里只提供占位属性。
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
  particleGeometry.setAttribute('aT', new THREE.BufferAttribute(particleT, 1))
  particleGeometry.setAttribute('aSeed', new THREE.BufferAttribute(particleSeed, 1))
  particleGeometry.setAttribute('aSize', new THREE.BufferAttribute(particleSize, 1))
  particleGeometry.setAttribute('aColor', new THREE.BufferAttribute(particleColors, 3))

  const particleMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      attribute float aT;
      attribute float aSeed;
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uTime;
      varying vec3 vColor;

      void main() {
        float t = aT * 6.28318530718 + uTime * 0.9;
        float radius = 3.1;
        float r = radius * (2.0 + cos(3.0 * t)) * 0.5;
        vec3 base = vec3(
          r * cos(2.0 * t),
          r * sin(2.0 * t),
          radius * sin(3.0 * t) * 0.5
        );

        float angle = aSeed * 6.28318530718 + uTime * 0.7;
        float tubeRadius = 0.35 + aSeed * 0.45;
        vec3 radial = normalize(vec3(cos(2.0 * t), sin(2.0 * t), 0.0));
        vec3 pos = base + radial * cos(angle) * tubeRadius;
        pos.z += sin(angle) * tubeRadius;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * (180.0 / max(3.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
        vColor = aColor;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;

      void main() {
        vec2 point = gl_PointCoord - 0.5;
        float distanceToCenter = length(point);
        if (distanceToCenter > 0.5) discard;
        float alpha = smoothstep(0.5, 0.08, distanceToCenter);
        gl_FragColor = vec4(vColor, alpha * 0.55);
      }
    `,
  })

  const particles = new THREE.Points(particleGeometry, particleMaterial)
  particles.frustumCulled = false
  flowGroup.add(particles)

  // 背景尘埃让 bloom 有层次，不会只看到一条亮带。
  const dustPositions = new Float32Array(700 * 3)
  for (let i = 0; i < 700; i++) {
    const radius = 6 + Math.random() * 16
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    dustPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius
    dustPositions[i * 3 + 1] = Math.cos(phi) * radius * 0.7
    dustPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius
  }
  const dustGeometry = new THREE.BufferGeometry()
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3))
  // 默认 PointsMaterial 是方形点；生成圆形 alpha 贴图，避免暗背景里出现小方块。
  const dustCanvas = document.createElement('canvas')
  dustCanvas.width = 16
  dustCanvas.height = 16
  const dustContext = dustCanvas.getContext('2d')
  if (dustContext) {
    const gradient = dustContext.createRadialGradient(8, 8, 0, 8, 8, 8)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.55)')
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    dustContext.fillStyle = gradient
    dustContext.fillRect(0, 0, 16, 16)
  }
  const dustTexture = new THREE.CanvasTexture(dustCanvas)
  dustTexture.colorSpace = THREE.SRGBColorSpace
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0x46658f,
      map: dustTexture,
      size: 0.03,
      transparent: true,
      opacity: 0.3,
      alphaTest: 0.02,
      depthWrite: false,
    })
  )
  scene.add(dust)

  const width = ctx.size?.value?.width || ctx.container?.clientWidth || window.innerWidth
  const height = ctx.size?.value?.height || ctx.container?.clientHeight || window.innerHeight
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.55, 0.4, 0.62)
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())
  composer.setSize(width, height)

  const params = {
    speed: 1,
    bloom: 0.55,
    particles: true,
    wireframe: false,
  }
  gui = new GUI({ title: '流光控制' })
  gui.add(params, 'speed', 0.2, 2.2, 0.05).name('流速').onChange((value: number) => {
    params.speed = value
  })
  gui.add(params, 'bloom', 0.2, 3, 0.1).name('辉光').onChange((value: number) => {
    readout.bloom = value.toFixed(1)
    if (bloomPass) bloomPass.strength = value
  })
  gui.add(params, 'particles').name('粒子').onChange((value: boolean) => {
    particles.visible = value
  })
  gui.add(params, 'wireframe').name('线框').onChange((value: boolean) => {
    wire.visible = value
  })

  let time = 0
  let hudClock = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    knotMaterial.uniforms.uTime.value = time
    particleMaterial.uniforms.uTime.value = time
    flowGroup.rotation.y += delta * 0.06
    flowGroup.rotation.z += delta * 0.02
    dust.rotation.y -= delta * 0.015
    if (controls) controls.update()
    composer?.render()

    hudClock += delta
    if (hudClock >= 0.1) {
      hudClock = 0
      readout.particles = `${(particleCount / 1000).toFixed(1)}k`
    }
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  bloomPass?.dispose()
  bloomPass = null
  composer?.dispose()
  composer = null
})
</script>

<style scoped>
.flow-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 220px;
  padding: 10px 12px 11px;
  color: #dbeafe;
  background: rgba(8, 15, 28, 0.72);
  border: 1px solid rgba(96, 165, 250, 0.24);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
  pointer-events: none;
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
}

.flow-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.flow-title {
  margin-top: 3px;
  color: #f8fafc;
  font-size: 18px;
}

.flow-stats {
  display: flex;
  gap: 16px;
  margin-top: 8px;
  color: #94a3b8;
  font-size: 9px;
}

.flow-stats b {
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
}

.flow-note {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #64748b;
  font-size: 9px;
  line-height: 1.45;
}

@media (max-width: 720px) {
  .flow-hud {
    display: none;
  }
}
</style>
