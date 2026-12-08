<!-- 程序化地形：同一高度图地形，对比纯展示（含雾）与射线拾取交互。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import Terrain from '@three-examples/threejs-official/webgl/geometry/webgl_geometry_terrain.vue'
import TerrainRaycast from '@three-examples/threejs-official/webgl/geometry/webgl_geometry_terrain_raycast.vue'

const VARIANTS = [
  { label: '地形与雾', comp: markRaw(Terrain) },
  { label: '射线拾取', comp: markRaw(TerrainRaycast) },
]
</script>
