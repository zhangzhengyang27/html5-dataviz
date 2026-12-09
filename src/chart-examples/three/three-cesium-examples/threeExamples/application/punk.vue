<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 26, 52]"
    :camera-look-at="[0, 11, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 160 }"
    :clear-color="0x04030a"
    shadow-map
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="PUNK CITY"
        title="朋克城市 · 霓虹街区"
        note="用 InstancedMesh 一次生成 289 栋楼，避免每帧创建几何体；霓虹环与浮空体围绕天际线。"
        :stats="[
          { label: '街区', value: 289 },
          { label: '浮空体', value: 14 },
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

/** 固定种子，保证天际线每次打开一致。 */
function seededRandom(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04030a)
  scene.fog = new THREE.Fog(0x04030a, 42, 118)
  if (controls) {
    controls.target.set(0, 11, 0)
    controls.enableDamping = true
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.4
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x57648f, 0.75))
  const keyLight = new THREE.DirectionalLight(0xff8ad8, 3.2)
  keyLight.position.set(10, 18, 12)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)
  const cyanLight = new THREE.PointLight(0x22d3ee, 18, 60, 2)
  cyanLight.position.set(-14, 8, -10)
  scene.add(cyanLight)
  const magentaLight = new THREE.PointLight(0xf472b6, 16, 60, 2)
  magentaLight.position.set(14, 10, 12)
  scene.add(magentaLight)

  addStudioFloor(scene, { y: -0.01, size: 100, color: 0x06050d, gridColor: 0x2a1a42 })
  addDustField(scene, { count: 480, radius: 40, color: 0xf472b6, size: 0.04, opacity: 0.28 })

  const random = seededRandom(99)
  const count = 289
  const boxGeometry = new THREE.BoxGeometry(2.2, 1, 2.2)
  const cityMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.55,
    roughness: 0.36,
  })
  const city = new THREE.InstancedMesh(boxGeometry, cityMaterial, count)
  city.castShadow = true
  city.receiveShadow = true

  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  const palette = [0x1a3e52, 0x3e2356, 0x48203b, 0x16424a]
  let index = 0
  for (let z = -8; z <= 8; z++) {
    for (let x = -8; x <= 8; x++) {
      const px = x * 4.6
      const pz = z * 4.6
      const distance = Math.sqrt(px * px + pz * pz)
      if (distance < 5.5) continue
      const falloff = Math.max(0.08, 1 - distance / 44)
      const height = 1.2 + Math.pow(random(), 2.2) * falloff * 24
      dummy.position.set(px, height / 2, pz)
      dummy.scale.set(0.8 + random() * 0.4, height, 0.8 + random() * 0.4)
      dummy.rotation.y = random() > 0.7 ? Math.PI / 4 : 0
      dummy.updateMatrix()
      city.setMatrixAt(index, dummy.matrix)
      color.setHex(palette[index % palette.length]).offsetHSL(random() * 0.08, 0, random() * 0.06)
      city.setColorAt(index, color)
      index++
    }
  }
  city.count = index
  city.instanceMatrix.needsUpdate = true
  city.instanceColor!.needsUpdate = true
  scene.add(city)

  const cityWire = new THREE.InstancedMesh(
    boxGeometry,
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true, transparent: true, opacity: 0.12, depthWrite: false }),
    index
  )
  cityWire.instanceMatrix = city.instanceMatrix
  cityWire.instanceColor = city.instanceColor
  scene.add(cityWire)

  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 26, 6),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  marker.position.y = 16
  scene.add(marker)

  const ringMaterials: THREE.MeshBasicMaterial[] = []
  for (let i = 0; i < 3; i++) {
    const material = new THREE.MeshBasicMaterial({
      color: [0x22d3ee, 0xa855f7, 0xf472b6][i],
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    ringMaterials.push(material)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(20 + i * 2.4, 0.06, 6, 160), material)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 9 + i * 3.4
    scene.add(ring)
  }

  const floating: THREE.Mesh[] = []
  for (let i = 0; i < 14; i++) {
    const size = 0.4 + random() * 1.2
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      new THREE.MeshBasicMaterial({
        color: [0x22d3ee, 0xf472b6, 0xa855f7][i % 3],
        transparent: true,
        opacity: 0.55,
        wireframe: true,
        depthWrite: false,
      })
    )
    cube.position.set((random() - 0.5) * 30, 8 + random() * 18, (random() - 0.5) * 30)
    cube.userData.speed = 0.2 + random() * 0.5
    cube.userData.phase = random() * Math.PI * 2
    scene.add(cube)
    floating.push(cube)
  }

  const params = { rotate: true, neon: 1 }
  gui = new GUI({ title: '朋克城市' })
  gui.add(params, 'rotate').name('自动旋转').onChange((value: boolean) => {
    controls.autoRotate = value
  })
  gui.add(params, 'neon', 0.3, 1.8, 0.01).name('霓虹强度').onChange((value: number) => {
    ringMaterials.forEach((material) => { material.opacity = 0.3 * value })
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    floating.forEach((cube, index) => {
      cube.rotation.x += delta * 0.3
      cube.rotation.y += delta * 0.2
      cube.position.y += Math.sin(time * 0.9 + index) * delta * 0.08
    })
    marker.rotation.y += delta * 0.25
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
