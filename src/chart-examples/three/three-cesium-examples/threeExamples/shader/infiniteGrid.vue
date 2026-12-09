<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 2.4, 9]"
    :camera-look-at="[0, 0.8, -6]"
    :camera-options="{ fov: 50, near: 0.1, far: 90 }"
    :clear-color="0x02040a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="INFINITE GRID"
        title="无限网格 · 地平线"
        note="网格随视角无限延伸，远处被雾气吞没；地平线上的光球标出方向。"
        :stats="[
          { label: '网格', value: 'Infinite' },
          { label: '地标', value: 5 },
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
import { addDustField } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

/** 生成一张径向渐变贴图，用作地平线光球，避免 Sprite 出现方块边缘。 */
function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.25, 'rgba(120,230,255,0.9)')
  gradient.addColorStop(1, 'rgba(20,80,180,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x02040a)
  scene.fog = new THREE.Fog(0x02040a, 8, 42)
  if (controls) {
    controls.target.set(0, 0.8, -6)
    controls.enableDamping = true
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.28
    controls.update()
  }

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x03060d) },
        horizon: { value: new THREE.Color(0x0a2238) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 top;
        uniform vec3 horizon;
        varying vec3 vPos;
        void main() {
          float h = smoothstep(-0.04, 0.36, vPos.y);
          vec3 color = mix(horizon, top, h);
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    })
  )
  scene.add(sky)

  // 用一张大平面 + 片元网格代替外部 InfiniteGridHelper，边缘按半径淡出，视觉上仍是无界的。
  const gridMaterial = new THREE.ShaderMaterial({
    uniforms: {
      colorA: { value: new THREE.Color(0x1f8fb0) },
      colorB: { value: new THREE.Color(0x5b2a8a) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 colorA;
      uniform vec3 colorB;
      varying vec2 vUv;
      void main() {
        vec2 coord = vUv * 100.0;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        vec2 majorCoord = abs(fract(vUv * 10.0 - 0.5) - 0.5) / fwidth(vUv * 10.0);
        float major = 1.0 - min(min(majorCoord.x, majorCoord.y), 1.0);
        float fade = smoothstep(0.5, 0.16, length(vUv - 0.5));
        vec3 color = mix(colorB, colorA, vUv.y + 0.5);
        gl_FragColor = vec4(color, (line * 0.45 + major * 0.16) * fade);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), gridMaterial)
  gridMesh.rotation.x = -Math.PI / 2
  gridMesh.position.y = 0.05
  scene.add(gridMesh)

  const glowTexture = makeGlowTexture()
  const orbs: THREE.Sprite[] = []
  const orbMaterials: THREE.SpriteMaterial[] = []
  for (let i = 0; i < 5; i++) {
    const material = new THREE.SpriteMaterial({
      map: glowTexture,
      color: i % 2 === 0 ? 0x67e8f9 : 0xa78bfa,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const orb = new THREE.Sprite(material)
    const angle = -0.7 + i * 0.35
    orb.position.set(Math.sin(angle) * 26, 1.6 + (i % 3) * 0.55, -Math.cos(angle) * 26)
    orb.scale.setScalar(2.2 + (i % 3) * 0.5)
    scene.add(orb)
    orbs.push(orb)
    orbMaterials.push(material)
  }

  addDustField(scene, { count: 380, radius: 30, color: 0x67e8f9, size: 0.035, opacity: 0.34 })

  const params = { rotate: true, speed: 0.28, showOrbs: true }
  gui = new GUI({ title: '无限网格' })
  gui.add(params, 'rotate').name('自动旋转').onChange((value: boolean) => {
    controls.autoRotate = value
  })
  gui.add(params, 'speed', 0, 1.2, 0.02).name('旋转速度').onChange((value: number) => {
    controls.autoRotateSpeed = value
  })
  gui.add(params, 'showOrbs').name('地平线光球').onChange((value: boolean) => {
    orbs.forEach((orb) => { orb.visible = value })
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    orbs.forEach((orb, index) => {
      const pulse = 0.9 + Math.sin(time * 1.6 + index * 0.8) * 0.22
      orb.scale.setScalar((2.2 + (index % 3) * 0.5) * pulse)
      orbMaterials[index].opacity = 0.45 + pulse * 0.22
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
