<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsCoreOption } from 'echarts'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

const colors = ['#257dff', '#50e3c2', '#f5a623', '#ff6b6b', '#bd10e0']
const bgColor = 'transparent'

interface SunburstNode {
  name: string
  itemStyle?: { color?: string }
  children?: SunburstNode[]
  value?: number
  label?: { color?: string; downplay?: { opacity?: number } }
}

const buildData = (): SunburstNode[] => {
  const data: SunburstNode[] = [
    {
      name: '小食',
      itemStyle: { color: colors[0] },
      children: [
        {
          name: '奶茶',
          children: [{ name: '5☆', children: [{ name: '港式奶茶' }, { name: '珍珠奶茶' }] }],
        },
        {
          name: '串串',
          children: [
            { name: '5☆', children: [{ name: '羊肉串' }] },
            { name: '4☆', children: [{ name: '牛肉串' }, { name: '猪肉串' }] },
            { name: '3☆', children: [{ name: '其他' }] },
          ],
        },
      ],
    },
    {
      name: '主食',
      itemStyle: { color: colors[1] },
      children: [
        {
          name: '米饭',
          children: [
            { name: '5☆', children: [{ name: '王者炒饭' }] },
            { name: '4☆', children: [{ name: '套餐' }, { name: '轻食' }] },
          ],
        },
        {
          name: '粥',
          children: [
            { name: '5☆', children: [{ name: '牛肉粥' }] },
            { name: '4☆', children: [{ name: '白米粥' }, { name: '红豆粥' }] },
          ],
        },
        {
          name: '西餐',
          children: [
            { name: '5☆', children: [{ name: '汉堡' }] },
            { name: '4☆', children: [{ name: '薯条' }, { name: '薯饼' }] },
          ],
        },
      ],
    },
  ]

  data.forEach((level1) => {
    if (!level1.children) return
    level1.children.forEach((block) => {
      if (!block.children) return
      const bookScore: Record<number, { color: string; value: number }> = {}
      block.children.forEach((starNode) => {
        let bookScoreId = -1
        switch (starNode.name) {
          case '5☆':
            bookScoreId = 0
            break
          case '4☆':
            bookScoreId = 1
            break
          case '3☆':
            bookScoreId = 2
            break
          case '2☆':
            bookScoreId = 3
            break
        }
        const styleColor = colors[bookScoreId] ?? colors[3]
        starNode.label = { color: styleColor, downplay: { opacity: 0.5 } }
        if (starNode.children) {
          starNode.children.forEach((book) => {
            book.value = 1
            book.itemStyle = { color: styleColor }
            book.label = { color: styleColor }
            const value = bookScoreId === 0 || bookScoreId === 3 ? 5 : 1
            if (bookScore[bookScoreId]) {
              bookScore[bookScoreId].value += value
            } else {
              bookScore[bookScoreId] = { color: styleColor, value }
            }
          })
        }
      })
    })
  })

  return data
}

const baseSeries = {
  type: 'sunburst',
  center: ['50%', '50%'],
  data: buildData(),
  sort: undefined,
  label: { rotate: 'radial', color: '#d3d6dd' },
  itemStyle: { borderColor: bgColor, borderWidth: 2 },
  emphasis: { focus: 'ancestor', itemStyle: { borderWidth: 3 } },
  levels: [
    {},
    { r0: 0, r: 40, label: { rotate: 0 } },
    { r0: 40, r: 105 },
    {
      r0: 115,
      r: 140,
      itemStyle: { shadowBlur: 2, shadowColor: colors[1], color: 'transparent' },
      label: { rotate: 'tangential', fontSize: 10, color: colors[0] },
    },
    {
      r0: 140,
      r: 145,
      itemStyle: { shadowBlur: 80, shadowColor: colors[0] },
      label: { position: 'outside', textShadowBlur: 5, textShadowColor: '#333' },
      downplay: { label: { opacity: 0.5 } },
    },
  ],
}

const chartOptions = computed<EChartsCoreOption>(() => ({
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(19, 25, 47, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: { color: '#d3d6dd' },
  },
  backgroundColor: bgColor,
  color: colors,
  series: [baseSeries],
  media: [
    {
      query: { maxWidth: 640 },
      option: {
        series: [
          {
            ...baseSeries,
            center: ['50%', '52%'],
            label: { rotate: 0, color: '#d3d6dd', fontSize: 10 },
            levels: [
              {},
              { r0: 0, r: 24, label: { rotate: 0, fontSize: 10 } },
              { r0: 24, r: 64, label: { fontSize: 9 } },
              {
                r0: 70,
                r: 86,
                itemStyle: { shadowBlur: 2, shadowColor: colors[1], color: 'transparent' },
                label: { rotate: 'tangential', fontSize: 8, color: colors[0] },
              },
              {
                r0: 86,
                r: 90,
                itemStyle: { shadowBlur: 40, shadowColor: colors[0] },
                label: {
                  position: 'outside',
                  fontSize: 9,
                  textShadowBlur: 5,
                  textShadowColor: '#333',
                },
                downplay: { label: { opacity: 0.5 } },
              },
            ],
          },
        ],
      },
    },
  ],
}))
</script>

<template>
  <DatavPanel title="商品分类" :border-box="DatavBorderBox" class="h-full">
    <v-chart class="w-full h-full" :option="chartOptions" autoresize />
  </DatavPanel>
</template>
