<script setup lang="ts">
import { ref } from 'vue'
import CapsuleChart from '@ioftv/components/datav/capsule-chart'
import { currentGET } from '@ioftv/api'
import { toast } from '@/composables/useToast'

const config = ref({
  showValue: true,
  unit: '次',
})
const data = ref([])
const getData = () => {
  currentGET('rightCenter').then((res) => {
    if (res.success) {
      data.value = res.data
    } else {
      toast.warning(res.msg || '数据加载失败')
    }
  })
}
getData()
</script>

<template>
  <div class="right_bottom">
    <CapsuleChart :config="config" style="width: 100%; height: 260px" :data="data" />
  </div>
</template>

<style scoped>
.right_bottom {
  box-sizing: border-box;
  padding: 0 16px;
}
</style>
