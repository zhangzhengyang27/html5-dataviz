<!-- 几何文字三形态：3D 文字 / 文字形状 / 文字描边，共用同一字体与文字几何教学场景。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import Text3D from '@three-examples/threejs-official/webgl/geometry/webgl_geometry_text.vue'
import TextShapes from '@three-examples/threejs-official/webgl/geometry/webgl_geometry_text_shapes.vue'
import TextStroke from '@three-examples/threejs-official/webgl/geometry/webgl_geometry_text_stroke.vue'

const VARIANTS = [
  { label: '3D 文字', comp: markRaw(Text3D) },
  { label: '文字形状', comp: markRaw(TextShapes) },
  { label: '文字描边', comp: markRaw(TextStroke) },
]
</script>
