<script setup lang="ts">
import { computed } from 'vue'
import { useDevBoard } from '../../composables/useDevBoard'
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

const roadmapHref = computed(() => (locale.value === 'en' ? '/en/about/roadmap' : '/about/roadmap'))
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

function stageCount(stage: string): number {
  return data.value.inDevelopment.filter((item) => item.stage === stage).length
}

function runConclusionText(conclusion: string): string {
  if (conclusion === 'success') return t('ciSuccess', locale.value)
  if (conclusion === 'failure') return t('ciFailure', locale.value)
  return t('ciSuperseded', locale.value)
}

function runInfo(run: { createdAt: string; durationSec: number; releaseVersion?: string }): string {
  const parts: string[] = []
  if (run.createdAt) parts.push(formatShortDateTime(run.createdAt, locale.value))
  const dur = formatDuration(run.durationSec, locale.value)
  if (dur) parts.push(dur)
  if (run.releaseVersion) parts.push(`${t('ciCorresponding', locale.value)} ${run.releaseVersion}`)
  if (parts.length === 0 && run.conclusion === 'superseded') parts.push(t('ciSupersededHint', locale.value))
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
  <div class="dev-board">
    <h1 class="db-title">{{ t('title', locale) }}</h1>
    <p class="db-lead">{{ t('lead', locale) }}</p>

    <div class="db-disclaimer">
      <span class="db-disclaimer-icon" aria-hidden="true">ⓘ</span>
      <div>
        <b>{{ t('disclaimerTitle', locale) }}</b>
        {{ t('disclaimerBody', locale) }}
      </div>
    </div>

    <div v-if="stale" class="db-stale" role="status">
      <span class="db-stale-dot" aria-hidden="true"></span>
      <div>
        <b>{{ t('staleTitle', locale) }}</b> · {{ staleDetail }}
        <span class="db-stale-time">{{ t('lastSampled', locale) }}：{{ sampledLabel }}</span>
      </div>
    </div>

    <div class="db-cards">
      <div class="db-card">
        <div class="db-card-k">
          {{ t('latestStable', locale) }}
          <span class="db-badge stable">{{ t('stableBadge', locale) }}</span>
        </div>
        <div class="db-card-v">{{ data.latestStable?.version || t('empty', locale) }}</div>
        <div class="db-card-sub">{{ versionSub(data.latestStable) }}</div>
      </div>
      <div class="db-card">
        <div class="db-card-k">
          {{ t('latestBeta', locale) }}
          <span class="db-badge beta">{{ t('betaBadge', locale) }}</span>
        </div>
        <div class="db-card-v">{{ data.latestBeta?.version || t('empty', locale) }}</div>
        <div class="db-card-sub">{{ versionSub(data.latestBeta) }}</div>
      </div>
      <div class="db-card">
        <div class="db-card-k">
          {{ t('inProgressDirections', locale) }}
          <span class="db-badge dev">{{ t('stageWords', locale) }}</span>
        </div>
        <div class="db-card-v">{{ data.inDevelopment.length }} {{ t('itemsUnit', locale) }}</div>
        <div class="db-card-sub">{{ stageDistribution || t('empty', locale) }}</div>
      </div>
    </div>

    <section class="db-section">
      <div class="db-sec-head">
        <h2>{{ t('ciTitle', locale) }}</h2>
        <span class="db-meta">{{ t('ciMeta', locale) }}</span>
      </div>
      <div class="db-ci-box">
        <div class="db-ci-top">
          <span class="db-ci-state" :class="ciStateClass">
            <span class="db-s-dot" aria-hidden="true"></span>{{ ciStateText }}
          </span>
          <span class="db-ci-sub">{{ t('ciChecked', locale) }} {{ formatDateTime(data.ci.checkedAt, locale) }}</span>
        </div>

        <div class="db-ci-rows">
          <div v-for="(run, idx) in data.ci.recentRuns" :key="`${run.name}-${idx}`" class="db-ci-row">
            <span class="db-ci-nm">{{ run.name }}</span>
            <span class="db-ci-st" :class="{ ok: run.conclusion === 'success', fail: run.conclusion === 'failure', cancel: run.conclusion === 'superseded' }">
              {{ runConclusionText(run.conclusion) }}
            </span>
            <span class="db-ci-tm">{{ runInfo(run) }}</span>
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
        <span class="db-meta">{{ t('releasesMeta', locale) }}</span>
      </div>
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
    </section>

    <section class="db-section">
      <div class="db-sec-head">
        <h2>{{ t('devTitle', locale) }}</h2>
        <span class="db-meta">{{ t('devMeta', locale) }}</span>
      </div>
      <div class="db-dev-grid">
        <div v-for="(item, idx) in data.inDevelopment" :key="`${item.topic}-${idx}`" class="db-dev-card">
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
  </div>
</template>

<style scoped>
.dev-board {
  color: #1f2937;
  font-size: 14px;
  line-height: 1.6;
  max-width: 1120px;
}
.dev-board * { box-sizing: border-box; }
.db-title { margin: 0 0 8px !important; font-size: 32px !important; letter-spacing: -.4px; line-height: 1.25 !important; border: none !important; padding: 0 !important; }
.db-lead { margin: 0 0 22px !important; color: #6b7280; font-size: 15px; }
.db-disclaimer { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; border: 1px solid #dbeafe; border-left: 3px solid #2e6ae0; background: #f5f9ff; border-radius: 6px; color: #475569; font-size: 13px; line-height: 1.6; }
.db-disclaimer b { color: #1e40af; }
.db-disclaimer-icon { flex: 0 0 auto; color: #2e6ae0; }
.db-stale { display: flex; align-items: flex-start; gap: 10px; margin-top: 12px; padding: 10px 16px; border: 1px solid #fde68a; border-left: 3px solid #f59e0b; background: #fffbeb; border-radius: 6px; color: #92400e; font-size: 13px; }
.db-stale-dot { flex: 0 0 auto; margin-top: 7px; width: 7px; height: 7px; border-radius: 50%; background: #f59e0b; }
.db-stale-time { display: inline-block; margin-left: 8px; color: #b45309; }
.db-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 22px 0 30px; }
.db-card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 18px 20px; background: #fff; box-shadow: 0 1px 2px rgba(16, 24, 40, .03); }
.db-card-k { font-size: 12px; color: #6b7280; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.db-card-v { font-size: 23px; font-weight: 700; margin: 10px 0 6px; color: #111827; letter-spacing: -.3px; line-height: 1.3; word-break: break-word; }
.db-card-sub { font-size: 12px; color: #6b7280; }
.db-badge { display: inline-block; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; line-height: 1.6; white-space: nowrap; }
.db-badge.stable { background: #e8f8ee; color: #1a7f37; }
.db-badge.beta { background: #fff5e6; color: #b45309; }
.db-badge.dev { background: #eaf2ff; color: #1d4ed8; }
.db-badge.plan { background: #f1f5f9; color: #475569; }
.db-badge.pause { background: #fef2f2; color: #b91c1c; }
.db-section { margin-bottom: 34px; }
.db-sec-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
.db-sec-head h2 { margin: 0 !important; font-size: 20px !important; border: none !important; padding: 0 !important; line-height: 1.4 !important; }
.db-meta { font-size: 12px; color: #86909c; }
.db-ci-box { border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px 20px; }
.db-ci-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
.db-ci-state { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; font-size: 15px; padding: 4px 12px; border-radius: 999px; }
.db-ci-state.passed { color: #166534; background: #e8f8ee; }
.db-ci-state.failed { color: #b91c1c; background: #fef2f2; }
.db-ci-state.running { color: #1e40af; background: #eaf2ff; }
.db-s-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; }
.db-ci-state.failed .db-s-dot { background: #ef4444; }
.db-ci-state.running .db-s-dot { background: #2e6ae0; animation: db-pulse 1.4s ease-in-out infinite; }
.db-ci-sub { font-size: 12px; color: #6b7280; }
.db-ci-rows { display: grid; gap: 8px; }
.db-ci-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; padding: 8px 12px; background: #f9fafb; border-radius: 6px; }
.db-ci-nm { font-weight: 600; color: #1f2937; min-width: 150px; overflow-wrap: anywhere; }
.db-ci-st { font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 4px; background: #f1f5f9; color: #64748b; }
.db-ci-st.ok { background: #e8f8ee; color: #1a7f37; }
.db-ci-st.fail { background: #fef2f2; color: #b91c1c; }
.db-ci-st.cancel { background: #f1f5f9; color: #64748b; }
.db-ci-tm { color: #86909c; font-size: 12px; margin-left: auto; }
.db-ci-live { margin-top: 12px; padding: 12px 14px; border: 1px solid #dbeafe; background: #f5f9ff; border-radius: 8px; }
.db-live-head { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; font-size: 13px; }
.db-live-head b { color: #1e40af; }
.db-live-meta { font-size: 12px; color: #64748b; margin-left: auto; }
.db-spin { width: 13px; height: 13px; border: 2px solid #bfdbfe; border-top-color: #2e6ae0; border-radius: 50%; display: inline-block; flex: 0 0 auto; animation: db-spin 1s linear infinite; }
@keyframes db-spin { to { transform: rotate(360deg); } }
@keyframes db-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.db-steps { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 10px; font-size: 11px; color: #64748b; }
.db-step { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; white-space: normal; overflow-wrap: anywhere; background: #fff; border: 1px solid #e2e8f0; border-radius: 5px; padding: 3px 8px; }
.db-step.done { border-color: #bbf7d0; color: #15803d; background: #f0fdf4; }
.db-step.now { border-color: #93c5fd; color: #1d4ed8; background: #eff6ff; font-weight: 600; }
.db-step.todo { border-color: #e2e8f0; color: #64748b; }
.db-step-line { width: 16px; height: 1px; background: #cbd5e1; }
.db-ci-note { font-size: 12px; color: #86909c; margin: 10px 0 0 !important; line-height: 1.6; }
.db-timeline { border-left: 2px solid #e5e7eb; margin-left: 8px; padding-left: 22px; }
.db-tl-item { position: relative; padding: 0 0 20px; }
.db-tl-item::before { content: ""; position: absolute; left: -29px; top: 5px; width: 10px; height: 10px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 0 3px #e8f8ee; }
.db-tl-item.beta::before { background: #f59e0b; box-shadow: 0 0 0 3px #fff5e6; }
.db-tl-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.db-tl-ver { font-weight: 700; font-size: 15px; }
.db-tl-date { font-size: 12px; color: #86909c; }
.db-tl-notes { margin: 7px 0 0 !important; padding-left: 18px !important; color: #4b5563; font-size: 13px; line-height: 1.7; }
.db-tl-link { color: #2e6ae0; font-size: 12px; text-decoration: none; margin-left: 6px; }
.db-tl-link:hover { text-decoration: underline; }
.db-dev-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
.db-dev-card { border: 1px solid #e5e7eb; border-radius: 9px; padding: 16px 18px; }
.db-dev-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.db-dev-name { font-weight: 600; font-size: 14px; overflow-wrap: anywhere; }
.db-dev-desc { color: #6b7280; font-size: 13px; margin: 8px 0 12px !important; line-height: 1.5; }
.db-dev-foot { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: #86909c; border-top: 1px dashed #eef0f4; padding-top: 9px; }
.db-empty { color: #86909c; font-size: 13px; margin: 8px 0 0 !important; }
.db-sync-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 12px; color: #64748b; background: #f8fafc; border: 1px solid #eef2f6; border-radius: 8px; padding: 10px 14px; }
.db-sync-dot { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; flex: 0 0 auto; }
.db-sync-dot.stale { background: #f59e0b; }

@media (max-width: 860px) {
  .dev-board { padding: 0 20px; }
  .db-title { font-size: 26px !important; }
  .db-lead { font-size: 14px; margin-bottom: 18px !important; }
  .db-disclaimer, .db-stale { padding: 10px 12px; font-size: 12px; }
  .db-cards { grid-template-columns: 1fr; gap: 10px; margin: 18px 0 24px; }
  .db-card { padding: 14px 16px; }
  .db-card-k { flex-wrap: wrap; }
  .db-card-v { font-size: 21px; margin: 8px 0 4px; }
  .db-section { margin-bottom: 26px; }
  .db-sec-head { gap: 4px; margin-bottom: 12px; }
  .db-sec-head h2 { font-size: 18px !important; }
  .db-ci-box { padding: 12px 14px; }
  .db-ci-row { gap: 6px 10px; padding: 8px 10px; font-size: 12px; }
  .db-ci-nm, .db-live-meta { margin-left: 0; }
  .db-ci-nm { min-width: 0; }
  .db-ci-live { padding: 10px 12px; }
  .db-live-head { gap: 6px 9px; }
  .db-steps { gap: 6px 5px; }
  .db-timeline { margin-left: 4px; padding-left: 18px; }
  .db-tl-item::before { left: -25px; }
  .db-dev-grid { grid-template-columns: 1fr; gap: 10px; }
  .db-dev-card { padding: 12px 14px; }
  .db-dev-top { flex-wrap: wrap; }
  .db-sync-bar { gap: 4px 8px; padding: 9px 12px; }
}

@media (max-width: 480px) {
  .dev-board { padding: 0 14px; }
  .db-title { font-size: 24px !important; }
  .db-lead { font-size: 13px; margin-bottom: 16px !important; }
  .db-card { padding: 12px 14px; }
  .db-card-v { font-size: 20px; }
  .db-ci-top { gap: 6px 10px; margin-bottom: 10px; }
  .db-ci-state { font-size: 13px; padding: 3px 10px; }
  .db-live-head { font-size: 12px; }
  .db-live-meta { flex-basis: 100%; }
  .db-step { padding: 3px 7px; }
  /* 窄屏取消步骤间连接线，避免折行时行尾残留悬空短线 */
  .db-step-line { display: none; }
  .db-tl-notes { font-size: 12px; }
  .db-dev-foot { flex-wrap: wrap; }
}
</style>
