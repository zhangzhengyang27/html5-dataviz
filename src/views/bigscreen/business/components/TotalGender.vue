<!--
  性别统计组件 (TotalGender Component)
  功能：展示外卖用户中男性和女性用户人数的统计卡片
  特点：
    - 显示男性用户人数（使用数字动画效果）
    - 显示女性用户人数（使用数字动画效果）
    - 双栏布局，左右对称展示
    - 深色背景设计，适合数据可视化大屏
-->
<template>
  <div class="flex items-center justify-around w-full h-full bg-[rgb(43,44,46)] box-border">
    <!-- 男性用户 -->
    <div class="flex">
      <div class="left">
        <img src="/images/business/user-icon.png" class="w-[75px] h-[75px]" alt="男性用户" />
      </div>
      <div class="right ml-10">
        <div class="text-[32px]">男性用户人数</div>
        <div class="text-[16px] mt-2.5">Number of male users</div>
        <div class="font-[DIN] text-[49px] font-bold mt-2.5">
          <CountTo :startVal="startMale" :endVal="endMale" :duration="1000" />
          <span class="text-[20px]">万人</span>
        </div>
      </div>
    </div>

    <!-- 女性用户 -->
    <div class="flex">
      <div class="left">
        <img src="/images/business/user-icon.png" class="w-[75px] h-[75px]" alt="女性用户" />
      </div>
      <div class="right ml-10">
        <div class="text-[32px]">女性用户人数</div>
        <div class="text-[16px] mt-2.5">Number of female users</div>
        <div class="font-[DIN] text-[49px] font-bold mt-2.5">
          <CountTo :startVal="startFemale" :endVal="endFemale" :duration="1000" />
          <span class="text-[20px]">万人</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import CountTo from '@/components/datav/DatavCountTo.vue'

const props = defineProps({
  /**
   * 性别数据数组
   * @type {Array}
   * @property {Object} data[0] - 男性用户数据，包含 value（数值）
   * @property {Object} data[1] - 女性用户数据，包含 value（数值）
   */
  data: {
    type: Array,
    default: () => [],
  },
})

/** 男性用户数的起始值（用于动画） */
const startMale = ref(0)

/** 男性用户数 */
const endMale = ref(0)

/** 女性用户数的起始值（用于动画） */
const startFemale = ref(0)

/** 女性用户数 */
const endFemale = ref(0)

/** 更新数据 当数据变化时，使用旧值作为动画起始值，实现平滑过渡 */
const update = (newData) => {
  if (!newData || newData.length < 2) return

  startMale.value = endMale.value
  endMale.value = newData[0]?.value ?? 0
  startFemale.value = endFemale.value
  endFemale.value = newData[1]?.value ?? 0
}

/** 监听 data 变化，更新数据 */
watch(
  () => props.data,
  (newData) => {
    update(newData)
  },
  { deep: true }
)

onMounted(() => {
  update(props.data)
})
</script>
