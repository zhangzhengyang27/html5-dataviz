<template>
  <ExampleScene
    :key="current.key"
    camera="perspective"
    :camera-position="[0, 0, 5]"
    :max-pixel-ratio="current.ratio"
    :fit-container="current.fit"
    @ready="onReady"
  />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import { ref, onMounted, onUnmounted } from 'vue'
import { GUI } from 'lil-gui'
import ExampleScene from '../../ExampleScene.vue'

// 原三课（dpr / illustration / renderStructure）场景逐字节同构，仅画布配置不同——
// 合并为三讲切换；切换通过 :key 重挂壳层，使像素比/容器适配配置整体重建。
const LESSONS = [
  { key: 'dpr', label: '设备像素比适配', ratio: window.devicePixelRatio, fit: true },
  { key: 'illustration', label: '固定 1 倍像素比', ratio: 1, fit: true },
  { key: 'renderStructure', label: '画布不填满容器', ratio: 1, fit: false },
]
const current = ref(LESSONS[0])
let gui: GUI | null = null

function onReady(ctx: any) {
  const cubes: any[] = [-2, 0, 2].map((x: number) => {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhongMaterial({ color: 0x44aa88 }))
    cube.position.x = x
    return cube
  })
  ctx.scene.add(...cubes)

  const light = new THREE.DirectionalLight(0xffffff, 1)
  light.position.set(-1, 2, 4)
  ctx.scene.add(light)

  ctx.addUpdateCallback(() => {
    cubes.forEach((cube) => {
      cube.rotation.x += 0.01
      cube.rotation.y += 0.01
    })
  })
}

onMounted(() => {
  const params = { 课程: LESSONS[0].key }
  gui = new GUI()
  gui
    .add(params, '课程', Object.fromEntries(LESSONS.map((l) => [l.label, l.key])))
    .name('切换讲次')
    .onChange((key: string) => {
      current.value = LESSONS.find((l) => l.key === key) ?? LESSONS[0]
    })
})

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
