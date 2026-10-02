<script setup lang="ts">
import { reactive, ref } from 'vue'
import { currentGET } from '@ioftv/api'
import CountUp from '@ioftv/components/count-up'
const duration = ref(2)
const state = reactive({
  alarmNum: 759,
  offlineNum: 44,
  onlineNum: 654,
  totalNum: 698,
})

const getData = () => {
  currentGET('leftTop').then((res) => {
    if (res.success) {
      state.alarmNum = res.data.alarmNum
      state.offlineNum = res.data.offlineNum
      state.onlineNum = res.data.onlineNum
      state.totalNum = res.data.totalNum
    }
  })
}
getData()
</script>

<template>
  <ul class="user_Overview flex">
    <li class="user_Overview-item" style="color: #00fdfa">
      <div class="user_Overview_nums allnum">
        <CountUp :endVal="state.totalNum" :duration="duration" />
      </div>
      <p>短视频总数</p>
    </li>
    <li class="user_Overview-item" style="color: #07f7a8">
      <div class="user_Overview_nums online">
        <CountUp :endVal="state.onlineNum" :duration="duration" />
      </div>
      <p>抖音</p>
    </li>
    <li class="user_Overview-item" style="color: #e3b337">
      <div class="user_Overview_nums offline">
        <CountUp :endVal="state.offlineNum" :duration="duration" />
      </div>
      <p>小红书</p>
    </li>
    <li class="user_Overview-item" style="color: #f5023d">
      <div class="user_Overview_nums laramnum">
        <CountUp :endVal="state.alarmNum" :duration="duration" />
      </div>
      <p>蝴蝶号</p>
    </li>
  </ul>
</template>

<style scoped>
.left-top {
  width: 100%;
  height: 100%;
}
.user_Overview li {
  flex: 1;
}
.user_Overview li p {
  text-align: center;
  height: 16px;
  font-size: 16px;
}
.user_Overview li .user_Overview_nums {
  width: 100px;
  height: 100px;
  text-align: center;
  line-height: 100px;
  font-size: 22px;
  margin: 50px auto 30px;
  background-size: cover;
  background-position: center center;
  position: relative;
}
.user_Overview li .user_Overview_nums::before {
  content: '';
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
}
.user_Overview li .user_Overview_nums.bgdonghua::before {
  animation: rotating 14s linear infinite;
}
.user_Overview li .allnum::before {
  background-image: url('@ioftv/assets/img/left_top_lan.png');
}
.user_Overview li .online::before {
  background-image: url('@ioftv/assets/img/left_top_lv.png');
}
.user_Overview li .offline::before {
  background-image: url('@ioftv/assets/img/left_top_huang.png');
}
.user_Overview li .laramnum::before {
  background-image: url('@ioftv/assets/img/left_top_hong.png');
}
</style>
