<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.8, 12.5]"
    :camera-look-at="[0, 2.4, 0]"
    :camera-options="{ fov: 43, near: 0.1, far: 55 }"
    :clear-color="0x03060c"
    antialias
    custom-render
    @ready="onReady"
    @resize="onResize"
  >
    <template #default>
      <SceneHud
        kicker="SATURATION PASS"
        title="饱和度调色 · 三体扭结"
        note="三个高饱和扭结体经 EffectComposer 的 HSV 调色通道统一处理，滑杆直接改变整幅画面的色彩浓度与亮度。"
        :stats="[
          { label: '对象', value: 3 },
          { label: '调色', value: 'HSV Pass' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let composer: EffectComposer | null = null
let colorPass: ShaderPass | null = null

function onResize(size: any) {
  if (size?.width && size?.height) composer?.setSize(size.width, size.height)
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060c)
  scene.fog = new THREE.Fog(0x03060c, 14, 38)
  controls.target.set(0, 2.4, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 30, color: 0x060b13, gridColor: 0x1e3a5f, gridOpacity: 0.3 })
  addDustField(scene, { count: 520, radius: 16, color: 0x67e8f9, size: 0.028, opacity: 0.26 })

  scene.add(new THREE.AmbientLight(0x2c3b52, 1.8))
  const key = new THREE.DirectionalLight(0xf1f7ff, 2.8)
  key.position.set(6, 9, 7)
  scene.add(key)
  const back = new THREE.PointLight(0xa855f7, 30, 20, 2)
  back.position.set(-6, 4, -4)
  scene.add(back)

  const knots: THREE.Mesh[] = []
  const palette = [
    { color: 0x06b6d4, emissive: 0x0891b2 },
    { color: 0xe879f9, emissive: 0xa21caf },
    { color: 0xfbbf24, emissive: 0xb45309 },
  ]
  palette.forEach((item, index) => {
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.25, 0.36, 180, 28),
      new THREE.MeshStandardMaterial({
        color: item.color,
        emissive: item.emissive,
        emissiveIntensity: 0.45,
        metalness: 0.55,
        roughness: 0.24,
      })
    )
    knot.position.set((index - 1) * 4.1, 2.4 + (index === 1 ? 0.7 : 0), 0)
    scene.add(knot)
    knots.push(knot)

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.8, 0.18, 32),
      new THREE.MeshStandardMaterial({ color: 0x0b1622, metalness: 0.3, roughness: 0.7 })
    )
    pedestal.position.set(knot.position.x, 0.1, 0)
    scene.add(pedestal)

    const halo = new THREE.PointLight(item.color, 12, 8, 2)
    halo.position.set(knot.position.x, knot.position.y, 1.4)
    scene.add(halo)
  })

  const stageSize = ctx.size?.value || { width: 800, height: 600 }
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))

  const saturationShader = {
    uniforms: {
      tDiffuse: { value: null },
      uSaturation: { value: 1.35 },
      uBrightness: { value: 1.05 },
      uContrast: { value: 1.1 },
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
      uniform float uSaturation;
      uniform float uBrightness;
      uniform float uContrast;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(tDiffuse, vUv);
        float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
        vec3 color = mix(vec3(luma), tex.rgb, uSaturation);
        color = (color - 0.5) * uContrast + 0.5;
        color *= uBrightness;
        gl_FragColor = vec4(color, tex.a);
      }
    `,
  }
  colorPass = new ShaderPass(saturationShader)
  composer.addPass(colorPass)
  const output = new OutputPass()
  output.renderToScreen = true
  composer.addPass(output)
  composer.setSize(stageSize.width, stageSize.height)

  const params = { saturation: 1.35, brightness: 1.05, contrast: 1.1, spin: 0.35 }
  gui = new GUI({ title: '调色通道' })
  gui.add(params, 'saturation', 0, 2.4, 0.01).name('饱和度').onChange((value: number) => {
    if (colorPass) colorPass.uniforms.uSaturation.value = value
  })
  gui.add(params, 'brightness', 0.4, 1.8, 0.01).name('亮度').onChange((value: number) => {
    if (colorPass) colorPass.uniforms.uBrightness.value = value
  })
  gui.add(params, 'contrast', 0.6, 1.8, 0.01).name('对比度').onChange((value: number) => {
    if (colorPass) colorPass.uniforms.uContrast.value = value
  })
  gui.add(params, 'spin', 0, 1, 0.01).name('旋转速度')

  ctx.addUpdateCallback((delta: number) => {
    knots.forEach((knot, index) => {
      knot.rotation.x += delta * (0.18 + index * 0.05) * params.spin
      knot.rotation.y += delta * (0.25 + index * 0.08) * params.spin
      knot.position.y = 2.4 + (index === 1 ? 0.7 : 0) + Math.sin(performance.now() * 0.0009 + index) * 0.12
    })
    composer?.render()
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  composer?.dispose()
  composer = null
  colorPass = null
})
</script>