<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[200, 200, 200]"
    :camera-look-at="[0, 0, 0]"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import { GUI } from 'lil-gui'
import ExampleScene from '@three-examples/ExampleScene.vue'

// 原两课（点线/索引）演示 BufferGeometry 两种顶点组织方式：
// 连续顶点（两三角形 6 顶点）vs 索引复用（4 顶点 + index），渲染层均为点+线（索引版多一个网格面）。
const VARIANTS = ['连续顶点', '索引复用']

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

  const geometry = new THREE.BufferGeometry()
  if (variant === '连续顶点') {
    // 两个三角形 6 个顶点，顶点不复用
    const vertices = new Float32Array([
      0, 0, 0,
      50, 0, 0,
      50, 0, 50,

      0, 0, 0,
      0, 0, 50,
      50, 0, 50,
    ])
    geometry.attributes.position = new THREE.BufferAttribute(vertices, 3)
  } else {
    // 4 个顶点 + 索引：第 0、1、2 和第 0、3、2 各构成一个三角形
    const vertices = new Float32Array([
      0, 0, 0,
      50, 0, 0,
      50, 0, 50,
      0, 0, 50,
    ])
    const indexes = new Uint16Array([0, 1, 2, 0, 3, 2])
    geometry.index = new THREE.BufferAttribute(indexes, 1)
    geometry.attributes.position = new THREE.BufferAttribute(vertices, 3)
  }

  // 点渲染模式
  const pointsMaterial = new THREE.PointsMaterial({ color: 0xffff00, size: 10.0 })
  group.add(new THREE.Points(geometry, pointsMaterial))

  // 线渲染模式
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xff0000 })
  group.add(new THREE.Line(geometry, lineMaterial))

  // 索引版额外展示网格面
  if (variant === '索引复用') {
    const meshMaterial = new THREE.MeshBasicMaterial({ color: 0x0000ff, side: THREE.DoubleSide })
    group.add(new THREE.Mesh(geometry, meshMaterial))
  }

  group.add(new THREE.AxesHelper(150))
  ctx.scene.add(group)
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
