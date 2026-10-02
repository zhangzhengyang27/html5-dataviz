<template>
  <div
    class="datav-border-box relative w-full h-full overflow-hidden"
    :class="props.type === 13 ? 'datav-border-box--type13' : 'datav-border-box--type12'"
  >
    <!-- 背景 -->
    <div class="datav-border-box__bg absolute inset-0" />

    <!-- 边框 -->
    <div class="datav-border-box__border absolute inset-0 pointer-events-none" />

    <!-- Type 12: 四角装饰 -->
    <div v-if="props.type === 12" class="absolute inset-0 pointer-events-none">
      <!-- 左上角 -->
      <div class="corner corner--tl">
        <div class="corner__h" />
        <div class="corner__v" />
        <div class="corner__dot" />
      </div>
      <!-- 右上角 -->
      <div class="corner corner--tr">
        <div class="corner__h" />
        <div class="corner__v" />
        <div class="corner__dot" />
      </div>
      <!-- 左下角 -->
      <div class="corner corner--bl">
        <div class="corner__h" />
        <div class="corner__v" />
        <div class="corner__dot" />
      </div>
      <!-- 右下角 -->
      <div class="corner corner--br">
        <div class="corner__h" />
        <div class="corner__v" />
        <div class="corner__dot" />
      </div>
    </div>

    <!-- Type 13: 上下光条 -->
    <div v-if="props.type === 13" class="absolute inset-0 pointer-events-none">
      <div class="cap cap--top" />
      <div class="cap cap--bottom" />
    </div>

    <!-- 内容区域 -->
    <div class="datav-border-box__content relative w-full h-full p-4">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  type: 12 | 13 | '12' | '13'
}>()
</script>

<style scoped>
/* 背景 */
.datav-border-box__bg {
  background: linear-gradient(
    135deg,
    rgba(15, 23, 50, 0.85) 0%,
    rgba(10, 18, 40, 0.9) 50%,
    rgba(15, 23, 50, 0.85) 100%
  );
  backdrop-filter: blur(8px);
}

/* 边框 */
.datav-border-box__border {
  border: 1px solid rgba(37, 125, 255, 0.2);
  box-shadow:
    inset 0 0 30px rgba(37, 125, 255, 0.05),
    0 0 15px rgba(37, 125, 255, 0.03);
}

.datav-border-box--type13 .datav-border-box__border {
  border-left-color: rgba(37, 125, 255, 0.12);
  border-right-color: rgba(37, 125, 255, 0.12);
  box-shadow: inset 0 0 30px rgba(37, 125, 255, 0.03);
}

/* 四角装饰 */
.corner {
  position: absolute;
  width: 20px;
  height: 20px;
}

.corner--tl {
  top: -1px;
  left: -1px;
}
.corner--tr {
  top: -1px;
  right: -1px;
}
.corner--bl {
  bottom: -1px;
  left: -1px;
}
.corner--br {
  bottom: -1px;
  right: -1px;
}

.corner__h {
  position: absolute;
  height: 2px;
  width: 20px;
  background: linear-gradient(90deg, #257dff, #00d4ff);
  box-shadow: 0 0 6px rgba(37, 125, 255, 0.6);
}

.corner__v {
  position: absolute;
  width: 2px;
  height: 20px;
  background: linear-gradient(180deg, #257dff, #00d4ff);
  box-shadow: 0 0 6px rgba(37, 125, 255, 0.6);
}

.corner__dot {
  position: absolute;
  width: 4px;
  height: 4px;
  background: #00d4ff;
  border-radius: 50%;
  box-shadow: 0 0 8px #00d4ff;
}

/* 左上 */
.corner--tl .corner__h {
  top: 0;
  left: 0;
}
.corner--tl .corner__v {
  top: 0;
  left: 0;
}
.corner--tl .corner__dot {
  top: 0;
  left: 0;
}

/* 右上 */
.corner--tr .corner__h {
  top: 0;
  right: 0;
  background: linear-gradient(90deg, #00d4ff, #257dff);
}
.corner--tr .corner__v {
  top: 0;
  right: 0;
}
.corner--tr .corner__dot {
  top: 0;
  right: 0;
}

/* 左下 */
.corner--bl .corner__h {
  bottom: 0;
  left: 0;
  background: linear-gradient(90deg, #257dff, #00d4ff);
}
.corner--bl .corner__v {
  bottom: 0;
  left: 0;
  background: linear-gradient(180deg, #00d4ff, #257dff);
}
.corner--bl .corner__dot {
  bottom: 0;
  left: 0;
}

/* 右下 */
.corner--br .corner__h {
  bottom: 0;
  right: 0;
  background: linear-gradient(90deg, #00d4ff, #257dff);
}
.corner--br .corner__v {
  bottom: 0;
  right: 0;
  background: linear-gradient(180deg, #00d4ff, #257dff);
}
.corner--br .corner__dot {
  bottom: 0;
  right: 0;
}

/* 上下光条 */
.cap {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    #257dff 20%,
    #00d4ff 50%,
    #257dff 80%,
    transparent
  );
  box-shadow: 0 0 10px rgba(37, 125, 255, 0.4);
}

.cap--top {
  top: -1px;
}
.cap--bottom {
  bottom: -1px;
}
</style>
