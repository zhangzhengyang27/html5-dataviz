<!-- 透射玻璃：同一透射材质场景，对比普通背景与透明背景下的厚度/折射表现。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import Transmission from '@three-examples/threejs-official/webgl/materials/webgl_materials_physical_transmission.vue'
import TransmissionAlpha from '@three-examples/threejs-official/webgl/materials/webgl_materials_physical_transmission_alpha.vue'

const VARIANTS = [
  { label: '透射玻璃', comp: markRaw(Transmission) },
  { label: '透明背景', comp: markRaw(TransmissionAlpha) },
]
</script>
