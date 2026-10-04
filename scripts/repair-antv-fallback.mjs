#!/usr/bin/env node
/**
 * antv 兜底条目重建：17 条导出剥壳的 optionCode（data/formatter 等定义丢失 + 尾部截断）
 * 逐条重建为完整可渲染脚本（内联演示数据、保留各条特性意图）。
 *
 * 脚本内置求值自检：每条新 optionCode 必须能执行出 { plotClass, options },
 * 且 options 带 data 或 views，任一条不过则拒绝写回。
 * 重建内容为演示数据（非官方原数据），视觉近似原缩略图。
 *
 * 用法：node scripts/repair-antv-fallback.mjs [--dry]
 */
import { readFileSync, writeFileSync } from 'node:fs'

const DRY = process.argv.includes('--dry')

const REPAIRS = {
  // ── Area / Line 常规三件套（year|date / value / category）────────────────
  'antv-area-stacked-area-large-data': `const data = [];
const categories = ['Electronics', 'Fashion', 'Grocery'];
const start = new Date('2023-01-01').getTime();
for (let i = 0; i < 365; i++) {
  const year = new Date(start + i * 86400000).toISOString().slice(0, 10);
  categories.forEach((category, ci) => {
    data.push({ year, value: Math.round(200 + Math.sin(i / 9 + ci) * 120 + (i % 17) * 2), category });
  });
}
return { plotClass: 'Area', options: {
  data,
  xField: 'year',
  yField: 'value',
  seriesField: 'category',
  color: ['#6897a7', '#8bc0d6', '#60d7a7'],
  xAxis: { type: 'time', mask: 'YYYY-MM' },
  yAxis: { label: { formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`) } },
} };`,

  'antv-case-customize-customize-tooltip': `const data = [];
['中国', '美国', '德国'].forEach((country, ci) => {
  for (let y = 2018; y <= 2024; y++) {
    data.push({ year: String(y), value: Math.round(80 + ci * 40 + (y - 2018) * 25 + (y % 3) * 10), country });
  }
});
return { plotClass: 'Line', options: {
  padding: 'auto',
  appendPadding: [8, 10, 0, 10],
  data,
  xField: 'year',
  yField: 'value',
  seriesField: 'country',
  smooth: true,
  lineStyle: ({ country }) => ({ stroke: country === '中国' ? '#f4664a' : '#5b8ff9', lineWidth: 2 }),
  tooltip: { showMarkers: false },
} };`,

  'antv-line-multiple-line-color': `const data = [];
['Grains', 'Fruit', 'Vegetables'].forEach((category) => {
  for (let y = 2015; y <= 2024; y++) {
    data.push({ year: String(y), value: Math.round(60 + (y - 2015) * 18 + (y % 5) * 12), category });
  }
});
return { plotClass: 'Line', options: {
  data,
  xField: 'year',
  yField: 'value',
  seriesField: 'category',
  yAxis: { label: { formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`) } },
  legend: { position: 'top-right' },
} };`,

  'antv-line-multiple-marker-active': `const data = [];
['邮件营销', '联盟广告', '视频广告'].forEach((category, ci) => {
  for (let m = 1; m <= 12; m++) {
    data.push({ year: \`\${m}月\`, value: Math.round(60 + ci * 30 + Math.sin(m) * 20 + m * 3), category });
  }
});
return { plotClass: 'Line', options: {
  data,
  xField: 'year',
  yField: 'value',
  seriesField: 'category',
  yAxis: { label: { formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`) } },
} };`,

  'antv-line-multiple-line-large-data': `const data = [];
const start = new Date('2023-01-01').getTime();
for (let i = 0; i < 1000; i++) {
  data.push({
    year: new Date(start + i * 3600000).toISOString(),
    value: Math.round(100 + Math.sin(i / 30) * 60 + (i % 23) * 3),
    category: i % 2 ? 'A' : 'B',
  });
}
return { plotClass: 'Line', options: {
  data,
  xField: 'year',
  yField: 'value',
  seriesField: 'category',
  xAxis: { type: 'time' },
  yAxis: { label: { formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`) } },
} };`,

  'antv-line-multiple-style-callback': `const data = [];
for (let i = 1; i <= 30; i++) {
  data.push({ date: \`2024-01-\${String(i).padStart(2, '0')}\`, value: Math.round(50 + Math.sin(i / 4) * 60 + 80) });
}
return { plotClass: 'Line', options: {
  data,
  xField: 'date',
  yField: 'value',
  lineStyle: ({ value }) => ({ stroke: value > 100 ? '#f4664a' : '#5b8ff9', lineWidth: 2 }),
  yAxis: { label: { formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`) } },
} };`,

  'antv-line-multiple-line-grid': `const data = [];
['Gas fuel', 'Cement production', 'Oil'].forEach((category, ci) => {
  for (let y = 1991; y <= 2020; y++) {
    data.push({ year: String(y), value: Math.round(120 + ci * 60 + (y - 1991) * 4 + (y % 7) * 5), category });
  }
});
return { plotClass: 'Line', options: {
  data: data.slice(data.length - 90).filter((item) => item.category === 'Gas fuel' || item.category === 'Cement production'),
  xField: 'year',
  yField: 'value',
  seriesField: 'category',
  xAxis: {
    nice: true,
    label: { rotate: Math.PI / 6, offset: 10, style: { fill: '#aaa', fontSize: 12 }, formatter: (name) => name },
    title: { text: '年份', style: { fontSize: 16 } },
    line: { style: { stroke: '#aaa' } },
    tickLine: { style: { lineWidth: 2, stroke: '#aaa' }, length: 5 },
    grid: { line: { style: { stroke: '#ddd', lineDash: [4, 2] } }, alternateColor: 'rgba(0,0,0,0.05)' },
  },
  yAxis: {
    label: {
      autoRotate: false,
      style: { fill: '#aaa', fontSize: 12 },
      formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`),
    },
  },
} };`,

  // ── Column ────────────────────────────────────────────────────────────────
  'antv-column-basic-custom-shape': `const data = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'].map((type, idx) => ({ type, value: Math.round(40 + Math.sin(idx / 2) * 25 + idx * 2) }));
return { plotClass: 'Column', options: {
  data,
  xField: 'type',
  yField: 'value',
  // 自定义样式：年末月份高亮（原 demo 为 G2 底层自定义 shape，此处以颜色回调近似）
  color: ({ type }) => (type === '12月' ? '#f4664a' : '#5b8ff9'),
  label: { position: 'middle' },
} };`,

  'antv-column-grouped-tooltip-formatter': `const data = [];
['家电', '数码', '家具'].forEach((product_type) => {
  ['子类A', '子类B'].forEach((product_sub_type) => {
    ['男', '女'].forEach((sex) => {
      data.push({ product_type, product_sub_type, sex, order_amt: Math.round(100 + Math.random() * 400) });
    });
  });
});
return { plotClass: 'Column', options: {
  data,
  xField: 'product_type',
  yField: 'order_amt',
  isGroup: true,
  isStack: true,
  seriesField: 'product_sub_type',
  groupField: 'sex',
  tooltip: {
    formatter: (datum) => ({
      name: \`\${datum.product_sub_type} \${datum.sex === '男' ? '👦' : '👧'}\`,
      value: datum.order_amt,
    }),
  },
} };`,

  'antv-general-theme-custom-theme': `const deepMix = (base, over) => {
  const out = { ...base };
  for (const k of Object.keys(over)) {
    out[k] = over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) ? deepMix(out[k] ?? {}, over[k]) : over[k];
  }
  return out;
};
const theme = {};
const data = ['杭州', '广州', '上海', '哈尔滨', '拉萨', '北京'].map((城市, i) => ({ 城市, 销售额: Math.round(120 + i * 90 + (i % 3) * 40) }));
return { plotClass: 'Column', options: {
  data,
  xField: '城市',
  yField: '销售额',
  xAxis: { label: { autoRotate: false } },
  appendPadding: 10,
  theme: deepMix({}, theme, {
    components: {
      scrollbar: {
        default: { style: { trackColor: 'rgba(255,255,255,0.05)', thumbColor: 'rgba(255,255,255,0.25)' } },
        hover: { style: { thumbColor: 'rgba(255,255,255,0.6)' } },
      },
    },
  }),
} };`,

  // ── Mix ───────────────────────────────────────────────────────────────────
  'antv-component-tooltip-html-tooltip': `const data = [];
for (let d = 1; d <= 30; d++) {
  const rain = d % 7 === 0;
  const sunny = d % 5 === 0 && !rain;
  data.push({
    date: \`2024-07-\${String(d).padStart(2, '0')}\`,
    minTemp: 18 + (d % 5),
    maxTemp: 28 + (d % 6),
    windDir: d % 2 ? '东南风' : '西北风',
    windSpeed: 2 + (d % 4),
    rain,
    sunny,
    cloud: !rain && !sunny,
  });
}
return { plotClass: 'Mix', options: {
  meta: {
    date: { sync: true },
    minTemp: { min: 0, max: 40 },
    maxTemp: { min: 0, max: 40 },
  },
  tooltip: {
    showMarkers: false,
    enterable: true,
    domStyles: { 'g2-tooltip': { width: '150px', padding: 0 } },
    customContent: (title, items) => {
      const row = items[0]?.data || {};
      const titleDom = \`<div class="custom-tooltip-title">\${row.date}</div>\`;
      const tempDom = \`<div class="custom-tooltip-value"><div class="custom-tooltip-temp"><span>低温</span><span>\${row.minTemp}</span></div><div class="custom-tooltip-temp"><span>高温</span><span>\${row.maxTemp}</span></div></div>\`;
      const windDom = \`<div class="custom-tooltip-wind"><span>风向:\${row.windDir}</span><span>风速:\${row.windSpeed}</span></div>\`;
      return \`<div class="background-image">\${titleDom}\${tempDom}\${windDom}</div>\`;
    },
  },
  views: [
    { type: 'line', options: { data, xField: 'date', yField: 'minTemp', color: '#4aa0f0', point: { size: 3 } } },
    { type: 'line', options: { data, xField: 'date', yField: 'maxTemp', color: '#f4664a', point: { size: 3 } } },
  ],
} };`,

  'antv-plugin-multi-view-anomaly-detection-line-chart': `const lineData = [];
for (let i = 0; i < 60; i++) {
  const anomaly = i === 28 || i === 45;
  lineData.push({
    time: \`10:\${String(i).padStart(2, '0')}\`,
    value: Math.round(anomaly ? 260 + (i % 5) * 10 : 100 + Math.sin(i / 5) * 30 + (i % 7) * 3),
    type: anomaly ? 'anomaly' : 'actual',
  });
}
return { plotClass: 'Mix', options: {
  appendPadding: 8,
  syncViewPadding: true,
  tooltip: { shared: true, showMarkers: false, showCrosshairs: true, offsetY: -50 },
  legend: { position: 'top-left' },
  plots: [
    { type: 'line', options: {
      data: lineData,
      xField: 'time',
      yField: 'value',
      seriesField: 'type',
      color: ['#588af1', '#ffa45c', '#f4664a'],
      point: { size: ({ type }) => (type === 'anomaly' ? 6 : 0) },
      yAxis: { label: { formatter: (v) => \`\${v}\`.replace(/\\d{1,3}(?=(\\d{3})+$)/g, (s) => \`\${s},\`) } },
    } },
  ],
} };`,

  // ── 关系 / 层次 ───────────────────────────────────────────────────────────
  'antv-more-plots-circle-packing-label': `const data = {
  name: 'root',
  children: [
    { name: '前端', children: [{ name: 'Vue', r: 30 }, { name: 'React', r: 26 }, { name: 'Angular', r: 18 }] },
    { name: '后端', children: [{ name: 'Node', r: 24 }, { name: 'Go', r: 20 }, { name: 'Java', r: 28 }] },
    { name: '算法', children: [{ name: 'CV', r: 16 }, { name: 'NLP', r: 14 }] },
  ],
};
return { plotClass: 'CirclePacking', options: {
  autoFit: true,
  padding: 0,
  data,
  sizeField: 'r',
  color: 'rgb(252, 253, 191)-rgb(231, 82, 99)-rgb(183, 55, 121)',
  label: { formatter: ({ name }) => (name === 'root' ? '' : name) },
} };`,

  'antv-more-plots-sunburst-custom-tooltip-items': `const data = {
  name: 'root',
  children: [
    { name: '科技', children: [{ name: '半导体', sum: 120 }, { name: '软件', sum: 80 }, { name: '硬件', sum: 60 }] },
    { name: '消费', children: [{ name: '食品', sum: 90 }, { name: '服装', sum: 70 }] },
    { name: '金融', children: [{ name: '银行', sum: 100 }, { name: '保险', sum: 50 }] },
  ],
};
return { plotClass: 'Sunburst', options: {
  data,
  innerRadius: 0.3,
  interactions: [{ type: 'element-active' }],
  hierarchyConfig: { field: 'sum' },
  tooltip: {
    customItems: (items) =>
      items.map((item) => ({
        ...item,
        name: String(item.name).length > 16 ? \`\${String(item.name).slice(0, 8)}…\${String(item.name).slice(-6)}\` : item.name,
      })),
  },
} };`,

  'antv-more-plots-sunburst-tooltip-fields': `const data = {
  name: 'root',
  children: [
    { name: '亚洲', children: [{ name: '中国', sum: 300, symbol: 'CN' }, { name: '日本', sum: 150, symbol: 'JP' }] },
    { name: '欧洲', children: [{ name: '德国', sum: 180, symbol: 'DE' }, { name: '法国', sum: 120, symbol: 'FR' }] },
    { name: '美洲', children: [{ name: '美国', sum: 260, symbol: 'US' }] },
  ],
};
return { plotClass: 'Sunburst', options: {
  data,
  innerRadius: 0.3,
  interactions: [{ type: 'element-active' }],
  rawFields: ['symbol'],
  meta: { symbol: { alias: '国家' } },
  hierarchyConfig: { field: 'sum', ignoreParentValue: false },
  tooltip: {
    fields: ['path', 'symbol', 'value'],
    formatter: (datum) => ({
      name: datum.symbol ? \`\${datum.symbol} \${datum.path}\` : datum.path,
      value: datum.value,
    }),
  },
} };`,

  'antv-more-plots-venn-customize': `const sum = 100;
const toPercent = (n) => \`\${Math.round(n * 100)}%\`;
const data = [
  { sets: ['A'], label: '前端', size: 40 },
  { sets: ['B'], label: '设计', size: 35 },
  { sets: ['C'], label: '产品', size: 30 },
  { sets: ['A', 'B'], size: 12 },
  { sets: ['A', 'C'], size: 10 },
  { sets: ['B', 'C'], size: 8 },
  { sets: ['A', 'B', 'C'], size: 4 },
];
return { plotClass: 'Venn', options: {
  setsField: 'sets',
  sizeField: 'size',
  data,
  pointStyle: { fillOpacity: 0.85 },
  color: ['#9DF5CA', '#61DDAA', '#42C090'],
  label: {
    style: { lineHeight: 18 },
    formatter: (datum) =>
      datum.sets.length > 1
        ? \`\${datum.sets.join(' ∩ ')}: \${toPercent(datum.size / sum)}\`
        : \`\${datum.label ?? datum.sets.join('')}: \${datum.size}\`,
  },
} };`,

  'antv-relation-plots-sankey-draggable': `const sankeyData = [
  { source: '官网', target: '注册', value: 120 },
  { source: '广告', target: '注册', value: 80 },
  { source: '注册', target: '试用', value: 140 },
  { source: '试用', target: '付费', value: 60 },
  { source: '付费', target: '续费', value: 40 },
];
return { plotClass: 'Sankey', options: {
  data: sankeyData,
  sourceField: 'source',
  targetField: 'target',
  weightField: 'value',
  nodeWidthRatio: 0.01,
  nodePaddingRatio: 0.03,
  nodeDraggable: true,
  tooltip: {
    fields: ['source', 'target', 'value'],
    formatter: ({ source, target, value }) => ({ name: \`\${source} → \${target}\`, value }),
  },
} };`,
}

// ── 求值自检：每条必须执行出 { plotClass, options }，options 必须带 data 或 views ──
let bad = 0
for (const [id, code] of Object.entries(REPAIRS)) {
  try {
    const payload = new Function('console', `"use strict";\n${code}`)(console)
    if (!payload?.plotClass) throw new Error('无 plotClass')
    if (!payload.options) throw new Error('无 options')
    if (!payload.options.data && !payload.options.views && !payload.options.plots)
      throw new Error('options 缺 data/views/plots')
  } catch (e) {
    bad++
    console.error(`✗ 自检失败 ${id}: ${e.message}`)
  }
}
if (bad > 0) {
  console.error(`${bad} 条重建未通过自检，拒绝写回`)
  process.exit(1)
}

const path = 'src/data/charts/antv.json'
const entries = JSON.parse(readFileSync(path, 'utf8'))
let repaired = 0
for (const e of entries) {
  if (REPAIRS[e.id]) {
    e.optionCode = REPAIRS[e.id]
    repaired++
  }
}
if (repaired !== Object.keys(REPAIRS).length) {
  console.error(`仅匹配到 ${repaired}/${Object.keys(REPAIRS).length} 条，请核对 id`)
  process.exit(1)
}
writeFileSync(path, JSON.stringify(entries))
console.log(`✓ 已重建 ${repaired} 条 antv 兜底 optionCode 并写回（含求值自检）`)
