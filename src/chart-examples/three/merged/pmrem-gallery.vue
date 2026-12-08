<!-- PMREM 预过滤：同一批金属/粗糙度球，对比立方体贴图与等距柱状全景两种输入。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import PmremCube from '@three-examples/threejs-official/webgl/pmrem/webgl_pmrem_cubemap.vue'
import PmremEquirect from '@three-examples/threejs-official/webgl/pmrem/webgl_pmrem_equirectangular.vue'

const VARIANTS = [
  { label: '立方体贴图', comp: markRaw(PmremCube) },
  { label: '等距柱状', comp: markRaw(PmremEquirect) },
]
</script>
