<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3.2, 8.5]"
    :camera-look-at="[0, 0.2, 0]"
    :camera-options="{ fov: 38, near: 0.1, far: 30 }"
    :clear-color="0x060a12"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="CUSTOM GEOMETRY"
        title="自定义几何体 · 三种读法"
        note="同一份手写 BufferGeometry，分别用法线、顶点色和标准材质观察。"
        :stats="[
          { label: '三角面', value: 12 },
          { label: '版本', value: 3 },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import ExampleScene from '../../ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls
  scene.background = new THREE.Color(0x060a12)
  scene.fog = new THREE.Fog(0x060a12, 12, 30)
  if (controls) {
    controls.target.set(0, 0.2, 0)
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.42))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  keyLight.position.set(4, 7, 5)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -7
  keyLight.shadow.camera.right = 7
  keyLight.shadow.camera.top = 7
  keyLight.shadow.camera.bottom = -7
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 26
  scene.add(keyLight)

  addStudioFloor(scene, { y: -1.1, size: 26, color: 0x08111a, gridColor: 0x1b4a5f })
  const vertices = [
    { pos: [-1, -1, 1], norm: [0, 0, 1], uv: [0, 0] },
    { pos: [1, -1, 1], norm: [0, 0, 1], uv: [1, 0] },
    { pos: [-1, 1, 1], norm: [0, 0, 1], uv: [0, 1] },
    { pos: [-1, 1, 1], norm: [0, 0, 1], uv: [0, 1] },
    { pos: [1, -1, 1], norm: [0, 0, 1], uv: [1, 0] },
    { pos: [1, 1, 1], norm: [0, 0, 1], uv: [1, 1] },

    { pos: [1, -1, 1], norm: [1, 0, 0], uv: [0, 0] },
    { pos: [1, -1, -1], norm: [1, 0, 0], uv: [1, 0] },
    { pos: [1, 1, 1], norm: [1, 0, 0], uv: [0, 1] },
    { pos: [1, 1, 1], norm: [1, 0, 0], uv: [0, 1] },
    { pos: [1, -1, -1], norm: [1, 0, 0], uv: [1, 0] },
    { pos: [1, 1, -1], norm: [1, 0, 0], uv: [1, 1] },

    { pos: [1, -1, -1], norm: [0, 0, -1], uv: [0, 0] },
    { pos: [-1, -1, -1], norm: [0, 0, -1], uv: [1, 0] },
    { pos: [1, 1, -1], norm: [0, 0, -1], uv: [0, 1] },
    { pos: [1, 1, -1], norm: [0, 0, -1], uv: [0, 1] },
    { pos: [-1, -1, -1], norm: [0, 0, -1], uv: [1, 0] },
    { pos: [-1, 1, -1], norm: [0, 0, -1], uv: [1, 1] },

    { pos: [-1, -1, -1], norm: [-1, 0, 0], uv: [0, 0] },
    { pos: [-1, -1, 1], norm: [-1, 0, 0], uv: [1, 0] },
    { pos: [-1, 1, -1], norm: [-1, 0, 0], uv: [0, 1] },
    { pos: [-1, 1, -1], norm: [-1, 0, 0], uv: [0, 1] },
    { pos: [-1, -1, 1], norm: [-1, 0, 0], uv: [1, 0] },
    { pos: [-1, 1, 1], norm: [-1, 0, 0], uv: [1, 1] },

    { pos: [1, 1, -1], norm: [0, 1, 0], uv: [0, 0] },
    { pos: [-1, 1, -1], norm: [0, 1, 0], uv: [1, 0] },
    { pos: [1, 1, 1], norm: [0, 1, 0], uv: [0, 1] },
    { pos: [1, 1, 1], norm: [0, 1, 0], uv: [0, 1] },
    { pos: [-1, 1, -1], norm: [0, 1, 0], uv: [1, 0] },
    { pos: [-1, 1, 1], norm: [0, 1, 0], uv: [1, 1] },

    { pos: [1, -1, 1], norm: [0, -1, 0], uv: [0, 0] },
    { pos: [-1, -1, 1], norm: [0, -1, 0], uv: [1, 0] },
    { pos: [1, -1, -1], norm: [0, -1, 0], uv: [0, 1] },
    { pos: [1, -1, -1], norm: [0, -1, 0], uv: [0, 1] },
    { pos: [-1, -1, 1], norm: [0, -1, 0], uv: [1, 0] },
    { pos: [-1, -1, -1], norm: [0, -1, 0], uv: [1, 1] },
  ]

  const positions: any[] = []
  const normals: any[] = []
  const uvs: any[] = []
  for (const vertex of vertices) {
    positions.push(...vertex.pos)
    normals.push(...vertex.norm)
    uvs.push(...vertex.uv)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2))

  // 顶点色由位置直接映射：每个角点的颜色随 x/y/z 改变，和法线材质形成对照。
  const positionAttribute = geometry.attributes.position
  const colors = new Float32Array(positionAttribute.count * 3)
  const color = new THREE.Color()
  for (let i = 0; i < positionAttribute.count; i++) {
    const x = positionAttribute.getX(i)
    const y = positionAttribute.getY(i)
    const z = positionAttribute.getZ(i)
    color.setHSL((0.52 + x * 0.08 + z * 0.05 + y * 0.04 + 1) % 1, 0.82, 0.56)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const cubeGroup = new THREE.Group()
  scene.add(cubeGroup)

  const normalMaterial = new THREE.MeshNormalMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const vertexColorMaterial = new THREE.MeshBasicMaterial({ vertexColors: true })
  const surfaceMaterial = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    roughness: 0.3,
    metalness: 0.65,
  })
  const standardMaterial = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    roughness: 0.35,
    metalness: 0.5,
  })

  const variants = [
    { x: -2.3, material: vertexColorMaterial },
    { x: 0, material: normalMaterial },
    { x: 2.3, material: surfaceMaterial },
  ]
  const variantMeshes: THREE.Mesh[] = []
  for (const variant of variants) {
    const mesh = new THREE.Mesh(geometry, variant.material)
    mesh.position.x = variant.x
    mesh.castShadow = true
    cubeGroup.add(mesh)
    variantMeshes.push(mesh)
  }

  const wireframe = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: 0x9fd8ff, wireframe: true, transparent: true, opacity: 0.32 })
  )
  wireframe.position.x = 0
  wireframe.scale.setScalar(1.006)
  cubeGroup.add(wireframe)

  // 额外的一点材质对照：同一个几何体在不同光照模型下不会完全一样。
  const accent = new THREE.Mesh(geometry, standardMaterial)
  accent.position.set(0, 0.85, -2)
  accent.scale.setScalar(0.55)
  accent.rotation.set(0.4, 0.5, 0.2)
  scene.add(accent)

  addDustField(scene, { count: 260, radius: 16, color: 0x4f83ff, size: 0.03, opacity: 0.34 })

  const params = {
    spin: 0.25,
    spread: 0,
    wireframe: true,
  }
  gui = new GUI({ title: '几何体观察' })
  gui.add(params, 'spin', 0, 1.2, 0.05).name('旋转速度')
  gui.add(params, 'spread', 0, 1.2, 0.05).name('展开间距').onChange((value: number) => {
    variantMeshes.forEach((mesh, index) => {
      mesh.position.x = (index - 1) * (2.3 + value * 1.2)
    })
  })
  gui.add(params, 'wireframe').name('线框').onChange((value: boolean) => {
    wireframe.visible = value
  })

  ctx.addUpdateCallback((delta: number) => {
    cubeGroup.rotation.y += delta * params.spin
    accent.rotation.y += delta * 0.4
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
