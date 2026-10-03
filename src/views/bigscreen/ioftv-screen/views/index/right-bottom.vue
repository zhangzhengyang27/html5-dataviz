<script setup lang="ts">
import { currentGET } from '@ioftv/api'
import SeamlessScroll from '@ioftv/components/seamless-scroll'
import { computed, onMounted, reactive } from 'vue'
import { useSettingStore } from '@ioftv/stores'
import { storeToRefs } from 'pinia'
import EmptyCom from '@ioftv/components/empty-com'
import { toast } from '@/composables/useToast'
const settingStore = useSettingStore()
const { defaultOption, indexConfig } = storeToRefs(settingStore)
const state = reactive<any>({
  list: [],
  defaultOption: {
    ...defaultOption.value,
    singleHeight: 252,
    limitScrollNum: 3,
    // step:3
  },
  scroll: true,
})

const getData = () => {
  currentGET('rightBottom', { limitNum: 20 }).then((res) => {
    if (res.success) {
      state.list = res.data.list
    } else {
      toast.warning(res.msg || '数据加载失败')
    }
  })
}

const comName = computed(() => {
  if (indexConfig.value.rightBottomSwiper) {
    return SeamlessScroll
  } else {
    return EmptyCom
  }
})
function montionFilter(val: any) {
  // console.log(val);
  return val ? Number(val).toFixed(2) : '--'
}
const handleAddress = (item: any) => {
  return `${item.provinceName}/${item.cityName}/${item.countyName}`
}
onMounted(() => {
  getData()
})
</script>

<template>
  <div
    class="right_bottom_wrap beautify-scroll-def"
    :class="{ 'overflow-y-auto': !indexConfig.rightBottomSwiper }"
  >
    <component
      :is="comName"
      :list="state.list"
      v-model="state.scroll"
      :singleHeight="state.defaultOption.singleHeight"
      :step="state.defaultOption.step"
      :limitScrollNum="state.defaultOption.limitScrollNum"
      :hover="state.defaultOption.hover"
      :singleWaitTime="state.defaultOption.singleWaitTime"
      :wheel="state.defaultOption.wheel"
    >
      <ul class="right_bottom">
        <li class="right_center_item" v-for="(item, i) in state.list" :key="i">
          <span class="orderNum">{{ (i as number) + 1 }}</span>
          <div class="inner_right">
            <div class="dibu"></div>
            <div class="flex">
              <div class="info">
                <span class="labels">devicesID：</span>
                <span class="text-content zhuyao"> {{ item.gatewayno }}</span>
              </div>
              <div class="info">
                <span class="labels">型号：</span>
                <span class="text-content"> {{ item.terminalno }}</span>
              </div>
              <div class="info">
                <span class="labels">告警值：</span>
                <span class="text-content warning"> {{ montionFilter(item.alertvalue) }}</span>
              </div>
            </div>

            <div class="flex">
              <div class="info">
                <span class="labels shrink-0"> 地址：</span>
                <span
                  class="ciyao truncate"
                  style="font-size: 12px; width: 220px"
                  :title="handleAddress(item)"
                >
                  {{ handleAddress(item) }}</span
                >
              </div>
              <div class="info time shrink-0">
                <span class="labels">时间：</span>
                <span class="text-content" style="font-size: 12px"> {{ item.createtime }}</span>
              </div>
            </div>
            <div class="flex">
              <div class="info">
                <span class="labels">报警内容：</span>
                <span class="text-content ciyao" :class="{ warning: item.alertdetail }">
                  {{ item.alertdetail || '无' }}</span
                >
              </div>
            </div>
          </div>
        </li>
      </ul>
    </component>
  </div>
</template>

<style scoped>
.right_bottom {
  width: 100%;
  height: 100%;
}
.right_bottom .right_center_item {
  display: flex;
  align-items: center;
  justify-content: center;
  height: auto;
  padding: 10px;
  font-size: 14px;
  color: #fff;
}
.right_bottom .right_center_item .orderNum {
  margin: 0 20px 0 -20px;
}
.right_bottom .right_center_item .inner_right {
  position: relative;
  height: 100%;
  width: 400px;
  flex-shrink: 0;
  line-height: 1.5;
}
.right_bottom .right_center_item .inner_right .dibu {
  position: absolute;
  height: 2px;
  width: 104%;
  background-image: url('@ioftv/assets/img/zuo_xuxian.png');
  bottom: -12px;
  left: -2%;
  background-size: cover;
}
.right_bottom .right_center_item .info {
  margin-right: 10px;
  display: flex;
  align-items: center;
}
.right_bottom .right_center_item .info .labels {
  flex-shrink: 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}
.right_bottom .right_center_item .info .zhuyao {
  color: #1890ff;
  font-size: 15px;
}
.right_bottom .right_center_item .info .ciyao {
  color: rgba(255, 255, 255, 0.8);
}
.right_bottom .right_center_item .info .warning {
  color: #e6a23c;
  font-size: 15px;
}
.right_bottom_wrap {
  overflow: hidden;
  width: 100%;
  height: 252px;
}
.overflow-y-auto {
  overflow-y: auto;
}
</style>
