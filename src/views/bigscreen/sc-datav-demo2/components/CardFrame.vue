<!--
  CardFrame - 卡片装饰边框 (对齐源项目 Card 组件)
-->
<template>
  <div class="card-frame">
    <svg class="card-svg" fill="none" viewBox="0 0 260 180" preserveAspectRatio="none">
      <path
        fill="#3061DB"
        fill-rule="evenodd"
        d="M206 10 190 0H9L0 9v171h45l4.5-4h161l4.5 4h45V10h-54Zm53 1h-53.287l-16-10H9.414L1 9.414V179h43.62l4.5-4h161.76l4.5 4H259V11Z"
      />
      <path fill="#789eff" d="m51 178-2 2h162l-2-2H51ZM0 0v7l7-7H0Z" />
      <path stroke="#789eff" stroke-width="2" d="M1 169v10h10M259 21V11h-10" />
    </svg>
    <div class="card-inner">
      <div class="card-title">{{ title }}</div>
      <div class="card-content">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<style scoped>
.card-frame {
  position: relative;
  width: 100%;
  height: 100%;
}

.card-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.card-inner {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.card-title {
  position: relative;
  font-size: 16px;
  color: #e8efff;
  border-bottom: 1px solid rgba(186, 206, 255, 0.33);
  line-height: 50px;
  margin-inline: 20px;
}

.card-title::before {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 50px;
  height: 4px;
  background-color: #bdcfff;
}

.card-title::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  width: 4px;
  height: 4px;
  border-radius: 2px;
  background-color: #bdcfff;
}

.card-content {
  flex: 1;
  padding: 20px;
}
</style>
