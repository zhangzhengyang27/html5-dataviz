<template>
  <div class="demo-container">
    <EChartDemo :option="option" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

// 等待 v-chart 子组件挂载完成，确保 chartRef 可用
const option = {
  silent: true,
  series: [
    {
      radius: ['15%', '80%'],
      type: 'sunburst',
      sort: undefined,
      emphasis: {
        focus: 'ancestor',
      },
      data: [
        {
          value: 8,
          children: [
            {
              value: 4,
              children: [
                {
                  value: 2,
                },
                {
                  value: 1,
                },
                {
                  value: 1,
                },
                {
                  value: 0.5,
                },
              ],
            },
            {
              value: 2,
            },
          ],
        },
        {
          value: 4,
          children: [
            {
              children: [
                {
                  value: 2,
                },
              ],
            },
          ],
        },
        {
          value: 4,
          children: [
            {
              children: [
                {
                  value: 2,
                },
              ],
            },
          ],
        },
        {
          value: 3,
          children: [
            {
              children: [
                {
                  value: 1,
                },
              ],
            },
          ],
        },
      ],
      label: {
        color: '#000',
        textBorderColor: '#fff',
        textBorderWidth: 2,
        formatter: function (param) {
          var depth = param.treePathInfo.length
          if (depth === 2) {
            return 'radial'
          } else if (depth === 3) {
            return 'tangential'
          } else if (depth === 4) {
            return '0'
          }
          return ''
        },
      },
      levels: [
        {},
        {
          itemStyle: {
            color: '#CD4949',
          },
          label: {
            rotate: 'radial',
          },
        },
        {
          itemStyle: {
            color: '#F47251',
          },
          label: {
            rotate: 'tangential',
          },
        },
        {
          itemStyle: {
            color: '#FFC75F',
          },
          label: {
            rotate: 0,
          },
        },
      ],
    },
  ],
}
</script>

<style scoped>
.demo-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 280px;
  border-radius: inherit;
  overflow: hidden;
}
</style>
