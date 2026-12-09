<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3.2, 10]"
    :camera-look-at="[0, 1.5, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 50 }"
    :clear-color="0x03060d"
    antialias
    custom-render
    @ready="onReady"
    @resize="onResize"
  >
    <template #default>
      <SceneHud
        kicker="SELECTIVE BLOOM"
        title="选择性辉光 · 狐狸与轨道"
        note="主相机只渲染第 0 层，辉光相机只渲染第 1 层；两路结果在最后一张 ShaderPass 里相加，模型本身不发光。"
        :stats="[
          { label: '模型', value: 'Fox.glb' },
          { label: '通道', value: '2 Composer' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let bloomComposer: EffectComposer | null = null
let finalComposer: EffectComposer | null = null
let bloomPass: UnrealBloomPass | null = null
let finalPass: ShaderPass | null = null

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

function onResize(size: any) {
  if (!size?.width || !size?.height) return
  bloomComposer?.setSize(size.width, size.height)
  finalComposer?.setSize(size.width, size.height)
  bloomPass?.setSize(size.width, size.height)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 12, 34)
  controls.target.set(0, 1.5, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 22, color: 0x060c15, gridColor: 0x164e63, gridOpacity: 0.3 })
  addDustField(scene, { count: 520, radius: 14, color: 0x93c5fd, size: 0.028, opacity: 0.26 })

  scene.add(new THREE.AmbientLight(0x3a4a63, 2.2))
  const key = new THREE.DirectionalLight(0xe6f3ff, 3)
  key.position.set(5, 8, 6)
  scene.add(key)
  const fill = new THREE.PointLight(0xf59e0b, 18, 12, 2)
  fill.position.set(-3, 2.5, 2)
  scene.add(fill)

  const foxHolder = new THREE.Group()
  scene.add(foxHolder)

  const glowObjects = new THREE.Group()
  scene.add(glowObjects)

  const ringColors = [0x22d3ee, 0xa855f7, 0xf472b6]
  const rings: THREE.Mesh[] = []
  ringColors.forEach((color, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1 + index * 0.55, 0.045, 8, 140),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
    )
    ring.rotation.set(Math.PI / 2 + index * 0.45, index * 0.6, index * 0.4)
    glowObjects.add(ring)
    rings.push(ring)
  })

  for (let i = 0; i < 7; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12),
      new THREE.MeshBasicMaterial({ color: [0x67e8f9, 0xc084fc, 0xfbbf24][i % 3] })
    )
    const angle = (i / 7) * Math.PI * 2
    orb.position.set(Math.cos(angle) * 3.4, 1.6 + Math.sin(i * 1.3) * 1.1, Math.sin(angle) * 3.4)
    glowObjects.add(orb)
  }

  glowObjects.traverse((child: any) => child.layers.set(1))

  const loader = new GLTFLoader()
  loader.load(
    props.example?.globals?.FILE_HOST + 'files/model/Fox.glb',
    (gltf) => {
      const model = gltf.scene
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 3.4 / Math.max(size.x, size.y, size.z, 0.001)
      model.scale.setScalar(scale)
      model.updateMatrixWorld(true)
      const box2 = new THREE.Box3().setFromObject(model)
      const center = box2.getCenter(new THREE.Vector3())
      model.position.x -= center.x
      model.position.z -= center.z
      model.position.y -= box2.min.y
      model.traverse((child: any) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
      foxHolder.add(model)
    },
    undefined,
    () => console.warn('[threeSelectBloom] Fox 模型加载失败')
  )

  const stage = ctx.size?.value || { width: 800, height: 600 }
  bloomComposer = new EffectComposer(renderer)
  bloomComposer.renderToScreen = false
  bloomComposer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(new THREE.Vector2(stage.width, stage.height), 1.25, 0.7, 0.15)
  bloomComposer.addPass(bloomPass)

  const finalShader = {
    uniforms: {
      tDiffuse: { value: null },
      tBloom: { value: null },
      uBloomStrength: { value: 0.85 },
      uVignette: { value: 0.55 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBloom;
      uniform float uBloomStrength;
      uniform float uVignette;
      varying vec2 vUv;
      void main() {
        vec3 base = texture2D(tDiffuse, vUv).rgb;
        vec3 bloom = texture2D(tBloom, vUv).rgb;
        vec2 p = vUv - 0.5;
        float vignette = smoothstep(0.9, 0.25, length(p));
        vec3 color = base + bloom * uBloomStrength;
        color *= mix(1.0, vignette, uVignette);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  }
  finalComposer = new EffectComposer(renderer)
  finalComposer.addPass(new RenderPass(scene, camera))
  finalPass = new ShaderPass(finalShader)
  finalPass.renderToScreen = true
  finalPass.uniforms.tBloom.value = bloomComposer.renderTarget2.texture
  finalComposer.addPass(finalPass)

  bloomComposer.setSize(stage.width, stage.height)
  finalComposer.setSize(stage.width, stage.height)

  const params = { strength: 1.25, radius: 0.7, threshold: 0.15, add: 0.85, spin: 0.22 }
  gui = new GUI({ title: '选择性辉光' })
  gui.add(params, 'strength', 0, 3, 0.01).name('辉光强度').onChange((value: number) => {
    if (bloomPass) bloomPass.strength = value
  })
  gui.add(params, 'radius', 0, 1.2, 0.01).name('扩散半径').onChange((value: number) => {
    if (bloomPass) bloomPass.radius = value
  })
  gui.add(params, 'threshold', 0, 1, 0.01).name('亮度阈值').onChange((value: number) => {
    if (bloomPass) bloomPass.threshold = value
  })
  gui.add(params, 'add', 0, 2, 0.01).name('叠加量').onChange((value: number) => {
    if (finalPass) finalPass.uniforms.uBloomStrength.value = value
  })
  gui.add(params, 'spin', 0, 0.6, 0.01).name('轨道转速')

  const clearColor = new THREE.Color()
  renderer.getClearColor(clearColor)
  const clearAlpha = renderer.getClearAlpha()

  ctx.addUpdateCallback((delta: number) => {
    glowObjects.rotation.y += delta * params.spin
    rings.forEach((ring, index) => {
      ring.rotation.z += delta * (0.08 + index * 0.03)
    })
    foxHolder.rotation.y = Math.sin(performance.now() * 0.0004) * 0.35

    if (!bloomComposer || !finalComposer) return
    camera.layers.set(1)
    renderer.setClearColor(0x000000, 1)
    bloomComposer.render()
    camera.layers.set(0)
    renderer.setClearColor(clearColor, clearAlpha)
    finalComposer.render()
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  bloomComposer?.dispose()
  finalComposer?.dispose()
  bloomComposer = null
  finalComposer = null
  bloomPass = null
  finalPass = null
})
</script>