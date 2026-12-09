<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[9, 7, 14]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 60 }"
    :clear-color="'#000'"
    antialias
    custom-render
    @ready="onReady"
    @resize="onResize"
  >
    <template #default>
      <div class="trail-hud">
        <div class="trail-kicker">AFTERIMAGE</div>
        <div class="trail-title">残影 · 运动留痕</div>
        <div class="trail-stats">
          <span>Damp <b>{{ readout.damp }}</b></span>
          <span>通道 <b>{{ readout.enabled }}</b></span>
        </div>
        <div class="trail-note">移动物体累积前一帧；静态网格保持清晰</div>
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
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let composer: EffectComposer | null = null
let afterimagePass: AfterimagePass | null = null

const readout = reactive({
  damp: '0.88',
  enabled: 'ON',
})

const infoHtml =
  '<a href="https://threejs.org/examples/#webgl_postprocessing_afterimage" target="_blank" rel="noopener">three.js</a> - AfterimagePass<br/>把当前帧和上一帧按 damp 混合；damp 越高，运动轨迹越长。'

function onResize(size: { width: number; height: number }) {
  if (composer) composer.setSize(size.width, size.height)
  if (afterimagePass) afterimagePass.setSize(size.width, size.height)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x000000)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x4466aa, 0.5))

  const key = new THREE.DirectionalLight(0xffffff, 3.2)
  key.position.set(6, 9, 8)
  scene.add(key)

  const rimA = new THREE.PointLight(0x22d3ee, 26, 20, 2)
  rimA.position.set(-5, 2, 4)
  scene.add(rimA)

  const rimB = new THREE.PointLight(0xf472b6, 24, 18, 2)
  rimB.position.set(5, 1, -4)
  scene.add(rimB)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.94, metalness: 0.05 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -2.8
  scene.add(floor)

  const grid = new THREE.GridHelper(26, 26, 0x16405a, 0x0a202d)
  grid.position.y = -2.78
  const gridMaterial = grid.material as THREE.Material
  gridMaterial.transparent = true
  gridMaterial.opacity = 0.34
  scene.add(grid)

  const stage = new THREE.Group()
  scene.add(stage)

  // 三组运动速度不同的物体，让残影形成交叠的彩色轨迹。
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(2.1, 0.36, 280, 24, 2, 3),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 1.8,
      roughness: 0.22,
      metalness: 0.35,
    })
  )
  knot.position.x = 2.8
  knot.rotation.x = 0.4
  stage.add(knot)

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 1.6),
    new THREE.MeshNormalMaterial()
  )
  box.position.x = -2.8
  box.position.y = 0.2
  box.rotation.set(0.3, 0.4, 0.1)
  stage.add(box)

  const spin = new THREE.Group()
  spin.position.set(0, 0.1, 0)
  stage.add(spin)

  const orbitColors = [0xf472b6, 0xfbbf24, 0xa78bfa, 0x34d399, 0xfb7185, 0x60a5fa]
  const orbitSpheres: THREE.Mesh[] = []
  for (let i = 0; i < orbitColors.length; i++) {
    const angle = (i / orbitColors.length) * Math.PI * 2
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 16),
      new THREE.MeshStandardMaterial({
        color: orbitColors[i],
        emissive: orbitColors[i],
        emissiveIntensity: 2.4,
        roughness: 0.2,
      })
    )
    sphere.position.set(Math.cos(angle) * 2.2, Math.sin(angle * 2) * 0.35, Math.sin(angle) * 2.2)
    spin.add(sphere)
    orbitSpheres.push(sphere)
  }

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.28, 96),
    new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  )
  halo.rotation.x = -Math.PI / 2
  halo.position.y = -2.76
  scene.add(halo)

  const width = ctx.size?.value?.width || ctx.container?.clientWidth || window.innerWidth
  const height = ctx.size?.value?.height || ctx.container?.clientHeight || window.innerHeight
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  afterimagePass = new AfterimagePass()
  afterimagePass.uniforms.damp.value = 0.88
  composer.addPass(afterimagePass)
  composer.addPass(new OutputPass())
  composer.setSize(width, height)

  const params = {
    damp: 0.88,
    enabled: true,
  }
  gui = new GUI({ title: '残影控制' })
  gui.add(params, 'damp', 0, 0.98, 0.01).name('Damp').onChange((value: number) => {
    readout.damp = value.toFixed(2)
    if (afterimagePass) afterimagePass.uniforms.damp.value = value
  })
  gui.add(params, 'enabled').name('启用').onChange((value: boolean) => {
    readout.enabled = value ? 'ON' : 'OFF'
  })

  ctx.addUpdateCallback((delta: number) => {
    const time = performance.now() * 0.001
    knot.rotation.y += delta * 0.55
    knot.rotation.z -= delta * 0.22
    box.rotation.x += delta * 0.8
    box.rotation.y += delta * 0.45

    spin.rotation.y = time * 0.85
    spin.rotation.x = Math.sin(time * 0.4) * 0.25
    orbitSpheres.forEach((sphere, index) => {
      sphere.scale.setScalar(1 + Math.sin(time * 2.2 + index) * 0.18)
    })

    if (controls) controls.update()
    if (params.enabled) {
      composer?.render()
    } else {
      renderer.render(scene, camera)
    }
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  afterimagePass?.dispose()
  afterimagePass = null
  composer?.dispose()
  composer = null
})
</script>

<style scoped>
.trail-hud {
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

.trail-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.trail-title {
  margin-top: 3px;
  color: #f8fafc;
  font-size: 18px;
}

.trail-stats {
  display: flex;
  gap: 16px;
  margin-top: 8px;
  color: #94a3b8;
  font-size: 9px;
}

.trail-stats b {
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
}

.trail-note {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #64748b;
  font-size: 9px;
  line-height: 1.45;
}

@media (max-width: 720px) {
  .trail-hud {
    display: none;
  }
}
</style>
