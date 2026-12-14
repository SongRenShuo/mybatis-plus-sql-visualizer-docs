<template>
  <Teleport to="body">
    <div
      class="ui-lb-mask"
      role="dialog"
      aria-modal="true"
      :aria-label="closeLabel"
      @mousedown.self="close"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <button ref="closeBtn" type="button" class="ui-lb-close" :aria-label="closeLabel" :title="closeLabel" @click="close">
        ×
      </button>

      <button
        v-if="items.length > 1"
        type="button"
        class="ui-lb-nav ui-lb-prev"
        :aria-label="prevLabel"
        :title="prevLabel"
        @click="step(-1)"
      >
        ‹
      </button>

      <figure class="ui-lb-figure">
        <img :src="current.src" :alt="current.alt || ''" class="ui-lb-img" />
        <figcaption v-if="items.length > 1" class="ui-lb-counter">{{ index + 1 }} / {{ items.length }}</figcaption>
      </figure>

      <button
        v-if="items.length > 1"
        type="button"
        class="ui-lb-nav ui-lb-next"
        :aria-label="nextLabel"
        :title="nextLabel"
        @click="step(1)"
      >
        ›
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
/**
 * 站内图片查看器（灯箱）：与管理后台附件「查看大图」同口径。
 *
 * 为什么不直接开新标签页：顶层导航按响应 Content-Type 渲染，类型一旦错就把图片
 * 显示成乱码（2026-12-14 FR-0053 在管理后台踩过一次）；`<img>` 不看 MIME，
 * 站内查看器天然免疫，也不再产生「另存为 UUID 文件名」。
 *
 * 交互：遮罩点击 / × / Esc 关闭；多张时左右方向键或两侧箭头切换（首尾循环）。
 * 层级压过需求池抽屉（1000/1001）与下拉浮层（1090/1091），走 2000。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    items: { src: string; alt?: string }[]
    startIndex?: number
    closeLabel?: string
    prevLabel?: string
    nextLabel?: string
  }>(),
  { startIndex: 0, closeLabel: '关闭', prevLabel: '上一张', nextLabel: '下一张' }
)

const emit = defineEmits<{
  (e: 'close'): void
}>()

const maxIndex = Math.max(props.items.length - 1, 0)
const index = ref(Math.min(Math.max(props.startIndex, 0), maxIndex))
const current = computed(() => props.items[index.value] || { src: '', alt: '' })

const closeBtn = ref<HTMLButtonElement | null>(null)

function close() {
  emit('close')
}

function step(delta: number) {
  const n = props.items.length
  if (n < 2) return
  index.value = (index.value + delta + n) % n
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

/* ---- 触屏左右滑动切换 ----
   阈值 40px，且横向位移要明显大于纵向（1.5 倍），否则把纵向滑动让给页面滚动；
   只认单指，双指（缩放意图）直接忽略。 */
const SWIPE_MIN_X = 40
let touchStartX = 0
let touchStartY = 0

function onTouchStart(event: TouchEvent) {
  if (props.items.length < 2 || event.touches.length !== 1) return
  touchStartX = event.touches[0].clientX
  touchStartY = event.touches[0].clientY
}

function onTouchEnd(event: TouchEvent) {
  if (props.items.length < 2) return
  const touch = event.changedTouches[0]
  if (!touch) return
  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY
  if (Math.abs(dx) < SWIPE_MIN_X || Math.abs(dx) < Math.abs(dy) * 1.5) return
  step(dx < 0 ? 1 : -1)
}

/** 关闭时还原打开前的 overflow（抽屉/弹窗可能已锁过，别一律清成 ''） */
let prevOverflow = ''

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  prevOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  /* 页面级 Esc（FeedbackPage）与灯箱同刻收到按键：用 html 标记声明「灯箱开着」，
     否则一次 Esc 会把详情抽屉和灯箱一起关掉 */
  document.documentElement.classList.add('ilb-open')
  closeBtn.value?.focus({ preventScroll: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.style.overflow = prevOverflow
  document.documentElement.classList.remove('ilb-open')
})
</script>

<style scoped>
.ui-lb-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.86);
}

.ui-lb-figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  max-width: calc(100vw - 8rem);
}

.ui-lb-img {
  max-width: 100%;
  max-height: 86vh;
  object-fit: contain;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.55);
}

.ui-lb-counter {
  font-size: 0.8125rem;
  color: rgba(255, 255, 255, 0.75);
  font-variant-numeric: tabular-nums;
}

.ui-lb-close,
.ui-lb-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
  cursor: pointer;
  transition: background 0.15s ease, opacity 0.15s ease;
}

.ui-lb-close:hover,
.ui-lb-nav:hover {
  background: rgba(255, 255, 255, 0.24);
}

.ui-lb-close:focus-visible,
.ui-lb-nav:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.ui-lb-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  font-size: 1.375rem;
  line-height: 1;
}

.ui-lb-nav {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  font-size: 1.5rem;
  line-height: 1;
}

@media (max-width: 640px) {
  .ui-lb-mask {
    padding: 0.5rem;
    gap: 0.25rem;
  }

  .ui-lb-figure {
    max-width: calc(100vw - 5rem);
  }

  .ui-lb-img {
    max-height: 76vh;
  }

  .ui-lb-nav {
    width: 2rem;
    height: 2rem;
    font-size: 1.25rem;
  }
}
</style>
