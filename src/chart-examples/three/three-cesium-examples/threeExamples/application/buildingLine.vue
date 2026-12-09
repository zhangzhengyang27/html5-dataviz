<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[14, 9, 20]"
    :camera-look-at="[0, 5, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 40 }"
    :clear-color="0x05080f"
    shadow-map
    @resize="onResize"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="BUILDING LINE"
        title="建筑线框 · 夜城"
        note="白色建筑体块暗化后，用金色边线描出轮廓；厚线宽随画布尺寸同步。"
        :stats="[
          { label: '模型', value: 'GLB' },
          { label: '描边', value: 'Line2' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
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
const lineMaterials: LineMaterial[] = []

function onResize(size: { width: number; height: number }) {
  lineMaterials.forEach((material) => material.resolution.set(size.width, size.height))
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x05080f)
  scene.fog = new THREE.Fog(0x05080f, 24, 58)
  if (controls) {
    controls.target.set(0, 5, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x64748b, 0.55))
  const keyLight = new THREE.DirectionalLight(0x93c5fd, 3.2)
  keyLight.position.set(6, 10, 8)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -8
  keyLight.shadow.camera.right = 8
  keyLight.shadow.camera.top = 8
  keyLight.shadow.camera.bottom = -8
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 28
  scene.add(keyLight)

  const stage = addStudioFloor(scene, { y: 0, size: 46, color: 0x07101a, gridColor: 0x173e54 })
  stage.floor.receiveShadow = true
  addDustField(scene, { count: 280, radius: 18, color: 0x4f83ff, size: 0.03, opacity: 0.32 })

  // 重复挂载时清掉上一轮材质，避免 resize 更新已销毁的 LineMaterial。
  lineMaterials.forEach((material) => material.dispose())
  lineMaterials.length = 0

  const cityGroup = new THREE.Group()
  scene.add(cityGroup)

  const fileHost = props.example?.globals?.FILE_HOST || '/external-examples/3d-file-server/'
  new GLTFLoader().load(
    fileHost + 'models/whitebuild.glb',
    (gltf) => {
      const model = gltf.scene
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 30 / Math.max(size.x, size.y, size.z)
      model.scale.setScalar(scale)
      const scaledBox = new THREE.Box3().setFromObject(model)
      model.position.x -= (scaledBox.min.x + scaledBox.max.x) / 2
      model.position.z -= (scaledBox.min.z + scaledBox.max.z) / 2
      model.position.y -= scaledBox.min.y
      cityGroup.add(model)

      model.traverse((object: any) => {
        if (!object.isMesh) return
        object.castShadow = true
        object.receiveShadow = true
        object.material = new THREE.MeshStandardMaterial({
          color: 0x1a314a,
          roughness: 0.45,
          metalness: 0.35,
          emissive: 0x0a1c2e,
          emissiveIntensity: 0.8,
        })

        const edges = new THREE.EdgesGeometry(object.geometry, 22)
        const lineGeometry = new LineSegmentsGeometry().fromEdgesGeometry(edges)
        const lineMaterial = new LineMaterial({
          color: 0xfbbf24,
          linewidth: 2,
          transparent: true,
          opacity: 0.72,
          resolution: new THREE.Vector2(ctx.container?.clientWidth || 1, ctx.container?.clientHeight || 1),
        })
        lineMaterials.push(lineMaterial)
        const lines = new LineSegments2(lineGeometry, lineMaterial)
        lines.computeLineDistances()
        // LineSegments2 直接作为 mesh 子级会触发 Three 的递归矩阵更新；
        // 先换算到 cityGroup 局部空间，再挂到 cityGroup 下。
        object.updateWorldMatrix(true, false)
        cityGroup.updateWorldMatrix(true, false)
        const localMatrix = new THREE.Matrix4()
          .copy(cityGroup.matrixWorld)
          .invert()
          .multiply(object.matrixWorld)
        lines.applyMatrix4(localMatrix)
        cityGroup.add(lines)
      })
    },
    undefined,
    () => {
      // 模型缺失时用几个带边线的体块占位，保持“建筑线框”的主题。
      const material = new THREE.MeshStandardMaterial({ color: 0x0b1724, roughness: 0.4, metalness: 0.4 })
      const sizes = [
        [2.2, 1.2, 1.6, -1.8, 0.6, 0],
        [1.6, 2.4, 1.2, 0.4, 1.2, -0.5],
        [1.8, 0.9, 1.8, 2.2, 0.45, 0.6],
      ]
      sizes.forEach(([w, h, d, x, y, z]) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
        mesh.position.set(x, y, z)
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(mesh.geometry),
          new THREE.LineBasicMaterial({ color: 0xfbbf24 })
        )
        mesh.add(edges)
        cityGroup.add(mesh)
      })
    }
  )

  const params = {
    spin: 0.12,
    showEdges: true,
  }
  gui = new GUI({ title: '建筑线框' })
  gui.add(params, 'spin', 0, 0.5, 0.01).name('旋转速度')
  gui.add(params, 'showEdges').name('显示描边').onChange((value: boolean) => {
    lineMaterials.forEach((material) => {
      material.opacity = value ? 0.72 : 0
    })
  })

  ctx.addUpdateCallback((delta: number) => {
    cityGroup.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  lineMaterials.length = 0
})
</script>
