<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 6.5, 15]"
    :camera-look-at="[0, 3, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 60 }"
    :clear-color="0x03050a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="LIGHT BAR"
        title="灯条阵列 · 呼吸波"
        note="九根霓虹灯条沿纵深错落排布，亮度与高度按相位波动，像一条呼吸的光带。"
        :stats="[
          { label: '灯条', value: 9 },
          { label: '色阶', value: 3 },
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

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03050a)
  scene.fog = new THREE.Fog(0x03050a, 16, 38)
  if (controls) {
    controls.target.set(0, 3, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x57708f, 0.5))
  addStudioFloor(scene, { y: 0, size: 42, color: 0x080b12, gridColor: 0x1b2f3a })
  addDustField(scene, { count: 320, radius: 24, color: 0x7dd3fc, size: 0.03, opacity: 0.3 })

  const palette = [0x22d3ee, 0xa855f7, 0xff6b8a]
  const barCount = 9
  const groups: THREE.Group[] = []
  const halos: THREE.Mesh[] = []
  const caps: THREE.Mesh[] = []
  const poolMaterials: THREE.MeshBasicMaterial[] = []
  const lights: THREE.PointLight[] = []

  for (let i = 0; i < barCount; i++) {
    const color = palette[i % palette.length]
    const height = 2.8 + (i % 4) * 0.7
    const x = (i - (barCount - 1) / 2) * 1.8
    const z = Math.sin(i * 0.8) * 1.4

    const group = new THREE.Group()
    group.position.set(x, 0, z)
    scene.add(group)
    groups.push(group)

    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, height, 16),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
    )
    tube.position.y = height / 2
    group.add(tube)

    const halo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, height, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    halo.position.y = height / 2
    group.add(halo)
    halos.push(halo)

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    )
    cap.position.y = height
    group.add(cap)
    caps.push(cap)

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 32),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    pool.rotation.x = -Math.PI / 2
    pool.position.set(x, 0.015, z)
    scene.add(pool)
    poolMaterials.push(pool.material as THREE.MeshBasicMaterial)

    if (i % 4 === 0) {
      const light = new THREE.PointLight(color, 5, 10, 2)
      light.position.set(x, 1.4, z)
      scene.add(light)
      lights.push(light)
    }
  }

  const crossBar = new THREE.Mesh(
    new THREE.BoxGeometry(17, 0.06, 0.06),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  crossBar.position.set(0, 5.8, -4.2)
  scene.add(crossBar)

  const params = { wave: 0.55, speed: 1.1, showHalo: true, spin: 0 }
  gui = new GUI({ title: '灯条' })
  gui.add(params, 'wave', 0, 1, 0.01).name('波动幅度')
  gui.add(params, 'speed', 0.1, 3, 0.05).name('呼吸速度')
  gui.add(params, 'showHalo').name('外发光').onChange((value: boolean) => {
    halos.forEach((halo) => { halo.visible = value })
  })
  gui.add(params, 'spin', 0, 0.5, 0.01).name('整体旋转')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    groups.forEach((group, index) => {
      const phase = time * params.speed + index * 0.5
      const ratio = 0.72 + Math.sin(phase) * params.wave * 0.34
      group.scale.y = ratio
      const color = group.children[0] && (group.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
      if (color) color.opacity = 0.8 + Math.sin(phase) * 0.2
      caps[index].scale.setScalar(0.86 + Math.sin(phase) * 0.16)
      poolMaterials[index].opacity = 0.1 + Math.max(0, Math.sin(phase)) * 0.16
    })
    lights.forEach((light, index) => {
      light.intensity = 3.6 + Math.max(0, Math.sin(time * params.speed + index * 2)) * 4
    })
    groups.forEach((group) => {
      group.rotation.y += delta * params.spin
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
