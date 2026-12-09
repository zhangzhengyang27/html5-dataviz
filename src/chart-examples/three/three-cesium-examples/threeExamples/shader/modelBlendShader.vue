<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0.5, 2.8, 8.5]"
    :camera-look-at="[0, 0.9, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 40 }"
    :clear-color="0x03060c"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="MODEL BLEND"
        title="车漆混合 · 流动着色"
        note="在 MeshStandardMaterial 的着色链路里注入世界坐标流场，车漆在青蓝与洋红之间连续过渡，同时保留金属高光。"
        :stats="[
          { label: '模型', value: 'car.glb' },
          { label: '混合', value: 'World Space' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const renderer = ctx.renderer as THREE.WebGLRenderer
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060c)
  scene.fog = new THREE.Fog(0x03060c, 10, 30)
  controls.target.set(0, 0.9, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 22, color: 0x060c14, gridColor: 0x155e75, gridOpacity: 0.3 })
  addDustField(scene, { count: 450, radius: 12, color: 0x67e8f9, size: 0.026, opacity: 0.28 })

  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  scene.add(new THREE.AmbientLight(0x8095b5, 1.1))
  const key = new THREE.DirectionalLight(0xe8f7ff, 3.2)
  key.position.set(5, 8, 6)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xa855f7, 2.4)
  rim.position.set(-6, 3, -5)
  scene.add(rim)

  const uniforms = {
    uTime: { value: 0 },
    uBlend: { value: 0.55 },
    uTintA: { value: new THREE.Color(0x0ea5e9) },
    uTintB: { value: new THREE.Color(0xe879f9) },
  }

  const paint = new THREE.MeshStandardMaterial({
    color: 0x121b26,
    metalness: 0.82,
    roughness: 0.24,
    envMapIntensity: 0.9,
  })
  paint.onBeforeCompile = (shader: any) => {
    shader.uniforms.uTime = uniforms.uTime
    shader.uniforms.uBlend = uniforms.uBlend
    shader.uniforms.uTintA = uniforms.uTintA
    shader.uniforms.uTintB = uniforms.uTintB
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBlendWorld;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvBlendWorld = (modelMatrix * vec4(position, 1.0)).xyz;'
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uBlend;
        uniform vec3 uTintA;
        uniform vec3 uTintB;
        varying vec3 vBlendWorld;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float waveA = sin(vBlendWorld.y * 7.0 + vBlendWorld.x * 2.2 + uTime * 2.4);
        float waveB = cos(vBlendWorld.z * 5.0 - vBlendWorld.y * 1.8 - uTime * 1.6);
        float mask = smoothstep(-0.35, 0.55, waveA * 0.6 + waveB * 0.4);
        vec3 tint = mix(uTintA, uTintB, mask);
        diffuseColor.rgb = mix(diffuseColor.rgb, tint, uBlend);
        diffuseColor.rgb += tint * 0.12;`
      )
  }
  paint.customProgramCacheKey = () => 'car-blend-v1'

  const holder = new THREE.Group()
  scene.add(holder)

  const turntable = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.16, 96),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  )
  turntable.rotation.x = -Math.PI / 2
  turntable.position.y = 0.02
  scene.add(turntable)

  const loader = new GLTFLoader()
  loader.setDRACOLoader(new DRACOLoader().setDecoderPath(props.example?.globals?.FILE_HOST + 'js/three/draco/'))
  loader.load(
    props.example?.globals?.HOST + '/files/model/car.glb',
    (gltf) => {
      const model = gltf.scene
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 4.6 / Math.max(size.x, size.y, size.z, 0.001)
      model.scale.setScalar(scale)
      model.updateMatrixWorld(true)
      const box2 = new THREE.Box3().setFromObject(model)
      const center = box2.getCenter(new THREE.Vector3())
      model.position.x -= center.x
      model.position.z -= center.z
      model.position.y -= box2.min.y
      model.traverse((child: any) => {
        if (child.isMesh) {
          child.material = paint
          child.castShadow = true
          child.receiveShadow = true
        }
      })
      holder.add(model)
    },
    undefined,
    () => console.warn('[modelBlendShader] 车辆模型加载失败')
  )

  const params = { blend: 0.55, speed: 1, spin: 0.24, autoRotate: true }
  gui = new GUI({ title: '车漆混合' })
  gui.add(params, 'blend', 0, 1, 0.01).name('混合强度').onChange((value: number) => {
    uniforms.uBlend.value = value
  })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('流动速度')
  gui.addColor({ tintA: '#0ea5e9' }, 'tintA').name('颜色 A').onChange((value: string) => uniforms.uTintA.value.set(value))
  gui.addColor({ tintB: '#e879f9' }, 'tintB').name('颜色 B').onChange((value: string) => uniforms.uTintB.value.set(value))
  gui.add(params, 'spin', 0, 0.8, 0.01).name('转台速度')
  gui.add(params, 'autoRotate').name('自动旋转')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    uniforms.uTime.value = time
    if (params.autoRotate) holder.rotation.y += delta * params.spin
    turntable.rotation.z -= delta * 0.15
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>