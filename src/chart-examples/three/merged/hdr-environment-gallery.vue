<!-- HDR 环境贴图：EXR / FastHDR / HDR 三种全景格式，同一 IBL 环境光与材质反射教学组。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import EnvExr from '@three-examples/threejs-official/webgl/materials/webgl_materials_envmaps_exr.vue'
import EnvFastHdr from '@three-examples/threejs-official/webgl/materials/webgl_materials_envmaps_fasthdr.vue'
import EnvHdr from '@three-examples/threejs-official/webgl/materials/webgl_materials_envmaps_hdr.vue'

const VARIANTS = [
  { label: 'EXR', comp: markRaw(EnvExr) },
  { label: 'FastHDR', comp: markRaw(EnvFastHdr) },
  { label: 'HDR', comp: markRaw(EnvHdr) },
]
</script>
