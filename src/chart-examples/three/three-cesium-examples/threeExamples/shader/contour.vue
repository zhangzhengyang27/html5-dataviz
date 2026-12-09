<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 14, 23]"
    :camera-look-at="[0, 2.4, 0]"
    :camera-options="{ fov: 44, near: 0.1, far: 90 }"
    :clear-color="0x03060b"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="CONTOUR"
        title="等高线 · 数字山脉"
        note="顶点着色器把正弦地形抬升成山脊，片元着色器按高度切出等高线，峰顶越亮、谷底越沉。"
        :stats="[
          { label: '顶点', value: '10 万' },
          { label: '等高线', value: 14 },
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

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060b)
  scene.fog = new THREE.Fog(0x03060b, 24, 52)
  controls.target.set(0, 2.4, 0)
  controls.enableDamping = true
  controls.update()

  addDustField(scene, { count: 500, radius: 26, color: 0x38bdf8, size: 0.028, opacity: 0.26 })

  const geometry = new THREE.PlaneGeometry(42, 42, 320, 320)
  geometry.rotateX(-Math.PI / 2)

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: 1 },
      uBands: { value: 14 },
      uWire: { value: 0.6 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uHeight;
      varying float vHeight;
      varying vec2 vUv;
      void main() {
        vec3 p = position;
        float h = sin(p.x * 0.32 + uTime * 0.35) * cos(p.z * 0.27) * 1.8
                + sin(length(p.xz) * 0.45 - uTime * 0.6) * 1.1
                + sin(p.x * 0.82 + p.z * 0.58) * 0.55;
        p.y = h * uHeight;
        vHeight = h;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uBands;
      uniform float uWire;
      varying float vHeight;
      varying vec2 vUv;
      void main() {
        float value = vHeight * uBands;
        float line = 1.0 - smoothstep(0.0, 0.045, abs(fract(value + 0.5) - 0.5));
        float minor = (1.0 - smoothstep(0.0, 0.025, abs(fract(value * 4.0 + 0.5) - 0.5))) * 0.3;
        float level = smoothstep(-2.2, 3.2, vHeight);
        vec3 low = vec3(0.02, 0.08, 0.2);
        vec3 mid = vec3(0.02, 0.45, 0.62);
        vec3 high = vec3(0.18, 0.92, 0.86);
        vec3 color = mix(low, mid, smoothstep(0.0, 0.55, level));
        color = mix(color, high, smoothstep(0.55, 1.0, level));
        color += (line * uWire + minor) * vec3(0.22, 0.92, 0.84);
        float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
                   * smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
        gl_FragColor = vec4(color, edge);
      }
    `,
    transparent: true,
  })

  const terrain = new THREE.Mesh(geometry, material)
  scene.add(terrain)

  const coastline = new THREE.Mesh(
    new THREE.RingGeometry(18, 18.08, 160),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  )
  coastline.rotation.x = -Math.PI / 2
  coastline.position.y = -1.3
  scene.add(coastline)

  const params = { height: 1, bands: 14, wire: 0.6, speed: 0.4, spin: 0.06, running: true }
  gui = new GUI({ title: '地形参数' })
  gui.add(params, 'height', 0.2, 2.2, 0.01).name('山体高度').onChange((value: number) => {
    material.uniforms.uHeight.value = value
  })
  gui.add(params, 'bands', 4, 30, 1).name('等高线').onChange((value: number) => {
    material.uniforms.uBands.value = value
  })
  gui.add(params, 'wire', 0, 1.4, 0.01).name('线光强度').onChange((value: number) => {
    material.uniforms.uWire.value = value
  })
  gui.add(params, 'speed', 0, 1.5, 0.05).name('起伏速度')
  gui.add(params, 'spin', 0, 0.4, 0.01).name('自转')
  gui.add(params, 'running').name('播放')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    if (!params.running) return
    time += delta * params.speed
    material.uniforms.uTime.value = time
    terrain.rotation.y += delta * params.spin
    coastline.rotation.z -= delta * params.spin * 2
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
