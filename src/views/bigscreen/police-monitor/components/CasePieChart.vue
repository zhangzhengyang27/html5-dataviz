<script setup lang="ts">
const option = {
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c} ({d}%)',
  },
  legend: {
    textStyle: { color: '#0089f3' },
    orient: 'vertical',
    x: 'left',
    data: ['案件NO01', '案件NO02', '案件NO03'],
  },
  color: ['#f54100', '#3953ed', '#34d5fc'],
  series: [
    {
      name: '案件NO01',
      type: 'pie',
      radius: ['50%', '80%'],
      itemStyle: {
        normal: {
          label: { show: false },
          labelLine: { show: false },
        },
        emphasis: {
          label: {
            show: true,
            position: 'center',
            textStyle: {
              fontSize: '13',
              fontWeight: 'bold',
              color: '#0089f3',
            },
          },
        },
      },
      data: [
        { value: 335, name: '案件NO01' },
        { value: 310, name: '案件NO02' },
        { value: 234, name: '案件NO03' },
      ],
    },
  ],
}
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
