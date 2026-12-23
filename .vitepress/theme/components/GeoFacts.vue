<script setup lang="ts">
// GEO 引用友好元信息带：H1 下（或首屏 GIF 后）的紧凑硬事实短句，无底色无边框
defineProps<{
  facts: { id: string; text: string }[]
}>()
</script>

<template>
  <div id="facts" class="geo-facts">
    <span v-for="fact in facts" :id="fact.id" :key="fact.id" class="geo-fact">
      <span class="geo-fact-dot" aria-hidden="true" />
      {{ fact.text }}
    </span>
  </div>
</template>

<style scoped>
.geo-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin: 8px 0 0;
  padding: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--vp-c-text-2, #476285);
}

.geo-fact {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
}

.geo-fact-dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #2e6ae0;
}
</style>
