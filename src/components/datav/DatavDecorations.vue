<template>
  <div :class="['decoration', `decoration-${props.type}`, { reverse: props.reverse }]">
    <!-- Type 1: line + long line + triangle -->
    <template v-if="props.type === 1 || props.type === '1'">
      <span class="decoration-line decoration-line--short"></span>
      <span class="decoration-line"></span>
      <span class="decoration-triangle"></span>
    </template>

    <!-- Type 2: vertical line -->
    <template v-else-if="props.type === 2 || props.type === '2'">
      <span class="decoration-vline"></span>
    </template>

    <!-- Type 3: line + dot -->
    <template v-else-if="props.type === 3 || props.type === '3'">
      <span class="decoration-line decoration-line--short"></span>
      <span class="decoration-line"></span>
      <span class="decoration-dot"></span>
    </template>

    <!-- Type 6: line + dot + line -->
    <template v-else-if="props.type === 6 || props.type === '6'">
      <span class="decoration-line decoration-line--center"></span>
      <span class="decoration-dot decoration-dot--green"></span>
      <span class="decoration-line decoration-line--center"></span>
    </template>

    <!-- Type 8: line + diamond + line -->
    <template v-else-if="props.type === 8 || props.type === '8'">
      <span class="decoration-line decoration-line--short"></span>
      <span class="decoration-line"></span>
      <span class="decoration-diamond"></span>
      <span class="decoration-line"></span>
      <span class="decoration-line decoration-line--short"></span>
    </template>

    <!-- Type 10: block + line + block -->
    <template v-else-if="props.type === 10 || props.type === '10'">
      <span class="decoration-block"></span>
      <span class="decoration-line decoration-line--thin"></span>
      <span class="decoration-block decoration-block--center"></span>
      <span class="decoration-line decoration-line--thin"></span>
      <span class="decoration-block"></span>
    </template>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'DatavDecorations' })

const props = withDefaults(
  defineProps<{
    type: 1 | 2 | 3 | 6 | 8 | 10 | '1' | '2' | '3' | '6' | '8' | '10'
    reverse?: boolean
  }>(),
  { reverse: false }
)
</script>

<style scoped>
@reference '@/assets/main.css';

.decoration {
  @apply flex items-center;
}

.decoration-1,
.decoration-3 {
  @apply gap-1 w-[100px] h-5;
}

.decoration-2 {
  @apply w-[5px] h-full justify-center;
}

.decoration-6 {
  @apply justify-center gap-1.5 w-full h-2;
}

.decoration-8 {
  @apply gap-1.5 w-[200px] h-[50px];
}

.decoration-10 {
  @apply gap-1 h-[5px] w-full;
}

.decoration-line {
  @apply flex-1 h-[2px];
  background: linear-gradient(90deg, #257dff, rgba(37, 125, 255, 0.1));
}

.reverse .decoration-line {
  background: linear-gradient(270deg, #257dff, rgba(37, 125, 255, 0.1));
}

.decoration-line--short {
  @apply flex-none w-3;
}

.decoration-line--center {
  @apply flex-1 max-w-[180px] h-[2px];
  background: linear-gradient(90deg, transparent, #50e3c2, transparent);
}

.decoration-line--thin {
  @apply flex-1 h-[1px];
}

.decoration-vline {
  @apply w-[2px] h-full;
  background: linear-gradient(180deg, #257dff, rgba(37, 125, 255, 0.1));
}

.reverse .decoration-vline {
  background: linear-gradient(0deg, #257dff, rgba(37, 125, 255, 0.1));
}

.decoration-triangle {
  @apply w-0 h-0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-bottom: 8px solid #257dff;
}

.decoration-dot {
  @apply w-[6px] h-[6px] rounded-full bg-[#257dff];
  box-shadow: 0 0 6px #257dff;
}

.decoration-dot--green {
  @apply bg-[#50e3c2];
  box-shadow: 0 0 8px #50e3c2;
}

.decoration-diamond {
  @apply w-[14px] h-[14px] border-2 border-[#257dff];
  transform: rotate(45deg);
  box-shadow: 0 0 10px rgba(37, 125, 255, 0.6);
}

.decoration-block {
  @apply w-2 h-[5px] bg-[#257dff];
  box-shadow: 0 0 8px #257dff;
}

.decoration-block--center {
  @apply w-10 h-[2px] bg-[rgba(37,125,255,0.5)];
  box-shadow: none;
}
</style>
