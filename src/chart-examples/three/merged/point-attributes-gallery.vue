<!-- 自定义点属性：同一点云几何，对比基础点、公告板粒子与 AlphaTest 粒子三种绘制方式。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import Points from '@three-examples/threejs-official/webgl/custom/webgl_custom_attributes_points.vue'
import PointsBillboards from '@three-examples/threejs-official/webgl/custom/webgl_custom_attributes_points2.vue'
import PointsAlphaTest from '@three-examples/threejs-official/webgl/custom/webgl_custom_attributes_points3.vue'

const VARIANTS = [
  { label: '粒子点', comp: markRaw(Points) },
  { label: '公告板', comp: markRaw(PointsBillboards) },
  { label: 'AlphaTest', comp: markRaw(PointsAlphaTest) },
]
</script>
