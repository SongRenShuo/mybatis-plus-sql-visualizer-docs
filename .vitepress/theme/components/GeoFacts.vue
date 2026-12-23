<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import { GEO_FACTS } from '../../data/geo-facts.mjs'

// GEO 引用友好元信息带：H1 下（或首屏 GIF 后）的紧凑硬事实短句，无底色无边框
// 单一数据源按路由自动匹配；兼容 md 仍传 facts prop 的旧写法（忽略即可）
defineProps<{
  facts?: { id: string; text: string }[]
}>()

const route = useRoute()
const geoFacts = computed(() => {
  // SSR 与客户端都有 relativePath，优先用它避开 cleanUrls 尾斜杠差异
  const relative = route.data?.relativePath
  if (relative) {
    const fromMd = '/' + relative.replace(/\.md$/, '')
    const key = fromMd.endsWith('/index') ? fromMd.slice(0, -5) : fromMd
    return GEO_FACTS[key] ?? GEO_FACTS[key.replace(/\/$/, '')] ?? []
  }
  const path = route.path || ''
  return GEO_FACTS[path] ?? GEO_FACTS[path.replace(/\/$/, '')] ?? []
})
</script>

<template>
  <div v-if="geoFacts.length" id="facts" class="geo-facts">
    <span v-for="fact in geoFacts" :id="fact.id" :key="fact.id" class="geo-fact">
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
