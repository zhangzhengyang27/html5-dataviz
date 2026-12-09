<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 5.4, 13]"
    :camera-look-at="[0, 1.6, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 60 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="FENCE SHADER"
        title="能量围栏 · 约束场"
        note="四面自定义着色器墙围出方形力场，横向能量带持续向上流动；中心扭结体被力场包裹。"
        :stats="[
          { label: '围面', value: 4 },
          { label: '场高', value: '4u' },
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

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 14, 40)
  controls.target.set(0, 1.6, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 32, color: 0x050b14, gridColor: 0x155e75, gridOpacity: 0.3 })
  addDustField(scene, { count: 480, radius: 16, color: 0x67e8f9, size: 0.03, opacity: 0.3 })

  scene.add(new THREE.AmbientLight(0x172033, 2.4))
  const key = new THREE.DirectionalLight(0xdff6ff, 2.4)
  key.position.set(5, 9, 6)
  scene.add(key)
  const magenta = new THREE.PointLight(0xf472b6, 30, 22, 2)
  magenta.position.set(-4, 3.5, -3)
  scene.add(magenta)

  const uniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0x22d3ee) },
    uColorB: { value: new THREE.Color(0xa855f7) },
    uOpacity: { value: 0.8 },
    uNum: { value: 9 },
  }

  const fenceMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uNum;
      varying vec2 vUv;
      void main() {
        float bands = smoothstep(0.86, 1.0, sin((vUv.y * uNum - uTime * 2.4) * 3.14159));
        float streak = pow(0.5 + 0.5 * sin(vUv.x * 92.0 + uTime * 9.0), 10.0) * 0.35;
        float edgeX = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x);
        float fade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        vec3 color = mix(uColorA, uColorB, vUv.y);
        float alpha = (bands * 0.55 + streak + 0.025) * fade * edgeX * uOpacity;
        gl_FragColor = vec4(color * (0.7 + bands * 1.4), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })

  const side = 10
  const height = 4
  const wallGeometry = new THREE.PlaneGeometry(side, height)
  const walls: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const wall = new THREE.Mesh(wallGeometry, fenceMaterial)
    wall.position.y = height / 2
    if (i === 0) wall.position.z = side / 2
    if (i === 1) {
      wall.position.z = -side / 2
      wall.rotation.y = Math.PI
    }
    if (i === 2) {
      wall.position.x = side / 2
      wall.rotation.y = Math.PI / 2
    }
    if (i === 3) {
      wall.position.x = -side / 2
      wall.rotation.y = -Math.PI / 2
    }
    walls.push(wall)
    scene.add(wall)
  }

  const railMaterial = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.8 })
  for (let i = 0; i < 4; i++) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(side + 0.12, 0.06, 0.06), railMaterial)
    rail.position.y = height
    if (i === 0) rail.position.z = side / 2
    if (i === 1) rail.position.z = -side / 2
    if (i === 2) {
      rail.position.x = side / 2
      rail.rotation.y = Math.PI / 2
    }
    if (i === 3) {
      rail.position.x = -side / 2
      rail.rotation.y = Math.PI / 2
    }
    scene.add(rail)
  }

  const cornerMaterial = new THREE.MeshBasicMaterial({ color: 0xc084fc })
  for (const x of [-side / 2, side / 2]) {
    for (const z of [-side / 2, side / 2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, height, 8), cornerMaterial)
      post.position.set(x, height / 2, z)
      scene.add(post)
    }
  }

  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.25, 0.34, 160, 24),
    new THREE.MeshStandardMaterial({
      color: 0x0f2436,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.35,
    })
  )
  knot.position.y = 2
  scene.add(knot)

  const knotEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(knot.geometry, 26),
    new THREE.LineBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.8 })
  )
  knot.add(knotEdges)

  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(4.9, 5, 120),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  )
  floorRing.rotation.x = -Math.PI / 2
  floorRing.position.y = 0.02
  scene.add(floorRing)

  const params = { speed: 1, opacity: 0.8, colorA: '#22d3ee', colorB: '#a855f7' }
  gui = new GUI({ title: '力场参数' })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('流速')
  gui.add(params, 'opacity', 0, 1.4, 0.01).name('强度').onChange((value: number) => {
    uniforms.uOpacity.value = value
  })
  gui.addColor(params, 'colorA').name('底部颜色').onChange((value: string) => {
    uniforms.uColorA.value.set(value)
  })
  gui.addColor(params, 'colorB').name('顶部颜色').onChange((value: string) => {
    uniforms.uColorB.value.set(value)
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    uniforms.uTime.value = time
    knot.rotation.y += delta * 0.35
    knot.rotation.x += delta * 0.16
    floorRing.rotation.z += delta * 0.12
    walls.forEach((wall, index) => {
      wall.position.y = height / 2 + Math.sin(time * 1.4 + index) * 0.015
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
