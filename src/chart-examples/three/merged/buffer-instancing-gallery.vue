<!-- 缓冲几何体实例化：同一 InstancedBufferGeometry，对比单三角形实例与公告板实例。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import Instancing from '@three-examples/threejs-official/webgl/buffergeometry/webgl_buffergeometry_instancing.vue'
import InstancingBillboards from '@three-examples/threejs-official/webgl/buffergeometry/webgl_buffergeometry_instancing_billboards.vue'

const VARIANTS = [
  { label: '单三角形', comp: markRaw(Instancing) },
  { label: '公告板', comp: markRaw(InstancingBillboards) },
]
</script>
