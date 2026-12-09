<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[8, 5.5, 13]"
    :camera-look-at="[1, 0, -1]"
    :camera-options="{ fov: 42, near: 0.1, far: 50 }"
    :clear-color="0x03070d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="FLOW TUBE"
        title="流管 · 能量脉冲"
        note="一条 CatmullRom 曲线一次构建成管；着色器让光带沿管道移动，不再每帧重建几何体。"
        :stats="[
          { label: '管段', value: 240 },
          { label: '脉冲', value: 5 },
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

  scene.background = new THREE.Color(0x03070d)
  scene.fog = new THREE.Fog(0x03070d, 18, 42)
  if (controls) {
    controls.target.set(1, 0, -1)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -3, size: 32, color: 0x06101a, gridColor: 0x15374a })
  addDustField(scene, { count: 380, radius: 22, color: 0x4f83ff, size: 0.03, opacity: 0.34 })

  const points = [
    new THREE.Vector3(-6, -1.8, -3),
    new THREE.Vector3(-3, 1.6, -0.8),
    new THREE.Vector3(0, -1.2, 2),
    new THREE.Vector3(3, 1.8, 0.4),
    new THREE.Vector3(6, -1.4, -3),
    new THREE.Vector3(8, 0.4, -1),
  ]
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.42)
  const tubeGeometry = new THREE.TubeGeometry(curve, 240, 0.32, 20, false)

  const flowMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 1.3 },
      uColorA: { value: new THREE.Color(0x0e7490) },
      uColorB: { value: new THREE.Color(0x67e8f9) },
      uPulse: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uPulse;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormal;

      void main() {
        float wave = sin(vUv.x * 42.0 - uTime * uSpeed * 4.0);
        float band = pow(0.5 + 0.5 * wave, 5.0);
        float rim = pow(1.0 - abs(vNormal.z), 2.0);
        vec3 color = mix(uColorA, uColorB, 0.35 + band * 0.65);
        color += vec3(0.1, 0.55, 0.95) * band * uPulse;
        gl_FragColor = vec4(color, 0.8 + rim * 0.2);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const tube = new THREE.Mesh(tubeGeometry, flowMaterial)
  scene.add(tube)

  // 外层光晕管只负责柔光，不复制几何动画。
  const glowTube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 160, 0.5, 12, false),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  )
  scene.add(glowTube)

  const spine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(240)),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.18 })
  )
  scene.add(spine)

  const nodes = new THREE.Group()
  const nodeMaterial = new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  points.forEach((point) => {
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), nodeMaterial)
    node.position.copy(point)
    nodes.add(node)
  })
  scene.add(nodes)

  const beads: THREE.Mesh[] = []
  const beadMaterial = new THREE.MeshBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
  })
  for (let i = 0; i < 5; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), beadMaterial)
    scene.add(bead)
    beads.push(bead)
  }

  const params = {
    speed: 1.3,
    pulse: 1,
    showNodes: true,
  }
  gui = new GUI({ title: '流管参数' })
  gui.add(params, 'speed', 0.2, 3, 0.05).name('流速').onChange((value: number) => {
    flowMaterial.uniforms.uSpeed.value = value
  })
  gui.add(params, 'pulse', 0, 2, 0.05).name('脉冲亮度').onChange((value: number) => {
    flowMaterial.uniforms.uPulse.value = value
  })
  gui.add(params, 'showNodes').name('控制节点').onChange((value: boolean) => {
    nodes.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    flowMaterial.uniforms.uTime.value = time
    beads.forEach((bead, index) => {
      const t = (time * 0.18 + index / beads.length) % 1
      bead.position.copy(curve.getPointAt(t))
      const scale = 0.7 + Math.sin(time * 2 + index) * 0.2
      bead.scale.setScalar(scale)
    })
    glowTube.material.opacity = 0.06 + Math.sin(time * 1.2) * 0.02
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
