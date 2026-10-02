<script setup lang="ts">
import BorderBox13 from '@ioftv/components/datav/border-box-13'
const props = withDefaults(
  defineProps<{
    // 标题
    title: number | string
  }>(),
  {
    title: '',
  }
)
</script>

<template>
  <BorderBox13>
    <div class="item_title" v-if="title !== ''">
      <div class="zuo"></div>
      <span class="title-inner"> &nbsp;&nbsp;{{ title }}&nbsp;&nbsp; </span>
      <div class="you"></div>
    </div>
    <div :class="title !== '' ? 'item_title_content' : 'item_title_content_def'">
      <slot></slot></div
  ></BorderBox13>
</template>

<style scoped>
.item_title {
  height: 38px;
  line-height: 38px;
  width: 100%;
  color: #31abe3;
  text-align: center;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.item_title .zuo,
.item_title .you {
  width: 58px;
  height: 14px;
  background-image: url('@ioftv/assets/img/titles/zuo.png');
}
.item_title .you {
  transform: rotate(180deg);
}
.item_title .title-inner {
  font-weight: 900;
  letter-spacing: 2px;
  background: linear-gradient(92deg, #0072ff 0%, #00eaff 48.85253906%, #01aaff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
:deep(.dv-border-box-content) {
  box-sizing: border-box;
  padding: 6px 16px 0px;
}
.item_title_content {
  height: calc(100% - 38px);
}
.item_title_content_def {
  width: 100%;
  height: 100%;
}
</style>
