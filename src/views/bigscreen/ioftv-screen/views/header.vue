<script setup lang="ts">
import { reactive, onBeforeUnmount } from 'vue'
import dayjs from 'dayjs'
import type { DateDataType } from './index.d'

const dateData = reactive<DateDataType>({
  dateDay: '',
  dateYear: '',
  dateWeek: '',
  timing: null,
})

const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const timeFn = () => {
  dateData.timing = setInterval(() => {
    dateData.dateYear = dayjs().format('YYYY-MM-DD')
    dateData.dateDay = dayjs().format('hh : mm : ss')
    dateData.dateWeek = weekday[dayjs().day()]
  }, 1000)
}
timeFn()

onBeforeUnmount(() => {
  if (dateData.timing) clearInterval(dateData.timing)
})
</script>

<template>
  <div class="d-flex jc-center title_wrap">
    <div class="zuojuxing"></div>
    <div class="youjuxing"></div>
    <div class="guang"></div>
    <div class="d-flex jc-center">
      <div class="title">
        <span class="title-text">大屏可视化平台</span>
      </div>
    </div>
    <div class="timers">{{ dateData.dateYear }} {{ dateData.dateWeek }} {{ dateData.dateDay }}</div>
  </div>
</template>

<style scoped>
.title_wrap {
  height: 60px;
  background-image: url('../assets/img/top.png');
  background-size: cover;
  background-position: center center;
  position: relative;
  margin-bottom: 4px;
}
.title_wrap .guang {
  position: absolute;
  bottom: -26px;
  background-image: url('../assets/img/guang.png');
  background-position: 80px center;
  width: 100%;
  height: 56px;
}
.title_wrap .zuojuxing,
.title_wrap .youjuxing {
  position: absolute;
  top: -2px;
  width: 140px;
  height: 6px;
  background-image: url('../assets/img/headers/juxing1.png');
}
.title_wrap .zuojuxing {
  left: 11%;
}
.title_wrap .youjuxing {
  right: 11%;
  transform: rotate(180deg);
}
.title_wrap .timers {
  position: absolute;
  right: 0;
  top: 30px;
  font-size: 18px;
  display: flex;
  align-items: center;
}
.title {
  position: relative;
  text-align: center;
  background-size: cover;
  color: transparent;
  height: 60px;
  line-height: 46px;
}
.title .title-text {
  font-size: 38px;
  font-weight: 900;
  letter-spacing: 6px;
  width: 100%;
  background: linear-gradient(92deg, #0072ff 0%, #00eaff 48.85253906%, #01aaff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
</style>
