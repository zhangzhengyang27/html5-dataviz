<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[400, 300, 500]"
    :camera-look-at="[0, 50, 40]"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import { GUI } from 'lil-gui'
import ExampleScene from '@three-examples/ExampleScene.vue'

// 原两课（几何体/自带几何体顶点）场景逐字节同构，后者仅多了顶点属性 console.log
// 与平面细分数——合并为总览/顶点探查两种模式。
const VARIANTS = ['几何体总览', '顶点数据探查']

let ctx: any = null
let gui: GUI | null = null
let group: THREE.Group | null = null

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

  // BoxGeometry：长方体 / SphereGeometry：球体 / CylinderGeometry：圆柱
  // PlaneGeometry：矩形平面 / CircleGeometry：圆形平面
  const geometry1 = new THREE.BoxGeometry(10, 10, 10)
  const geometry2 = new THREE.SphereGeometry(10)
  const geometry3 = new THREE.CylinderGeometry(10, 10, 100)
  // 顶点探查模式给平面加细分数，便于观察顶点分布差异
  const geometry4 = variant === '顶点数据探查' ? new THREE.PlaneGeometry(10, 50, 10, 10) : new THREE.PlaneGeometry(10, 50)
  const geometry5 = new THREE.CircleGeometry(10)

  const material = new THREE.MeshBasicMaterial({ color: 0xff0000 })
  const meshes = [geometry1, geometry2, geometry3, geometry4, geometry5].map((geometry, i) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(0, 0, 30 * i)
    return mesh
  })
  group.add(...meshes)
  group.add(new THREE.AxesHelper(150))
  ctx.scene.add(group)

  if (variant === '顶点数据探查') {
    console.log('顶点位置数据', geometry1)
    console.log('顶点位置数据', geometry1.attributes.position)
    console.log('顶点位置数据', geometry2.attributes.position)
    console.log('顶点位置数据', geometry3.attributes.position)
    console.log('顶点位置数据', geometry4.attributes.position)
    console.log('顶点位置数据', geometry5.attributes.position)
  }
}

function onReady(c: any) {
  ctx = c
  const params = { 模式: VARIANTS[0] }
  gui = new GUI()
  gui.add(params, '模式', VARIANTS).name('切换模式').onChange(build)
  build(params.模式)
}

function onBeforeDispose() {
  gui?.destroy()
  gui = null
  destroyGroup()
  ctx = null
}
</script>
