<script setup lang="ts">
import { computed } from 'vue'
import { useDevBoard } from '../../composables/useDevBoard'
import UiButton from '../ui/UiButton.vue'
import UiStat from '../ui/UiStat.vue'
import {
  formatDateTime,
  formatDuration,
  formatShortDateTime,
  safeHref,
  stageMeta,
  t,
  type Locale,
  type LiveRun,
  type LiveStep,
  type ReleaseCard
} from './devBoard'

const props = withDefaults(defineProps<{ locale?: Locale }>(), { locale: 'zh' })
const locale = computed<Locale>(() => (props.locale === 'en' ? 'en' : 'zh'))
const { data, stale, failureReason, lastSampledAt, pollingSec } = useDevBoard()

const sitePrefix = computed(() => (locale.value === 'en' ? '/en' : ''))
const roadmapHref = computed(() => `${sitePrefix.value}/about/roadmap`)
const changelogHref = computed(() => `${sitePrefix.value}/about/changelog`)
const feedbackHref = computed(() => `${sitePrefix.value}/about/feedback`)

const ciStateText = computed(() => {
  const s = data.value.ci.state
  if (s === 'in_progress') return t('ciRunning', locale.value)
  if (s === 'failure') return t('ciFailed', locale.value)
  return t('ciPassed', locale.value)
})
const ciStateClass = computed(() => {
  const s = data.value.ci.state
  return s === 'in_progress' ? 'running' : s === 'failure' ? 'failed' : 'passed'
})
const ciDotColor = computed(() => {
  const s = data.value.ci.state
  return s === 'in_progress' ? '#3b82f6' : s === 'failure' ? '#ef4444' : '#10b981'
})
const staleDetail = computed(() =>
  failureReason.value === 'upstream' ? t('staleUpstream', locale.value) : t('staleNetwork', locale.value)
)
const sampledLabel = computed(() => formatDateTime(lastSampledAt.value, locale.value))

const stageDistribution = computed(() => {
  const counts = new Map<string, number>()
  for (const item of data.value.inDevelopment) {
    const label = stageMeta(item.stage, locale.value).label
    counts.set(label, (counts.get(label) || 0) + 1)
  }
  return [...counts.entries()].map(([label, count]) => `${label} ${count}`).join(' · ')
})

function runConclusionText(conclusion: string): string {
  if (conclusion === 'success') return t('ciSuccess', locale.value)
  if (conclusion === 'failure') return t('ciFailure', locale.value)
  return t('ciSuperseded', locale.value)
}

function runInfo(run: { createdAt: string; durationSec: number; releaseVersion?: string }, conclusion: string): string {
  const parts: string[] = []
  if (run.createdAt) parts.push(formatShortDateTime(run.createdAt, locale.value))
  const dur = formatDuration(run.durationSec, locale.value)
  if (dur) parts.push(dur)
  if (run.releaseVersion) parts.push(`${t('ciCorresponding', locale.value)} ${run.releaseVersion}`)
  if (parts.length === 0 && conclusion === 'superseded') parts.push(t('ciSupersededHint', locale.value))
  return parts.join(' · ')
}

function versionSub(card: ReleaseCard | null): string {
  if (!card) return t('empty', locale.value)
  const parts: string[] = []
  if (card.publishedAt) parts.push(`${t('releasedAt', locale.value)} ${formatShortDateTime(card.publishedAt, locale.value)}`)
  if (card.ideCompat) parts.push(`${t('ideCompat', locale.value)} ${card.ideCompat.replace('-', '–')}`)
  else parts.push(t('betaHint', locale.value))
  return parts.join(' · ')
}

function releaseHref(item: { releaseUrl?: string; marketplaceUrl?: string }): string {
  return safeHref(item.releaseUrl || item.marketplaceUrl)
}

function displaySteps(live: LiveRun): LiveStep[] {
  if (live.steps?.length) return live.steps
  const steps: LiveStep[] = []
  const done = Math.max(0, live.currentStep.done)
  const total = Math.max(done + 1, live.currentStep.total)
  if (done > 0) {
    steps.push({
      name: locale.value === 'en' ? `${done} steps done` : `已完成 ${done} 步`,
      state: 'done'
    })
  }
  steps.push({
    name: live.currentStep.name || (locale.value === 'en' ? 'Running step' : '运行中步骤'),
    state: 'running'
  })
  const remaining = total - done - 1
  if (remaining > 0) {
    steps.push({
      name: locale.value === 'en' ? `${remaining} steps pending` : `剩余 ${remaining} 步待执行`,
      state: 'pending'
    })
  }
  return steps
}
</script>

<template>
  <div class="dev-board-page">
    <header class="db-hero">
      <p class="ui-eyebrow">{{ t('heroEyebrow', locale) }}</p>
      <h1 class="db-hero-title">{{ t('title', locale) }}</h1>
      <p class="db-hero-sub">{{ t('lead', locale) }}</p>

      <div class="db-disclaimer" role="note">
        <span class="db-disclaimer-icon" aria-hidden="true">ⓘ</span>
        <p>{{ t('disclaimerTitle', locale) }} {{ t('disclaimerBody', locale) }}</p>
      </div>

      <div class="db-hero-actions">
        <UiButton variant="primary" :href="roadmapHref">{{ t('roadmapLink', locale) }}</UiButton>
        <UiButton variant="outline" :href="changelogHref">{{ t('changelogLink', locale) }}</UiButton>
        <UiButton variant="outline" :href="feedbackHref">{{ t('feedbackLink', locale) }}</UiButton>
      </div>

      <div v-if="stale" class="db-stale" role="status">
        <span class="db-stale-dot" aria-hidden="true"></span>
        <p>
          <b>{{ t('staleTitle', locale) }}</b> · {{ staleDetail }}
          <span class="db-stale-time">{{ t('lastSampled', locale) }}：{{ sampledLabel }}</span>
        </p>
      </div>

      <div class="db-stats" role="group" :aria-label="t('title', locale)">
        <UiStat
          :value="data.latestStable?.version || t('empty', locale)"
          :label="t('latestStable', locale)"
          :hint="versionSub(data.latestStable)"
          dot="#10b981"
        />
        <UiStat
          :value="data.latestBeta?.version || t('empty', locale)"
          :label="t('latestBeta', locale)"
          :hint="versionSub(data.latestBeta)"
          dot="#f59e0b"
        />
        <UiStat
          :value="`${data.inDevelopment.length} ${t('itemsUnit', locale)}`"
          :label="t('inProgressDirections', locale)"
          :hint="stageDistribution || t('empty', locale)"
          dot="#3b82f6"
        />
        <UiStat
          class="db-stat-status"
          :value="ciStateText"
          :label="t('ciChecked', locale)"
          :hint="formatDateTime(data.ci.checkedAt, locale)"
          :dot="ciDotColor"
        />
      </div>
    </header>

    <main class="db-main">
      <div class="db-top-grid">
        <section class="db-section">
          <div class="db-sec-head">
            <h2>{{ t('ciTitle', locale) }}</h2>
            <p class="db-sec-sub">{{ t('ciMeta', locale) }}</p>
          </div>
          <div class="db-ci-box ui-card">
            <div class="db-ci-top">
              <span class="db-ci-state" :class="ciStateClass">
                <span class="db-s-dot" aria-hidden="true"></span>{{ ciStateText }}
              </span>
              <span class="db-ci-sub">{{ t('ciChecked', locale) }} {{ formatDateTime(data.ci.checkedAt, locale) }}</span>
            </div>

            <div class="db-ci-rows">
              <div
                v-for="(run, idx) in data.ci.recentRuns"
                :key="`${run.name}-${idx}`"
                class="db-ci-row"
              >
                <div class="db-ci-row-main">
                  <span class="db-ci-nm">{{ run.name }}</span>
                  <span
                    class="db-ci-st"
                    :class="{ ok: run.conclusion === 'success', fail: run.conclusion === 'failure', cancel: run.conclusion === 'superseded' }"
                  >{{ runConclusionText(run.conclusion) }}</span>
                </div>
                <span class="db-ci-tm">{{ runInfo(run, run.conclusion) }}</span>
              </div>
              <div v-if="!data.ci.recentRuns.length" class="db-ci-row">{{ t('empty', locale) }}</div>
            </div>

            <div v-if="data.ci.liveRun" class="db-ci-live">
              <div class="db-live-head">
                <span class="db-spin" aria-hidden="true"></span>
                <b>{{ t('ciLiveTitle', locale) }} · {{ data.ci.liveRun.name }}</b>
                <span class="db-live-meta">
                  {{ data.ci.liveRun.doneJobs }}/{{ data.ci.liveRun.totalJobs }} {{ t('ciLiveJobs', locale) }}
                  · {{ t('ciLiveStep', locale) }} {{ data.ci.liveRun.currentStep.done }}/{{ data.ci.liveRun.currentStep.total }}
                  · {{ t('ciLiveElapsed', locale) }} {{ formatDuration(data.ci.liveRun.elapsedSec, locale) }}
                  · {{ t('ciLivePolling', locale) }}
                </span>
              </div>
              <div class="db-steps">
                <template v-for="(step, idx) in displaySteps(data.ci.liveRun)" :key="`${step.name}-${idx}`">
                  <span v-if="idx > 0" class="db-step-line" aria-hidden="true"></span>
                  <span class="db-step" :class="step.state === 'done' ? 'done' : step.state === 'running' ? 'now' : 'todo'">
                    {{ step.state === 'done' ? '✓' : step.state === 'running' ? '◌' : '○' }} {{ step.name }}
                  </span>
                </template>
              </div>
            </div>

            <p class="db-ci-note">{{ t('ciNote', locale) }}</p>
          </div>
        </section>

        <section class="db-section">
          <div class="db-sec-head">
            <h2>{{ t('releasesTitle', locale) }}</h2>
            <p class="db-sec-sub">{{ t('releasesMeta', locale) }}</p>
          </div>
          <div class="db-timeline-box ui-card">
            <div class="db-timeline">
              <div
                v-for="(rel, idx) in data.recentReleases"
                :key="`${rel.version}-${idx}`"
                class="db-tl-item"
                :class="rel.channel === 'beta' ? 'beta' : 'stable'"
              >
                <div class="db-tl-top">
                  <span class="db-tl-ver">{{ rel.version }}</span>
                  <span class="db-badge" :class="rel.channel === 'beta' ? 'beta' : 'stable'">
                    {{ rel.channel === 'beta' ? t('betaRelease', locale) : t('stableRelease', locale) }}
                  </span>
                  <span class="db-tl-date">{{ formatShortDateTime(rel.publishedAt, locale) }}</span>
                </div>
                <ul v-if="rel.notes.length" class="db-tl-notes">
                  <li v-for="(note, nIdx) in rel.notes" :key="`${rel.version}-note-${nIdx}`">{{ note }}</li>
                </ul>
                <a
                  v-if="releaseHref(rel)"
                  class="db-tl-link"
                  :href="releaseHref(rel)"
                  target="_blank"
                  rel="noopener noreferrer"
                >{{ rel.channel === 'beta' ? t('betaLink', locale) : t('releaseLink', locale) }}</a>
              </div>
              <p v-if="!data.recentReleases.length" class="db-empty">{{ t('empty', locale) }}</p>
            </div>
          </div>
        </section>
      </div>

      <section class="db-section db-dev-section">
        <div class="db-sec-head">
          <h2>{{ t('devTitle', locale) }}</h2>
          <p class="db-sec-sub">{{ t('devMeta', locale) }}</p>
        </div>
        <div class="db-dev-grid">
          <div v-for="(item, idx) in data.inDevelopment" :key="`${item.topic}-${idx}`" class="db-dev-card ui-card">
            <div class="db-dev-top">
              <span class="db-dev-name">{{ item.topic }}</span>
              <span class="db-badge" :class="stageMeta(item.stage, locale).cls">{{ stageMeta(item.stage, locale).label }}</span>
            </div>
            <p class="db-dev-desc">{{ item.summary }}</p>
            <div class="db-dev-foot">
              <span>{{ item.window === '暂无 ETA' ? t('noEta', locale) : (item.window || t('noEta', locale)) }}</span>
              <span>{{ t('lastUpdated', locale) }} {{ formatShortDateTime(item.updatedAt, locale) }}</span>
            </div>
          </div>
        </div>
        <p v-if="!data.inDevelopment.length" class="db-empty">{{ t('empty', locale) }}</p>
      </section>

      <div class="db-sync-bar">
        <span class="db-sync-dot" :class="{ stale }" aria-hidden="true"></span>
        <span>{{ stale ? t('syncStale', locale) : t('syncNormal', locale) }}</span>
        <span>· {{ t('lastSampled', locale) }} {{ sampledLabel }}</span>
        <span>· {{ t('syncCache', locale) }}</span>
        <span>· {{ t('ciChecked', locale) }} {{ data.ci.state }}（{{ pollingSec }}s）</span>
        <span>· {{ t('roadmapPrefix', locale) }} <a class="db-tl-link" :href="roadmapHref">{{ t('roadmapLink', locale) }}</a></span>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* 独立全宽页：与 Bug 悬赏页同一套 UI token / 留白节奏 / 卡片口径，
   语义色按明暗模式映射，不另起样式体系 */
.dev-board-page {
  --db-green-fg: #15803d;
  --db-green-bg: color-mix(in srgb, #22c55e 12%, var(--ui-surface));
  --db-green-bd: color-mix(in srgb, #22c55e 38%, var(--ui-border));
  --db-amber-fg: #b45309;
  --db-amber-bg: color-mix(in srgb, #f59e0b 10%, var(--ui-surface));
  --db-amber-bd: color-mix(in srgb, #f59e0b 40%, var(--ui-border));
  --db-red-fg: #b91c1c;
  --db-red-bg: color-mix(in srgb, #ef4444 10%, var(--ui-surface));
  --db-info-fg: #1e40af;
  --db-info-bg: color-mix(in srgb, #2e6ae0 8%, var(--ui-surface));
  --db-info-bd: color-mix(in srgb, #2e6ae0 30%, var(--ui-border));

  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem 24px 3rem;
  color: var(--ui-fg);
  font-size: 14px;
  line-height: 1.6;
}

.dark .dev-board-page {
  --db-green-fg: #6ee7b7;
  --db-amber-fg: #fcd34d;
  --db-red-fg: #fca5a5;
  --db-info-fg: #93c5fd;
}

.dev-board-page * { box-sizing: border-box; }

/* VitePress 只在 ≥960 给 .VPPage 加 64px 顶部偏移；更窄时补出导航高度 */
@media (max-width: 959px) {
  .dev-board-page { padding-top: calc(var(--vp-nav-height) + 20px); }
}

/* ---------- Hero ---------- */
.db-hero {
  padding: 2.25rem 0 0.5rem;
  text-align: center;
}

.db-hero-title {
  margin: 12px 0 0.75rem;
  border: none;
  padding: 0;
  font-size: clamp(2rem, 5vw, 2.75rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--ui-fg);
}

.db-hero-sub {
  max-width: 680px;
  margin: 0 auto;
  color: var(--ui-fg-soft);
  font-size: 15px;
  line-height: 1.75;
}

.db-disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  max-width: 780px;
  margin: 18px auto 0;
  padding: 10px 14px;
  border: 1px solid var(--db-info-bd);
  border-radius: var(--ui-radius-field);
  background: var(--db-info-bg);
  color: var(--ui-fg-soft);
  font-size: 12px;
  line-height: 1.7;
  text-align: left;
}

.db-disclaimer p { margin: 0; }
.db-disclaimer b { color: var(--db-info-fg); font-weight: 600; }
.db-disclaimer-icon { flex: 0 0 auto; color: var(--db-info-fg); font-size: 14px; }

.db-hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.db-stale {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  max-width: 780px;
  margin: 16px auto 0;
  padding: 10px 14px;
  border: 1px solid var(--db-amber-bd);
  border-left: 3px solid #f59e0b;
  border-radius: var(--ui-radius-field);
  background: var(--db-amber-bg);
  color: var(--db-amber-fg);
  font-size: 12px;
  line-height: 1.7;
  text-align: left;
}

.db-stale p { margin: 0; min-width: 0; }
.db-stale-dot { flex: 0 0 auto; margin-top: 6px; width: 7px; height: 7px; border-radius: 50%; background: #f59e0b; }
.db-stale-time { display: inline-block; margin-left: 8px; opacity: 0.85; }

/* ---------- 统计带（与 BountyStats / UiStat 同款） ---------- */
.db-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  max-width: 1100px;
  margin: 28px auto 0;
  text-align: left;
}

.db-stats :deep(.ui-stat) { min-width: 0; padding: 14px 16px; }
.db-stats :deep(.ui-stat-value) { font-size: 20px; line-height: 1.25; overflow-wrap: anywhere; }
.db-stats :deep(.ui-stat-hint) { line-height: 1.5; }
.db-stat-status :deep(.ui-stat-value) { font-size: 16px; padding-top: 3px; }

/* ---------- 主体 ---------- */
.db-main { max-width: 1100px; margin: 3.5rem auto 0; }

.db-top-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}

.db-sec-head { margin: 0 0 14px; }
.db-sec-head h2 {
  margin: 0 0 4px;
  border: none;
  padding: 0;
  font-size: clamp(1.25rem, 2.2vw, 1.5rem);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.02em;
  color: var(--ui-fg);
}
.db-sec-sub { margin: 0; font-size: 12px; line-height: 1.6; color: var(--ui-fg-muted); }

/* CI */
.db-ci-box { padding: 16px 18px; }
.db-ci-top { display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; margin-bottom: 14px; }
.db-ci-state {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-weight: 600;
  font-size: 13px;
  padding: 5px 12px;
  border-radius: var(--ui-radius-pill);
}
.db-ci-state.passed { color: var(--db-green-fg); background: var(--db-green-bg); }
.db-ci-state.failed { color: var(--db-red-fg); background: var(--db-red-bg); }
.db-ci-state.running { color: var(--db-info-fg); background: var(--db-info-bg); }
.db-s-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; flex: 0 0 auto; }
.db-ci-state.failed .db-s-dot { background: #ef4444; }
.db-ci-state.running .db-s-dot { background: #3b82f6; animation: db-pulse 1.4s ease-in-out infinite; }
.db-ci-sub { font-size: 11px; color: var(--ui-fg-muted); }

.db-ci-rows { display: grid; gap: 8px; }
.db-ci-row {
  display: grid;
  gap: 3px;
  padding: 10px 12px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface-muted);
  min-width: 0;
}
.db-ci-row-main { display: flex; align-items: center; gap: 6px 10px; flex-wrap: wrap; min-width: 0; }
.db-ci-nm { font-weight: 600; font-size: 13px; color: var(--ui-fg); overflow-wrap: anywhere; }
/* superseded 用中性灰，与成功/失败明确区分 */
.db-ci-st {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--ui-radius-pill);
  white-space: nowrap;
  background: var(--ui-surface);
  border: 1px solid var(--ui-border);
  color: var(--ui-fg-muted);
}
.db-ci-st.ok { color: var(--db-green-fg); background: var(--db-green-bg); border-color: var(--db-green-bd); }
.db-ci-st.fail { color: var(--db-red-fg); background: var(--db-red-bg); border-color: color-mix(in srgb, #ef4444 38%, var(--ui-border)); }
.db-ci-st.cancel { color: var(--ui-fg-muted); background: var(--ui-surface); border-color: var(--ui-border); }
.db-ci-tm { font-size: 11px; color: var(--ui-fg-muted); overflow-wrap: anywhere; }

.db-ci-live {
  margin-top: 12px;
  padding: 12px 14px;
  border: 1px solid var(--db-info-bd);
  border-radius: var(--ui-radius-field);
  background: var(--db-info-bg);
}
.db-live-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--ui-fg-soft); }
.db-live-head b { color: var(--db-info-fg); font-size: 13px; overflow-wrap: anywhere; }
.db-live-meta { flex: 1 1 100%; font-size: 11px; color: var(--ui-fg-muted); }
.db-spin {
  width: 13px;
  height: 13px;
  border: 2px solid var(--db-info-bd);
  border-top-color: var(--ui-accent);
  border-radius: 50%;
  display: inline-block;
  flex: 0 0 auto;
  animation: db-spin 1s linear infinite;
}
@keyframes db-spin { to { transform: rotate(360deg); } }
@keyframes db-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes db-step-glow {
  0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ui-accent) 28%, transparent); }
  50% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ui-accent) 0%, transparent); }
}

.db-steps { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.db-step {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  padding: 4px 10px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-pill);
  background: var(--ui-surface);
  font-size: 11px;
  line-height: 1.45;
  color: var(--ui-fg-muted);
}
.db-step.done { border-color: var(--db-green-bd); color: var(--db-green-fg); background: var(--db-green-bg); }
.db-step.now {
  border-color: var(--db-info-bd);
  color: var(--db-info-fg);
  font-weight: 600;
  animation: db-step-glow 1.8s ease-in-out infinite;
}
.db-step.todo { border-color: var(--ui-border); color: var(--ui-fg-muted); }
.db-step-line { width: 14px; height: 1px; background: var(--ui-border-strong); flex: 0 0 auto; }
.db-ci-note {
  margin: 14px 0 0 !important;
  padding-top: 12px;
  border-top: 1px solid var(--ui-border);
  font-size: 11px;
  line-height: 1.7;
  color: var(--ui-fg-muted);
}

/* 版本发布流时间轴 */
.db-timeline-box { padding: 18px 20px; }
.db-timeline { border-left: 1px solid var(--ui-border); margin-left: 6px; padding-left: 20px; min-width: 0; }
.db-tl-item { position: relative; padding: 0 0 18px; min-width: 0; }
.db-tl-item:last-child { padding-bottom: 0; }
.db-tl-item::before {
  content: "";
  position: absolute;
  left: -25px;
  top: 5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 3px var(--ui-surface);
}
.db-tl-item.beta::before { background: #f59e0b; }
.db-tl-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.db-tl-ver { font-weight: 700; font-size: 15px; font-variant-numeric: tabular-nums; color: var(--ui-fg); }
.db-tl-date { font-size: 11px; color: var(--ui-fg-muted); }
.db-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--ui-radius-pill);
  line-height: 1.6;
  white-space: nowrap;
}
.db-badge.stable { color: var(--db-green-fg); background: var(--db-green-bg); }
.db-badge.beta { color: var(--db-amber-fg); background: var(--db-amber-bg); }
.db-badge.dev { color: var(--db-info-fg); background: var(--db-info-bg); }
.db-badge.plan { color: var(--ui-fg-soft); background: var(--ui-surface-muted); border: 1px solid var(--ui-border); }
.db-badge.pause { color: var(--db-red-fg); background: var(--db-red-bg); }
.db-tl-notes {
  margin: 8px 0 0 !important;
  padding-left: 18px !important;
  color: var(--ui-fg-soft);
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.db-tl-link { color: var(--ui-accent); font-size: 12px; text-decoration: none; display: inline-block; margin-top: 6px; }
.db-tl-link:hover { text-decoration: underline; }
.db-empty { color: var(--ui-fg-muted); font-size: 12px; margin: 8px 0 0 !important; }

/* 当前在研 */
.db-dev-section { margin-top: 3.5rem; }
.db-dev-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.db-dev-card { display: flex; flex-direction: column; padding: 16px 18px; min-width: 0; }
.db-dev-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.db-dev-name { font-weight: 600; font-size: 14px; color: var(--ui-fg); overflow-wrap: anywhere; }
.db-dev-desc { margin: 8px 0 14px !important; color: var(--ui-fg-soft); font-size: 12px; line-height: 1.7; }
.db-dev-foot {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  gap: 6px 10px;
  flex-wrap: wrap;
  padding-top: 10px;
  border-top: 1px dashed var(--ui-border);
  font-size: 11px;
  color: var(--ui-fg-muted);
}

/* 底部同步条 */
.db-sync-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-top: 3rem;
  padding: 12px 16px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius-field);
  background: var(--ui-surface-muted);
  font-size: 12px;
  color: var(--ui-fg-muted);
}
.db-sync-bar .db-tl-link { margin-top: 0; }
.db-sync-dot { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; flex: 0 0 auto; }
.db-sync-dot.stale { background: #f59e0b; }

@media (max-width: 1023px) {
  .db-top-grid { grid-template-columns: 1fr; gap: 34px; }
  .db-dev-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 767px) {
  .dev-board-page { padding: calc(var(--vp-nav-height) + 14px) 16px 2.5rem; }
  .db-hero { padding-top: 1.25rem; }
  .db-hero-sub { font-size: 14px; }
  .db-disclaimer { margin-top: 14px; }
  .db-hero-actions { flex-direction: column; }
  .db-hero-actions > * { width: 100%; }
  .db-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 20px; }
  .db-main { margin-top: 2.5rem; }
  .db-ci-box { padding: 14px 14px; }
  .db-timeline-box { padding: 14px 14px; }
  .db-dev-section { margin-top: 2.5rem; }
  .db-sync-bar { margin-top: 2.5rem; padding: 10px 14px; }
}

@media (max-width: 600px) {
  .db-dev-grid { grid-template-columns: 1fr; }
  .db-stale-time { display: block; margin-left: 0; }
}

@media (max-width: 480px) {
  .db-stats :deep(.ui-stat) { padding: 12px 14px; }
  .db-stats :deep(.ui-stat-value) { font-size: 18px; }
  .db-stat-status :deep(.ui-stat-value) { font-size: 15px; }
  .db-ci-state { font-size: 12px; padding: 4px 10px; }
  .db-live-head { font-size: 12px; }
  .db-steps { gap: 6px 5px; }
  .db-step { padding: 3px 8px; }
  /* 窄屏取消步骤间连接线，避免折行时行尾残留悬空短线 */
  .db-step-line { display: none; }
  .db-timeline { margin-left: 4px; padding-left: 18px; }
  .db-tl-item::before { left: -23px; }
  .db-tl-date { flex-basis: 100%; }
  .db-tl-notes { font-size: 12px; }
  .db-dev-card { padding: 14px 16px; }
  .db-dev-foot { flex-wrap: wrap; }
}

@media (prefers-reduced-motion: reduce) {
  .db-spin, .db-s-dot, .db-step.now { animation: none; }
}
</style>
