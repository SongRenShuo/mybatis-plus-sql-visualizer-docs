<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useDevBoard } from '../../composables/useDevBoard'
import {
  buildPipelineSteps,
  buildReleaseFlowModel,
  cardShortPoints,
  fmt,
  formatBeijingTime,
  formatClock,
  formatDateTime,
  formatDuration,
  formatRelative,
  formatRelativeDays,
  formatShortDateTime,
  itemShortSummary,
  lastPassRun,
  stageMeta,
  t,
  type Locale,
  type ReleaseCard
} from './devBoard'

const props = withDefaults(defineProps<{ locale?: Locale }>(), { locale: 'zh' })
const locale = computed<Locale>(() => (props.locale === 'en' ? 'en' : 'zh'))
const { data, stale, failureReason, lastSampledAt } = useDevBoard()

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

const sampledLabel = computed(() => formatDateTime(lastSampledAt.value, locale.value))
const relativeSampled = computed(() => formatRelative(lastSampledAt.value, clockMs.value, locale.value))
const staleDetail = computed(() =>
  failureReason.value === 'upstream' ? t('staleUpstream', locale.value) : t('staleNetwork', locale.value)
)

const lastPass = computed(() => lastPassRun(data.value.ci))
const pipelineSteps = computed(() => buildPipelineSteps(data.value.ci.liveRun))
const recentRuns = computed(() => data.value.ci.recentRuns.slice(0, 3))
const maxDuration = computed(() => Math.max(1, ...recentRuns.value.map((r) => r.durationSec || 0)))

const ciBig = computed(() => {
  const live = data.value.ci.liveRun
  if (live) return `${live.doneJobs} / ${live.totalJobs}`
  return lastPass.value ? formatDuration(lastPass.value.durationSec, locale.value) : '—'
})

const ciSub = computed(() => {
  const live = data.value.ci.liveRun
  if (live) {
    return [
      t('jobsDone', locale.value),
      `${t('current', locale.value)} ${live.currentStep.name} ${live.currentStep.done}/${live.currentStep.total}`
    ].join(' · ')
  }
  const parts: string[] = []
  if (lastPass.value?.createdAt) {
    parts.push(`${t('lastPass', locale.value)} ${formatBeijingTime(lastPass.value.createdAt)}`)
  }
  if (data.value.ci.recentRuns.length) {
    parts.push(`${data.value.ci.recentRuns.length} ${t('checksUnit', locale.value)}`)
  }
  return parts.join(' · ')
})

const ciKvLeft = computed(() => {
  const live = data.value.ci.liveRun
  if (live) return `${t('elapsed', locale.value)} ${formatClock(liveElapsedSec.value)} · ${t('refresh15', locale.value)}`
  return lastPass.value ? `${lastPass.value.name} · ${lastPass.value.conclusion}` : ''
})

const ciProgress = computed(() => {
  const live = data.value.ci.liveRun
  if (!live || !live.totalJobs) return 100
  return Math.min(100, Math.max(0, (live.doneJobs / live.totalJobs) * 100))
})

const ciMeta = computed(() => {
  const live = data.value.ci.liveRun
  const name = live?.name || lastPass.value?.name || ''
  const tail = live
    ? t('ciMetaRunning', locale.value)
    : `${t('ciMetaIdle', locale.value)} ${formatBeijingTime(data.value.ci.checkedAt)}`
  return [name, tail].filter(Boolean).join(' · ')
})

function releaseSub(card: ReleaseCard | null): string {
  if (!card) return ''
  const head = card.publishedAt
    ? [formatRelativeDays(card.publishedAt, clockMs.value, locale.value), formatBeijingTime(card.publishedAt)]
        .filter(Boolean)
        .join(' ')
    : ''
  const tail = card.ideCompat
    ? `${t('ideCompat', locale.value)} ${card.ideCompat}`
    : card.channel === 'beta'
      ? t('betaHint', locale.value)
      : ''
  return [head, tail].filter(Boolean).join(' · ')
}

function conclusionText(conclusion: string): string {
  if (conclusion === 'success') return t('success', locale.value)
  if (conclusion === 'failure') return t('failure', locale.value)
  return t('superseded', locale.value)
}

function barWidth(durationSec: number): string {
  if (!durationSec || durationSec <= 0) return '0%'
  return `${Math.max(6, Math.round((durationSec / maxDuration.value) * 100))}%`
}

const releaseFlow = computed(() =>
  buildReleaseFlowModel(data.value.recentReleases, clockMs.value, locale.value)
)

const releasesMeta = computed(() =>
  `${t('releasesMeta', locale.value)} · ${fmt('collapsedReleases', locale.value, releaseFlow.value.collapsed)}`
)

const STAGE_ORDER = ['规划中', '开发中', '内测 Beta', '已发布'] as const
const stageColumns = computed(() =>
  STAGE_ORDER.map((stage) => {
    const meta = stageMeta(stage, locale.value)
    return {
      stage,
      label: meta.label,
      cls: meta.cls,
      items: data.value.inDevelopment.filter((item) => item.stage === stage)
    }
  })
)
const releasedHidden = computed(() => Math.max(0, stageColumns.value[3].items.length - 1))
const holdItems = computed(() => data.value.inDevelopment.filter((item) => item.stage === '暂停或延期'))

const devMeta = computed(() => {
  const parts = stageColumns.value.map((col) => `${col.label} ${col.items.length}`)
  if (releasedHidden.value > 0) {
    parts[3] += `（${fmt('releasedShown', locale.value, releasedHidden.value)}）`
  }
  parts.push(`${t('pauseShort', locale.value)} ${holdItems.value.length}`)
  return parts.join(' · ')
})
</script>

<template>
  <div class="dev-board">
    <div class="db-wrap">
      <div class="db-hero">
        <div>
          <h1 class="db-title">
            {{ t('titlePrefix', locale) }}<em>{{ t('titleAccent', locale) }}</em>{{ t('titleSuffix', locale) }}
          </h1>
          <p class="db-lead">{{ t('lead', locale) }}</p>
        </div>
        <div class="db-hero-meta">
          <span class="db-live" :class="{ stale }"><i aria-hidden="true"></i>{{ stale ? t('staleLive', locale) : t('live', locale) }}</span>
          <span>{{ t('syncedAt', locale) }} <b>{{ relativeSampled }}</b></span>
          <span v-if="stale" class="db-stale-msg">{{ staleDetail }} · {{ t('syncStaleAt', locale) }} {{ sampledLabel }}</span>
          <span><b>{{ t('source', locale) }}</b> {{ t('sourceText', locale) }}</span>
          <span><b>{{ t('sync', locale) }}</b> {{ t('syncDesc', locale) }}</span>
        </div>
      </div>

      <div class="db-cards">
        <div class="db-panel db-card">
          <div class="db-card-k">
            <span class="db-dot g" aria-hidden="true"></span>{{ t('latestStable', locale) }}
            <span class="db-pill stable">{{ t('stableBadge', locale) }}</span>
          </div>
          <div class="db-card-big">{{ data.latestStable?.version || t('empty', locale) }}</div>
          <div class="db-card-sub">{{ releaseSub(data.latestStable) }}</div>
          <ul v-if="cardShortPoints(data.latestStable).length" class="db-card-pts">
            <li v-for="(pt, idx) in cardShortPoints(data.latestStable)" :key="`stable-pt-${idx}`">{{ pt }}</li>
          </ul>
        </div>
        <div class="db-panel db-card">
          <div class="db-card-k">
            <span class="db-dot a" aria-hidden="true"></span>{{ t('latestBeta', locale) }}
            <span class="db-pill beta">{{ t('betaBadge', locale) }}</span>
          </div>
          <div class="db-card-big">{{ data.latestBeta?.version || t('empty', locale) }}</div>
          <div class="db-card-sub">{{ releaseSub(data.latestBeta) }}</div>
          <ul v-if="cardShortPoints(data.latestBeta).length" class="db-card-pts">
            <li v-for="(pt, idx) in cardShortPoints(data.latestBeta)" :key="`beta-pt-${idx}`">{{ pt }}</li>
          </ul>
        </div>
        <div class="db-panel db-card">
          <div class="db-card-k">
            <span class="db-dot b" aria-hidden="true"></span>{{ t('buildChecks', locale) }}
            <span class="db-pill ci">{{ data.ci.liveRun ? t('ciRunningPill', locale) : t('ciLastPassPill', locale) }}</span>
          </div>
          <div class="db-card-big">{{ ciBig }}</div>
          <div class="db-card-sub">{{ ciSub }}</div>
          <div class="db-barline" :class="{ run: data.ci.liveRun }">
            <i :style="{ width: `${ciProgress}%` }"></i>
          </div>
          <div class="db-kv">
            <span>{{ ciKvLeft }}</span>
            <b>{{ data.ci.liveRun ? t('running', locale) : t('pass', locale) }}</b>
          </div>
        </div>
      </div>

      <section class="db-section">
        <div class="db-sec-head">
          <h2>{{ t('pipelineTitle', locale) }}</h2>
          <span class="db-meta">{{ ciMeta }}</span>
        </div>
        <div class="db-panel db-pipe">
          <div class="db-steps">
            <div
              v-for="(step, idx) in pipelineSteps"
              :key="`step-${idx}`"
              class="db-step-node"
              :class="step.state"
            >
              <div class="db-circ">{{ step.state === 'done' ? '✓' : '' }}</div>
              <div class="db-nm">{{ step.name }}</div>
              <div class="db-st">{{ step.stateLabel }}</div>
            </div>
          </div>
          <div class="db-runs">
            <div v-for="(run, idx) in recentRuns" :key="`run-${idx}-${run.createdAt}`" class="db-run">
              <span class="db-run-nm">{{ run.name }}</span>
              <span
                class="db-run-tag"
                :class="run.conclusion === 'success' ? 'ok' : run.conclusion === 'failure' ? 'fail' : 'sup'"
              >{{ conclusionText(run.conclusion) }}</span>
              <div class="db-run-track">
                <i :class="{ sup: run.conclusion === 'superseded' }" :style="{ width: barWidth(run.durationSec) }"></i>
              </div>
              <span class="db-run-dur">{{ formatDuration(run.durationSec, locale) }}</span>
              <span class="db-run-date">{{ formatShortDateTime(run.createdAt, locale) }}<template v-if="run.releaseVersion"> · {{ run.releaseVersion }}</template></span>
            </div>
          </div>
        </div>
      </section>

      <section class="db-section">
        <div class="db-sec-head">
          <h2>{{ t('releasesTitle', locale) }}</h2>
          <span class="db-meta">{{ releasesMeta }}</span>
        </div>
        <div class="db-panel db-flow">
          <svg
            class="db-flow-svg"
            viewBox="0 0 1180 184"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            :aria-label="t('releasesTitle', locale)"
          >
            <text x="22" y="46" class="db-lbl" fill="var(--green)">STABLE</text>
            <text x="22" y="146" class="db-lbl" fill="var(--amber)">BETA</text>
            <line x1="104" y1="42" x2="1150" y2="42" stroke="var(--green-line)" stroke-width="1.2" />
            <line x1="104" y1="142" x2="1150" y2="142" stroke="var(--amber-line)" stroke-width="1.2" />
            <path v-if="releaseFlow.curve" :d="releaseFlow.curve" fill="none" stroke="var(--amber)" stroke-width="1.8" />
            <path :d="releaseFlow.fork" fill="none" stroke="var(--amber-line)" stroke-width="1.4" stroke-dasharray="4 4" />
            <template v-for="node in releaseFlow.nodes" :key="node.version">
              <circle
                :cx="node.x"
                :cy="node.y"
                :r="node.bold ? 7 : 6.5"
                :fill="node.bold ? 'var(--green)' : 'var(--panel)'"
                :stroke="node.bold ? 'var(--green)' : 'var(--amber)'"
                stroke-width="2"
              />
              <text
                :x="node.labelX"
                :y="node.labelY"
                text-anchor="middle"
                class="db-flow-txt"
                :font-weight="node.bold ? 700 : 400"
                fill="var(--ink)"
              >{{ node.version }}</text>
              <text
                v-if="!node.bold"
                :x="node.noteX"
                :y="node.noteY"
                text-anchor="middle"
                class="db-flow-note"
                fill="var(--muted)"
              >{{ node.time }} · {{ node.role }}</text>
            </template>
            <text
              v-if="releaseFlow.promotionNote"
              :x="releaseFlow.promotionNote.x"
              :y="releaseFlow.promotionNote.y"
              text-anchor="middle"
              class="db-flow-note"
              fill="var(--green)"
            >{{ releaseFlow.promotionNote.text }}</text>
            <text
              :x="releaseFlow.forkNote.x"
              :y="releaseFlow.forkNote.y"
              text-anchor="middle"
              class="db-flow-note"
              fill="var(--faint)"
            >{{ releaseFlow.forkNote.text }}</text>
          </svg>
          <div class="db-mobile-flow">
            <div v-for="row in releaseFlow.mobileRows" :key="row.version" class="db-mf-row">
              <span class="db-mf-dot" :class="row.channel === 'stable' ? 'st' : 'bt'" aria-hidden="true"></span>
              <div>
                <div class="db-mf-v">{{ row.version }}</div>
                <div class="db-mf-n">{{ row.line }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="db-section">
        <div class="db-sec-head">
          <h2>{{ t('devTitle', locale) }}</h2>
          <span class="db-meta">{{ devMeta }}</span>
        </div>
        <div class="db-board">
          <div
            v-for="(col, colIdx) in stageColumns"
            :key="col.stage"
            class="db-col"
          >
            <div class="db-rail" :class="col.cls"></div>
            <div class="db-cap">{{ col.label }}<span>{{ col.items.length }}</span></div>
            <div class="db-col-body">
              <template v-if="col.stage === '已发布'">
                <div v-for="(item, idx) in col.items.slice(0, 1)" :key="`rel-${idx}`" class="db-item">
                  <div class="db-item-t">{{ item.topic }}</div>
                  <div v-if="itemShortSummary(item.summary)" class="db-item-d">{{ itemShortSummary(item.summary) }}</div>
                </div>
                <div v-if="releasedHidden > 0" class="db-empty">{{ fmt('releasedCollapsed', locale, releasedHidden) }}</div>
                <div v-if="!col.items.length" class="db-empty">{{ t('boardEmpty', locale) }}</div>
              </template>
              <template v-else>
                <div v-for="(item, idx) in col.items" :key="`col-${colIdx}-${idx}`" class="db-item">
                  <div class="db-item-t">{{ item.topic }}</div>
                  <div v-if="itemShortSummary(item.summary)" class="db-item-d">{{ itemShortSummary(item.summary) }}</div>
                </div>
                <div v-if="!col.items.length" class="db-empty">{{ t('boardEmpty', locale) }}</div>
              </template>
            </div>
          </div>
        </div>
        <div v-if="holdItems.length" class="db-hold">
          <span class="db-pill hold">{{ t('holdTitle', locale) }}</span>
          <template v-for="(item, idx) in holdItems" :key="`hold-${idx}`">
            <b>{{ item.topic }}</b>
            <span v-if="itemShortSummary(item.summary)">· {{ itemShortSummary(item.summary) }}</span>
          </template>
        </div>
      </section>

      <div class="db-foot">
        <span>{{ t('footerDisclaimer', locale) }}</span>
        <span>{{ t('sampledAt', locale) }} {{ sampledLabel }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dev-board {
  --bg: #f5f8f9;
  --panel: #fff;
  --panel-2: #fbfcfd;
  --line: #d8e1e4;
  --line-soft: #e8eef0;
  --ink: #152527;
  --muted: #566e70;
  --faint: #8aa0a1;
  --green: #0f9a6e;
  --green-soft: rgba(15, 154, 110, 0.08);
  --green-line: rgba(15, 154, 110, 0.48);
  --amber: #c07d1d;
  --amber-soft: rgba(192, 125, 29, 0.08);
  --amber-line: rgba(192, 125, 29, 0.48);
  --blue: #1f76d2;
  --blue-soft: rgba(31, 118, 210, 0.08);
  --blue-line: rgba(31, 118, 210, 0.48);
  --rose: #c06572;
  --rose-soft: rgba(192, 101, 114, 0.08);
  --sup-bar: #9db9cf;
  --grid: rgba(20, 40, 45, 0.06);
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  min-height: calc(100vh - var(--vp-nav-height, 64px));
  color: var(--ink);
  background-color: var(--bg);
  background-image:
    linear-gradient(var(--grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 24px 24px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
}
.dark .dev-board {
  --bg: #0b1114;
  --panel: #101a1e;
  --panel-2: #0d161a;
  --line: #24353c;
  --line-soft: #1b2a30;
  --ink: #ebf4f2;
  --muted: #94adaa;
  --faint: #63807e;
  --green: #3ee0a3;
  --green-soft: rgba(62, 224, 163, 0.1);
  --green-line: rgba(62, 224, 163, 0.48);
  --amber: #f2b65e;
  --amber-soft: rgba(242, 182, 94, 0.1);
  --amber-line: rgba(242, 182, 94, 0.48);
  --blue: #74beff;
  --blue-soft: rgba(116, 190, 255, 0.1);
  --blue-line: rgba(116, 190, 255, 0.48);
  --rose: #e58b96;
  --rose-soft: rgba(229, 139, 150, 0.1);
  --sup-bar: #4a6a80;
  --grid: rgba(255, 255, 255, 0.042);
}
.dev-board * { box-sizing: border-box; }
@media (max-width: 959px) {
  .dev-board { padding-top: var(--vp-nav-height, 64px); }
}
.db-wrap { max-width: 1240px; margin: 0 auto; padding: 38px 32px 48px; }

.db-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  margin-bottom: 28px;
}
.db-title {
  margin: 0 0 6px !important;
  border: none !important;
  padding: 0 !important;
  font-size: 34px !important;
  font-weight: 700 !important;
  letter-spacing: -0.9px;
  line-height: 1.25 !important;
  color: var(--ink);
}
.db-title em { font-style: normal; color: var(--green); }
.db-lead {
  margin: 0 !important;
  color: var(--muted);
  font-size: 13px;
}
.db-hero-meta {
  text-align: right;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--faint);
  line-height: 1.8;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.db-hero-meta b { color: var(--muted); font-weight: 600; }
.db-stale-msg { color: var(--amber); }
.db-live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--green-line);
  color: var(--green);
  background: var(--green-soft);
  padding: 2px 7px;
  border-radius: 3px;
  font-size: 10px;
  white-space: nowrap;
}
.db-live i { width: 6px; height: 6px; border-radius: 50%; background: var(--green); }
.db-live.stale { border-color: var(--amber-line); color: var(--amber); background: var(--amber-soft); }
.db-live.stale i { background: var(--amber); }

.db-panel { border: 1px solid var(--line); border-radius: 6px; background: var(--panel); }
.db-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 32px; }
.db-card { padding: 18px 20px; display: flex; flex-direction: column; min-width: 0; }
.db-card-k {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11.5px;
  color: var(--muted);
  flex-wrap: wrap;
}
.db-dot { width: 6px; height: 6px; border-radius: 50%; flex: 0 0 auto; }
.db-dot.g { background: var(--green); }
.db-dot.a { background: var(--amber); }
.db-dot.b { background: var(--blue); }
.db-pill {
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.4px;
  padding: 1px 6px;
  border-radius: 3px;
  white-space: nowrap;
}
.db-pill.stable { color: var(--green); border: 1px solid var(--green-line); background: var(--green-soft); }
.db-pill.beta { color: var(--amber); border: 1px solid var(--amber-line); background: var(--amber-soft); }
.db-pill.ci { color: var(--blue); border: 1px solid var(--blue-line); background: var(--blue-soft); }
.db-card-big {
  font-family: var(--mono);
  font-size: 36px;
  font-weight: 700;
  letter-spacing: -1.5px;
  margin: 10px 0 5px;
  line-height: 1.15;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.db-card-sub {
  font-size: 11.5px;
  color: var(--muted);
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
}
.db-card-pts {
  margin: 11px 0 0 !important;
  padding: 0 !important;
  list-style: none !important;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.65;
}
.db-card-pts li { display: flex; gap: 6px; }
.db-card-pts li::before { content: "▸"; color: var(--faint); flex: 0 0 auto; }

.db-barline { height: 7px; background: var(--line); border-radius: 3px; overflow: hidden; margin: 12px 0 9px; }
.db-barline > i { display: block; height: 100%; background: var(--green); }
.db-barline.run > i { background: var(--blue); }
.db-kv {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 10.5px;
  color: var(--muted);
  font-family: var(--mono);
  flex-wrap: wrap;
}
.db-kv b { color: var(--ink); font-weight: 600; }

.db-section { margin-bottom: 34px; }
.db-sec-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin: 0 0 12px;
}
.db-sec-head h2 {
  margin: 0 !important;
  border: none !important;
  padding: 0 !important;
  font-size: 17px !important;
  font-weight: 650 !important;
  line-height: 1.4 !important;
  color: var(--ink);
}
.db-meta { font-family: var(--mono); font-size: 10px; color: var(--faint); overflow-wrap: anywhere; }

.db-pipe { padding: 24px 26px 18px; }
.db-steps { display: flex; align-items: flex-start; justify-content: space-between; position: relative; margin-bottom: 24px; }
.db-steps::before { content: ""; position: absolute; left: 10%; right: 10%; top: 10px; height: 1px; background: var(--line); }
.db-step-node { position: relative; z-index: 1; text-align: center; flex: 1; min-width: 0; }
.db-circ {
  width: 21px;
  height: 21px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--panel);
  margin: 0 auto 7px;
  display: grid;
  place-items: center;
  font-size: 10px;
  color: var(--faint);
}
.db-step-node.done .db-circ { border-color: var(--green-line); color: var(--green); background: var(--green-soft); }
.db-step-node.now .db-circ { border: 2px solid var(--blue); color: var(--blue); background: var(--blue-soft); outline: 2px solid var(--blue-soft); }
.db-nm { font-size: 11px; color: var(--ink); overflow-wrap: anywhere; }
.db-st { font-family: var(--mono); font-size: 9.5px; color: var(--faint); margin-top: 2px; }
.db-step-node.now .st, .db-step-node.now .db-st { color: var(--blue); }

.db-runs { border-top: 1px solid var(--line-soft); padding-top: 11px; display: grid; gap: 9px; }
.db-run {
  display: grid;
  grid-template-columns: 152px 58px minmax(0, 1fr) 90px 148px;
  align-items: center;
  gap: 11px;
  font-size: 11px;
}
.db-run-nm { color: var(--ink); overflow-wrap: anywhere; }
.db-run-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 3px;
  text-align: center;
  white-space: nowrap;
}
.db-run-tag.ok { color: var(--green); background: var(--green-soft); border: 1px solid var(--green-line); }
.db-run-tag.fail { color: var(--amber); background: var(--amber-soft); border: 1px solid var(--amber-line); }
.db-run-tag.sup { color: var(--faint); background: var(--line-soft); border: 1px solid var(--line); }
.db-run-track { height: 8px; background: var(--line-soft); border-radius: 3px; overflow: hidden; }
.db-run-track > i { display: block; height: 100%; background: var(--green); opacity: 0.75; }
.db-run-track > i.sup { background: var(--sup-bar); opacity: 1; }
.db-run-dur, .db-run-date {
  font-family: var(--mono);
  color: var(--muted);
  text-align: right;
  font-size: 10px;
  white-space: nowrap;
}
.db-run-date { color: var(--faint); }

.db-flow { padding: 8px 24px 14px; }
.db-flow-svg { width: 100%; height: auto; display: block; }
.db-flow-txt { font-family: var(--mono); font-size: 11px; }
.db-lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.5px; }
.db-flow-note { font-size: 10px; }
.db-mobile-flow { display: none; }

.db-board { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.db-col { border: 1px solid var(--line); border-radius: 6px; background: var(--panel); overflow: hidden; min-width: 0; }
.db-cap {
  padding: 11px 14px;
  border-bottom: 1px solid var(--line-soft);
  font-size: 12px;
  display: flex;
  justify-content: space-between;
}
.db-cap span { font-family: var(--mono); color: var(--faint); }
.db-rail { height: 2px; }
.db-rail.green { background: var(--green); }
.db-rail.blue { background: var(--blue); }
.db-rail.amber { background: var(--amber); }
.db-rail.muted { background: var(--green-line); }
.db-rail.rose { background: var(--rose); }
.db-col-body { padding: 10px; display: grid; align-content: start; gap: 8px; }
.db-item { border: 1px solid var(--line); border-radius: 4px; padding: 11px 12px; background: var(--panel-2); }
.db-item-t { font-size: 12px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.db-item-d { font-size: 10.5px; color: var(--muted); margin-top: 4px; line-height: 1.5; overflow-wrap: anywhere; }
.db-empty {
  border: 1px dashed var(--line);
  border-radius: 4px;
  padding: 13px;
  text-align: center;
  color: var(--faint);
  font-size: 10.5px;
}
.db-hold {
  margin-top: 9px;
  border: 1px solid var(--line);
  border-radius: 5px;
  padding: 9px 13px;
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--panel);
}
.db-hold b { color: var(--ink); font-weight: 600; }
.db-pill.hold { color: var(--rose); border: 1px solid var(--rose); background: var(--rose-soft); }

.db-foot {
  border-top: 1px solid var(--line);
  padding-top: 11px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 10px;
  color: var(--faint);
}

@media (max-width: 860px) {
  .db-wrap { padding: 22px 16px 36px; }
  .db-title { font-size: 27px !important; }
  .db-hero-meta { text-align: left; justify-content: flex-start; }
  .db-cards { grid-template-columns: 1fr; }
  .db-card-pts { font-size: 11px; }
  .db-run { grid-template-columns: minmax(0, 1fr) 56px 86px; }
  .db-run-track, .db-run-date { display: none; }
  .db-board { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .db-flow-svg { display: none; }
  .db-mobile-flow { display: block; padding: 12px 16px 16px; }
  .db-mf-row {
    display: grid;
    grid-template-columns: 14px minmax(0, 1fr);
    gap: 10px;
    align-items: start;
    padding: 7px 0;
    border-bottom: 1px dashed var(--line-soft);
  }
  .db-mf-row:last-child { border-bottom: 0; }
  .db-mf-dot { width: 9px; height: 9px; border-radius: 50%; margin-top: 4px; }
  .db-mf-dot.st { background: var(--green); border: 1px solid var(--green); }
  .db-mf-dot.bt { background: var(--amber); border: 1px solid var(--amber); }
  .db-mf-v { font-family: var(--mono); font-size: 11.5px; }
  .db-mf-n { font-size: 10px; color: var(--muted); margin-top: 2px; }
}
@media (max-width: 480px) {
  .db-wrap { padding-left: 16px; padding-right: 16px; }
  .db-board { grid-template-columns: 1fr; }
}
</style>
