<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.4, 7]"
    :camera-look-at="[0, 0.2, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 30 }"
    :clear-color="0x050a12"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="IMAGE MOTION"
        title="图片移动 · 悬浮卡片"
        note="三张图片以圆角卡片悬浮；鼠标视差、呼吸浮动和卡片间距都可调。"
        :stats="[
          { label: '卡片', value: 3 },
          { label: '交互', value: 'Parallax' },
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

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null
let removePointer: (() => void) | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const camera = ctx.camera as THREE.PerspectiveCamera
  const container = ctx.container as HTMLElement
  const controls = ctx.controls

  scene.background = new THREE.Color(0x050a12)
  scene.fog = new THREE.Fog(0x050a12, 10, 28)
  if (controls) {
    controls.target.set(0, 0.2, 0)
    controls.update()
  }

  camera.position.z = 7
  addStudioFloor(scene, { y: -1.75, size: 24, color: 0x07101a, gridColor: 0x173e54 })

  const fileHost = props.example?.globals?.FILE_HOST || '/external-examples/3d-file-server/'
  const textureLoader = new THREE.TextureLoader()
  const textures = [
    textureLoader.load(fileHost + 'images/wx_star.png'),
    textureLoader.load(fileHost + 'images/QQ.png'),
    textureLoader.load(fileHost + 'images/nico.jpg'),
  ]
  textures.forEach((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace
  })
  textures[2].wrapS = THREE.RepeatWrapping
  textures[2].wrapT = THREE.RepeatWrapping
  textures[2].repeat.set(0.1, 0.1)

  const roundedMaterial = (texture: THREE.Texture) => {
    const material = new THREE.MeshMatcapMaterial({ matcap: texture, transparent: true })
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '\n#include <common>\nvarying vec2 vUv;')
        .replace('#include <fog_vertex>', '\n#include <fog_vertex>\nvUv = uv;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '\n#include <common>\nvarying vec2 vUv;\nfloat sdf(vec2 c, vec2 s, float r){ return length(max(abs(c) - s + r, 0.0)) - r; }'
        )
        .replace(
          '#include <dithering_fragment>',
          '\n#include <dithering_fragment>\nfloat d = sdf(vUv - vec2(0.5), vec2(0.5), 0.08);\nfloat a = 1.0 - smoothstep(0.0, 0.002, d);\ngl_FragColor = vec4(outgoingLight, a);'
        )
    }
    return material
  }

  const cardGeometry = new THREE.PlaneGeometry(1.28, 1.7)
  const cardGroup = new THREE.Group()
  scene.add(cardGroup)

  const cards: THREE.Mesh[] = []
  const basePositions = [
    { x: -1.5, y: 0, z: 0.2, rotate: 0.18 },
    { x: 0, y: 0.15, z: 0.5, rotate: 0 },
    { x: 1.5, y: 0, z: 0.2, rotate: -0.18 },
  ]
  basePositions.forEach((item, index) => {
    const mesh = new THREE.Mesh(cardGeometry, roundedMaterial(textures[index]))
    mesh.position.set(item.x, item.y, item.z)
    mesh.rotation.y = item.rotate
    cardGroup.add(mesh)
    cards.push(mesh)
  })

  // 卡片后的柔光圆环，给纯图片场景补空间层次。
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.08, 12, 120),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  halo.rotation.x = Math.PI / 2
  halo.position.set(0, 0.1, -0.4)
  scene.add(halo)

  addDustField(scene, { count: 300, radius: 17, color: 0x4f83ff, size: 0.03, opacity: 0.35 })

  const pointer = new THREE.Vector2()
  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    pointer.x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
    pointer.y = -(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
  }
  container.addEventListener('pointermove', onPointerMove)
  removePointer = () => container.removeEventListener('pointermove', onPointerMove)

  const params = {
    parallax: 0.45,
    float: 0.12,
    spread: 1,
    spin: 0.1,
  }
  gui = new GUI({ title: '卡片控制' })
  gui.add(params, 'parallax', 0, 1, 0.01).name('鼠标视差')
  gui.add(params, 'float', 0, 0.4, 0.01).name('浮动幅度')
  gui.add(params, 'spread', 0.6, 2, 0.01).name('卡片间距').onChange((value: number) => {
    cards.forEach((card, index) => {
      card.position.x = (index - 1) * 1.5 * value
    })
  })
  gui.add(params, 'spin', 0, 0.5, 0.01).name('微旋转')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    cardGroup.position.x = pointer.x * params.parallax
    cardGroup.position.y = pointer.y * params.parallax * 0.5
    cardGroup.rotation.y = -pointer.x * params.parallax * 0.24
    cardGroup.rotation.x = pointer.y * params.parallax * 0.12
    cards.forEach((card, index) => {
      card.position.y = (index === 1 ? 0.15 : 0) + Math.sin(time * 1.2 + index) * params.float
      card.rotation.z = Math.sin(time * 0.7 + index) * params.spin
    })
    halo.rotation.z += delta * 0.06
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  removePointer?.()
  removePointer = null
})
</script>
