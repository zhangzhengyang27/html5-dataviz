<script setup lang="ts">
import { use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import VChart from 'vue-echarts'
import NumberAnimation from './NumberAnimation.vue'

use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

const colors = ['#fbdf88', '#ea580c']
const data = [270, 400, 380, 420, 300, 410, 400, 330, 210, 290]

const option = {
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    textStyle: { color: 'rgba(0, 0, 0,0.8)' },
    backgroundColor: 'rgba(255, 245, 232,0.8)',
    borderColor: colors[1],
    borderWidth: 1,
    borderRadius: 8,
  },
  grid: {
    top: 16,
    bottom: 16,
    left: 16,
    right: 16,
  },
  xAxis: {
    show: false,
    data,
    boundaryGap: false,
  },
  yAxis: {
    show: false,
    type: 'value',
  },
  series: {
    name: 'series1',
    type: 'line',
    symbol: 'none',
    itemStyle: { color: colors[0] },
    areaStyle: {
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: colors[0] },
          { offset: 1, color: 'rgba(255,255,255,0.1)' },
        ],
        global: false,
      },
    },
    data,
  },
}
</script>

<template>
  <div class="sc-chart4">
    <VChart class="sc-chart4__chart" :option="option" autoresize />
    <div class="sc-chart4__statistics">
      <div class="sc-chart4__statistics-title">收益总计</div>
      <div class="sc-chart4__statistics-number">
        <NumberAnimation
          :value="99608"
          :options="{ minimumFractionDigits: 2, maximumFractionDigits: 2 }"
        />
      </div>
    </div>
    <div v-for="k in 4" :key="k" class="sc-chart4__statistics1">
      <svg class="sc-chart4__icon" viewBox="0 0 1024 1024" width="1em" height="1em" fill="#fbdf88">
        <path
          d="M597.479619 154.063238V852.358095h52.150857V320.658286l169.252572 58.88a56.32 56.32 0 0 1 25.795047 42.959238l0.170667 4.388571V852.358095H902.095238V926.47619H121.904762v-74.093714h56.953905v-566.613333c0-19.456 10.166857-37.546667 26.843428-47.85981l304.444953-131.705904c38.034286-23.503238 87.332571 3.510857 87.332571 47.859809zM471.771429 482.816l-167.107048 68.266667v80.115809l167.107048-68.242286v-80.14019z m0-175.225905L304.664381 377.904762v80.530286l167.107048-70.339048v-80.457143z"
        />
      </svg>
      企业数量
      <span class="sc-chart4__statistics1-number">
        <NumberAnimation :value="7792" :options="{ maximumFractionDigits: 0 }" />
      </span>
    </div>
  </div>
</template>

<style scoped>
.sc-chart4 {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: 2fr repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.sc-chart4__chart {
  width: 100%;
  height: 100%;
}

.sc-chart4__statistics {
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
}

.sc-chart4__statistics-title {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.7);
}

.sc-chart4__statistics-number {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-size: 28px;
  font-weight: 600;
  color: #ea580c;
}

.sc-chart4__statistics-number::after {
  content: '亿万元';
  display: inline-block;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.7);
  font-weight: normal;
}

.sc-chart4__statistics1 {
  display: flex;
  align-items: center;
  color: rgba(0, 0, 0, 0.8);
}

.sc-chart4__icon {
  vertical-align: middle;
  margin-right: 4px;
}

.sc-chart4__statistics1-number {
  font-size: 20px;
  font-weight: 600;
  margin-left: 16px;
  color: #ea580c;
}
</style>
