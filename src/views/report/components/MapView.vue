<!--
  地图视图组件
  功能：展示地图散点图和右侧辅助图表
-->
<template>
  <div class="flex mt-5">
    <div class="w-4/5 h-[621px]">
      <BMapScatter />
    </div>
    <div class="w-1/5 flex flex-col gap-4 ml-5 h-[621px]">
      <div
        class="flex-1 flex flex-col bg-white rounded shadow-sm hover:shadow-md transition-shadow overflow-hidden"
      >
        <div
          class="flex items-center box-border border-b border-gray-200 text-sm font-medium py-3 px-4"
        >
          用户月同比增长
        </div>
        <div class="flex-1 w-full p-4 min-h-0">
          <LiquidFill />
        </div>
      </div>
      <div
        class="flex-1 flex flex-col bg-white rounded shadow-sm hover:shadow-md transition-shadow overflow-hidden"
      >
        <div
          class="flex items-center box-border border-b border-gray-200 text-sm font-medium py-3 px-4"
        >
          热门搜索
        </div>
        <div class="flex-1 w-full p-4 min-h-0">
          <WordCloud />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import BMapScatter from './BMapScatter.vue'
import LiquidFill from './LiquidFill.vue'
import WordCloud from './WordCloud.vue'
</script>
