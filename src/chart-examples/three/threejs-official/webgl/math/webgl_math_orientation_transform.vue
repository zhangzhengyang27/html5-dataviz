<template>
  <ExampleScene
    camera="perspective"
    antialias
    :camera-position="[3.2, 1.8, 5.2]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 62, near: 0.01, far: 30 }"
    @ready="onReady"
  >
    <template #default>
      <div class="ori-hud">
        <div class="ori-kicker">ORIENTATION</div>
        <div class="ori-row">
          <span>剩余角度</span><b>{{ readout.angle }}°</b>
        </div>
        <div class="ori-row">
          <span>当前模式</span><b>{{ readout.mode }}</b>
        </div>
        <div class="ori-track"><i :style="{ width: readout.progress + '%' }" /></div>
        <div class="ori-hint">目标方向每 2 秒重新采样</div>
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
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let targetTimer: ReturnType<typeof setTimeout> | null = null

const readout = reactive({
  angle: '0',
  mode: 'rotateTowards',
  progress: '0',
})

const infoHtml =
  '<a href="https://threejs.org" target="_blank" rel="noopener noreferrer">three.js</a> - gradually transform an orientation to a target orientation<br/>绿色箭头是物体当前朝向，红色箭头和圆环指向目标方向；rotateTowards 让四元数逐步追赶目标。'

function onReady(__stage: any) {
  const scene = __stage.scene as THREE.Scene
  const camera = __stage.camera as THREE.PerspectiveCamera
  const controls = __stage.controls

  scene.background = new THREE.Color(0x05080f)
  scene.fog = new THREE.Fog(0x05080f, 9, 20)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.update()
  }

  let mesh: THREE.Mesh | null = null
  let target: THREE.Mesh | null = null
  let targetArrow: THREE.ArrowHelper | null = null
  let targetLine: THREE.Line | null = null
  let targetRing: THREE.Mesh | null = null

  const spherical = new THREE.Spherical()
  const rotationMatrix = new THREE.Matrix4()
  const targetQuaternion = new THREE.Quaternion()
  const timer = new THREE.Timer()
  timer.connect(document)

  const params = { useLookAt: false, speed: 1, paused: false, retarget: () => generateTarget(false) }

  // 球体用较稀的经纬线，避免把目标箭头和朝向箭头埋进线框里。
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(2, 24, 12),
    new THREE.MeshBasicMaterial({
      color: 0x5b8db8,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    })
  )
  scene.add(sphere)

  // 赤道和两条纬线提供方向参照，半径按球面方程计算。
  const latitudeMaterial = new THREE.LineBasicMaterial({
    color: 0x2f6f94,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  for (const y of [-1, 0, 1]) {
    const radius = Math.sqrt(4 - y * y)
    const points: THREE.Vector3[] = []
    for (let i = 0; i <= 96; i++) {
      const angle = (i / 96) * Math.PI * 2
      points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius))
    }
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), latitudeMaterial)
    scene.add(ring)
  }

  // 三个轴向箭头只作为参照，长度控制在不压过主体朝向箭头。
  const axes = new THREE.Group()
  axes.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.85, 0xff5c7a, 0.16, 0.08))
  axes.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.85, 0x4ade80, 0.16, 0.08))
  axes.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 0.85, 0x60a5fa, 0.16, 0.08))
  scene.add(axes)

  const geometry = new THREE.ConeGeometry(0.1, 0.5, 8)
  geometry.rotateX(Math.PI * 0.5)
  const material = new THREE.MeshNormalMaterial()
  mesh = new THREE.Mesh(geometry, material)
  scene.add(mesh)

  // 朝向箭头跟随 mesh 的局部 +Z，直接展示当前四元数指向。
  const headingArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 0, -0.2),
    0.75,
    0x4ade80,
    0.18,
    0.09
  )
  mesh.add(headingArrow)

  const targetGeometry = new THREE.SphereGeometry(0.07, 16, 12)
  const targetMaterial = new THREE.MeshBasicMaterial({ color: 0xff4d6d })
  target = new THREE.Mesh(targetGeometry, targetMaterial)
  scene.add(target)

  targetArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    2,
    0xff4d6d,
    0.2,
    0.1
  )
  scene.add(targetArrow)

  targetLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]),
    new THREE.LineDashedMaterial({
      color: 0xff4d6d,
      dashSize: 0.08,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.45,
    })
  )
  scene.add(targetLine)

  targetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.018, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
      depthWrite: false,
    })
  )
  targetRing.renderOrder = 10
  scene.add(targetRing)

  gui = new GUI({ title: '朝向控制' })
  gui.add(params, 'useLookAt').name('瞬时 lookAt')
  gui.add(params, 'speed', 0.2, 3, 0.1).name('转向速度')
  gui.add(params, 'paused').name('暂停')
  gui.add(params, 'retarget').name('重新采样目标')

  function generateTarget(first = false) {
    if (targetTimer) {
      clearTimeout(targetTimer)
      targetTimer = null
    }
    if (!mesh || !target || !targetArrow || !targetLine || !targetRing) return

    if (first) {
      // 首帧给一个稳定的右前方目标，避免页面刚打开时目标恰好落在球体背面。
      target.position.set(1.2, 0.9, 1.4).normalize().multiplyScalar(2)
    } else {
      spherical.theta = Math.random() * Math.PI * 2
      spherical.phi = Math.acos(2 * Math.random() - 1)
      spherical.radius = 2
      target.position.setFromSpherical(spherical)
    }

    rotationMatrix.lookAt(target.position, mesh.position, mesh.up)
    targetQuaternion.setFromRotationMatrix(rotationMatrix)

    const direction = target.position.clone().normalize()
    targetArrow.position.set(0, 0, 0)
    targetArrow.setDirection(direction)
    targetArrow.setLength(target.position.length(), 0.2, 0.1)

    targetLine.geometry.dispose()
    targetLine.geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      target.position.clone(),
    ])
    targetLine.computeLineDistances()

    targetRing.position.copy(target.position)
    // 圆环始终面向相机，目标在球体边缘时也不会缩成一条边。
    targetRing.lookAt(camera.position)

    targetTimer = setTimeout(() => generateTarget(false), 2200)
  }

  generateTarget(true)

  let hudClock = 0
  __stage.addUpdateCallback((_delta: number, elapsed: number) => {
    timer.update()
    const delta = timer.getDelta()
    if (!mesh || !target || !targetRing) return

    if (!params.paused && mesh.quaternion.equals(targetQuaternion) === false) {
      if (params.useLookAt) {
        mesh.lookAt(target.position)
      } else {
        const step = Math.PI / 2 * params.speed * delta
        mesh.quaternion.rotateTowards(targetQuaternion, Math.min(step, Math.PI))
      }
    }

    const pulse = 1 + Math.sin(elapsed * 3.2) * 0.16
    targetRing.scale.setScalar(pulse)
    targetRing.lookAt(camera.position)

    hudClock += delta
    if (hudClock >= 0.1) {
      hudClock = 0
      const angle = mesh.quaternion.angleTo(targetQuaternion)
      readout.angle = THREE.MathUtils.radToDeg(angle).toFixed(1)
      readout.mode = params.useLookAt ? '瞬时 lookAt' : 'rotateTowards'
      readout.progress = (100 * (1 - angle / Math.PI)).toFixed(0)
    }
  })
}

onUnmounted(() => {
  if (targetTimer) {
    clearTimeout(targetTimer)
    targetTimer = null
  }
  gui?.destroy()
  gui = null
})
</script>

<style scoped>
.ori-hud {
  position: absolute;
  top: 64px;
  left: 12px;
  z-index: 4;
  width: 206px;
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

.ori-kicker {
  color: #7dd3fc;
  font-size: 9px;
  letter-spacing: 0.16em;
}

.ori-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-top: 7px;
  color: #94a3b8;
  font-size: 9px;
}

.ori-row b {
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
}

.ori-track {
  height: 3px;
  margin-top: 9px;
  overflow: hidden;
  background: rgba(148, 163, 184, 0.14);
  border-radius: 999px;
}

.ori-track i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #f472b6, #fbbf24);
  border-radius: inherit;
  transition: width 0.1s linear;
}

.ori-hint {
  margin-top: 8px;
  color: #64748b;
  font-size: 9px;
}

@media (max-width: 720px) {
  .ori-hud {
    display: none;
  }
}
</style>
