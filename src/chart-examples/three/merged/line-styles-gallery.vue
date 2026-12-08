<!-- 线条样式：同一条形线条几何，对比逐段顶点着色与虚线材质。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import LineColors from '@three-examples/threejs-official/webgl/lines/webgl_lines_colors.vue'
import LineDashed from '@three-examples/threejs-official/webgl/lines/webgl_lines_dashed.vue'

const VARIANTS = [
  { label: '逐段着色', comp: markRaw(LineColors) },
  { label: '虚线', comp: markRaw(LineDashed) },
]
</script>
