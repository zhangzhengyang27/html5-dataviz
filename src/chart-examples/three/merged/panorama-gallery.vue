<!-- 全景投影：立方体六面与等距柱状两种全景图在球体/立方体上的采样对比。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import PanoramaCube from '@three-examples/threejs-official/webgl/panorama/webgl_panorama_cube.vue'
import PanoramaEquirect from '@three-examples/threejs-official/webgl/panorama/webgl_panorama_equirectangular.vue'

const VARIANTS = [
  { label: '立方体全景', comp: markRaw(PanoramaCube) },
  { label: '等距柱状', comp: markRaw(PanoramaEquirect) },
]
</script>
