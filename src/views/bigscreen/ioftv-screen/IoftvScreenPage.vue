<script setup lang="ts">
import ScaleScreen from '@ioftv/components/scale-screen'
import Headers from '@ioftv/views/header.vue'
import IndexView from '@ioftv/views/index/index.vue'
import './global.css'

defineOptions({ name: 'IoftvScreenPage' })
// 默认开启 1920x1080 自适应缩放（设置抽屉已移除）
const isScale = true
</script>

<template>
  <scale-screen
    width="1920"
    height="1080"
    :delay="500"
    :fullScreen="false"
    :boxStyle="{
      background: '#03050C',
      overflow: isScale ? 'hidden' : 'auto',
    }"
    :autoScale="isScale"
  >
    <div class="content_wrap">
      <Headers />
      <IndexView />
    </div>
  </scale-screen>
</template>

<style scoped>
.content_wrap {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  background-image: url('./assets/img/pageBg.png');
  background-size: cover;
  background-position: center center;
}
</style>
