<!-- 压缩纹理格式：DDS / KTX / KTX2 三种容器加载同一组压缩纹理贴图，对比格式差异。 -->
<template>
  <MergedSceneSwitcher :variants="VARIANTS" />
</template>

<script setup lang="ts">
import { markRaw } from 'vue'
import MergedSceneSwitcher from './MergedSceneSwitcher.vue'
import TextureDds from '@three-examples/threejs-official/webgl/loader/webgl_loader_texture_dds.vue'
import TextureKtx from '@three-examples/threejs-official/webgl/loader/webgl_loader_texture_ktx.vue'
import TextureKtx2 from '@three-examples/threejs-official/webgl/loader/webgl_loader_texture_ktx2.vue'

const VARIANTS = [
  { label: 'DDS', comp: markRaw(TextureDds) },
  { label: 'KTX', comp: markRaw(TextureKtx) },
  { label: 'KTX2', comp: markRaw(TextureKtx2) },
]
</script>
