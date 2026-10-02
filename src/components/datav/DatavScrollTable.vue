<!--
  自动滚动表格组件 (DatavScrollTable Component)
  功能：展示一个支持自动滚动的表格，适用于数据可视化大屏展示大量数据
-->
<template>
  <div ref="containerRef" class="relative w-full h-full text-white">
    <!-- 表头 -->
    <div
      v-if="header.length && mergedConfig"
      class="flex flex-row text-[15px]"
      :style="headerStyle"
    >
      <div
        v-for="(headerItem, i) in header"
        :key="`header-${i}`"
        class="px-2.5 box-border whitespace-nowrap overflow-hidden text-ellipsis transition-all duration-300"
        :style="getHeaderItemStyle(i)"
      >
        {{ headerItem }}
      </div>
    </div>

    <!-- 数据行 -->
    <div
      v-if="mergedConfig"
      class="overflow-hidden transition-all duration-300"
      :style="rowsContainerStyle"
    >
      <div
        v-for="(row, ri) in rows"
        :key="`row-${row.scroll}-${ri}`"
        class="flex text-[24px] transition-all duration-300"
        :style="getRowStyle(ri, row)"
      >
        <div
          v-for="(ceil, ci) in row.ceils"
          :key="`ceil-${ri}-${ci}`"
          class="px-2.5 box-border whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"
          :style="getCeilStyle(ci)"
          v-html="ceil"
          @click="emitEvent(ri, ci, row, ceil)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { deepMerge, deepClone } from '@/utils/datav-utils'
import { debounce } from '@/utils/debounce'
import type { ScrollTableConfig } from '@/types/datav'

interface TableRow {
  ceils: string[]
  rowIndex: number
  scroll: number
}

const props = defineProps<{
  config: ScrollTableConfig
}>()

const emit = defineEmits<{
  click: [
    payload: {
      row: string[]
      ceil: string
      rowIndex: number
      columnIndex: number
    },
  ]
}>()

const windowResizeHandler = () => handleResize()

const containerRef = ref<HTMLElement | null>(null)
const width = ref(0)
const height = ref(0)

const defaultConfig: Required<ScrollTableConfig> = {
  header: [],
  data: [],
  rowNum: 5,
  headerBGC: '#00BAFF',
  headerFontSize: 15,
  columnFontSize: 14,
  columnMarginTop: 0,
  columnMarginRight: 0,
  oddRowBGC: '#003B51',
  evenRowBGC: '#0A2732',
  waitTime: 2000,
  headerHeight: 35,
  columnWidth: [],
  columnIndex: [],
  columnStyle: [],
  align: [],
  index: false,
  indexHeader: '#',
  carousel: 'single',
  autoPlay: true,
}

const mergedConfig = ref<Required<ScrollTableConfig> | null>(null)
const header = ref<string[]>([])
const rowsData = ref<TableRow[]>([])
const rows = ref<TableRow[]>([])
const widths = ref<number[]>([])
const heights = ref<number[]>([])
const avgHeight = ref(0)
const aligns = ref<('left' | 'center' | 'right')[]>([])
const animationIndex = ref(0)
let animationHandler: ReturnType<typeof setTimeout> | null = null
const updater = ref(0)
let resizeObserver: ResizeObserver | null = null

const headerStyle = computed(() => {
  if (!mergedConfig.value) return {}
  return {
    backgroundColor: mergedConfig.value.headerBGC,
  }
})

const rowsContainerStyle = computed(() => {
  if (!mergedConfig.value) return {}
  const headerHeight = header.value.length ? mergedConfig.value.headerHeight : 0
  return {
    height: `${height.value - headerHeight - mergedConfig.value.columnMarginTop}px`,
    marginTop: `${mergedConfig.value.columnMarginTop}px`,
    marginRight: `${mergedConfig.value.columnMarginRight}px`,
  }
})

const getHeaderItemStyle = (index: number) => {
  if (!mergedConfig.value || !widths.value[index]) return {}
  return {
    height: `${mergedConfig.value.headerHeight}px`,
    lineHeight: `${mergedConfig.value.headerHeight}px`,
    width: `${widths.value[index]}px`,
    fontSize: `${mergedConfig.value.headerFontSize}px`,
    textAlign: aligns.value[index] || 'left',
  }
}

const getRowStyle = (index: number, row: TableRow) => {
  if (!mergedConfig.value) return {}
  const bgColor =
    row.rowIndex % 2 === 0 ? mergedConfig.value.evenRowBGC : mergedConfig.value.oddRowBGC
  return {
    height: `${heights.value[index] || 0}px`,
    lineHeight: `${heights.value[index] || 0}px`,
    backgroundColor: bgColor,
    fontSize: `${mergedConfig.value.columnFontSize}px`,
  }
}

const getCeilStyle = (index: number) => {
  if (!mergedConfig.value || !widths.value[index]) return {}
  return {
    width: `${widths.value[index]}px`,
    textAlign: aligns.value[index] || 'left',
    ...(mergedConfig.value.columnStyle[index] || {}),
  }
}

const initSize = () => {
  if (containerRef.value) {
    width.value = containerRef.value.clientWidth
    height.value = containerRef.value.clientHeight
  }
}

const mergeConfig = () => {
  mergedConfig.value = deepMerge(
    deepClone(defaultConfig, true),
    props.config || {}
  ) as Required<ScrollTableConfig>
}

const calcHeaderData = () => {
  if (!mergedConfig.value) return

  let headerConfig = [...mergedConfig.value.header]
  if (!headerConfig.length) {
    header.value = []
    return
  }

  if (mergedConfig.value.index) {
    headerConfig.unshift(mergedConfig.value.indexHeader)
  }
  header.value = headerConfig
}

const calcRowsData = () => {
  if (!mergedConfig.value) return

  let data = mergedConfig.value.data
  if (!data || !Array.isArray(data)) {
    rowsData.value = []
    rows.value = []
    return
  }

  if (mergedConfig.value.index) {
    data = data.map((row, i) => {
      const rowCopy = [...row]
      let indexTag = `<span class="rounded px-1" style="background-color: ${mergedConfig.value!.headerBGC};">${i + 1}</span>`
      if (mergedConfig.value!.columnIndex && mergedConfig.value!.columnIndex[i]) {
        indexTag = mergedConfig.value!.columnIndex[i]
      }
      rowCopy.unshift(indexTag)
      return rowCopy
    })
  }

  let processedData: TableRow[] = data.map((ceils, i) => ({ ceils, rowIndex: i, scroll: 0 }))
  const rowLength = processedData.length

  if (rowLength > mergedConfig.value.rowNum && rowLength < 2 * mergedConfig.value.rowNum) {
    processedData = [...processedData, ...processedData]
  }

  processedData = processedData.map((d, i) => ({ ...d, scroll: i }))
  rowsData.value = processedData
  rows.value = processedData
}

const calcWidths = () => {
  if (!mergedConfig.value) return

  const columnWidth = mergedConfig.value.columnWidth
  const usedWidth = columnWidth.reduce((all, w) => all + (w || 0), 0)
  let columnNum = 0

  if (rowsData.value[0]) {
    columnNum = rowsData.value[0].ceils.length
  } else if (header.value.length) {
    columnNum = header.value.length
  }

  if (columnNum === 0) return

  const remainingColumns = Math.max(columnNum - columnWidth.length, 1)
  const avgWidth = (width.value - usedWidth) / remainingColumns
  const widthsArray = new Array(columnNum).fill(avgWidth)
  widths.value = deepMerge(widthsArray, columnWidth) as number[]
}

const calcHeights = (onresize = false) => {
  if (!mergedConfig.value) return

  const { headerHeight, rowNum, data, columnMarginTop } = mergedConfig.value
  let allHeight = height.value

  if (header.value.length) {
    allHeight -= headerHeight
  }
  allHeight -= columnMarginTop

  if (rowNum <= 0) return

  const avg = allHeight / rowNum
  avgHeight.value = avg

  if (!onresize && data && Array.isArray(data)) {
    heights.value = new Array(data.length).fill(avg)
  }
}

const calcAligns = () => {
  if (!mergedConfig.value) return

  const columnNum = header.value.length
  const alignsArray: ('left' | 'center' | 'right')[] = new Array(columnNum).fill('left')
  aligns.value = deepMerge(alignsArray, mergedConfig.value.align) as ('left' | 'center' | 'right')[]
}

const animation = async (start = false) => {
  if (!mergedConfig.value) return

  const { waitTime, carousel, rowNum } = mergedConfig.value
  const rowLength = rowsData.value.length

  if (rowNum >= rowLength) return

  const currentUpdater = updater.value

  if (start) {
    await new Promise((resolve) => setTimeout(resolve, waitTime))
    if (currentUpdater !== updater.value) return
  }

  const animationNum = carousel === 'single' ? 1 : rowNum
  const currentRows = [
    ...rowsData.value.slice(animationIndex.value),
    ...rowsData.value.slice(0, animationIndex.value),
  ]
  rows.value = currentRows
  heights.value = new Array(rowLength).fill(avgHeight.value)

  await new Promise((resolve) => setTimeout(resolve, 300))
  if (currentUpdater !== updater.value) return

  heights.value.splice(0, animationNum, ...new Array(animationNum).fill(0))
  animationIndex.value += animationNum
  const back = animationIndex.value - rowLength
  if (back >= 0) {
    animationIndex.value = back
  }

  animationHandler = setTimeout(() => animation(), waitTime - 300)
}

const stopAnimation = () => {
  updater.value = (updater.value + 1) % 999999
  if (animationHandler) {
    clearTimeout(animationHandler)
    animationHandler = null
  }
}

const calcData = () => {
  mergeConfig()
  if (!mergedConfig.value) return

  calcHeaderData()
  calcRowsData()
  calcWidths()
  calcHeights()
  calcAligns()

  if (mergedConfig.value.autoPlay) {
    animation(true)
  }
}

const handleResize = debounce(100, () => {
  if (!mergedConfig.value) return
  initSize()
  calcWidths()
  calcHeights(true)
})

const emitEvent = (_ri: number, ci: number, row: TableRow, ceil: string) => {
  emit('click', {
    row: row.ceils,
    ceil,
    rowIndex: row.rowIndex,
    columnIndex: ci,
  })
}

watch(
  () => props.config,
  () => {
    stopAnimation()
    calcData()
  },
  { deep: true }
)

onMounted(async () => {
  await nextTick()
  initSize()
  calcData()

  if (containerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => handleResize())
    resizeObserver.observe(containerRef.value)
  } else {
    window.addEventListener('resize', windowResizeHandler)
  }
})

onBeforeUnmount(() => {
  stopAnimation()

  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }

  window.removeEventListener('resize', windowResizeHandler)
})
</script>
