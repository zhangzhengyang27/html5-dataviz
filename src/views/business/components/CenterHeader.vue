<!--
  中心头部组件 (CenterHeader Component)
  功能：展示数据可视化大屏的中心区域头部，包含业务指标统计和项目数据展示
  特点：
    - 显示多个业务指标卡片（销售额、订单量、排名、用户数据等）
    - 每个指标卡片包含图标、标题、副标题和数字动画统计
    - 右侧展示项目数据列表（项目图标、标题、数值）
    - 使用数字动画组件实现平滑过渡效果
    - 深色背景设计，适合数据可视化大屏
-->
<template>
  <div class="flex items-center w-full h-full bg-[rgb(66,68,70)] px-10 box-border">
    <!-- 头部指标卡片区域 -->
    <div class="flex">
      <div v-for="(item, index) in headerData" :key="index" class="flex-1 flex">
        <!-- 图标区域 - 使用 Icon 组件占位，不显示圆形背景 -->
        <div class="flex items-center justify-center mr-10">
          <Icon
            :name="iconData[index]"
            :style="{ width: '80px', height: '80px', color: 'rgb(131,167,72)' }"
          />
        </div>

        <!-- 数据区域 -->
        <div class="flex-1 flex flex-col justify-center w-[410px]">
          <!-- 标题 -->
          <div class="text-[32px]">{{ item.title }}</div>

          <!-- 副标题 -->
          <div class="text-[16px] tracking-[1px] mt-2.5">{{ item.subTitle }}</div>

          <!-- 总数显示 -->
          <div class="font-[DIN] text-[56px] font-extrabold tracking-[2px] mt-2.5">
            <CountTo
              :start-val="item.startVal"
              :end-val="item.endVal"
              :duration="1000"
              separator=","
              autoplay
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 项目数据区域 -->
    <div class="flex-1 flex justify-around items-center">
      <div v-for="(item, index) in project" :key="index" class="flex flex-col items-center">
        <!-- 项目标题 -->
        <div class="text-[18px]">{{ item.title }}</div>

        <!-- 项目数值 -->
        <div class="text-[28px] font-bold mt-1.5">{{ item.value }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import CountTo from '@/components/datav/DatavCountTo.vue'
import Icon from '@/components/datav/DatavIcon.vue'

const props = defineProps({
  /**
   * 数据对象
   * @type {Object}
   * @property {Object} project - 项目数据对象，包含 value 属性（数组）
   * @property {Object} headerData - 头部数据对象，包含 value 属性（数组）
   */
  data: {
    type: Object,
    default: () => ({
      project: { value: [] },
      headerData: { value: [] },
    }),
  },
})

/** 项目数据数组 */
const project = ref([])

/** 头部数据数组 */
const headerData = ref([])

/** 图标名称数组，对应 headerData 中每个指标卡片的图标 */
const iconData = ['xiaoshoue', 'dingdanliang', 'crown', 'yonghushuju']

/** 更新数据 将 props.data 中的数据复制到响应式变量中 */
const update = () => {
  project.value = [...(props.data.project?.value ?? [])]
  headerData.value = [...(props.data.headerData?.value ?? [])]
}

watch(
  () => props.data,
  () => {
    update()
  },
  { deep: true }
)

onMounted(() => {
  update()
})
</script>
