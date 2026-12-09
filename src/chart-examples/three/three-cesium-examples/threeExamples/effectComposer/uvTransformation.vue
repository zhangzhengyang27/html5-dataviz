<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 0.2, 8]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 40, near: 0.1, far: 40 }"
    :clear-color="0x03040a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="UV TRANSFORMATION"
        title="UV 变换 · 着色器画廊"
        note="同一张纹理在四种 UV 映射之间切换：滚动、极坐标、万花筒、波纹；网格叠加让坐标变化可见。"
        :stats="[
          { label: '模式', value: 4 },
          { label: '纹理', value: 'Canvas' },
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

/** 程序化 UV 测试图，不依赖外部照片，同时保留清晰的色块与刻度。 */
function createTestTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const context = canvas.getContext('2d')!
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, '#071a2f')
  gradient.addColorStop(0.45, '#123f5c')
  gradient.addColorStop(0.7, '#6d2e75')
  gradient.addColorStop(1, '#f472b6')
  context.fillStyle = gradient
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.strokeStyle = 'rgba(103,232,249,0.45)'
  context.lineWidth = 2
  for (let x = 0; x <= canvas.width; x += 64) {
    context.beginPath()
    context.moveTo(x, 0)
    context.lineTo(x, canvas.height)
    context.stroke()
  }
  for (let y = 0; y <= canvas.height; y += 64) {
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(canvas.width, y)
    context.stroke()
  }

  context.fillStyle = 'rgba(34,211,238,0.8)'
  context.beginPath()
  context.arc(canvas.width * 0.28, canvas.height * 0.42, 120, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = 'rgba(244,114,182,0.7)'
  context.beginPath()
  context.arc(canvas.width * 0.65, canvas.height * 0.56, 170, 0, Math.PI * 2)
  context.fill()

  context.fillStyle = '#f8fafc'
  context.font = 'bold 150px Arial, sans-serif'
  context.textAlign = 'center'
  context.fillText('UV', canvas.width / 2, canvas.height / 2 + 50)
  context.font = '32px Arial, sans-serif'
  context.fillStyle = 'rgba(248,250,252,0.7)'
  context.fillText('COORDINATE / TRANSFORM', canvas.width / 2, canvas.height / 2 + 110)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  return texture
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03040a)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.enableDamping = true
    controls.enablePan = false
    controls.update()
  }

  addDustField(scene, { count: 260, radius: 20, color: 0x67e8f9, size: 0.03, opacity: 0.3 })

  const texture = createTestTexture()
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uMode: { value: 0 },
      uGrid: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uMode;
      uniform float uGrid;
      varying vec2 vUv;

      vec2 warp(vec2 uv) {
        if (uMode < 0.5) {
          return uv + vec2(uTime * 0.12, uTime * 0.05);
        } else if (uMode < 1.5) {
          vec2 p = uv - 0.5;
          float r = length(p) * 1.7;
          float a = atan(p.y, p.x) / 6.28318 + 0.5;
          return vec2(a + uTime * 0.05, r);
        } else if (uMode < 2.5) {
          vec2 p = uv - 0.5;
          float a = atan(p.y, p.x);
          a = mod(a, 6.28318 / 6.0);
          float r = length(p) * 1.8;
          return vec2(a / 1.04 + 0.5 + uTime * 0.03, r + 0.2);
        }
        vec2 p = uv - 0.5;
        float d = length(p);
        p += normalize(p + 0.0001) * sin(d * 24.0 - uTime * 2.6) * 0.025;
        return p + 0.5;
      }

      void main() {
        vec2 uv = warp(vUv);
        vec3 color = texture2D(uMap, uv).rgb;
        vec2 gridCoord = fract(vUv * vec2(24.0, 14.0));
        float grid = smoothstep(0.0, 0.05, min(gridCoord.x, gridCoord.y)) *
                     smoothstep(0.0, 0.05, min(1.0 - gridCoord.x, 1.0 - gridCoord.y));
        float edge = max(abs(vUv.x - 0.5), abs(vUv.y - 0.5));
        vec3 tint = mix(vec3(0.02, 0.4, 0.65), vec3(1.0), grid);
        color = mix(color, color * 1.35 + tint * 0.08, (1.0 - grid) * 0.5 * uGrid);
        float vignette = smoothstep(0.62, 0.34, edge);
        gl_FragColor = vec4(color * vignette, 1.0);
      }
    `,
  })

  const portal = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.4), material)
  scene.add(portal)

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(5.5, 3.5)),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.45 })
  )
  frame.position.z = 0.02
  scene.add(frame)

  const brackets: THREE.Mesh[] = []
  const bracketMaterial = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  for (let i = 0; i < 4; i++) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(i < 2 ? 0.7 : 0.06, i < 2 ? 0.06 : 0.7, 0.06), bracketMaterial)
    const sx = i % 2 === 0 ? -1 : 1
    const sy = i < 2 ? -1 : 1
    bracket.position.set(sx * 2.95, sy * 1.85, 0.08)
    scene.add(bracket)
    brackets.push(bracket)
  }

  const tunnel = new THREE.Mesh(
    new THREE.TorusGeometry(3.9, 0.035, 6, 160),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  tunnel.position.z = -0.6
  scene.add(tunnel)

  const secondTunnel = tunnel.clone()
  secondTunnel.scale.setScalar(1.16)
  secondTunnel.position.z = -1.4
  scene.add(secondTunnel)

  const params = { mode: '滚动', speed: 1, grid: 1 }
  const modes: Record<string, number> = { 滚动: 0, 极坐标: 1, 万花筒: 2, 波纹: 3 }
  gui = new GUI({ title: 'UV 变换' })
  gui.add(params, 'mode', Object.keys(modes)).name('映射模式').onChange((value: string) => {
    material.uniforms.uMode.value = modes[value]
  })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('速度')
  gui.add(params, 'grid', 0, 1, 0.01).name('网格叠加').onChange((value: number) => {
    material.uniforms.uGrid.value = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    material.uniforms.uTime.value = time
    tunnel.rotation.z += delta * 0.08
    secondTunnel.rotation.z -= delta * 0.05
    brackets.forEach((bracket, index) => {
      bracket.scale.setScalar(1 + Math.sin(time * 1.6 + index) * 0.06)
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
