<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.2, 7.6]"
    :camera-look-at="[0, 0.7, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 40 }"
    :clear-color="0x060a12"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="LIGHT LAB"
        title="灯光基础 · 三种光源"
        note="环境光、平行光、点光和聚光灯同时作用；观察阴影与高光方向。"
        :stats="[
          { label: '光源', value: 4 },
          { label: '道具', value: 3 },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import ExampleScene from '../../ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x060a12)
  scene.fog = new THREE.Fog(0x060a12, 10, 28)
  if (controls) {
    controls.target.set(0, 0.7, 0)
    controls.update()
  }

  const ambient = new THREE.AmbientLight(0x8ea8ff, 0.3)
  scene.add(ambient)

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  keyLight.position.set(4, 7, 4)
  keyLight.castShadow = true
  keyLight.shadow.camera.left = -6
  keyLight.shadow.camera.right = 6
  keyLight.shadow.camera.top = 6
  keyLight.shadow.camera.bottom = -6
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 30
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)

  addStudioFloor(scene, { y: -1.15, size: 24, color: 0x08101b, gridColor: 0x1d4d68 })

  const point = new THREE.PointLight(0x22d3ee, 10, 9, 2)
  point.position.set(-4, 2.4, 3)
  scene.add(point)

  const spot = new THREE.SpotLight(0xf472b6, 9, 14, 0.45, 0.55, 1.8)
  spot.position.set(0, 5.2, -4)
  spot.target.position.set(0, 0.2, 0)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  scene.add(spot, spot.target)

  const pedestalMaterial = new THREE.MeshStandardMaterial({
    color: 0x151f2e,
    roughness: 0.55,
    metalness: 0.35,
  })
  const propGroup = new THREE.Group()
  scene.add(propGroup)

  const props = [
    { x: -2.4, mesh: new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.3 })) },
    { x: 0, mesh: new THREE.Mesh(new THREE.SphereGeometry(0.72, 40, 28), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.6 })) },
    { x: 2.4, mesh: new THREE.Mesh(new THREE.TorusKnotGeometry(0.52, 0.18, 140, 20), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3, metalness: 0.45 })) },
  ]

  for (const item of props) {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.95, 1.15, 32),
      pedestalMaterial
    )
    pedestal.position.set(item.x, -0.58, 0)
    pedestal.castShadow = true
    pedestal.receiveShadow = true
    propGroup.add(pedestal)

    item.mesh.position.set(item.x, 0.58, 0)
    item.mesh.castShadow = true
    item.mesh.receiveShadow = true
    propGroup.add(item.mesh)
  }

  addDustField(scene, { count: 320, radius: 17, color: 0x4f83ff, size: 0.035, opacity: 0.4 })

  const params = {
    key: 2.2,
    ambient: 0.3,
    pointSpeed: 0.8,
    spotAngle: 0.45,
  }
  gui = new GUI({ title: '灯光参数' })
  gui.add(params, 'key', 0, 5, 0.1).name('平行光').onChange((value: number) => {
    keyLight.intensity = value
  })
  gui.add(params, 'ambient', 0, 1, 0.01).name('环境光').onChange((value: number) => {
    ambient.intensity = value
  })
  gui.add(params, 'pointSpeed', 0, 2, 0.05).name('点光绕行')
  gui.add(params, 'spotAngle', 0.15, 0.9, 0.01).name('聚光角').onChange((value: number) => {
    spot.angle = value
  })

  ctx.addUpdateCallback((delta: number) => {
    const angle = performance.now() * 0.001 * params.pointSpeed
    point.position.set(Math.cos(angle) * 4.2, 2.4, Math.sin(angle) * 4.2)
    propGroup.rotation.y += delta * 0.12
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
