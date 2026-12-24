<script setup>
// 卡片数据来自中英首页宣传点唯一数据源（改文案只改 data/homeHighlights.js）；
// 按当前 locale 选中文 coolCards 或英文 enCoolCards，两者逐项对应
import { computed } from 'vue'
import { coolCards, enCoolCards } from '../../data/homeHighlights.js'
import { useHomeContent } from '../../composables/useHomeContent'

const { isEnglish, c } = useHomeContent()
const cards = computed(() => (isEnglish.value ? enCoolCards : coolCards))
</script>

<template>
  <section id="sec-features" class="more-features-section">
    <div class="container">
      <div class="more-features-header mp-reveal">
        <span class="section-eyebrow">{{ c.features.eyebrow }}</span>
        <div class="more-features-badge">{{ c.features.badge }}</div>
        <h2 class="section-title">
          {{ c.features.titlePrefix }}<span class="features-title-accent">{{ c.features.titleAccent }}</span>
        </h2>
        <p class="section-description">
          {{ c.features.description }}
        </p>
      </div>

      <div class="features-grid">
        <a
          v-for="(card, index) in cards"
          :key="index"
          :href="card.link"
          class="feature-card mp-reveal"
          :aria-label="card.title"
          :style="{ '--mp-reveal-delay': `${(index % 3) * 80}ms` }"
        >
          <div class="feature-icon" :class="card.color">
            <svg v-if="card.icon === 'code'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z"/>
            </svg>
            <svg v-else-if="card.icon === 'gauge'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.34-.87-2.57-2.49-2.97V5H10.9v1.69c-1.51.32-2.72 1.3-2.72 2.81 0 1.79 1.49 2.69 3.66 3.21 1.95.46 2.34 1.15 2.34 1.87 0 .53-.39 1.39-2.1 1.39-1.6 0-2.23-.72-2.32-1.64H8.04c.1 1.7 1.36 2.66 2.86 2.97V19h2.34v-1.67c1.52-.29 2.72-1.16 2.73-2.77-.01-2.2-1.9-2.96-3.66-3.42z"/>
            </svg>
            <svg v-else-if="card.icon === 'bulb'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/>
            </svg>
            <svg v-else-if="card.icon === 'cog'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
            </svg>
            <svg v-else-if="card.icon === 'shield'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M12 2L4 5v6c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.06 13.54L7.4 12l1.41-1.41 2.13 2.12 4.24-4.24L16.6 9.9l-5.66 5.65z"/>
            </svg>
            <svg v-else-if="card.icon === 'history'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/>
            </svg>
            <svg v-else-if="card.icon === 'timer'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4a9 9 0 1 0 9 9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>
            </svg>
            <svg v-else-if="card.icon === 'target'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
            </svg>
            <svg v-else-if="card.icon === 'swap'" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z"/>
            </svg>
          </div>
          <h3 class="feature-card-title">{{ card.title }}</h3>
          <p class="feature-card-claim">{{ card.claim }}</p>
          <p class="feature-card-tags hud-label">{{ card.tags.join(' · ') }}</p>
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.more-features-section {
  padding: 5rem 0;
}

.more-features-header {
  text-align: center;
  max-width: 48rem;
  margin: 0 auto 4rem;
}

.more-features-badge {
  display: inline-block;
  padding: 0.5rem 1rem;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 600;
  margin-bottom: 1.5rem;
  background-color: var(--primary-color);
  color: #ffffff;
}

.section-title {
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  margin-bottom: 1.5rem;
}

@media (min-width: 768px) {
  .section-title {
    font-size: 3rem;
  }
}

.features-title-accent {
  color: var(--primary-color);
}

.section-description {
  font-size: 1.125rem;
  color: var(--feature-text);
  line-height: 1.75;
}

/* 发丝网格：gap 只留 1px，容器底色透上来就是分隔线，卡片自身背景把线盖住。
   比给每张卡画 border 省一半代码，也不会有相邻卡 border 叠加成 2px 的问题。 */
.features-grid {
  display: grid;
  gap: 1px;
  max-width: 72rem;
  margin: 0 auto;
  background-color: var(--line-color);
}

@media (min-width: 768px) {
  .features-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* 整卡是链接：锚点默认带下划线与蓝色文字，这里复位成卡片原有的文本外观；
   悬停上浮 + 标题转品牌色，给出「可点」的暗示，不额外加「查看文档」文案。
   圆角归零：1px 网格里相邻卡的圆角会在四角露出容器底色，形成四个小缺口；
   悬停时的圆角保留，让上浮的卡有独立的形体。
   position: relative 是 z-index 生效的前提——悬停上浮会压住相邻卡的 1px 边线，
   抬到上一层后阴影与边线都完整。 */
.feature-card {
  position: relative;
  display: block;
  text-decoration: none;
  color: inherit;
  background-color: var(--bg-primary);
  padding: 2rem 1.75rem;
  transition: all 0.4s;
}

.feature-card:hover {
  z-index: 1;
  border-radius: 0.75rem;
  /* 暗色下黑色阴影几乎不可见，描一圈 --line-color 把上浮的卡从底色里拎出来 */
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 0 0 1px var(--line-color);
  transform: translateY(-2px);
}

.feature-card:hover .feature-card-title {
  color: var(--primary-color);
}

/* 保留 outline 作为键盘焦点标识：1px 网格下改用 2px 内描边。
   原来 3px 外扩会压到相邻卡的边线，而网格没有容纳外扩的空间。 */
.feature-card:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--primary-color);
}

.feature-icon {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.feature-icon svg {
  font-size: 1.5rem;
}

.feature-icon.purple { background-color: #ede9fe; }
.feature-icon.purple svg { color: var(--primary-color); }

.feature-icon.blue { background-color: #dbeafe; }
.feature-icon.blue svg { color: #2563eb; }

.feature-icon.green { background-color: #d1fae5; }
.feature-icon.green svg { color: #10b981; }

.feature-icon.yellow { background-color: #fef3c7; }
.feature-icon.yellow svg { color: #f59e0b; }

.feature-icon.orange { background-color: #ffedd5; }
.feature-icon.orange svg { color: #f97316; }

.feature-icon.indigo { background-color: #e0e7ff; }
.feature-icon.indigo svg { color: var(--primary-color); }

.feature-icon.teal { background-color: #ccfbf1; }
.feature-icon.teal svg { color: #0d9488; }

.feature-icon.rose { background-color: #ffe4e6; }
.feature-icon.rose svg { color: #e11d48; }

.feature-icon.fuchsia { background-color: #fae8ff; }
.feature-icon.fuchsia svg { color: #c026d3; }

:global(.dark) .feature-icon.purple { background-color: rgba(139, 92, 246, 0.16); }
:global(.dark) .feature-icon.blue { background-color: rgba(37, 99, 235, 0.16); }
:global(.dark) .feature-icon.green { background-color: rgba(16, 185, 129, 0.16); }
:global(.dark) .feature-icon.yellow { background-color: rgba(245, 158, 11, 0.16); }
:global(.dark) .feature-icon.orange { background-color: rgba(249, 115, 22, 0.16); }
:global(.dark) .feature-icon.indigo { background-color: rgba(99, 102, 241, 0.16); }
:global(.dark) .feature-icon.teal { background-color: rgba(20, 184, 166, 0.16); }
:global(.dark) .feature-icon.rose { background-color: rgba(244, 63, 94, 0.16); }
:global(.dark) .feature-icon.fuchsia { background-color: rgba(217, 70, 239, 0.16); }
:global(.dark) .feature-icon.blue svg { color: #60a5fa; }
:global(.dark) .feature-icon.green svg { color: #34d399; }
:global(.dark) .feature-icon.yellow svg { color: #fbbf24; }
:global(.dark) .feature-icon.orange svg { color: #fb923c; }
:global(.dark) .feature-icon.teal svg { color: #2dd4bf; }
:global(.dark) .feature-icon.rose svg { color: #fb7185; }
:global(.dark) .feature-icon.fuchsia svg { color: #e879f9; }

.feature-card-title {
  font-size: 1.25rem;
  font-weight: bold;
  margin-bottom: 0.75rem;
  color: var(--text-primary);
  transition: color 0.2s;
}

/* 一句话主张：卡片里唯一的叙述性文字，长度按 20 字（英文 55 字符）控住，
   九张卡因此都落在两行以内，卡片高度不再参差 */
.feature-card-claim {
  color: var(--feature-text);
  line-height: 1.75;
  margin: 0 0 1rem;
  /* 留出两行高度，短句卡片与长句卡片底部对齐 */
  min-height: 3.5em;
}

/* 能力点：顿号分隔的纯文本行，不用胶囊/底色（用户对「AI 味」的判定里，
   自创胶囊块是明确的一条）。用文本流而不是 flex 子项——flex 每个标签都
   自带边界空间，英文长标签因此更容易提前折行。留两行高度对齐卡片底部。 */
.feature-card-tags {
  min-height: 3.5em;
  margin: 0;
  line-height: 1.75;
  /* .hud-label 的 0.12em 字距在这里会把最长的一条标签（「CRUD 一键生成 ·
     真实 EXPLAIN · MCP 12 工具」）撑到换行，末行只剩一个「具」字。
     实测 0.08em 是不换行的最大档，标签的「标签感」仍靠字距 + 等宽 + 字重承担。 */
  letter-spacing: 0.08em;
}

/* 标签行在窄列里要换回比例字体：等宽字体每个字符同宽，标签普遍比卡片可用
   宽度长，一换行就破版。实测（卡宽 306px）等宽 2 行、比例 1 行，与改造前基线一致。

   分两档处理：
   - 英文（任何视口）：英文标签比中文长一倍以上，始终需要比例字体。
   - 中文（仅窄屏）：中文每字本就等宽，等宽字体不额外增加宽度，桌面三列放得下，
     保持等宽可让「中英混排时字宽节奏一致」的设计意图成立；但窄屏单列时
     卡片变窄，等宽 + 0.08em 字距会撑破（实测 9 张卡 5 张换行），故收窄屏才换。 */
html[lang^='en'] .feature-card-tags {
  font-family: var(--vp-font-family-base, ui-sans-serif, system-ui, sans-serif);
  letter-spacing: normal;
}

@media (max-width: 767px) {
  html[lang^='zh'] .feature-card-tags {
    font-family: var(--vp-font-family-base, ui-sans-serif, system-ui, sans-serif);
    letter-spacing: normal;
  }
}
</style>
