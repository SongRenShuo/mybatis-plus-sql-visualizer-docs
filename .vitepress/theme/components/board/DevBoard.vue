<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useDevBoard } from '../../composables/useDevBoard'
import {
  formatBeijingDate,
  formatDateTime,
  formatDuration,
  formatRelative,
  formatRelativeDays,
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

/** SSR 以快照时刻为零点保证水合一致；挂载后每 10s 刷新相对时间，运行中按秒计时 */
const nowMs = ref(0)
const mounted = ref(false)
let clockTimer: ReturnType<typeof setInterval> | null = null
let liveClockTimer: ReturnType<typeof setInterval> | null = null
const clockMs = computed(() => nowMs.value || Date.parse(data.value.generatedAt) || Date.now())

onMounted(() => {
  mounted.value = true
  nowMs.value = Date.now()
  clockTimer = setInterval(() => {
    nowMs.value = Date.now()
  }, 10_000)
  if (data.value.ci.liveRun) {
    liveAnchor.value = { elapsedSec: data.value.ci.liveRun.elapsedSec || 0, at: Date.now() }
    liveClockTimer = setInterval(() => {
      nowMs.value = Date.now()
    }, 1_000)
  }
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
  if (liveClockTimer) clearInterval(liveClockTimer)
  clockTimer = null
  liveClockTimer = null
})

const liveAnchor = ref<{ elapsedSec: number; at: number } | null>(null)
watch(
  () => data.value.ci.liveRun,
  (live) => {
    if (!live) {
      liveAnchor.value = null
      if (liveClockTimer) {
        clearInterval(liveClockTimer)
        liveClockTimer = null
      }
      return
    }
    if (!mounted.value) return
    liveAnchor.value = { elapsedSec: live.elapsedSec || 0, at: Date.now() }
    if (!liveClockTimer) {
      liveClockTimer = setInterval(() => {
        nowMs.value = Date.now()
      }, 1_000)
    }
  }
)

const liveElapsedSec = computed(() => {
  const live = data.value.ci.liveRun
  if (!live) return 0
  const anchor = liveAnchor.value
  if (!anchor || !anchor.at) return Math.max(0, live.elapsedSec || 0)
  return Math.max(0, anchor.elapsedSec + Math.floor((nowMs.value - anchor.at) / 1000))
})

const inProgress = computed(() => data.value.ci.state === 'in_progress')
const sampledLabel = computed(() => formatDateTime(lastSampledAt.value, locale.value))
const relativeSampled = computed(() => formatRelative(lastSampledAt.value, clockMs.value, locale.value))
const staleDetail = computed(() =>
  failureReason.value === 'upstream' ? t('staleUpstream', locale.value) : t('staleNetwork', locale.value)
)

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

const progressScale = computed(() => {
  const live = data.value.ci.liveRun
  if (!live || !live.totalJobs) return 0
  return Math.min(1, Math.max(0, live.doneJobs / live.totalJobs))
})

const ciDotRuns = computed(() => data.value.ci.recentRuns.slice(0, 5))

const betaAhead = computed(() => {
  const stable = data.value.latestStable
  const beta = data.value.latestBeta
  return Boolean(stable && beta && beta.version !== stable.version)
})

const stageDistribution = computed(() => {
  const counts = new Map<string, number>()
  for (const item of data.value.inDevelopment) {
    const label = stageMeta(item.stage, locale.value).label
    counts.set(label, (counts.get(label) || 0) + 1)
  }
  return [...counts.entries()].map(([label, count]) => `${label} ${count}`).join(' · ')
})

const fbSegments = computed(() => {
  const s = data.value.fbSummary
  if (!s) return []
  const zh = locale.value === 'zh'
  const out: string[] = []
  if (s.inProgress !== null) {
    out.push(zh ? `${t('fbInProgress', locale.value)} ${s.inProgress} ${t('fbCountUnit', locale.value)}` : `${s.inProgress} ${t('fbInProgress', locale.value)}`)
  }
  if (s.shipped30d !== null) {
    out.push(zh ? `${t('fbDelivered', locale.value)} ${s.shipped30d} ${t('fbCountUnit', locale.value)}` : `${s.shipped30d} ${t('fbDelivered', locale.value)}`)
  }
  if (s.releaseCount !== null) {
    out.push(zh ? `${t('fbReleases', locale.value)} ${s.releaseCount} ${t('fbVersionUnit', locale.value)}` : `${s.releaseCount} ${t('fbReleases', locale.value)}`)
  }
  return out
})

function releaseDateLine(card: ReleaseCard | null): string {
  if (!card?.publishedAt) return ''
  const date = formatBeijingDate(card.publishedAt)
  if (!date) return ''
  const days = formatRelativeDays(card.publishedAt, clockMs.value, locale.value)
  return days ? `${date} · ${days}` : date
}

function ideCompatLine(card: ReleaseCard | null): string {
  if (!card) return ''
  if (card.ideCompat) return `${t('ideCompat', locale.value)} ${card.ideCompat}`
  return card.channel === 'beta' ? t('betaHint', locale.value) : ''
}

function versionPoints(card: ReleaseCard | null): string[] {
  return card?.notes?.slice(0, 2) || []
}

function runConclusionText(conclusion: string): string {
  if (conclusion === 'success') return t('ciSuccess', locale.value)
  if (conclusion === 'failure') return t('ciFailure', locale.value)
  return t('ciSuperseded', locale.value)
}

function conclusionClass(conclusion: string): string {
  if (conclusion === 'success') return 'success'
  if (conclusion === 'failure') return 'failure'
  return 'superseded'
}

function runInfo(run: { createdAt: string; durationSec: number; releaseVersion?: string }, conclusion: string): string {
  const parts: string[] = []
  if (run.createdAt) {
    parts.push(formatShortDateTime(run.createdAt, locale.value))
    const rel = formatRelative(run.createdAt, clockMs.value, locale.value)
    if (rel) parts.push(rel)
  }
  const dur = formatDuration(run.durationSec, locale.value)
  if (dur) parts.push(dur)
  if (run.releaseVersion) parts.push(`${t('ciCorresponding', locale.value)} ${run.releaseVersion}`)
  if (parts.length === 0 && conclusion === 'superseded') parts.push(t('ciSupersededHint', locale.value))
  return parts.join(' · ')
}

function dotTitle(run: { name: string; conclusion: string; createdAt: string }): string {
  const parts = [run.name, runConclusionText(run.conclusion)]
  if (run.createdAt) parts.push(formatShortDateTime(run.createdAt, locale.value))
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

/** 统一事件流：recentReleases 与 ci.recentRuns 按时间倒序合并，纯前端筛选 */
type TimelineKind = 'all' | 'release' | 'ci'
const timelineFilter = ref<TimelineKind>('all')
const filterOptions = computed<Array<{ value: TimelineKind; label: string }>>(() => [
  { value: 'all', label: t('timelineFilterAll', locale.value) },
  { value: 'release', label: t('timelineFilterRelease', locale.value) },
  { value: 'ci', label: t('timelineFilterCi', locale.value) }
])

interface TimelineEvent {
  key: string
  kind: 'release' | 'ci'
  at: string
  title: string
  badgeText: string
  badgeCls: string
  dotCls: string
  meta: string
  points: string[]
  href: string
  linkText: string
}

const timelineEvents = computed<TimelineEvent[]>(() => {
  const zh = locale.value === 'zh'
  const events: TimelineEvent[] = []
  data.value.recentReleases.forEach((rel, idx) => {
    if (!rel.publishedAt || Number.isNaN(Date.parse(rel.publishedAt))) return
    const date = formatBeijingDate(rel.publishedAt)
    const days = formatRelativeDays(rel.publishedAt, clockMs.value, locale.value)
    events.push({
      key: `rel-${rel.version}-${idx}`,
      kind: 'release',
      at: rel.publishedAt,
      title: rel.version,
      badgeText: rel.channel === 'beta' ? t('betaRelease', locale.value) : t('stableRelease', locale.value),
      badgeCls: rel.channel === 'beta' ? 'beta' : 'stable',
      dotCls: rel.channel === 'beta' ? 'beta' : 'stable',
      meta: days ? `${date} · ${days}` : date,
      points: rel.notes.slice(0, 2),
      href: releaseHref(rel),
      linkText: rel.channel === 'beta' ? t('betaLink', locale.value) : t('releaseLink', locale.value)
    })
  })
  data.value.ci.recentRuns.forEach((run, idx) => {
    if (!run.createdAt || Number.isNaN(Date.parse(run.createdAt))) return
    const parts = [formatShortDateTime(run.createdAt, locale.value)]
    const rel = formatRelative(run.createdAt, clockMs.value, locale.value)
    if (rel) parts.push(rel)
    events.push({
      key: `ci-${idx}-${run.createdAt}`,
      kind: 'ci',
      at: run.createdAt,
      title: `${t('timelineKindCi', locale.value)} · ${run.name}`,
      badgeText: runConclusionText(run.conclusion),
      badgeCls: run.conclusion === 'success' ? 'ok' : run.conclusion === 'failure' ? 'fail' : 'cancel',
      dotCls: conclusionClass(run.conclusion),
      meta: parts.join(' · '),
      points: [],
      href: '',
      linkText: ''
    })
  })
  return events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
})

const filteredEvents = computed(() =>
  timelineEvents.value.filter((ev) => timelineFilter.value === 'all' || ev.kind === timelineFilter.value)
)
</script>

<template>
  <div class="dev-board">
    <h1 class="db-title">{{ t('title', locale) }}</h1>
    <p class="db-lead">{{ t('lead', locale) }}</p>

    <!-- 顶部实时同步条：相对时间每 10s 刷新；stale 时橙色告警并给出采样时刻 -->
    <div class="db-sync-strip" :class="{ stale }" role="status">
      <span class="db-sync-dot" :class="{ stale }" aria-hidden="true"></span>
      <span class="db-sync-main">
        <template v-if="stale">
          <b>{{ t('staleTitle', locale) }}</b>
          <span class="db-sync-sep">·</span>
          <span>{{ staleDetail }}</span>
          <span class="db-sync-sep">·</span>
          <span>{{ t('syncStaleAt', locale) }} {{ sampledLabel }}</span>
        </template>
        <template v-else>
          <span>{{ t('syncRelative', locale) }} {{ relativeSampled }}</span>
          <span class="db-sync-sep">·</span>
          <span>{{ t('syncInterval', locale) }}</span>
          <span class="db-sync-sep">·</span>
          <span>{{ inProgress ? t('syncRunning', locale) : t('syncIdle', locale) }}</span>
        </template>
      </span>
    </div>

    <div class="db-disclaimer">
      <span class="db-disclaimer-icon" aria-hidden="true">ⓘ</span>
      <div>
        <b>{{ t('disclaimerTitle', locale) }}</b>
        {{ t('disclaimerBody', locale) }}
      </div>
    </div>

    <!-- 需求池联动摘要：仅有聚合数字，缺失时整块隐藏 -->
    <div v-if="fbSegments.length" class="db-fb-bar">
      <span class="db-fb-title">{{ t('fbTitle', locale) }}</span>
      <span v-for="(seg, idx) in fbSegments" :key="seg" class="db-fb-seg">
        <span v-if="idx > 0" class="db-fb-sep" aria-hidden="true">·</span>{{ seg }}
      </span>
      <a class="db-tl-link" :href="feedbackHref">{{ t('fbLink', locale) }} →</a>
    </div>

    <div class="db-cards">
      <div class="db-card">
        <div class="db-card-k">
          <span>{{ t('latestStable', locale) }}</span>
          <span class="db-badge stable">{{ t('stableBadge', locale) }}</span>
        </div>
        <div class="db-card-v">{{ data.latestStable?.version || t('empty', locale) }}</div>
        <div v-if="releaseDateLine(data.latestStable)" class="db-card-date">{{ releaseDateLine(data.latestStable) }}</div>
        <div v-if="ideCompatLine(data.latestStable)" class="db-card-sub">{{ ideCompatLine(data.latestStable) }}</div>
        <ul v-if="versionPoints(data.latestStable).length" class="db-card-notes">
          <li v-for="(note, idx) in versionPoints(data.latestStable)" :key="`stable-note-${idx}`">{{ note }}</li>
        </ul>
      </div>
      <div class="db-card">
        <div class="db-card-k">
          <span>{{ t('latestBeta', locale) }}</span>
          <span class="db-card-k-right">
            <span v-if="betaAhead" class="db-badge ahead">{{ t('betaLeads', locale) }}</span>
            <span class="db-badge beta">{{ t('betaBadge', locale) }}</span>
          </span>
        </div>
        <div class="db-card-v">{{ data.latestBeta?.version || t('empty', locale) }}</div>
        <div v-if="releaseDateLine(data.latestBeta)" class="db-card-date">{{ releaseDateLine(data.latestBeta) }}</div>
        <div v-if="ideCompatLine(data.latestBeta)" class="db-card-sub">{{ ideCompatLine(data.latestBeta) }}</div>
        <ul v-if="versionPoints(data.latestBeta).length" class="db-card-notes">
          <li v-for="(note, idx) in versionPoints(data.latestBeta)" :key="`beta-note-${idx}`">{{ note }}</li>
        </ul>
      </div>
      <div class="db-card">
        <div class="db-card-k">
          <span>{{ t('inProgressDirections', locale) }}</span>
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

        <div v-if="data.ci.liveRun" class="db-ci-live">
          <div class="db-live-head">
            <span class="db-spin" aria-hidden="true"></span>
            <b>{{ data.ci.liveRun.name }}</b>
            <span class="db-live-meta">
              {{ data.ci.liveRun.doneJobs }}/{{ data.ci.liveRun.totalJobs }} {{ t('ciLiveJobs', locale) }}
              · {{ t('ciLiveStep', locale) }} {{ data.ci.liveRun.currentStep.name }} {{ data.ci.liveRun.currentStep.done }}/{{ data.ci.liveRun.currentStep.total }}
              · {{ t('ciLiveElapsed', locale) }} {{ formatDuration(liveElapsedSec, locale) }}
              · {{ t('ciLivePolling', locale) }}
            </span>
          </div>
          <div
            class="db-live-progress"
            role="progressbar"
            :aria-label="t('ciLiveProgress', locale)"
            :aria-valuemin="0"
            :aria-valuemax="data.ci.liveRun.totalJobs || 1"
            :aria-valuenow="data.ci.liveRun.doneJobs"
          >
            <span class="db-live-progress-fill" :style="{ transform: `scaleX(${progressScale})` }"></span>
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

        <div v-if="ciDotRuns.length" class="db-ci-dots">
          <span class="db-dots-label">{{ t('ciDotsLabel', locale) }}</span>
          <span class="db-dots-list">
            <span
              v-for="(run, idx) in ciDotRuns"
              :key="`dot-${idx}-${run.createdAt}`"
              class="db-run-dot"
              :class="conclusionClass(run.conclusion)"
              :title="dotTitle(run)"
              :aria-label="dotTitle(run)"
            ></span>
          </span>
          <span class="db-dots-legend">
            <i class="db-legend-dot success" aria-hidden="true"></i>{{ t('ciLegendSuccess', locale) }}
            <i class="db-legend-dot failure" aria-hidden="true"></i>{{ t('ciLegendFailure', locale) }}
            <i class="db-legend-dot superseded" aria-hidden="true"></i>{{ t('ciLegendSuperseded', locale) }}
          </span>
        </div>

        <div class="db-ci-rows">
          <div
            v-for="(run, idx) in ciDotRuns"
            :key="`${run.name}-${idx}`"
            class="db-ci-row"
          >
            <span class="db-ci-nm">{{ run.name }}</span>
            <span
              class="db-ci-st"
              :class="{ ok: run.conclusion === 'success', fail: run.conclusion === 'failure', cancel: run.conclusion === 'superseded' }"
            >{{ runConclusionText(run.conclusion) }}</span>
            <span class="db-ci-tm">{{ runInfo(run, run.conclusion) }}</span>
          </div>
          <div v-if="!ciDotRuns.length" class="db-ci-row">{{ t('empty', locale) }}</div>
        </div>

        <p class="db-ci-note">{{ t('ciNote', locale) }}</p>
      </div>
    </section>

    <!-- 版本发布流 + CI 事件合并为可筛选的倒序时间线 -->
    <section class="db-section">
      <div class="db-sec-head">
        <h2>{{ t('releasesTitle', locale) }}</h2>
        <span class="db-meta">{{ t('timelineMeta', locale) }}</span>
      </div>
      <div class="db-filter" role="group" :aria-label="t('releasesTitle', locale)">
        <button
          v-for="opt in filterOptions"
          :key="opt.value"
          type="button"
          class="db-filter-btn"
          :class="{ active: timelineFilter === opt.value }"
          :aria-pressed="timelineFilter === opt.value"
          @click="timelineFilter = opt.value"
        >{{ opt.label }}</button>
      </div>
      <div class="db-timeline">
        <div
          v-for="ev in filteredEvents"
          :key="ev.key"
          class="db-tl-item"
          :class="ev.dotCls"
        >
          <div class="db-tl-top">
            <span class="db-tl-ver">{{ ev.title }}</span>
            <span class="db-badge" :class="ev.badgeCls">{{ ev.badgeText }}</span>
            <span class="db-tl-date">{{ ev.meta }}</span>
          </div>
          <ul v-if="ev.points.length" class="db-tl-notes">
            <li v-for="(note, nIdx) in ev.points" :key="`${ev.key}-note-${nIdx}`">{{ note }}</li>
          </ul>
          <a
            v-if="ev.href"
            class="db-tl-link"
            :href="ev.href"
            target="_blank"
            rel="noopener noreferrer"
          >{{ ev.linkText }}</a>
        </div>
        <p v-if="!filteredEvents.length" class="db-empty">{{ t('empty', locale) }}</p>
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
            <span class="db-dev-badges">
              <span v-if="item.stage === '已发布'" class="db-badge shipped">{{ t('releasedBadge', locale) }}</span>
              <span class="db-badge" :class="stageMeta(item.stage, locale).cls">{{ stageMeta(item.stage, locale).label }}</span>
            </span>
          </div>
          <p class="db-dev-desc">{{ item.summary }}</p>
          <div class="db-dev-foot">
            <span>{{ t('lastUpdated', locale) }} {{ formatRelative(item.updatedAt, clockMs, locale) }}</span>
          </div>
        </div>
      </div>
      <p v-if="!data.inDevelopment.length" class="db-empty">{{ t('empty', locale) }}</p>
    </section>

    <div class="db-bottom">
      <div class="db-sync-bar">
        <span class="db-sync-dot" :class="{ stale }" aria-hidden="true"></span>
        <span>{{ stale ? t('syncStale', locale) : t('syncNormal', locale) }}</span>
        <span>· {{ t('syncRelative', locale) }} {{ relativeSampled }}</span>
        <span>· {{ t('syncCache', locale) }}</span>
        <span>· {{ t('ciChecked', locale) }} {{ ciStateText }}（{{ pollingSec }}s）</span>
      </div>
      <p class="db-footer-links">
        <span class="db-meta">{{ t('footerLinks', locale) }}：</span>
        <a :href="roadmapHref">{{ t('roadmapLink', locale) }}</a>
        <span class="db-sep">·</span>
        <a :href="changelogHref">{{ t('changelogLink', locale) }}</a>
        <span class="db-sep">·</span>
        <a :href="feedbackHref">{{ t('feedbackLink', locale) }}</a>
      </p>
    </div>
  </div>
</template>

<style scoped>
/* 上一版紧凑左对齐骨架：收紧圆角/阴影、高信息密度，明暗主题走 UI token */
.dev-board {
  --db-green-fg: #15803d;
  --db-green-bg: color-mix(in srgb, #22c55e 11%, var(--ui-surface));
  --db-green-bd: color-mix(in srgb, #22c55e 34%, var(--ui-border));
  --db-amber-fg: #b45309;
  --db-amber-bg: color-mix(in srgb, #f59e0b 10%, var(--ui-surface));
  --db-amber-bd: color-mix(in srgb, #f59e0b 36%, var(--ui-border));
  --db-red-fg: #b91c1c;
  --db-red-bg: color-mix(in srgb, #ef4444 10%, var(--ui-surface));
  --db-info-fg: #1e40af;
  --db-info-bg: color-mix(in srgb, #2e6ae0 8%, var(--ui-surface));
  --db-info-bd: color-mix(in srgb, #2e6ae0 28%, var(--ui-border));

  max-width: 1120px;
  margin: 0 auto;
  padding: 1.25rem 20px 2.5rem;
  color: var(--ui-fg);
  font-size: 14px;
  line-height: 1.6;
  text-align: left;
}

.dark .dev-board {
  --db-green-fg: #6ee7b7;
  --db-amber-fg: #fcd34d;
  --db-red-fg: #fca5a5;
  --db-info-fg: #93c5fd;
}

.dev-board * { box-sizing: border-box; }

/* VitePress 只在 ≥960 给 .VPPage 加 64px 顶部偏移；更窄时补出导航高度 */
@media (max-width: 959px) {
  .dev-board { padding-top: calc(var(--vp-nav-height) + 12px); }
}

.db-title {
  margin: 0 0 6px !important;
  border: none !important;
  padding: 0 !important;
  font-size: 28px !important;
  font-weight: 700 !important;
  letter-spacing: -0.4px;
  line-height: 1.25 !important;
  color: var(--ui-fg);
}
.db-lead {
  margin: 0 0 14px !important;
  color: var(--ui-fg-soft);
  font-size: 14px;
  line-height: 1.6;
}

/* 顶部实时同步条 */
.db-sync-strip {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 12px;
  padding: 8px 12px;
  border: 1px solid var(--db-green-bd);
  border-left: 3px solid #22c55e;
  border-radius: 6px;
  background: var(--db-green-bg);
  color: var(--ui-fg-soft);
  font-size: 12px;
  line-height: 1.55;
  min-width: 0;
}
.db-sync-strip.stale {
  border-color: var(--db-amber-bd);
  border-left-color: #f59e0b;
  background: var(--db-amber-bg);
  color: var(--db-amber-fg);
}
.db-sync-main { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 6px; min-width: 0; overflow-wrap: anywhere; }
.db-sync-strip.stale b { font-weight: 700; }
.db-sync-sep { opacity: 0.65; }
.db-sync-dot {
  flex: 0 0 auto;
  margin-top: 6px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #22c55e;
  animation: db-pulse 1.8s ease-in-out infinite;
}
.db-sync-dot.stale { background: #f59e0b; }

.db-disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 9px 12px;
  border: 1px solid var(--db-info-bd);
  border-left: 3px solid #2e6ae0;
  border-radius: 6px;
  background: var(--db-info-bg);
  color: var(--ui-fg-soft);
  font-size: 12px;
  line-height: 1.6;
}
.db-disclaimer b { color: var(--db-info-fg); font-weight: 600; }
.db-disclaimer-icon { flex: 0 0 auto; color: var(--db-info-fg); font-size: 13px; }

/* 需求池联动摘要 */
.db-fb-bar {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 8px;
  margin-top: 12px;
  padding: 8px 12px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface-muted);
  color: var(--ui-fg-soft);
  font-size: 12px;
}
.db-fb-title { font-weight: 600; color: var(--ui-fg); }
.db-fb-seg { overflow-wrap: anywhere; }
.db-fb-sep { margin-right: 8px; color: var(--ui-fg-muted); }
.db-fb-bar .db-tl-link { margin: 0 0 0 auto; }

/* 三卡 */
.db-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0 26px;
}
.db-card {
  min-width: 0;
  border: 1px solid var(--ui-border);
  border-radius: 7px;
  padding: 13px 15px;
  background: var(--ui-surface);
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.03);
}
.db-card-k {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--ui-fg-muted);
}
.db-card-k-right { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.db-card-v {
  font-size: 22px;
  font-weight: 700;
  margin: 7px 0 3px;
  color: var(--ui-fg);
  letter-spacing: -0.3px;
  line-height: 1.3;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.db-card-date {
  font-size: 12px;
  color: var(--ui-fg-soft);
  font-variant-numeric: tabular-nums;
}
.db-card-sub { font-size: 12px; color: var(--ui-fg-muted); }
.db-card-notes {
  margin: 7px 0 0 !important;
  padding-left: 16px !important;
  color: var(--ui-fg-soft);
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.db-card-notes li + li { margin-top: 2px; }

.db-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 4px;
  line-height: 1.6;
  white-space: nowrap;
}
.db-badge.stable, .db-ci-st.ok { background: var(--db-green-bg); color: var(--db-green-fg); }
.db-badge.beta { background: var(--db-amber-bg); color: var(--db-amber-fg); }
.db-badge.ahead {
  background: var(--ui-surface-muted);
  border: 1px solid var(--ui-border);
  color: var(--ui-fg-soft);
  font-weight: 500;
}
.db-badge.dev { background: var(--db-info-bg); color: var(--db-info-fg); }
.db-badge.plan { background: var(--ui-surface-muted); border: 1px solid var(--ui-border); color: var(--ui-fg-soft); }
.db-badge.pause { background: var(--db-red-bg); color: var(--db-red-fg); }
.db-badge.shipped {
  background: var(--db-green-bg);
  color: var(--db-green-fg);
  border: 1px solid var(--db-green-bd);
  font-weight: 500;
}

/* 纵向区块 */
.db-section { margin-bottom: 26px; }
.db-sec-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin: 0 0 11px;
}
.db-sec-head h2 {
  margin: 0 !important;
  border: none !important;
  padding: 0 !important;
  font-size: 19px !important;
  font-weight: 700 !important;
  line-height: 1.4 !important;
  color: var(--ui-fg);
}
.db-meta { font-size: 12px; color: var(--ui-fg-muted); }

/* CI */
.db-ci-box {
  border: 1px solid var(--ui-border);
  border-radius: 7px;
  padding: 13px 16px;
  background: var(--ui-surface);
  min-width: 0;
}
.db-ci-top { display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; margin-bottom: 10px; }
.db-ci-state {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-weight: 700;
  font-size: 14px;
  padding: 3px 10px;
  border-radius: 5px;
}
.db-ci-state.passed { color: var(--db-green-fg); background: var(--db-green-bg); }
.db-ci-state.failed { color: var(--db-red-fg); background: var(--db-red-bg); }
.db-ci-state.running { color: var(--db-info-fg); background: var(--db-info-bg); }
.db-s-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; flex: 0 0 auto; }
.db-ci-state.failed .db-s-dot { background: #ef4444; }
.db-ci-state.running .db-s-dot { background: #3b82f6; animation: db-pulse 1.4s ease-in-out infinite; }
.db-ci-sub { font-size: 12px; color: var(--ui-fg-muted); }

.db-ci-live {
  margin-bottom: 10px;
  padding: 10px 12px;
  border: 1px solid var(--db-info-bd);
  background: var(--db-info-bg);
  border-radius: 6px;
  min-width: 0;
}
.db-live-head {
  display: flex;
  align-items: center;
  gap: 6px 9px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--ui-fg-soft);
}
.db-live-head b { color: var(--db-info-fg); font-size: 13px; overflow-wrap: anywhere; }
.db-live-meta { flex: 1 1 100%; font-size: 12px; color: var(--ui-fg-muted); overflow-wrap: anywhere; }
.db-spin {
  width: 12px;
  height: 12px;
  border: 2px solid var(--db-info-bd);
  border-top-color: var(--ui-accent);
  border-radius: 50%;
  display: inline-block;
  flex: 0 0 auto;
  animation: db-spin 1s linear infinite;
}
.db-live-progress {
  height: 5px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--ui-border);
  overflow: hidden;
}
.db-live-progress-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 999px;
  background: var(--ui-accent);
  transform-origin: left center;
  transition: transform 0.4s ease;
}

.db-ci-dots {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-bottom: 10px;
  padding: 7px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface-muted);
  font-size: 11px;
  color: var(--ui-fg-muted);
}
.db-dots-label { font-weight: 600; color: var(--ui-fg-soft); }
.db-dots-list { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.db-run-dot, .db-legend-dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex: 0 0 auto;
}
.db-run-dot.success, .db-legend-dot.success { background: #22c55e; }
.db-run-dot.failure, .db-legend-dot.failure { background: #ef4444; }
.db-run-dot.superseded, .db-legend-dot.superseded { background: #9ca3af; }
.db-dots-legend { display: inline-flex; align-items: center; gap: 4px 5px; flex-wrap: wrap; margin-left: auto; }
.db-dots-legend .db-legend-dot:not(:first-child) { margin-left: 8px; }

.db-ci-rows { display: grid; gap: 6px; }
.db-ci-row {
  display: flex;
  align-items: center;
  gap: 6px 10px;
  flex-wrap: wrap;
  font-size: 12px;
  padding: 7px 10px;
  background: var(--ui-surface-muted);
  border-radius: 5px;
  min-width: 0;
}
.db-ci-nm { font-weight: 600; color: var(--ui-fg); min-width: 140px; overflow-wrap: anywhere; }
.db-ci-st {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 4px;
  background: var(--ui-surface);
  border: 1px solid var(--ui-border);
  color: var(--ui-fg-muted);
  white-space: nowrap;
}
.db-ci-st.fail { color: var(--db-red-fg); background: var(--db-red-bg); border-color: color-mix(in srgb, #ef4444 36%, var(--ui-border)); }
.db-ci-st.cancel { color: var(--ui-fg-muted); background: var(--ui-surface); border-color: var(--ui-border); }
.db-ci-tm { color: var(--ui-fg-muted); font-size: 11px; margin-left: auto; overflow-wrap: anywhere; }

.db-steps { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin-top: 9px; font-size: 11px; color: var(--ui-fg-muted); }
.db-step {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  background: var(--ui-surface);
  border: 1px solid var(--ui-border);
  border-radius: 5px;
  padding: 3px 8px;
}
.db-step.done { border-color: var(--db-green-bd); color: var(--db-green-fg); background: var(--db-green-bg); }
.db-step.now {
  border-color: var(--db-info-bd);
  color: var(--db-info-fg);
  background: var(--db-info-bg);
  font-weight: 600;
  animation: db-step-glow 1.8s ease-in-out infinite;
}
.db-step.todo { border-color: var(--ui-border); color: var(--ui-fg-muted); }
.db-step-line { width: 14px; height: 1px; background: var(--ui-border); flex: 0 0 auto; }
.db-ci-note {
  font-size: 11px;
  color: var(--ui-fg-muted);
  margin: 9px 0 0 !important;
  line-height: 1.6;
}

@keyframes db-spin { to { transform: rotate(360deg); } }
@keyframes db-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes db-step-glow {
  0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ui-accent) 26%, transparent); }
  50% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ui-accent) 0%, transparent); }
}

/* 可筛选统一时间线 */
.db-filter { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.db-filter-btn {
  appearance: none;
  border: 1px solid var(--ui-border);
  border-radius: 5px;
  padding: 3px 11px;
  background: var(--ui-surface);
  color: var(--ui-fg-muted);
  font-size: 12px;
  line-height: 1.6;
  cursor: pointer;
}
.db-filter-btn:hover { color: var(--ui-fg); border-color: var(--ui-border-strong); }
.db-filter-btn.active {
  background: var(--ui-accent-soft);
  border-color: var(--ui-accent);
  color: var(--ui-accent);
  font-weight: 600;
}

.db-timeline {
  border-left: 2px solid var(--ui-border);
  margin-left: 7px;
  padding-left: 20px;
  min-width: 0;
}
.db-tl-item { position: relative; padding: 0 0 14px; min-width: 0; }
.db-tl-item:last-child { padding-bottom: 0; }
.db-tl-item::before {
  content: "";
  position: absolute;
  left: -27px;
  top: 5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 3px var(--ui-surface);
}
.db-tl-item.beta::before { background: #f59e0b; }
.db-tl-item.failure::before { background: #ef4444; }
.db-tl-item.superseded::before { background: #9ca3af; }
.db-tl-top { display: flex; align-items: center; gap: 7px 9px; flex-wrap: wrap; }
.db-tl-ver { font-weight: 700; font-size: 14px; color: var(--ui-fg); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.db-tl-date { font-size: 11px; color: var(--ui-fg-muted); }
.db-tl-notes {
  margin: 5px 0 0 !important;
  padding-left: 17px !important;
  color: var(--ui-fg-soft);
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.db-tl-link { color: var(--ui-accent); font-size: 12px; text-decoration: none; display: inline-block; margin-top: 4px; }
.db-tl-link:hover { text-decoration: underline; }
.db-empty { color: var(--ui-fg-muted); font-size: 12px; margin: 6px 0 0 !important; }

/* 当前在研两列 */
.db-dev-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.db-dev-card {
  min-width: 0;
  border: 1px solid var(--ui-border);
  border-radius: 7px;
  padding: 12px 14px;
  background: var(--ui-surface);
  box-shadow: 0 1px 2px rgba(16, 24, 40, 0.03);
}
.db-dev-top { display: flex; align-items: center; justify-content: space-between; gap: 6px 8px; flex-wrap: wrap; }
.db-dev-name { font-weight: 600; font-size: 13px; color: var(--ui-fg); overflow-wrap: anywhere; }
.db-dev-badges { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.db-dev-desc {
  color: var(--ui-fg-soft);
  font-size: 12px;
  margin: 6px 0 9px !important;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.db-dev-foot {
  border-top: 1px dashed var(--ui-border);
  padding-top: 7px;
  font-size: 11px;
  color: var(--ui-fg-muted);
}

/* 底部同步条 + 一行小链接 */
.db-bottom { margin-top: 20px; }
.db-sync-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  padding: 8px 12px;
  border: 1px solid var(--ui-border);
  border-radius: 6px;
  background: var(--ui-surface-muted);
  font-size: 12px;
  color: var(--ui-fg-muted);
}
.db-footer-links {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin: 9px 0 0 !important;
  font-size: 12px;
}
.db-footer-links a { color: var(--ui-accent); text-decoration: none; }
.db-footer-links a:hover { text-decoration: underline; }
.db-sep { color: var(--ui-fg-muted); }

@media (max-width: 860px) {
  .dev-board { padding-left: 16px; padding-right: 16px; }
  .db-title { font-size: 24px !important; }
  .db-cards { grid-template-columns: 1fr; gap: 10px; margin: 14px 0 22px; }
  .db-card { padding: 11px 13px; }
  .db-card-v { font-size: 20px; margin: 5px 0 2px; }
  .db-section { margin-bottom: 22px; }
  .db-sec-head h2 { font-size: 17px !important; }
  .db-ci-box { padding: 11px 12px; }
  .db-ci-row { gap: 5px 8px; padding: 7px 9px; }
  .db-ci-nm, .db-ci-tm { margin-left: 0; min-width: 0; }
  .db-ci-live { padding: 9px 10px; }
  .db-timeline { margin-left: 4px; padding-left: 17px; }
  .db-tl-item::before { left: -24px; }
  .db-dev-grid { grid-template-columns: 1fr; gap: 9px; }
  .db-dev-card { padding: 11px 13px; }
  .db-dots-legend { margin-left: 0; }
}

@media (max-width: 480px) {
  .dev-board { padding-left: 12px; padding-right: 12px; }
  .db-title { font-size: 22px !important; }
  .db-lead { font-size: 13px; }
  .db-ci-state { font-size: 13px; }
  .db-ci-tm { flex-basis: 100%; }
  .db-live-meta { font-size: 11px; }
  .db-steps { gap: 5px 4px; }
  .db-step { padding: 2px 7px; }
  /* 窄屏取消步骤间连接线，避免折行时行尾残留悬空短线 */
  .db-step-line { display: none; }
  .db-ci-dots { gap: 5px 8px; }
  .db-tl-date { flex-basis: 100%; }
  .db-fb-bar .db-tl-link { margin-left: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .db-spin, .db-s-dot, .db-step.now { animation: none; }
}
</style>
