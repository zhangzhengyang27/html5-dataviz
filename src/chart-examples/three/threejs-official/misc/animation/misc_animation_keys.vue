<template>
  <ExampleScene
    camera="perspective"
    antialias
    :camera-position="[36, 26, 48]"
    :camera-look-at="[14, 0, 0]"
    :camera-options="{ fov: 42, near: 1, far: 240 }"
    shadow-map
    @ready="onReady"
  >
    <template #default>
      <div class="keys-hud">
        <div class="keys-kicker">KEYFRAME TRACKS</div>
        <div class="keys-time">{{ hud.time }}<span>s</span></div>
        <div class="keys-values">
          <span>x <b>{{ hud.x }}</b></span>
          <span>scale <b>{{ hud.scale }}</b></span>
          <span>opacity <b>{{ hud.opacity }}</b></span>
        </div>
        <div class="keys-tracks">
          <span><i class="track-dot position" />位置</span>
          <span><i class="track-dot scale" />缩放</span>
          <span><i class="track-dot rotate" />旋转</span>
          <span><i class="track-dot color" />颜色</span>
          <span><i class="track-dot opacity" />透明度</span>
        </div>
      </div>
      <div
        class="example-info"
        v-html="infoHtml"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { reactive, onUnmounted } from 'vue'
import ExampleScene from '@three-examples/ExampleScene.vue'
import * as THREE from 'three'
import Stats from 'three/examples/jsm/libs/stats.module.js'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let mixer: THREE.AnimationMixer | null = null
let gui: GUI | null = null
let clipAction: THREE.AnimationAction | null = null

const hud = reactive({
  time: '0.00',
  x: '0.0',
  scale: '1.0',
  opacity: '1.00',
})

const infoHtml =
  '<a href="https://threejs.org" target="_blank" rel="noopener">three.js</a> webgl - animation - keyframe tracks<br/>位置、缩放、四元数旋转、颜色、透明度五条轨道共同驱动同一个立方体。'

function onReady(__stage: any) {
  const scene = __stage.scene as THREE.Scene
  const controls = __stage.controls

  scene.background = new THREE.Color(0x070b16)
  scene.fog = new THREE.Fog(0x070b16, 70, 170)

  // 让运动路径而不是原点成为画面中心，立方体移动到 x=30 时不会跑出视野。
  if (controls) {
    controls.target.set(14, 0, 0)
    controls.update()
  }

  const axesHelper = new THREE.AxesHelper(10)
  scene.add(axesHelper)

  // 地面只负责提供空间参照和阴影，不参与关键帧插值。
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x0b1424, roughness: 0.92, metalness: 0.08 })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -5.25
  floor.receiveShadow = true
  scene.add(floor)

  const grid = new THREE.GridHelper(140, 28, 0x2b5c85, 0x173048)
  grid.position.y = -5.2
  const gridMaterial = grid.material as THREE.Material
  gridMaterial.transparent = true
  gridMaterial.opacity = 0.5
  scene.add(grid)

  const ambient = new THREE.AmbientLight(0x8fb7ff, 0.45)
  scene.add(ambient)

  const keyLight = new THREE.DirectionalLight(0xffffff, 3.2)
  keyLight.position.set(18, 34, 24)
  keyLight.target.position.set(14, 0, 0)
  keyLight.castShadow = true
  keyLight.shadow.camera.left = -70
  keyLight.shadow.camera.right = 70
  keyLight.shadow.camera.top = 55
  keyLight.shadow.camera.bottom = -55
  keyLight.shadow.camera.near = 1
  keyLight.shadow.camera.far = 120
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)
  scene.add(keyLight.target)

  const rimLight = new THREE.PointLight(0x38bdf8, 18, 90, 2)
  rimLight.position.set(-24, 12, -18)
  scene.add(rimLight)

  // 用虚线轨道和三个节点把 position 关键帧的 0s / 1s / 2s 标出来。
  const trackLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -5.15, 0),
      new THREE.Vector3(30, -5.15, 0),
    ]),
    new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      dashSize: 1.4,
      gapSize: 1,
    })
  )
  trackLine.computeLineDistances()
  scene.add(trackLine)

  const markerGeometry = new THREE.RingGeometry(0.42, 0.62, 32)
  const markerMaterial = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  for (const x of [0, 15, 30]) {
    const marker = new THREE.Mesh(markerGeometry, markerMaterial)
    marker.rotation.x = -Math.PI / 2
    marker.position.set(x, -5.12, 0)
    scene.add(marker)
  }

  const geometry = new THREE.BoxGeometry(5, 5, 5)
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.18,
    transparent: true,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  scene.add(mesh)

  // 残影只复制变换，不复制颜色/透明度，避免把五条轨道的教学重点搅乱。
  const ghostGeometry = new THREE.BoxGeometry(5, 5, 5)
  const ghosts: THREE.Mesh[] = []
  for (let i = 0; i < 5; i++) {
    const ghost = new THREE.Mesh(
      ghostGeometry,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.1 - i * 0.014,
        depthWrite: false,
      })
    )
    ghost.visible = false
    scene.add(ghost)
    ghosts.push(ghost)
  }

  // POSITION
  const positionKF = new THREE.VectorKeyframeTrack('.position', [0, 1, 2], [0, 0, 0, 30, 0, 0, 0, 0, 0])

  // SCALE
  const scaleKF = new THREE.VectorKeyframeTrack('.scale', [0, 1, 2], [1, 1, 1, 2, 2, 2, 1, 1, 1])

  // ROTATION：欧拉角插值在部分角度会出现翻转，这里坚持用四元数轨道。
  const xAxis = new THREE.Vector3(1, 0, 0)
  const qInitial = new THREE.Quaternion().setFromAxisAngle(xAxis, 0)
  const qFinal = new THREE.Quaternion().setFromAxisAngle(xAxis, Math.PI)
  const quaternionKF = new THREE.QuaternionKeyframeTrack(
    '.quaternion',
    [0, 1, 2],
    [
      qInitial.x, qInitial.y, qInitial.z, qInitial.w,
      qFinal.x, qFinal.y, qFinal.z, qFinal.w,
      qInitial.x, qInitial.y, qInitial.z, qInitial.w,
    ]
  )

  // COLOR：离散插值让颜色在 1s 处直接切换，而不是渐变出中间色。
  const colorKF = new THREE.ColorKeyframeTrack(
    '.material.color',
    [0, 1, 2],
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    THREE.InterpolateDiscrete
  )

  // OPACITY
  const opacityKF = new THREE.NumberKeyframeTrack('.material.opacity', [0, 1, 2], [1, 0, 1])

  const clip = new THREE.AnimationClip(
    'Action',
    3,
    [scaleKF, positionKF, quaternionKF, colorKF, opacityKF]
  )

  mixer = new THREE.AnimationMixer(mesh)
  clipAction = mixer.clipAction(clip)
  clipAction.setLoop(THREE.LoopRepeat, Infinity)
  clipAction.play()

  const params = { speed: 1, paused: false }
  gui = new GUI({ title: '播放控制' })
  gui.add(params, 'speed', 0.2, 2, 0.1).name('倍速').onChange((value: number) => {
    if (mixer) mixer.timeScale = value
  })
  gui.add(params, 'paused').name('暂停').onChange((value: boolean) => {
    if (clipAction) clipAction.paused = value
  })

  const stats = new Stats()
  __stage.overlay?.appendChild(stats.dom)

  const timer = new THREE.Timer()
  timer.connect(document)

  const snapshots: Array<{
    position: THREE.Vector3
    quaternion: THREE.Quaternion
    scale: THREE.Vector3
  }> = []
  let trailClock = 0
  let hudClock = 0

  __stage.addUpdateCallback((_delta: number) => {
    timer.update()
    const delta = timer.getDelta()
    if (mixer) mixer.update(delta)

    trailClock += delta
    if (trailClock >= 0.07) {
      trailClock = 0
      snapshots.unshift({
        position: mesh.position.clone(),
        quaternion: mesh.quaternion.clone(),
        scale: mesh.scale.clone(),
      })
      if (snapshots.length > ghosts.length + 1) snapshots.pop()
      ghosts.forEach((ghost, index) => {
        const snapshot = snapshots[index + 1]
        if (!snapshot) {
          ghost.visible = false
          return
        }
        ghost.visible = true
        ghost.position.copy(snapshot.position)
        ghost.quaternion.copy(snapshot.quaternion)
        // 残影按 0.55 倍缩放，避免 scale 轨道到 2 倍时出现一片巨大的线框笼。
        ghost.scale.copy(snapshot.scale).multiplyScalar(0.55)
      })
    }

    // HUD 每 100ms 更新一次即可，避免每帧触发 Vue 响应式更新。
    hudClock += delta
    if (hudClock >= 0.1) {
      hudClock = 0
      if (clipAction) {
        hud.time = clipAction.time.toFixed(2)
        hud.x = mesh.position.x.toFixed(1)
        hud.scale = mesh.scale.x.toFixed(1)
        hud.opacity = material.opacity.toFixed(2)
      }
    }

    stats.update()
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  mixer?.stopAllAction()
  mixer = null
  clipAction = null
})
</script>

<style scoped>
.keys-hud {
  position: absolute;
  top: 64px;
  left: 104px;
  z-index: 4;
  width: 214px;
  padding: 10px 12px 11px;
  color: #dbeafe;
  background: rgba(8, 15, 28, 0.72);
  border: 1px solid rgba(96, 165, 250, 0.24);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(14px);
  pointer-events: none;
  font-family: 'SFMono-Regular', Menlo, Consolas, monospace;
}

.keys-kicker {
  margin-bottom: 4px;
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.keys-time {
  color: #f8fafc;
  font-size: 25px;
  line-height: 1;
}

.keys-time span {
  margin-left: 2px;
  color: #64748b;
  font-size: 12px;
}

.keys-values {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-top: 8px;
  color: #94a3b8;
  font-size: 9px;
  text-transform: uppercase;
}

.keys-values span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.keys-values b {
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
}

.keys-tracks {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px solid rgba(148, 163, 184, 0.14);
  color: #94a3b8;
  font-size: 9px;
}

.keys-tracks span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.track-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #38bdf8;
}

.track-dot.scale {
  background: #a78bfa;
}

.track-dot.rotate {
  background: #f472b6;
}

.track-dot.color {
  background: #facc15;
}

.track-dot.opacity {
  background: #34d399;
}

@media (max-width: 720px) {
  .keys-hud {
    display: none;
  }
}
</style>
