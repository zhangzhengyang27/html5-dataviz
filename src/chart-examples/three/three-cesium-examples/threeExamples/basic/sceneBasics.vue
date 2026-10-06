<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[200, 200, 200]"
    :camera-look-at="[0, 10, 0]"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import Stats from 'three/examples/jsm/libs/stats.module.js'
import { GUI } from 'lil-gui'
import ExampleScene from '@three-examples/ExampleScene.vue'

// 原四课（全屏/动画/帧率/辅助线）是同一红色长方体场景的递进演示，各教一个 API 点——
// 合并为四课切换：基础场景 → 渲染动画 → 帧率监视 → 辅助轴线。
const VARIANTS = ['基础场景', '渲染动画', '帧率监视', '辅助轴线']

let ctx: any = null
let gui: GUI | null = null
let stats: any = null
let group: THREE.Group | null = null
let tick: (() => void) | null = null

function destroyGroup() {
  if (!group) return
  ctx?.scene.remove(group)
  group.traverse((obj: any) => {
    obj.geometry?.dispose?.()
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    mats.forEach((m: any) => m?.dispose?.())
  })
  group = null
}

function build(variant: string) {
  if (!ctx) return
  destroyGroup()
  group = new THREE.Group()

  // 场景：长方体（辅助线一课改用扁长盒子展示三轴方向）
  const dims = variant === '辅助轴线' ? [100, 50, 10] : [10, 60, 100]
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(dims[0], dims[1], dims[2]),
    new THREE.MeshBasicMaterial({ color: 0xff0000 })
  )
  mesh.position.set(0, 10, 0)
  group.add(mesh)

  // X:红色方向 / Y:绿色方向 / Z:蓝色方向
  group.add(new THREE.AxesHelper(150))
  ctx.scene.add(group)

  const clock = new THREE.Clock()
  if (variant === '渲染动画') {
    tick = () => {
      const spt = clock.getDelta() * 1000 // 毫秒
      console.log('两帧渲染时间间隔(毫秒)', spt)
      console.log('帧率FPS', 1000 / spt)
      mesh.rotateY(0.01) // 每次绕 y 轴旋转 0.01 弧度
    }
  } else if (variant === '帧率监视') {
    if (!stats) stats = new Stats()
    stats.domElement.style.display = 'block'
    tick = () => stats.update()
  } else {
    tick = null
  }
  if (stats && variant !== '帧率监视') stats.domElement.style.display = 'none'
}

function onReady(c: any) {
  ctx = c
  const params = { 课程: VARIANTS[0] }
  gui = new GUI()
  gui.add(params, '课程', VARIANTS).name('切换课程').onChange(build)
  build(params.课程)
  ctx.addUpdateCallback(() => tick?.())
}

function onBeforeDispose() {
  gui?.destroy()
  gui = null
  tick = null
  if (stats) {
    stats.domElement.remove()
    stats = null
  }
  destroyGroup()
  ctx = null
}
</script>
