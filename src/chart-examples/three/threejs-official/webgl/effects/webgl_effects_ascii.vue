<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 18, 114]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 62, near: 1, far: 1000 }"
    :clear-color="'#000'"
    :enable-controls="false"
    custom-render
    @ready="onReady"
    @resize="onResize"
  >
    <template #default>
      <div class="ascii-hud">
        <div class="ascii-kicker">ASCII EFFECT</div>
        <div class="ascii-title">字符化渲染</div>
        <div class="ascii-stats">
          <span>字符集 <b>.:-+*=%@#</b></span>
          <span>分辨率 <b>0.24</b></span>
        </div>
        <div class="ascii-note">拖拽旋转视角 · 彩色字符随光照变化</div>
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
import { AsciiEffect } from 'three/examples/jsm/effects/AsciiEffect.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const readout = reactive({
  chars: '.:-+*=%@#',
  resolution: '0.24',
})

const infoHtml =
  '<a href="https://threejs.org/examples/#webgl_effects_ascii" target="_blank" rel="noopener">three.js</a> - AsciiEffect<br/>用字符格代替像素；这里把 effect 的 DOM 挂在舞台容器内，避免污染页面布局。'

let asciiEffect: AsciiEffect | null = null
let effectDom: HTMLElement | null = null
let controls: OrbitControls | null = null

function onResize(size: { width: number; height: number }) {
  // AsciiEffect 内部是字符表格，必须按新尺寸重建；只改外层样式会保留旧网格。
  if (asciiEffect) asciiEffect.setSize(size.width, size.height)
  if (effectDom) {
    effectDom.style.width = `${size.width}px`
    effectDom.style.height = `${size.height}px`
  }
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const container = ctx.container as HTMLElement

  scene.background = new THREE.Color(0x000000)
  scene.add(new THREE.AmbientLight(0x8090ff, 2.8))

  const key = new THREE.DirectionalLight(0xffffff, 4.5)
  key.position.set(8, 18, 10)
  scene.add(key)

  const point = new THREE.PointLight(0xf472b6, 26, 160, 2)
  point.position.set(-30, 12, 20)
  scene.add(point)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ color: 0x0a1020, roughness: 0.9, metalness: 0.1 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -30
  scene.add(floor)

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(32, 32, 24),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.35, metalness: 0.2 })
  )
  sphere.position.set(-30, 0, 0)
  scene.add(sphere)

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(28, 6.5, 180, 20, 2, 3),
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0x831843,
      emissiveIntensity: 0.8,
      roughness: 0.3,
      metalness: 0.4,
    })
  )
  knot.position.set(34, 2, 0)
  scene.add(knot)

  const small = new THREE.Mesh(
    new THREE.IcosahedronGeometry(11, 1),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 1.2,
      roughness: 0.4,
    })
  )
  small.position.set(0, -8, 0)
  scene.add(small)

  const width = ctx.size?.value?.width || container.clientWidth || window.innerWidth
  const height = ctx.size?.value?.height || container.clientHeight || window.innerHeight

  const effect = new AsciiEffect(renderer, ' .:-+*=%@#', {
    invert: true,
    color: true,
    resolution: 0.24,
  })
  asciiEffect = effect
  effect.setSize(width, height)
  effectDom = effect.domElement as HTMLElement
  effectDom.style.position = 'absolute'
  effectDom.style.inset = '0'
  effectDom.style.zIndex = '2'
  effectDom.style.overflow = 'hidden'
  effectDom.style.background = '#000'
  container.appendChild(effectDom)

  controls = new OrbitControls(camera, effectDom)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.target.set(0, 0, 0)
  controls.minDistance = 70
  controls.maxDistance = 280
  controls.update()

  // AsciiEffect 负责 renderer.render，ExampleScene 只需提供场景和相机。
  ctx.addUpdateCallback((delta: number) => {
    const time = performance.now() * 0.001
    sphere.position.y = Math.sin(time * 0.8) * 7
    sphere.rotation.y += delta * 0.25
    knot.rotation.y += delta * 0.35
    knot.rotation.z -= delta * 0.12
    small.rotation.x += delta * 0.5
    small.rotation.y += delta * 0.3
    small.position.y = -8 + Math.sin(time * 1.4) * 4
    controls?.update()
    effect.render(scene, camera)
  })
}

onUnmounted(() => {
  controls?.dispose()
  controls = null
  if (effectDom && effectDom.parentNode) {
    effectDom.parentNode.removeChild(effectDom)
  }
  effectDom = null
  asciiEffect = null
})
</script>

<style scoped>
.ascii-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 228px;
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

.ascii-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.ascii-title {
  margin-top: 3px;
  color: #f8fafc;
  font-size: 18px;
}

.ascii-stats {
  display: flex;
  gap: 12px;
  margin-top: 8px;
  color: #94a3b8;
  font-size: 9px;
}

.ascii-stats b {
  color: #e2e8f0;
  font-size: 11px;
  font-weight: 500;
}

.ascii-note {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #64748b;
  font-size: 9px;
  line-height: 1.45;
}

@media (max-width: 720px) {
  .ascii-hud {
    display: none;
  }
}
</style>
