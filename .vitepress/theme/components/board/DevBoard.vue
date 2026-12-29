<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useDevBoard } from '../../composables/useDevBoard'
import {
  betaCardPoints,
  buildAiActivityRows,
  buildCiGraphModel,
  buildConclusionMix,
  buildPipelineSteps,
  buildPipelineSummary,
  buildReleaseFlowModel,
  buildReleaseTicks,
  cardShortPoints,
  ciStateText,
  drawerPoints,
  fmt,
  formatBeijingDate,
  formatClock,
  formatDateTime,
  formatDuration,
  formatEventTime,
  formatGraphDuration,
  formatJobTime,
  formatRelative,
  formatShortDateTime,
  graphStateText,
  holdSummary,
  itemShortSummary,
  jobStateText,
  lastPassRun,
  pipelineIdleText,
  runDetailPoints,
  stageMeta,
  t,
  type CiRun,
  type DevelopmentItem,
  type JobState,
  type JobStepState,
  type JobTimeInfo,
  type Locale,
  type PublicCiJob,
  type PublicGraphNode,
  type PublicJobStep,
  type ReleaseCard,
  type ReleaseTick,
  AI_WORKSPACES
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

const liveAnchor = ref<{ elapsedSec: number; at: number } | null>(null)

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
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
  if (liveClockTimer) clearInterval(liveClockTimer)
  clockTimer = null
  liveClockTimer = null
  window.removeEventListener('keydown', onKeydown)
})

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
const sampledUtc8 = computed(() => `${sampledLabel.value} UTC+8`)
const relativeSampled = computed(() => formatRelative(lastSampledAt.value, clockMs.value, locale.value))
const staleDetail = computed(() =>
  failureReason.value === 'upstream' ? t('staleUpstream', locale.value) : t('staleNetwork', locale.value)
)

const lastPass = computed(() => lastPassRun(data.value.ci))
const pipelineSteps = computed(() => buildPipelineSteps(data.value.ci.liveRun, locale.value))
const idleLine = computed(() => pipelineIdleText(data.value.ci, clockMs.value, locale.value))
const recentRuns = computed(() => data.value.ci.recentRuns.slice(0, 5))
const DEFAULT_VISIBLE = 3
const jobsExpanded = ref(false)
const runsExpanded = ref(false)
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
    parts.push(`${t('lastPass', locale.value)} ${formatEventTime(lastPass.value.createdAt, clockMs.value, locale.value)}`)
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
    : `${t('ciMetaIdle', locale.value)} ${formatEventTime(data.value.ci.checkedAt, clockMs.value, locale.value)}`
  return [name, tail].filter(Boolean).join(' · ')
})

const aiActivityRows = computed(() =>
  buildAiActivityRows(data.value.aiActivity, clockMs.value, locale.value)
)
const aiActivityMeta = computed(() =>
  `${aiActivityRows.value.length}/${AI_WORKSPACES.length} · ${t('aiMeta', locale.value)}`
)

const pipelineSummary = computed(() =>
  buildPipelineSummary({ ...data.value.ci, recentRuns: recentRuns.value }, liveElapsedSec.value, locale.value)
)
const conclusionMix = computed(() => buildConclusionMix(recentRuns.value))
/** 运行中取 ci.liveRun.jobs；空闲态取最近一次完成 run 的真实 jobs；字段缺失时优雅降级为空 */
const activeJobs = computed<PublicCiJob[]>(() => {
  const live = data.value.ci.liveRun
  if (live?.jobs?.length) return live.jobs
  return live ? [] : recentRuns.value[0]?.jobs || []
})
const maxJobDuration = computed(() => Math.max(1, ...activeJobs.value.map((j) => j.durationSec || 0)))
/** 默认只列前 3 条，统计汇总/结论条仍按完整 recentRuns 计算 */
const visibleJobs = computed(() =>
  jobsExpanded.value ? activeJobs.value : activeJobs.value.slice(0, DEFAULT_VISIBLE)
)
const visibleRuns = computed(() =>
  runsExpanded.value ? recentRuns.value : recentRuns.value.slice(0, DEFAULT_VISIBLE)
)
function jobTimeInfo(job: PublicCiJob): JobTimeInfo {
  return formatJobTime(job, data.value.ci, clockMs.value, locale.value)
}

function releaseSub(card: ReleaseCard | null): string {
  if (!card) return ''
  const head = card.publishedAt ? formatEventTime(card.publishedAt, clockMs.value, locale.value) : ''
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
  if (conclusion === 'in_progress') return t('stateRunning', locale.value)
  return t('superseded', locale.value)
}

function runTone(conclusion: string): string {
  if (conclusion === 'success') return 'ok'
  if (conclusion === 'failure') return 'fail'
  if (conclusion === 'in_progress') return 'in_progress'
  return 'sup'
}

function barWidth(durationSec: number, max = maxDuration.value): string {
  if (!durationSec || durationSec <= 0) return '0%'
  return `${Math.max(6, Math.round((durationSec / Math.max(1, max)) * 100))}%`
}

function stepStateLabel(state: JobStepState): string {
  return state === 'done'
    ? t('stepDone', locale.value)
    : state === 'in_progress'
      ? t('stepRunning', locale.value)
      : state === 'failure'
        ? t('failure', locale.value)
        : t('stepWaiting', locale.value)
}

function jobTone(state: JobState): DrawerDetail['tone'] {
  if (state === 'done') return 'stable'
  if (state === 'failure') return 'hold'
  return state === 'in_progress' ? 'ci' : 'neutral'
}

const expandedJobs = ref<Record<string, boolean>>({})
function jobKey(prefix: string, idx: number, name: string): string {
  return `${prefix}-${idx}-${name}`
}
function isJobExpanded(prefix: string, idx: number, name: string): boolean {
  return Boolean(expandedJobs.value[jobKey(prefix, idx, name)])
}
function toggleJob(prefix: string, idx: number, name: string): void {
  const key = jobKey(prefix, idx, name)
  expandedJobs.value = { ...expandedJobs.value, [key]: !expandedJobs.value[key] }
}

// ---------- ci.graph 依赖图（真实后端图驱动，缺失时整块隐藏） ----------

type CiView = 'graph' | 'jobs' | 'steps'
type CiJobFilter = 'all' | 'done' | 'failure' | 'skipped'

const ciGraph = computed(() => data.value.ci.graph)
const graphModel = computed(() => (ciGraph.value ? buildCiGraphModel(ciGraph.value, locale.value) : null))
const graphMeta = computed(() => {
  const ci = data.value.ci
  const trigger = ci.liveRun?.name || lastPass.value?.name || ''
  const totalJobs =
    ciGraph.value?.nodes.reduce(
      (sum, n) => sum + (n.kind === 'matrix' ? (n.count ?? n.jobs?.length ?? 0) : 1),
      0
    ) || 0
  const duration = formatDuration(ci.liveRun ? liveElapsedSec.value : lastPass.value?.durationSec || 0, locale.value)
  return [
    trigger ? `${t('graphTrigger', locale.value)} ${trigger}` : '',
    `${t('graphSampled', locale.value)} ${sampledUtc8.value}`,
    ciStateText(ci.state, locale.value),
    duration ? `${t('graphTotalDuration', locale.value)} ${duration}` : '',
    totalJobs ? fmt('graphJobsCount', locale.value, totalJobs) : ''
  ]
    .filter(Boolean)
    .join(' · ')
})

const graphScrollRef = ref<HTMLElement | null>(null)
const graphZoom = ref(1)
const graphSvgWidth = computed(() => Math.max(920, Math.round((graphModel.value?.width || 920) * graphZoom.value)))
function graphZoomBy(delta: number): void {
  graphZoom.value = Math.min(1.6, Math.max(0.75, Math.round((graphZoom.value + delta) * 100) / 100))
}
function graphResetZoom(): void {
  const avail = graphScrollRef.value?.clientWidth || 0
  const fit = avail && graphModel.value?.width ? avail / graphModel.value.width : 1
  graphZoom.value = Math.min(1, Math.max(0.75, Math.round(fit * 100) / 100))
  if (graphScrollRef.value) graphScrollRef.value.scrollLeft = 0
}

const ciView = ref<CiView>('graph')
const activeGraphNodeId = ref('')
const ciJobFilter = ref<CiJobFilter>('all')
const activeJobIdx = ref(-1)
const expandedStepIdx = ref(-1)

const activeGraphNode = computed<PublicGraphNode | null>(
  () => ciGraph.value?.nodes.find((n) => n.id === activeGraphNodeId.value) || null
)
const activeGraphJobs = computed<PublicCiJob[]>(() => activeGraphNode.value?.jobs || [])
const activeGraphDone = computed(() => activeGraphJobs.value.filter((j) => j.state === 'done').length)
const activeGraphJob = computed<PublicCiJob | null>(() => activeGraphJobs.value[activeJobIdx.value] || null)
const activeGraphSteps = computed<PublicJobStep[]>(() => activeGraphJob.value?.steps || [])

const filteredGraphJobs = computed<Array<{ job: PublicCiJob; idx: number }>>(() =>
  activeGraphJobs.value
    .map((job, idx) => ({ job, idx }))
    .filter(({ job }) => {
      if (ciJobFilter.value === 'all') return true
      if (ciJobFilter.value === 'done') return job.state === 'done'
      if (ciJobFilter.value === 'failure') return job.state === 'failure'
      return job.state === 'waiting' || job.state === 'skipped'
    })
)

const ciJobFilters = computed<Array<{ key: CiJobFilter; label: string }>>(() => [
  { key: 'all', label: t('graphFilterAll', locale.value) },
  { key: 'done', label: t('graphFilterDone', locale.value) },
  { key: 'failure', label: t('graphFilterFailure', locale.value) },
  { key: 'skipped', label: t('graphFilterSkipped', locale.value) }
])

function openGraphJobs(node: PublicGraphNode): void {
  if (node.kind !== 'matrix' || !node.jobs?.length) return
  activeGraphNodeId.value = node.id
  ciView.value = 'jobs'
  ciJobFilter.value = 'all'
  activeJobIdx.value = -1
  expandedStepIdx.value = -1
}

function openGraphJobSteps(idx: number): void {
  if (!activeGraphJobs.value[idx]) return
  activeJobIdx.value = idx
  expandedStepIdx.value = -1
  ciView.value = 'steps'
}

function backToGraphJobs(): void {
  activeJobIdx.value = -1
  expandedStepIdx.value = -1
  ciView.value = 'jobs'
}

function backToGraph(): void {
  activeGraphNodeId.value = ''
  activeJobIdx.value = -1
  expandedStepIdx.value = -1
  ciJobFilter.value = 'all'
  ciView.value = 'graph'
}

function toggleGraphStep(idx: number): void {
  expandedStepIdx.value = expandedStepIdx.value === idx ? -1 : idx
}

function graphStepInfo(job: PublicCiJob, step: PublicJobStep): string {
  const time = jobTimeInfo(job)
  const duration = formatDuration(job.durationSec, locale.value) || '—'
  return fmt('graphStepInfo', locale.value, {
    state: stepStateLabel(step.state),
    start: t('graphStepStart', locale.value),
    time: time.text,
    dur: t('graphStepDuration', locale.value),
    duration
  })
}

watch(ciGraph, (g) => {
  if (!g) backToGraph()
  else if (activeGraphNodeId.value && !g.nodes.some((n) => n.id === activeGraphNodeId.value)) backToGraph()
})

function graphNodeTone(state: PublicGraphNode['state']): DrawerDetail['tone'] {
  if (state === 'done') return 'stable'
  if (state === 'failure') return 'hold'
  return state === 'in_progress' ? 'ci' : 'neutral'
}

function openGraphNodeDetail(node: PublicGraphNode): void {
  const deps = ciGraph.value?.edges.filter((e) => e.to === node.id).length || 0
  openDetail(
    {
      tag: graphStateText(node.state, locale.value).toUpperCase(),
      tone: graphNodeTone(node.state),
      title: node.label,
      rows: [
        {
          k: t('graphNodeKind', locale.value),
          v: node.kind === 'matrix' ? t('graphNodeKindMatrix', locale.value) : t('graphNodeKindSingle', locale.value)
        },
        { k: t('kState', locale.value), v: graphStateText(node.state, locale.value) },
        { k: t('kDuration', locale.value), v: formatDuration(node.durationSec, locale.value) || '—' },
        ...(node.kind === 'matrix'
          ? [{ k: t('graphNodeJobs', locale.value), v: String(node.count ?? node.jobs?.length ?? 0) }]
          : []),
        { k: t('graphNodeDeps', locale.value), v: String(deps) },
        { k: t('kSource', locale.value), v: t('graphSource', locale.value) }
      ],
      points: [],
      ...(node.jobs?.length ? { group: 'job' as const, index: 0 } : {})
    },
    node.jobs || []
  )
}

function toggleGraphNode(node: PublicGraphNode): void {
  if (node.kind === 'matrix' && node.jobs?.length) openGraphJobs(node)
  else openGraphNodeDetail(node)
}

function releaseTimeLabel(tick: ReleaseTick): string {
  return [
    formatEventTime(tick.publishedAt, clockMs.value, locale.value),
    tick.channel === 'stable' ? t('stableRelease', locale.value) : t('betaRelease', locale.value)
  ]
    .filter(Boolean)
    .join(' · ')
}

const releaseFlow = computed(() => buildReleaseFlowModel(data.value.recentReleases, locale.value))
const releaseTicks = computed(() =>
  buildReleaseTicks(data.value.recentReleases, data.value.latestStable, locale.value)
)
const releasesMeta = computed(() =>
  `${t('releasesMeta', locale.value)} · ${fmt('releaseTicksMeta', locale.value, releaseTicks.value.length)}`
)
const selectedVersion = ref('')
const selectedReleaseIdx = computed(() => {
  const idx = releaseTicks.value.findIndex((r) => r.version === selectedVersion.value)
  return idx >= 0 ? idx : Math.max(0, releaseTicks.value.length - 1)
})
const selectedTick = computed(() => releaseTicks.value[selectedReleaseIdx.value] || null)

function selectRelease(idx: number): void {
  const tick = releaseTicks.value[idx]
  if (tick) selectedVersion.value = tick.version
}

const STAGE_ORDER = ['规划中', '开发中', '内测 Beta', '待发版', '已发布'] as const
const RELEASED_COL_IDX = STAGE_ORDER.indexOf('已发布')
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
const releasedHidden = computed(() => Math.max(0, stageColumns.value[RELEASED_COL_IDX].items.length - 1))
const holdItems = computed(() => data.value.inDevelopment.filter((item) => item.stage === '暂停或延期'))
const visibleItems = computed(() =>
  stageColumns.value.map((col) => (col.stage === '已发布' ? col.items.slice(0, 1) : col.items))
)
const drawerItems = computed<Array<{ item: DevelopmentItem; col: (typeof stageColumns.value)[number] }>>(() =>
  stageColumns.value.flatMap((col, colIdx) =>
    visibleItems.value[colIdx].map((item) => ({ item, col }))
  )
)
function itemIndex(item: DevelopmentItem): number {
  return drawerItems.value.findIndex((entry) => entry.item === item)
}

const devMeta = computed(() => {
  const parts = stageColumns.value.map((col) => `${col.label} ${col.items.length}`)
  if (releasedHidden.value > 0) {
    parts[RELEASED_COL_IDX] += `（${fmt('releasedShown', locale.value, releasedHidden.value)}）`
  }
  parts.push(`${t('pauseShort', locale.value)} ${holdItems.value.length}`)
  return parts.join(' · ')
})

// ---------- 全元素单击详情抽屉 ----------

interface DrawerRow {
  k: string
  v: string
}
type DrawerGroup = 'release' | 'run' | 'item' | 'job'
interface DrawerDetail {
  tag: string
  tone: 'stable' | 'beta' | 'ci' | 'hold' | 'neutral'
  title: string
  rows: DrawerRow[]
  points: string[]
  /** 紧凑竖排时间线（仅时间点，AI 活动用） */
  timeline?: string[]
  jobs?: PublicCiJob[]
  steps?: PublicJobStep[]
  group?: DrawerGroup
  index?: number
  liveElapsed?: boolean
}

const drawerOpen = ref(false)
const detail = ref<DrawerDetail | null>(null)
const drawerJobs = ref<PublicCiJob[]>([])
const drawerDetailJobs = computed<PublicCiJob[]>(() => detail.value?.jobs || [])
const drawerMaxJobDuration = computed(() => Math.max(1, ...drawerDetailJobs.value.map((j) => j.durationSec || 0)))

function openDetail(d: DrawerDetail, jobs: PublicCiJob[] = []): void {
  detail.value = d
  drawerJobs.value = jobs
  drawerOpen.value = true
}

function closeDetail(): void {
  drawerOpen.value = false
}

watch(liveElapsedSec, (sec) => {
  const d = detail.value
  if (!d?.liveElapsed) return
  const key = t('elapsed', locale.value)
  const row = d.rows.find((r) => r.k === key)
  if (row) row.v = `${formatClock(sec)} · ${t('refresh15', locale.value)}`
})

function onKeydown(e: KeyboardEvent): void {
  if (!drawerOpen.value) return
  if (e.key === 'Escape') closeDetail()
  if (e.key === 'ArrowLeft') navDetail(-1)
  if (e.key === 'ArrowRight') navDetail(1)
}

function navDisabled(delta: number): boolean {
  const cur = detail.value
  if (!cur?.group || typeof cur.index !== 'number') return true
  const len =
    cur.group === 'release'
      ? releaseTicks.value.length
      : cur.group === 'run'
        ? recentRuns.value.length
        : cur.group === 'job'
          ? drawerJobs.value.length
          : drawerItems.value.length
  return cur.index + delta < 0 || cur.index + delta >= len
}

function navDetail(delta: number): void {
  const cur = detail.value
  if (!cur?.group || typeof cur.index !== 'number' || navDisabled(delta)) return
  if (cur.group === 'release') {
    const next = cur.index + delta
    selectRelease(next)
    openReleaseDetail(next)
  } else if (cur.group === 'run') {
    openRunDetail(cur.index + delta)
  } else if (cur.group === 'job') {
    openJobDetail(drawerJobs.value, cur.index + delta)
  } else {
    openItemDetail(cur.index + delta)
  }
}

function openReleaseDetail(idx: number): void {
  const tick = releaseTicks.value[idx]
  if (!tick) return
  openDetail({
    tag: tick.channel === 'stable' ? t('stableBadge', locale.value) : t('betaBadge', locale.value),
    tone: tick.channel === 'stable' ? 'stable' : 'beta',
    title: tick.version,
    rows: [
      { k: t('kChannel', locale.value), v: tick.channel.toUpperCase() },
      { k: t('kTime', locale.value), v: formatEventTime(tick.publishedAt, clockMs.value, locale.value) },
      { k: t('kSource', locale.value), v: t('drawerReleaseSource', locale.value) }
    ],
    points: tick.sameNotesAs ? [fmt('sameBatchNotes', locale.value, tick.sameNotesAs)] : drawerPoints([tick.summary], 3),
    group: 'release',
    index: idx
  })
}

function onTickClick(idx: number): void {
  selectRelease(idx)
  openReleaseDetail(idx)
}

function onFlowNodeClick(version: string): void {
  const idx = releaseTicks.value.findIndex((r) => r.version === version)
  if (idx >= 0) onTickClick(idx)
}

function openStableCardDetail(): void {
  const card = data.value.latestStable
  if (!card) return
  openDetail({
    tag: t('stableBadge', locale.value),
    tone: 'stable',
    title: `${t('latestStable', locale.value)} · ${card.version}`,
    rows: [
      { k: t('kChannel', locale.value), v: card.channel.toUpperCase() },
      { k: t('kPublished', locale.value), v: formatEventTime(card.publishedAt, clockMs.value, locale.value) },
      ...(card.ideCompat ? [{ k: t('kIdeCompat', locale.value), v: card.ideCompat }] : [])
    ],
    points: drawerPoints(card.notes, 5)
  })
}

function openBetaCardDetail(): void {
  const card = data.value.latestBeta
  if (!card) return
  const points = betaCardPoints(card, data.value.latestStable, locale.value)
  const collapsed = data.value.latestStable && points.length === 1 && points[0].includes(data.value.latestStable.version)
  openDetail({
    tag: t('betaBadge', locale.value),
    tone: 'beta',
    title: `${t('latestBeta', locale.value)} · ${card.version}`,
    rows: [
      { k: t('kChannel', locale.value), v: card.channel.toUpperCase() },
      { k: t('kPublished', locale.value), v: formatEventTime(card.publishedAt, clockMs.value, locale.value) },
      { k: t('kPolicy', locale.value), v: t('betaHint', locale.value) }
    ],
    points: collapsed ? points : drawerPoints(card.notes, 5)
  })
}

function openCiCardDetail(): void {
  const live = data.value.ci.liveRun
  const pass = lastPass.value
  const lastPassValue = pass?.createdAt
    ? `${formatEventTime(pass.createdAt, clockMs.value, locale.value)} · ${formatDuration(pass.durationSec, locale.value) || '—'}`
    : ''
  openDetail({
    tag: live
      ? t('ciRunningPill', locale.value)
      : pass?.conclusion === 'failure'
        ? t('failure', locale.value).toUpperCase()
        : t('pass', locale.value),
    tone: 'ci',
    title: t('drawerCiTitle', locale.value),
    rows: [
      { k: t('kState', locale.value), v: ciStateText(live ? 'in_progress' : data.value.ci.state, locale.value) },
      { k: t('kChecked', locale.value), v: formatEventTime(data.value.ci.checkedAt, clockMs.value, locale.value) },
      ...(live
        ? [
            { k: t('kJobs', locale.value), v: `${live.doneJobs} / ${live.totalJobs}` },
            {
              k: t('kCurrentStep', locale.value),
              v: `${live.currentStep.name} ${live.currentStep.done}/${live.currentStep.total}`
            },
            { k: t('elapsed', locale.value), v: `${formatClock(liveElapsedSec.value)} · ${t('refresh15', locale.value)}` }
          ]
        : []),
      ...(lastPassValue ? [{ k: t('kLastPass', locale.value), v: lastPassValue }] : []),
      { k: t('kRecent', locale.value), v: String(data.value.ci.recentRuns.length) },
      { k: t('kTtl', locale.value), v: t('drawerTtl', locale.value) }
    ],
    points: [t('drawerCiBoost', locale.value), t('drawerCiNote', locale.value)],
    jobs: activeJobs.value,
    liveElapsed: Boolean(live)
  })
}

function openStepDetail(idx: number): void {
  const step = pipelineSteps.value[idx]
  if (!step) return
  const live = data.value.ci.liveRun
  openDetail({
    tag: step.state === 'done' ? 'DONE' : step.state === 'now' ? 'RUNNING' : 'WAITING',
    tone: step.state === 'now' ? 'ci' : 'neutral',
    title: `${t('drawerStepTitle', locale.value)} · ${step.name}`,
    rows: [
      { k: t('kStep', locale.value), v: `${idx + 1} / ${pipelineSteps.value.length}` },
      { k: t('kState', locale.value), v: step.stateLabel },
      ...(live && step.state === 'now' && live.currentStep.name
        ? [
            {
              k: t('kCurrentStep', locale.value),
              v: `${live.currentStep.name} ${live.currentStep.done}/${live.currentStep.total}`
            }
          ]
        : []),
      { k: t('kSource', locale.value), v: t('drawerStepSource', locale.value) }
    ],
    points: []
  })
}

function openJobDetail(jobs: PublicCiJob[], idx: number): void {
  const job = jobs[idx]
  if (!job) return
  openDetail({
    tag: jobStateText(job.state, locale.value).toUpperCase(),
    tone: jobTone(job.state),
    title: `${t('drawerJobTitle', locale.value)} · ${job.name}`,
    rows: [
      { k: t('kName', locale.value), v: job.name },
      { k: t('kState', locale.value), v: jobStateText(job.state, locale.value) },
      { k: t('kStep', locale.value), v: job.stepTotal ? `${job.stepDone}/${job.stepTotal}` : '—' },
      { k: t('kDuration', locale.value), v: formatDuration(job.durationSec, locale.value) || '—' },
      { k: t('kTime', locale.value), v: jobTimeInfo(job).text },
      { k: t('kSource', locale.value), v: t('drawerJobsSource', locale.value) }
    ],
    points: [],
    steps: job.steps,
    group: 'job',
    index: idx
  }, jobs)
}

function openRunDetail(idx: number): void {
  const run: CiRun | undefined = recentRuns.value[idx]
  if (!run) return
  openDetail({
    tag: run.conclusion === 'success' ? t('pass', locale.value)
      : run.conclusion === 'failure' ? 'FAIL'
        : run.conclusion === 'in_progress' ? t('stateRunning', locale.value) : 'SUPERSEDED',
    tone: run.conclusion === 'success' ? 'stable' : 'beta',
    title: `${t('drawerRunTitle', locale.value)} · ${run.name}`,
    rows: [
      { k: t('kName', locale.value), v: run.name },
      { k: t('kConclusion', locale.value), v: ciStateText(run.conclusion, locale.value) },
      { k: t('kDuration', locale.value), v: formatDuration(run.durationSec, locale.value) || '—' },
      { k: t('kTime', locale.value), v: formatEventTime(run.createdAt, clockMs.value, locale.value) },
      ...(run.releaseVersion ? [{ k: t('kRelease', locale.value), v: run.releaseVersion }] : [])
    ],
    points: runDetailPoints(run, data.value.ci, locale.value),
    jobs: run.jobs,
    group: 'run',
    index: idx
  })
}

function openItemDetail(idx: number): void {
  const entry = drawerItems.value[idx]
  if (!entry) return
  const { item, col } = entry
  openDetail({
    tag: col.label,
    tone: col.stage === '内测 Beta' ? 'beta' : col.stage === '已发布' ? 'stable' : 'neutral',
    title: item.topic,
    rows: [
      { k: t('kStage', locale.value), v: col.label },
      { k: t('kWindow', locale.value), v: item.window },
      { k: t('kUpdated', locale.value), v: formatBeijingDate(item.updatedAt) }
    ],
    points: drawerPoints([item.summary], 3),
    group: 'item',
    index: idx
  })
}

function openColumnDetail(col: (typeof stageColumns.value)[number]): void {
  openDetail({
    tag: 'STAGE',
    tone: 'neutral',
    title: `${t('drawerStageTitle', locale.value)} · ${col.label}`,
    rows: [
      { k: t('kItems', locale.value), v: String(col.items.length) },
      { k: t('kSource', locale.value), v: t('drawerRoadmapSource', locale.value) },
      { k: t('kPolicy', locale.value), v: t('drawerStagePolicy', locale.value) }
    ],
    points: []
  })
}

function openHoldDetail(item: DevelopmentItem): void {
  const meta = stageMeta(item.stage, locale.value)
  openDetail({
    tag: meta.label,
    tone: 'hold',
    title: `${item.topic} · ${t('holdTitle', locale.value)}`,
    rows: [
      { k: t('kStage', locale.value), v: meta.label },
      { k: t('kUpdated', locale.value), v: formatBeijingDate(item.updatedAt) }
    ],
    points: drawerPoints([item.summary], 3)
  })
}

function openLiveDetail(): void {
  openDetail({
    tag: stale.value ? t('staleLive', locale.value) : t('live', locale.value),
    tone: stale.value ? 'beta' : 'stable',
    title: t('drawerLiveTitle', locale.value),
    rows: [
      { k: t('kState', locale.value), v: stale.value ? t('staleLive', locale.value) : t('live', locale.value) },
      { k: t('kTtl', locale.value), v: t('drawerTtl', locale.value) },
      { k: t('kLastSampled', locale.value), v: sampledUtc8.value },
      ...(stale.value ? [{ k: t('kStale', locale.value), v: staleDetail.value }] : [])
    ],
    points: []
  })
}

function openFooterDetail(): void {
  openDetail({
    tag: 'POLICY',
    tone: 'neutral',
    title: t('drawerFooterTitle', locale.value),
    rows: [
      { k: t('kPolicy', locale.value), v: t('footerDisclaimer', locale.value) },
      { k: t('kLastSampled', locale.value), v: sampledUtc8.value }
    ],
    points: []
  })
}

/** AI 中性详情抽屉：工作区全称 + 状态/活动/子任务/角色/开始与时长/上次活动/更新时间 + 最近活动时间线；
 *  仅白名单代号、中性枚举、纯数字、脱敏任务一句话与时间点，绝无任务原文、路径、编号、分支与 commit */
function openAiActivityDetail(idx: number): void {
  const row = aiActivityRows.value[idx]
  if (!row) return
  openDetail({
    tag: t('aiDrawerTag', locale.value),
    tone: row.item.state === 'running' ? 'ci' : 'neutral',
    title: row.workspaceFull,
    rows: [
      { k: t('kWorkspace', locale.value), v: row.workspace },
      { k: t('kState', locale.value), v: row.state },
      { k: t('kActivity', locale.value), v: row.activity },
      ...(row.tasks.length > 1
        ? row.tasks.map((task, i) => ({ k: String(i + 1), v: task }))
        : (row.taskLine ? [{ k: t('kTask', locale.value), v: row.taskLine }] : [])),
      ...(row.tasks.length > 1 ? [] : (row.countRaw ? [{ k: t('kSubtasks', locale.value), v: row.countRaw }] : [])),
      ...(row.rolesText ? [{ k: t('kRoles', locale.value), v: row.rolesText }] : []),
      ...(row.startedAtText ? [{ k: t('kStarted', locale.value), v: row.startedAtText }] : []),
      ...(row.durationText ? [{ k: t('kDuration', locale.value), v: row.durationText }] : []),
      { k: t('kLastActivity', locale.value), v: row.updatedAtText },
      { k: t('kDataUpdated', locale.value), v: formatDateTime(data.value.generatedAt, locale.value) },
      { k: t('kSource', locale.value), v: t('aiDrawerSource', locale.value) }
    ],
    timeline: row.recentTexts,
    points: [t('aiDrawerPolicy', locale.value)]
  })
}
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
          <div class="db-hero-row">
            <span
              class="db-live db-click"
              :class="{ stale }"
              role="button"
              tabindex="0"
              @click="openLiveDetail"
            ><i aria-hidden="true"></i>{{ stale ? t('staleLive', locale) : t('live', locale) }}</span>
            <span>{{ t('syncedAt', locale) }} <b>{{ relativeSampled }}</b></span>
          </div>
          <div class="db-hero-row">
            <span><b>{{ t('source', locale) }}</b> {{ t('sourceText', locale) }}</span>
            <span><b>{{ t('sync', locale) }}</b> {{ t('syncDesc', locale) }}</span>
          </div>
          <div v-if="stale" class="db-hero-row db-stale-msg">{{ staleDetail }} · {{ t('syncStaleAt', locale) }} {{ sampledLabel }}</div>
        </div>
      </div>

      <div class="db-cards">
        <div class="db-panel db-card db-click" role="button" tabindex="0" @click="openStableCardDetail">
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
        <div class="db-panel db-card db-click" role="button" tabindex="0" @click="openBetaCardDetail">
          <div class="db-card-k">
            <span class="db-dot a" aria-hidden="true"></span>{{ t('latestBeta', locale) }}
            <span class="db-pill beta">{{ t('betaBadge', locale) }}</span>
          </div>
          <div class="db-card-big">{{ data.latestBeta?.version || t('empty', locale) }}</div>
          <div class="db-card-sub">{{ releaseSub(data.latestBeta) }}</div>
          <ul v-if="betaCardPoints(data.latestBeta, data.latestStable, locale).length" class="db-card-pts">
            <li v-for="(pt, idx) in betaCardPoints(data.latestBeta, data.latestStable, locale)" :key="`beta-pt-${idx}`">{{ pt }}</li>
          </ul>
        </div>
        <div class="db-panel db-card db-click" role="button" tabindex="0" @click="openCiCardDetail">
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

      <section v-if="aiActivityRows.length" class="db-section" data-ai-activity-section>
        <div class="db-sec-head">
          <h2>{{ t('aiTitle', locale) }}</h2>
          <span class="db-meta">{{ aiActivityMeta }}</span>
        </div>
        <div class="db-panel db-ai-strip" data-ai-strip>
          <div
            v-for="(row, idx) in aiActivityRows"
            :key="row.item.workspace"
            class="db-ai-row db-click"
            role="button"
            tabindex="0"
            :data-ai-workspace="row.item.workspace"
            @click="openAiActivityDetail(idx)"
            @keydown.enter.prevent="openAiActivityDetail(idx)"
            @keydown.space.prevent="openAiActivityDetail(idx)"
          >
            <span class="db-ai-top">
              <span class="db-ai-dot" :class="`st-${row.item.state}`" aria-hidden="true"></span>
              <b class="db-ai-ws">{{ row.workspace }}</b>
              <span class="db-ai-sep" aria-hidden="true">·</span>
              <span class="db-ai-act">{{ row.activity }}</span>
            </span>
            <span v-if="row.taskLine" class="db-ai-task">{{ row.taskLine }}</span>
            <span class="db-ai-foot">
              <span class="db-ai-side">
                <span v-if="row.parallelText || row.count" class="db-ai-count">{{ row.parallelText || row.count }}</span>
                <span v-if="row.count && row.durationText" class="db-ai-sep" aria-hidden="true">·</span>
                <span v-if="row.durationText" class="db-ai-dur">{{ row.durationText }}</span>
              </span>
              <span class="db-ai-time">{{ row.time }}</span>
            </span>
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
            <div class="db-cap db-click" role="button" tabindex="0" @click="openColumnDetail(col)">{{ col.label }}<span>{{ col.items.length }}</span></div>
            <div class="db-col-body">
              <template v-if="col.stage === '已发布'">
                <div
                  v-for="(item, idx) in visibleItems[colIdx]"
                  :key="`rel-${idx}`"
                  class="db-item db-click"
                  role="button"
                  tabindex="0"
                  @click="openItemDetail(itemIndex(item))"
                >
                  <div class="db-item-t">{{ item.topic }}</div>
                  <div v-if="itemShortSummary(item.summary)" class="db-item-d">{{ itemShortSummary(item.summary) }}</div>
                </div>
                <div v-if="releasedHidden > 0" class="db-empty">{{ fmt('releasedCollapsed', locale, releasedHidden) }}</div>
                <div v-if="!col.items.length" class="db-empty">{{ t('boardEmpty', locale) }}</div>
              </template>
              <template v-else>
                <div
                  v-for="(item, idx) in visibleItems[colIdx]"
                  :key="`col-${colIdx}-${idx}`"
                  class="db-item db-click"
                  role="button"
                  tabindex="0"
                  @click="openItemDetail(itemIndex(item))"
                >
                  <div class="db-item-t">{{ item.topic }}</div>
                  <div v-if="itemShortSummary(item.summary)" class="db-item-d">{{ itemShortSummary(item.summary) }}</div>
                </div>
                <div v-if="!col.items.length" class="db-empty">{{ t('boardEmpty', locale) }}</div>
              </template>
            </div>
          </div>
        </div>
        <div v-if="holdItems.length" class="db-hold db-click" role="button" tabindex="0" @click="openHoldDetail(holdItems[0])">
          <span class="db-pill hold">{{ t('holdTitle', locale) }}</span>
          <template v-for="(item, idx) in holdItems" :key="`hold-${idx}`">
            <b>{{ item.topic }}</b>
            <span v-if="holdSummary(item.summary)">· {{ holdSummary(item.summary) }}</span>
          </template>
        </div>
      </section>

      <section class="db-section" data-build-section data-graph-section :data-ci-view="ciView">
        <div class="db-sec-head">
          <h2>{{ t('buildTitle', locale) }}</h2>
          <span class="db-meta">{{ graphModel && ciGraph ? graphMeta : ciMeta }}</span>
        </div>
        <template v-if="graphModel && ciGraph">
        <div class="db-panel db-graph-panel" data-graph-panel>
          <!-- graph：GitHub 式依赖图，节点仅状态圆标 + 名称 + 短耗时 -->
          <div v-if="ciView === 'graph'" class="db-graph-canvas">
            <div ref="graphScrollRef" class="db-graph-scroll">
              <svg
                class="db-graph-svg"
                :style="{ width: `${graphSvgWidth}px` }"
                :viewBox="`0 0 ${graphModel.width} ${graphModel.height}`"
                role="img"
                :aria-label="t('graphTitle', locale)"
              >
                <g
                  v-for="(edge, idx) in graphModel.edges"
                  :key="`graph-edge-${idx}-${edge.from}-${edge.to}`"
                  class="db-graph-edge-wrap"
                >
                  <path class="db-graph-edge" :d="edge.d" fill="none" />
                  <circle class="db-graph-dot" :cx="edge.x1" :cy="edge.y1" r="2.4" />
                  <circle class="db-graph-dot" :cx="edge.x2" :cy="edge.y2" r="2.4" />
                </g>
                <g
                  v-for="n in graphModel.nodes"
                  :key="`graph-node-${n.node.id}`"
                  class="db-graph-node"
                  :class="`st-${n.node.state}`"
                  :data-graph-node="n.node.id"
                  role="button"
                  tabindex="0"
                  :aria-label="`${n.node.label} · ${n.stateText}`"
                  @click="toggleGraphNode(n.node)"
                  @keydown.enter.prevent="toggleGraphNode(n.node)"
                  @keydown.space.prevent="toggleGraphNode(n.node)"
                >
                  <g v-if="n.tabLabel" class="db-graph-tab">
                    <rect :x="n.x + 8" :y="n.y - 14" :width="n.tabW" height="15" rx="3" />
                    <text :x="n.x + 14" :y="n.y - 3">{{ n.tabLabel }}</text>
                  </g>
                  <rect class="db-graph-card" :x="n.x" :y="n.y" :width="n.w" :height="n.h" rx="6" />
                  <g
                    class="db-graph-status"
                    :class="`st-${n.node.state}`"
                    :transform="`translate(${n.x + 20}, ${n.y + 20})`"
                    aria-hidden="true"
                  >
                    <circle r="8" />
                    <path v-if="n.node.state === 'done'" class="db-graph-glyph" d="M -4.2 0.2 l 2.4 2.6 l 4.6 -5.4" />
                    <path
                      v-else-if="n.node.state === 'failure'"
                      class="db-graph-glyph"
                      d="M -3.2 -3.2 l 6.4 6.4 M 3.2 -3.2 l -6.4 6.4"
                    />
                    <g v-else-if="n.node.state === 'skipped' || n.node.state === 'waiting'" class="db-graph-glyph">
                      <circle r="4.6" fill="none" />
                      <line x1="-3.4" y1="3.4" x2="3.4" y2="-3.4" />
                    </g>
                    <circle v-else class="db-graph-pulse" r="2.8" />
                  </g>
                  <text class="db-graph-label" :x="n.x + 36" :y="n.y + 24">{{ n.labelText }}</text>
                  <text
                    v-if="n.durationText"
                    class="db-graph-dur"
                    :x="n.x + n.w - 12"
                    :y="n.y + 24"
                    text-anchor="end"
                  >{{ n.durationText }}</text>
                  <template v-if="n.node.kind === 'matrix'">
                    <g
                      class="db-graph-status"
                      :class="`st-${n.node.state}`"
                      :transform="`translate(${n.x + 20}, ${n.y + 46})`"
                      aria-hidden="true"
                    >
                      <circle r="8" />
                      <path v-if="n.node.state === 'done'" class="db-graph-glyph" d="M -4.2 0.2 l 2.4 2.6 l 4.6 -5.4" />
                      <path
                        v-else-if="n.node.state === 'failure'"
                        class="db-graph-glyph"
                        d="M -3.2 -3.2 l 6.4 6.4 M 3.2 -3.2 l -6.4 6.4"
                      />
                      <g v-else-if="n.node.state === 'skipped' || n.node.state === 'waiting'" class="db-graph-glyph">
                        <circle r="4.6" fill="none" />
                        <line x1="-3.4" y1="3.4" x2="3.4" y2="-3.4" />
                      </g>
                      <circle v-else class="db-graph-pulse" r="2.8" />
                    </g>
                    <text v-if="n.summaryText" class="db-graph-summary" :x="n.x + 36" :y="n.y + 50">{{ n.summaryText }}</text>
                    <g
                      v-if="n.node.jobs?.length"
                      class="db-graph-expand"
                      :data-graph-expand="n.node.id"
                      role="button"
                      tabindex="0"
                      @click.stop="openGraphJobs(n.node)"
                      @keydown.enter.prevent.stop="openGraphJobs(n.node)"
                      @keydown.space.prevent.stop="openGraphJobs(n.node)"
                    >
                      <text class="db-graph-expand-txt" :x="n.x + 36" :y="n.y + 70">{{ n.expandText }}</text>
                    </g>
                  </template>
                </g>
              </svg>
            </div>
            <span class="db-graph-hint">{{ t('graphScrollHint', locale) }}</span>
            <div class="db-graph-zoom" role="group" :aria-label="t('graphTitle', locale)">
              <button type="button" class="db-graph-zoom-fit" :aria-label="t('graphZoomReset', locale)" @click="graphResetZoom">{{ t('graphFit', locale) }}</button>
              <button type="button" :aria-label="t('graphZoomOut', locale)" @click="graphZoomBy(-0.15)">−</button>
              <button type="button" :aria-label="t('graphZoomIn', locale)" @click="graphZoomBy(0.15)">+</button>
            </div>
          </div>

          <!-- jobs：矩阵作业列表替换主区视图，支持状态筛选 -->
          <div v-else-if="ciView === 'jobs' && activeGraphNode" class="db-ci-view" data-graph-jobs-view>
            <div class="db-ci-view-head">
              <button type="button" class="db-ci-back" data-graph-back="graph" @click="backToGraph">{{ t('graphBackToGraph', locale) }}</button>
              <div class="db-ci-view-title">
                <b>{{ t('graphAllJobsTitle', locale) }} · {{ activeGraphNode.label }}</b>
                <span class="db-ci-view-count">{{ fmt('graphCompletedCount', locale, { d: activeGraphDone, t: activeGraphJobs.length }) }}</span>
              </div>
              <div class="db-ci-filters" role="group" :aria-label="t('graphFilterAll', locale)">
                <button
                  v-for="f in ciJobFilters"
                  :key="f.key"
                  type="button"
                  class="db-ci-filter"
                  :class="{ on: ciJobFilter === f.key }"
                  :data-graph-filter="f.key"
                  @click="ciJobFilter = f.key"
                >{{ f.label }}</button>
              </div>
            </div>
            <div class="db-ci-list">
              <div
                v-for="entry in filteredGraphJobs"
                :key="`graph-job-${entry.idx}-${entry.job.name}`"
                class="db-ci-row"
                :class="`st-${entry.job.state}`"
                :data-graph-job="entry.job.name"
                role="button"
                tabindex="0"
                @click="openGraphJobSteps(entry.idx)"
                @keydown.enter.prevent="openGraphJobSteps(entry.idx)"
                @keydown.space.prevent="openGraphJobSteps(entry.idx)"
              >
                <span class="db-ci-chevron" aria-hidden="true">›</span>
                <span class="db-ci-ico" :class="entry.job.state" aria-hidden="true">
                  <svg v-if="entry.job.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
                  <svg v-else-if="entry.job.state === 'failure'" viewBox="0 0 16 16" class="db-glyph"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" /></svg>
                  <span v-else-if="entry.job.state === 'in_progress'" class="db-job-pulse"></span>
                  <svg v-else viewBox="0 0 16 16" class="db-glyph"><circle cx="8" cy="8" r="5.5" /><path d="M4.5 11.5 11.5 4.5" /></svg>
                </span>
                <span class="db-ci-nm">{{ entry.job.name }}</span>
                <span v-if="formatGraphDuration(entry.job.durationSec)" class="db-ci-dur">{{ formatGraphDuration(entry.job.durationSec) }}</span>
                <span
                  class="db-ci-time"
                  :class="{ sampled: jobTimeInfo(entry.job).sampled }"
                  :title="jobTimeInfo(entry.job).title"
                >{{ jobTimeInfo(entry.job).text }}</span>
              </div>
              <div v-if="!filteredGraphJobs.length" class="db-ci-empty">{{ t('graphNoMatchingJobs', locale) }}</div>
            </div>
          </div>

          <!-- steps：选中作业的步骤竖排时间线，点 › 展开三态与开始时间/耗时说明 -->
          <div v-else-if="ciView === 'steps' && activeGraphJob" class="db-ci-view" data-graph-steps-view>
            <div class="db-ci-view-head">
              <div class="db-ci-back-row">
                <button type="button" class="db-ci-back" data-graph-back="jobs" @click="backToGraphJobs">{{ t('graphBackToJobs', locale) }}</button>
                <button type="button" class="db-ci-back" data-graph-back="graph" @click="backToGraph">{{ t('graphBackToGraph', locale) }}</button>
              </div>
              <div class="db-ci-view-title">
                <b>{{ activeGraphJob.name }}</b>
                <span class="db-ci-view-count">
                  {{ jobStateText(activeGraphJob.state, locale) }} · {{ jobTimeInfo(activeGraphJob).text }} · {{ formatDuration(activeGraphJob.durationSec, locale) || '—' }}
                </span>
              </div>
            </div>
            <div class="db-ci-list">
              <div
                v-for="(step, sIdx) in activeGraphSteps"
                :key="`graph-step-${sIdx}-${step.name}`"
                class="db-ci-step-group"
                :class="`st-${step.state}`"
                :data-graph-step="step.name"
              >
                <div
                  class="db-ci-row db-ci-step-row"
                  role="button"
                  tabindex="0"
                  :aria-expanded="expandedStepIdx === sIdx"
                  @click="toggleGraphStep(sIdx)"
                  @keydown.enter.prevent="toggleGraphStep(sIdx)"
                  @keydown.space.prevent="toggleGraphStep(sIdx)"
                >
                  <span class="db-ci-chevron" aria-hidden="true">{{ expandedStepIdx === sIdx ? '⌄' : '›' }}</span>
                  <span class="db-ci-ico" :class="step.state" aria-hidden="true">
                    <svg v-if="step.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
                    <span v-else-if="step.state === 'in_progress'" class="db-job-pulse"></span>
                    <svg v-else viewBox="0 0 16 16" class="db-glyph"><circle cx="8" cy="8" r="5.5" /><path d="M4.5 11.5 11.5 4.5" /></svg>
                  </span>
                  <span class="db-ci-nm">{{ step.name }}</span>
                </div>
                <div v-if="expandedStepIdx === sIdx" class="db-ci-step-detail">
                  {{ graphStepInfo(activeGraphJob, step) }}
                </div>
              </div>
              <div v-if="!activeGraphSteps.length" class="db-ci-empty">{{ t('graphNoJobs', locale) }}</div>
            </div>
          </div>
        </div>
        </template>
        <div class="db-panel db-pipe db-build-gap">
          <div v-if="activeJobs.length" class="db-jobs">
            <div
              v-for="(job, idx) in visibleJobs"
              :key="`job-pipe-${idx}-${job.name}`"
              class="db-job-group"
            >
              <div
                class="db-job"
                :class="`st-${job.state}`"
                :data-job="job.name"
                @click="toggleJob('pipe', idx, job.name)"
                @dblclick="openJobDetail(activeJobs, idx)"
              >
                <button
                  type="button"
                  class="db-job-toggle"
                  :aria-expanded="isJobExpanded('pipe', idx, job.name)"
                  :aria-label="isJobExpanded('pipe', idx, job.name) ? t('jobCollapse', locale) : t('jobExpand', locale)"
                  @click.stop="toggleJob('pipe', idx, job.name)"
                  @dblclick.stop
                >{{ isJobExpanded('pipe', idx, job.name) ? '▾' : '▸' }}</button>
                <span class="db-job-ico" :class="job.state" aria-hidden="true">
                  <svg v-if="job.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
                  <svg v-else-if="job.state === 'failure'" viewBox="0 0 16 16" class="db-glyph"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" /></svg>
                  <span v-else-if="job.state === 'in_progress'" class="db-job-pulse"></span>
                  <span v-else>⊘</span>
                </span>
                <span class="db-job-nm">{{ job.name }}</span>
                <span class="db-job-count">{{ job.stepTotal ? `${job.stepDone}/${job.stepTotal}` : '' }}</span>
                <div class="db-job-track"><i :class="job.state" :style="{ width: barWidth(job.durationSec, maxJobDuration) }"></i></div>
                <span class="db-job-dur">{{ formatDuration(job.durationSec, locale) }}</span>
                <button
                  type="button"
                  class="db-job-detail"
                  :aria-label="t('jobDetails', locale)"
                  @click.stop="openJobDetail(activeJobs, idx)"
                  @dblclick.stop
                >{{ t('jobDetails', locale) }}</button>
                <span
                  class="db-job-time"
                  :class="{ sampled: jobTimeInfo(job).sampled }"
                  :title="jobTimeInfo(job).title"
                >{{ jobTimeInfo(job).text }}</span>
              </div>
              <div v-if="isJobExpanded('pipe', idx, job.name) && job.steps.length" class="db-job-steps">
                <div
                  v-for="(step, sIdx) in job.steps"
                  :key="`job-step-${sIdx}-${step.name}`"
                  class="db-job-step"
                  :class="`st-${step.state}`"
                >
                  <span class="db-job-step-ico" :class="step.state" aria-hidden="true">
                    <svg v-if="step.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
                    <svg v-else-if="step.state === 'failure'" viewBox="0 0 16 16" class="db-glyph"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" /></svg>
                    <span v-else-if="step.state === 'in_progress'" class="db-job-pulse"></span>
                    <span v-else>⊘</span>
                  </span>
                  <span class="db-job-step-nm">{{ step.name }}</span>
                  <span class="db-job-step-st">{{ stepStateLabel(step.state) }}</span>
                </div>
              </div>
            </div>
            <button
              v-if="activeJobs.length > DEFAULT_VISIBLE"
              type="button"
              class="db-more"
              @click="jobsExpanded = !jobsExpanded"
            >{{ jobsExpanded ? t('jobsCollapseAll', locale) : fmt('jobsExpandAll', locale, activeJobs.length) }}</button>
          </div>
          <div v-else-if="pipelineSteps.length" class="db-steps-scroll">
            <div class="db-steps" :class="{ many: pipelineSteps.length > 5 }">
              <div
                v-for="(step, idx) in pipelineSteps"
                :key="`step-${step.name}-${idx}`"
                class="db-step-node db-click"
                :class="step.state"
                role="button"
                tabindex="0"
                @click="openStepDetail(idx)"
              >
                <div class="db-circ">{{ step.state === 'done' ? '✓' : '' }}</div>
                <div class="db-nm">{{ step.name }}</div>
                <div class="db-short">{{ step.shortName }}</div>
                <div class="db-st">{{ step.stateLabel }}</div>
              </div>
            </div>
          </div>
          <div
            v-if="!data.ci.liveRun"
            class="db-idle-line db-click"
            role="button"
            tabindex="0"
            @click="openCiCardDetail"
          ><i aria-hidden="true"></i>{{ idleLine }}</div>
          <div v-if="conclusionMix.total" class="db-ci-stack" aria-hidden="true">
            <i v-if="conclusionMix.success" class="g" :style="{ width: `${conclusionMix.success}%` }"></i>
            <i v-if="conclusionMix.failure" class="f" :style="{ width: `${conclusionMix.failure}%` }"></i>
            <i v-if="conclusionMix.superseded" class="s" :style="{ width: `${conclusionMix.superseded}%` }"></i>
          </div>
          <div class="db-ci-sum">
            <span>{{ pipelineSummary.recent }}</span>
            <span v-if="pipelineSummary.live">{{ pipelineSummary.live }}</span>
          </div>
          <div class="db-runs">
            <div
              v-for="(run, idx) in visibleRuns"
              :key="`run-${idx}-${run.createdAt}`"
              class="db-run db-click"
              role="button"
              tabindex="0"
              @click="openRunDetail(idx)"
            >
              <span
                class="db-run-ico"
                :class="runTone(run.conclusion)"
                aria-hidden="true"
              >{{ run.conclusion === 'success' ? '✓' : run.conclusion === 'failure' ? '✗' : run.conclusion === 'in_progress' ? '●' : '⊘' }}</span>
              <span class="db-run-nm">{{ run.name }}</span>
              <span
                class="db-run-tag"
                :class="runTone(run.conclusion)"
              >{{ conclusionText(run.conclusion) }}</span>
              <div class="db-run-track">
                <i :class="{ sup: run.conclusion === 'superseded', fail: run.conclusion === 'failure' }" :style="{ width: barWidth(run.durationSec) }"></i>
              </div>
              <span class="db-run-dur">{{ formatDuration(run.durationSec, locale) }}</span>
              <span class="db-run-date">{{ formatShortDateTime(run.createdAt, locale) }}<template v-if="run.releaseVersion"> · {{ run.releaseVersion }}</template></span>
            </div>
            <button
              v-if="recentRuns.length > DEFAULT_VISIBLE"
              type="button"
              class="db-more"
              @click="runsExpanded = !runsExpanded"
            >{{ runsExpanded ? t('runsCollapseAll', locale) : fmt('runsExpandAll', locale, recentRuns.length) }}</button>
          </div>
        </div>
      </section>

      <section class="db-section">
        <div class="db-sec-head">
          <h2>{{ t('releasesTitle', locale) }}</h2>
          <span class="db-meta">{{ releasesMeta }}</span>
        </div>
        <div class="db-panel db-flow">
          <div class="db-flow-scroll">
          <svg
            class="db-flow-svg"
            viewBox="0 0 980 184"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            :aria-label="t('releasesTitle', locale)"
          >
            <text x="22" y="46" class="db-lbl" fill="var(--green)">STABLE</text>
            <text x="22" y="146" class="db-lbl" fill="var(--amber)">BETA</text>
            <line x1="104" y1="42" x2="950" y2="42" stroke="var(--green-line)" stroke-width="1.2" />
            <line x1="104" y1="142" x2="950" y2="142" stroke="var(--amber-line)" stroke-width="1.2" />
            <path v-if="releaseFlow.curve" :d="releaseFlow.curve" fill="none" stroke="var(--amber)" stroke-width="1.8" />
            <path :d="releaseFlow.fork" fill="none" stroke="var(--amber-line)" stroke-width="1.4" stroke-dasharray="4 4" />
            <g
              v-for="node in releaseFlow.nodes"
              :key="`flow-${node.version}`"
              class="db-flow-node"
              @click="onFlowNodeClick(node.version)"
            >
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
                v-if="node.note"
                :x="node.noteX"
                :y="node.noteY"
                text-anchor="middle"
                class="db-flow-note"
                fill="var(--muted)"
              >{{ node.note }}</text>
            </g>
            <text
              v-if="releaseFlow.promotionNote"
              :x="releaseFlow.promotionNote.x"
              :y="releaseFlow.promotionNote.y"
              text-anchor="middle"
              class="db-flow-note"
              fill="var(--green)"
            >{{ releaseFlow.promotionNote.text }}</text>
            <text
              v-if="releaseFlow.forkNote"
              :x="releaseFlow.forkNote.x"
              :y="releaseFlow.forkNote.y"
              text-anchor="middle"
              class="db-flow-note"
              fill="var(--faint)"
            >{{ releaseFlow.forkNote.text }}</text>
          </svg>
          </div>
          <div class="db-release-strip">
            <button
              v-for="(tick, idx) in releaseTicks"
              :key="`tick-${tick.version}`"
              type="button"
              class="db-rs-node"
              :class="{ stable: tick.channel === 'stable', on: idx === selectedReleaseIdx }"
              @click="onTickClick(idx)"
            >{{ tick.short }}<span class="db-rs-d">{{ tick.time }}</span></button>
          </div>
          <div
            v-if="selectedTick"
            class="db-release-detail db-click"
            role="button"
            tabindex="0"
            @click="openReleaseDetail(selectedReleaseIdx)"
          >
            <span class="db-rd-v">{{ selectedTick.version }}</span>
            <span class="db-rd-st">{{ selectedTick.channel.toUpperCase() }}</span>
            <span class="db-rd-tm">{{ releaseTimeLabel(selectedTick) }}</span>
            <span class="db-rd-p">{{ selectedTick.points.join('；') }}</span>
          </div>
        </div>
      </section>

      <div class="db-foot">
        <span class="db-click" role="button" tabindex="0" @click="openFooterDetail">{{ t('footerDisclaimer', locale) }}</span>
        <span>{{ t('sampledAt', locale) }} {{ sampledLabel }}</span>
      </div>
    </div>

    <div class="db-drawer-mask" :class="{ on: drawerOpen }" @click="closeDetail"></div>
    <aside class="db-drawer" :class="{ on: drawerOpen }" aria-label="详情">
      <div class="db-dh">
        <span v-if="detail" class="db-pill" :class="detail.tone">{{ detail.tag }}</span>
        <b>{{ detail?.title || '' }}</b>
        <button type="button" @click="closeDetail">{{ t('drawerClose', locale) }}</button>
      </div>
      <div class="db-dmeta">
        <span>{{ t('drawerSampled', locale) }} {{ sampledUtc8 }}</span>
        <span> · {{ t('drawerEndpoint', locale) }}</span>
      </div>
      <div class="db-db">
        <div v-for="(row, idx) in detail?.rows || []" :key="`row-${idx}`" class="db-drow">
          <span class="db-dk">{{ row.k }}</span>
          <span class="db-dv">{{ row.v }}</span>
        </div>
        <ul v-if="detail?.points.length" class="db-dlist">
          <li v-for="(pt, idx) in detail.points" :key="`pt-${idx}`">{{ pt }}</li>
        </ul>
        <div v-if="detail?.timeline?.length" class="db-drawer-tl" data-ai-timeline>
          <div class="db-drawer-tl-cap">{{ t('aiTimelineCap', locale) }} · {{ detail.timeline.length }}</div>
          <ul class="db-drawer-tl-list">
            <li v-for="(point, idx) in detail.timeline" :key="`tl-${idx}`">
              <i aria-hidden="true"></i><span>{{ point }}</span>
            </li>
          </ul>
        </div>
        <div v-if="detail?.steps?.length" class="db-job-steps db-drawer-steps">
          <div
            v-for="(step, sIdx) in detail.steps"
            :key="`drawer-step-${sIdx}-${step.name}`"
            class="db-job-step"
            :class="`st-${step.state}`"
          >
            <span class="db-job-step-ico" :class="step.state" aria-hidden="true">
              <svg v-if="step.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
              <svg v-else-if="step.state === 'failure'" viewBox="0 0 16 16" class="db-glyph"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" /></svg>
              <span v-else-if="step.state === 'in_progress'" class="db-job-pulse"></span>
              <span v-else>⊘</span>
            </span>
            <span class="db-job-step-nm">{{ step.name }}</span>
            <span class="db-job-step-st">{{ stepStateLabel(step.state) }}</span>
          </div>
        </div>
        <div v-if="drawerDetailJobs.length" class="db-drawer-jobs">
          <div class="db-drawer-jobs-cap">{{ t('drawerJobTitle', locale) }} · {{ drawerDetailJobs.length }}</div>
          <div class="db-jobs">
            <div
              v-for="(job, idx) in drawerDetailJobs"
              :key="`job-drawer-${idx}-${job.name}`"
              class="db-job-group"
            >
              <div
                class="db-job"
                :class="`st-${job.state}`"
                :data-job="job.name"
                @click="toggleJob('drawer', idx, job.name)"
                @dblclick="openJobDetail(drawerDetailJobs, idx)"
              >
                <button
                  type="button"
                  class="db-job-toggle"
                  :aria-expanded="isJobExpanded('drawer', idx, job.name)"
                  :aria-label="isJobExpanded('drawer', idx, job.name) ? t('jobCollapse', locale) : t('jobExpand', locale)"
                  @click.stop="toggleJob('drawer', idx, job.name)"
                  @dblclick.stop
                >{{ isJobExpanded('drawer', idx, job.name) ? '▾' : '▸' }}</button>
                <span class="db-job-ico" :class="job.state" aria-hidden="true">
                  <svg v-if="job.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
                  <svg v-else-if="job.state === 'failure'" viewBox="0 0 16 16" class="db-glyph"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" /></svg>
                  <span v-else-if="job.state === 'in_progress'" class="db-job-pulse"></span>
                  <span v-else>⊘</span>
                </span>
                <span class="db-job-nm">{{ job.name }}</span>
                <span class="db-job-count">{{ job.stepTotal ? `${job.stepDone}/${job.stepTotal}` : '' }}</span>
                <div class="db-job-track"><i :class="job.state" :style="{ width: barWidth(job.durationSec, drawerMaxJobDuration) }"></i></div>
                <span class="db-job-dur">{{ formatDuration(job.durationSec, locale) }}</span>
                <button
                  type="button"
                  class="db-job-detail"
                  :aria-label="t('jobDetails', locale)"
                  @click.stop="openJobDetail(drawerDetailJobs, idx)"
                  @dblclick.stop
                >{{ t('jobDetails', locale) }}</button>
                <span
                  class="db-job-time"
                  :class="{ sampled: jobTimeInfo(job).sampled }"
                  :title="jobTimeInfo(job).title"
                >{{ jobTimeInfo(job).text }}</span>
              </div>
              <div v-if="isJobExpanded('drawer', idx, job.name) && job.steps.length" class="db-job-steps">
                <div
                  v-for="(step, sIdx) in job.steps"
                  :key="`djob-step-${sIdx}-${step.name}`"
                  class="db-job-step"
                  :class="`st-${step.state}`"
                >
                  <span class="db-job-step-ico" :class="step.state" aria-hidden="true">
                    <svg v-if="step.state === 'done'" viewBox="0 0 16 16" class="db-glyph"><path d="M3.2 8.4 6.4 11.6 12.8 4.6" /></svg>
                    <svg v-else-if="step.state === 'failure'" viewBox="0 0 16 16" class="db-glyph"><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" /></svg>
                    <span v-else-if="step.state === 'in_progress'" class="db-job-pulse"></span>
                    <span v-else>⊘</span>
                  </span>
                  <span class="db-job-step-nm">{{ step.name }}</span>
                  <span class="db-job-step-st">{{ stepStateLabel(step.state) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="detail?.group" class="db-dnav">
          <button type="button" :disabled="navDisabled(-1)" @click="navDetail(-1)">{{ t('drawerPrev', locale) }}</button>
          <button type="button" :disabled="navDisabled(1)" @click="navDetail(1)">{{ t('drawerNext', locale) }}</button>
        </div>
      </div>
    </aside>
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
  --muted: #52696b;
  --faint: #687f81;
  --green: #0f9a6e;
  --green-soft: rgba(15, 154, 110, 0.08);
  --green-line: rgba(15, 154, 110, 0.48);
  --amber: #c07d1d;
  --amber-soft: rgba(192, 125, 29, 0.08);
  --amber-line: rgba(192, 125, 29, 0.48);
  --blue: #1f76d2;
  --blue-soft: rgba(31, 118, 210, 0.08);
  --blue-line: rgba(31, 118, 210, 0.48);
  --violet: #7c4dc4;
  --violet-soft: rgba(124, 77, 196, 0.08);
  --violet-line: rgba(124, 77, 196, 0.48);
  --rose: #c06572;
  --rose-soft: rgba(192, 101, 114, 0.08);
  --red: #c23b4b;
  --red-soft: rgba(194, 59, 75, 0.08);
  --red-line: rgba(194, 59, 75, 0.48);
  --sup-bar: #9db9cf;
  --grid: rgba(20, 40, 45, 0.06);
  --drawer-mask: rgba(15, 30, 35, 0.08);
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
  --violet: #c4a1ff;
  --violet-soft: rgba(196, 161, 255, 0.1);
  --violet-line: rgba(196, 161, 255, 0.48);
  --rose: #e58b96;
  --rose-soft: rgba(229, 139, 150, 0.1);
  --red: #f0717f;
  --red-soft: rgba(240, 113, 127, 0.12);
  --red-line: rgba(240, 113, 127, 0.5);
  --sup-bar: #4a6a80;
  --grid: rgba(255, 255, 255, 0.042);
  --drawer-mask: rgba(0, 0, 0, 0.22);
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
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
.db-hero-row { display: flex; align-items: center; gap: 10px; }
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
.db-click { cursor: pointer; }
.db-card:hover, .db-item:hover, .db-hold:hover, .db-cap:hover, .db-release-detail:hover { border-color: var(--green-line); }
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
  color: var(--green);
  border: 1px solid var(--green-line);
  background: var(--green-soft);
}
.db-pill.stable { color: var(--green); border-color: var(--green-line); background: var(--green-soft); }
.db-pill.beta { color: var(--amber); border-color: var(--amber-line); background: var(--amber-soft); }
.db-pill.ci { color: var(--blue); border-color: var(--blue-line); background: var(--blue-soft); }
.db-pill.hold { color: var(--rose); border-color: var(--rose); background: var(--rose-soft); }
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
  .db-build-gap { margin-top: 14px; }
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

/* GitHub Actions 式 CI 视图：紧凑浅灰底、1px 细线、低饱和灰阶，三视图共用同一容器 */
.db-graph-panel {
  --gh-canvas: #f6f8fa;
  --gh-card: #ffffff;
  --gh-line: #d0d7de;
  --gh-line-soft: #d8dee4;
  --gh-ink: #1f2328;
  --gh-muted: #59636e;
  --gh-faint: #818b98;
  --gh-green: #1a7f37;
  --gh-green-soft: #dafbe1;
  --gh-green-line: #4ac26b;
  --gh-red: #cf222e;
  --gh-red-soft: #ffebe9;
  --gh-red-line: #ff8182;
  --gh-blue: #0969da;
  --gh-blue-soft: #ddf4ff;
  padding: 14px 14px 22px;
  min-width: 0;
  background: var(--gh-canvas);
  border: 1px solid var(--gh-line);
  border-radius: 6px;
}
.dark .db-graph-panel {
  --gh-canvas: #0d1117;
  --gh-card: #161b22;
  --gh-line: #30363d;
  --gh-line-soft: #21262d;
  --gh-ink: #e6edf3;
  --gh-muted: #9198a1;
  --gh-faint: #6e7681;
  --gh-green: #3fb950;
  --gh-green-soft: rgba(63, 185, 80, 0.14);
  --gh-green-line: #238636;
  --gh-red: #f85149;
  --gh-red-soft: rgba(248, 81, 73, 0.14);
  --gh-red-line: #da3633;
  --gh-blue: #58a6ff;
  --gh-blue-soft: rgba(88, 166, 255, 0.14);
}
.db-graph-canvas { position: relative; }
.db-graph-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 4px; }
.db-graph-svg { display: block; min-width: 920px; height: auto; }
.db-graph-edge { stroke: var(--gh-line); stroke-width: 1; }
.db-graph-dot { fill: var(--gh-faint); }
.db-graph-node { cursor: pointer; }
.db-graph-card { fill: var(--gh-card); stroke: var(--gh-line); stroke-width: 1; }
.db-graph-node:hover .db-graph-card { stroke: var(--gh-faint); }
.db-graph-tab rect { fill: var(--gh-canvas); stroke: var(--gh-line); stroke-width: 1; }
.db-graph-tab text { font-family: var(--mono); font-size: 9px; fill: var(--gh-muted); }
.db-graph-label {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 11.5px;
  font-weight: 600;
  fill: var(--gh-ink);
}
.db-graph-dur { font-family: var(--mono); font-size: 10px; fill: var(--gh-muted); }
.db-graph-summary { font-family: var(--mono); font-size: 10px; fill: var(--gh-ink); }
.db-graph-status circle { stroke-width: 1; }
.db-graph-status.st-done circle { fill: var(--gh-green); stroke: var(--gh-green); }
.db-graph-status.st-done .db-graph-glyph { stroke: #fff; }
.db-graph-status.st-failure circle { fill: var(--gh-red); stroke: var(--gh-red); }
.db-graph-status.st-failure .db-graph-glyph { stroke: #fff; }
.db-graph-status.st-in_progress circle { fill: var(--gh-blue-soft); stroke: var(--gh-blue); }
.db-graph-status.st-in_progress .db-graph-pulse { fill: var(--gh-blue); stroke: none; animation: db-graph-blink 1.4s ease-in-out infinite; }
.db-graph-status.st-waiting circle, .db-graph-status.st-skipped circle { fill: var(--gh-canvas); stroke: var(--gh-line); }
.db-graph-status.st-waiting .db-graph-glyph, .db-graph-status.st-skipped .db-graph-glyph { stroke: var(--gh-faint); }
.db-graph-glyph { fill: none; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
@keyframes db-graph-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
@media (prefers-reduced-motion: reduce) {
  .db-graph-status.st-in_progress .db-graph-pulse { animation: none; }
}
.db-graph-expand { cursor: pointer; }
.db-graph-expand-txt { font-family: var(--mono); font-size: 9.5px; fill: var(--gh-muted); }
.db-graph-expand:hover .db-graph-expand-txt { fill: var(--gh-ink); text-decoration: underline; }
.db-graph-hint { display: none; }
.db-graph-zoom {
  position: absolute;
  right: 2px;
  bottom: 2px;
  display: flex;
  align-items: center;
  border: 1px solid var(--gh-line);
  border-radius: 6px;
  background: var(--gh-card);
  overflow: hidden;
}
.db-graph-zoom button {
  border: 0;
  background: transparent;
  color: var(--gh-muted);
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.db-graph-zoom button:hover { color: var(--gh-ink); background: var(--gh-canvas); }
.db-graph-zoom .db-graph-zoom-fit {
  font-family: var(--mono);
  font-size: 10px;
  border-right: 1px solid var(--gh-line-soft);
  white-space: nowrap;
}

/* jobs / steps 视图：GitHub 式扁平列表 › + 状态圆标 + 白名单名 + 右侧短耗时/时间 */
.db-ci-view { min-width: 0; }
.db-ci-view-head { padding: 2px 6px 10px; border-bottom: 1px solid var(--gh-line-soft); }
.db-ci-back-row { display: flex; gap: 14px; flex-wrap: wrap; }
.db-ci-back {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 11px;
  color: var(--gh-muted);
  cursor: pointer;
  white-space: nowrap;
}
.db-ci-back:hover { color: var(--gh-ink); }
.db-ci-view-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 8px;
  min-width: 0;
}
.db-ci-view-title b { font-size: 13px; color: var(--gh-ink); font-weight: 650; overflow-wrap: anywhere; }
.db-ci-view-count { font-family: var(--mono); font-size: 10px; color: var(--gh-muted); overflow-wrap: anywhere; }
.db-ci-filters { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 8px; }
.db-ci-filter {
  border: 1px solid var(--gh-line);
  background: var(--gh-card);
  color: var(--gh-muted);
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 10.5px;
  line-height: 1.5;
  cursor: pointer;
  white-space: nowrap;
}
.db-ci-filter:hover { color: var(--gh-ink); }
.db-ci-filter.on { background: var(--gh-line-soft); color: var(--gh-ink); border-color: var(--gh-faint); }
.db-ci-list { padding-top: 4px; }
.db-ci-row {
  display: grid;
  grid-template-columns: 14px 18px minmax(0, 1fr) 58px 136px;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-bottom: 1px solid var(--gh-line-soft);
  font-size: 11.5px;
  cursor: pointer;
  min-width: 0;
}
.db-ci-row:hover { background: rgba(175, 184, 193, 0.12); }
.db-ci-chevron { color: var(--gh-faint); font-size: 14px; line-height: 1; text-align: center; }
.db-ci-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex: 0 0 auto;
}
.db-ci-ico.done { color: var(--gh-green); }
.db-ci-ico.failure { color: var(--gh-red); }
.db-ci-ico.in_progress { color: var(--gh-blue); }
.db-ci-ico.waiting, .db-ci-ico.skipped { color: var(--gh-faint); }
.db-ci-ico .db-glyph { width: 14px; height: 14px; }
.db-ci-nm { color: var(--gh-ink); min-width: 0; overflow-wrap: anywhere; }
.db-ci-dur, .db-ci-time {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--gh-muted);
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.db-ci-time.sampled { color: var(--gh-muted); }
.db-ci-step-group:last-child .db-ci-row { border-bottom: 0; }
.db-ci-step-detail {
  margin: 0 0 4px 40px;
  padding: 4px 8px;
  border-left: 1px solid var(--gh-line);
  font-family: var(--mono);
  font-size: 10px;
  color: var(--gh-muted);
  overflow-wrap: anywhere;
}
.db-ci-empty { padding: 12px 8px; font-size: 11px; color: var(--gh-muted); }

.db-pipe { padding: 24px 26px 18px; }
.db-steps-scroll { overflow-x: auto; margin-bottom: 24px; }
.db-steps { display: flex; align-items: flex-start; justify-content: space-between; position: relative; min-width: 100%; width: max-content; }
.db-steps::before { content: ""; position: absolute; left: 10%; right: 10%; top: 10px; height: 1px; background: var(--line); }
.db-step-node { position: relative; z-index: 1; text-align: center; flex: 1; min-width: 0; }
.db-steps.many .db-step-node { flex: 0 0 116px; }
.db-steps.many::before { left: 58px; right: 58px; }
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
.db-step-node.now .db-circ { border: 2px solid var(--blue); color: var(--blue); background: var(--blue-soft); }
.db-step-node:hover .db-circ { border-color: var(--blue-line); }
.db-nm { font-size: 11px; color: var(--ink); white-space: nowrap; }
.db-short { display: none; font-size: 11px; color: var(--ink); white-space: nowrap; }
.db-st { font-family: var(--mono); font-size: 9.5px; color: var(--faint); margin-top: 2px; }
.db-step-node.now .db-st { color: var(--blue); }
.db-idle-line {
  display: flex;
  align-items: center;
  gap: 7px;
  border-top: 1px solid var(--line-soft);
  padding: 10px 0 2px;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--faint);
  overflow-wrap: anywhere;
}
.db-idle-line i { width: 6px; height: 6px; border-radius: 50%; background: var(--faint); flex: 0 0 auto; }
.db-idle-line:hover { color: var(--ink); }

/* GitHub Actions 风格 jobs 列表：自绘圆标、步骤进度、耗时条与可展开步骤时间线 */
.db-jobs { display: grid; gap: 3px; margin-bottom: 16px; }
.db-job-group { min-width: 0; }
.db-job {
  display: grid;
  grid-template-columns: 18px 20px minmax(120px, 1.5fr) 62px minmax(70px, 1fr) 76px 68px 104px;
  grid-template-areas: "tog ico nm cnt trk dur det tm";
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border: 1px solid var(--line-soft);
  border-radius: 4px;
  background: var(--panel-2);
  font-size: 11px;
  cursor: pointer;
  min-width: 0;
}
.db-job:hover { border-color: var(--green-line); }
.db-job-toggle {
  grid-area: tog;
  border: 0;
  background: transparent;
  color: var(--faint);
  padding: 0;
  width: 18px;
  height: 20px;
  cursor: pointer;
  font-size: 11px;
  line-height: 1;
}
.db-job-toggle:hover { color: var(--ink); }
.db-job-ico, .db-job-step-ico, .db-run-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  flex: 0 0 auto;
}
.db-job-ico { grid-area: ico; }
.db-glyph { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.db-job-ico.done, .db-job-step-ico.done, .db-run-ico.ok {
  color: var(--green);
  background: var(--green-soft);
  border: 1px solid var(--green-line);
}
.db-job-ico.failure, .db-job-step-ico.failure, .db-run-ico.fail {
  color: var(--red);
  background: var(--red-soft);
  border: 1px solid var(--red-line);
}
.db-job-ico.in_progress, .db-job-step-ico.in_progress, .db-run-ico.in_progress {
  color: var(--blue);
  background: var(--blue-soft);
  border: 1px solid var(--blue);
}
.db-job-ico.waiting, .db-job-step-ico.waiting, .db-run-ico.sup {
  color: var(--faint);
  background: var(--line-soft);
  border: 1px solid var(--line);
}
.db-job-pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--blue);
  animation: db-pulse 1.4s ease-in-out infinite;
}
@keyframes db-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(0.65); }
}
@media (prefers-reduced-motion: reduce) {
  .db-job-pulse { animation: none; }
}
.db-job-nm {
  grid-area: nm;
  color: var(--ink);
  font-weight: 600;
  min-width: 0;
  overflow-wrap: anywhere;
}
.db-job-count {
  grid-area: cnt;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  text-align: right;
  white-space: nowrap;
}
.db-job-track {
  grid-area: trk;
  height: 8px;
  background: var(--line-soft);
  border-radius: 3px;
  overflow: hidden;
}
.db-job-track > i { display: block; height: 100%; background: var(--green); opacity: 0.8; }
.db-job-track > i.in_progress { background: var(--blue); opacity: 0.9; }
.db-job-track > i.failure { background: var(--red); opacity: 0.9; }
.db-job-track > i.waiting { background: var(--sup-bar); opacity: 0.55; }
.db-job-dur {
  grid-area: dur;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  text-align: right;
  white-space: nowrap;
}
.db-job-detail {
  grid-area: det;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--muted);
  border-radius: 3px;
  padding: 2px 5px;
  font-size: 10px;
  cursor: pointer;
  white-space: nowrap;
}
.db-job-detail:hover { border-color: var(--green-line); color: var(--ink); }
.db-job-time {
  grid-area: tm;
  font-family: var(--mono);
  font-size: 9.5px;
  color: var(--faint);
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.db-job-time.sampled { color: var(--amber); }
.db-more {
  justify-self: start;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--muted);
  border-radius: 3px;
  padding: 3px 9px;
  font-family: var(--mono);
  font-size: 10px;
  cursor: pointer;
  white-space: nowrap;
  margin-top: 5px;
}
.db-more:hover { border-color: var(--green-line); color: var(--ink); }
.db-job-steps {
  position: relative;
  margin: 2px 0 6px;
  padding: 4px 0 4px 44px;
  border-left: 0;
}
.db-job-steps::before {
  content: "";
  position: absolute;
  left: 28px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: var(--line);
}
.db-job-step {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  padding: 3px 0;
  font-size: 10.5px;
}
.db-job-step-ico {
  width: 16px;
  height: 16px;
  font-size: 9px;
}
.db-job-step-nm { color: var(--ink); overflow-wrap: anywhere; }
.db-job-step.st-waiting .db-job-step-nm { color: var(--muted); }
.db-job-step-st { font-family: var(--mono); font-size: 9.5px; color: var(--faint); white-space: nowrap; }
.db-job-step.st-in_progress .db-job-step-st { color: var(--blue); }
.db-job-step.st-done .db-job-step-st { color: var(--green); }
.db-job-step.st-failure .db-job-step-st { color: var(--red); }

.db-ci-stack {
  display: flex;
  height: 6px;
  border-radius: 3px;
  overflow: hidden;
  background: var(--line-soft);
  margin-top: 10px;
}
.db-ci-stack > i { display: block; height: 100%; }
.db-ci-stack > i.g { background: var(--green); opacity: 0.8; }
.db-ci-stack > i.f { background: var(--red); opacity: 0.8; }
.db-ci-stack > i.s { background: var(--sup-bar); opacity: 0.55; }

.db-ci-sum {
  border-top: 1px solid var(--line-soft);
  padding: 9px 0 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 3px 14px;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  overflow-wrap: anywhere;
}
.db-runs { border-top: 1px solid var(--line-soft); padding-top: 11px; display: grid; gap: 9px; }
.db-run {
  display: grid;
  grid-template-columns: 20px 152px 58px minmax(0, 1fr) 90px 148px;
  grid-template-areas: "ico nm tag trk dur date";
  align-items: center;
  gap: 10px;
  font-size: 11px;
}
.db-run-ico { grid-area: ico; }
.db-run-nm { grid-area: nm; color: var(--ink); overflow-wrap: anywhere; }
.db-run-tag {
  grid-area: tag;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 3px;
  text-align: center;
  white-space: nowrap;
}
.db-run-tag.ok { color: var(--green); background: var(--green-soft); border: 1px solid var(--green-line); }
.db-run-tag.fail { color: var(--red); background: var(--red-soft); border: 1px solid var(--red-line); }
.db-run-tag.sup { color: var(--faint); background: var(--line-soft); border: 1px solid var(--line); }
.db-run-tag.in_progress { color: var(--blue); background: var(--blue-soft); border: 1px solid var(--blue); }
.db-run-track { grid-area: trk; height: 8px; background: var(--line-soft); border-radius: 3px; overflow: hidden; }
.db-run-track > i { display: block; height: 100%; background: var(--green); opacity: 0.75; }
.db-run-track > i.sup { background: var(--sup-bar); opacity: 1; }
.db-run-track > i.fail { background: var(--red); opacity: 0.9; }
.db-run:hover .db-run-track > i { opacity: 1; }
.db-run-dur, .db-run-date {
  font-family: var(--mono);
  color: var(--muted);
  text-align: right;
  font-size: 10px;
  white-space: nowrap;
}
.db-run-dur { grid-area: dur; }
.db-run-date { grid-area: date; color: var(--faint); }

/* AI 中性活动条带：1px 细线低饱和，白名单代号 + 中性枚举 + 脱敏任务一句话 + 角色分布 + 时长 + 相对时间 */
.db-ai-strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1px;
  min-width: 0;
  overflow: hidden;
  background: var(--line-soft);
}
.db-ai-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 10px 12px;
  background: var(--panel);
  font-size: 11px;
  line-height: 1.45;
}
.db-ai-row:hover { background: var(--panel-2); }
.db-ai-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: 0 0 auto;
  background: var(--faint);
}
.db-ai-dot.st-running { background: var(--blue); }
.db-ai-dot.st-idle { background: var(--green); opacity: 0.72; }
.db-ai-dot.st-offline { background: transparent; border: 1px solid var(--faint); }
.db-ai-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex-wrap: wrap;
}
.db-ai-ws { color: var(--ink); font-weight: 600; }
.db-ai-act { color: var(--muted); }
.db-ai-sep { color: var(--faint); }
.db-ai-task {
  min-width: 0;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.db-ai-roles {
  min-width: 0;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  overflow-wrap: anywhere;
}
.db-ai-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: auto;
}
.db-ai-side {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  flex-wrap: wrap;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--faint);
}
.db-ai-count { color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
.db-ai-dur { color: var(--muted); white-space: nowrap; }
.db-ai-time {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--faint);
  white-space: nowrap;
}

.db-flow { padding: 8px 24px 14px; min-width: 0; }
.db-flow-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
.db-flow-svg { width: 100%; height: auto; display: block; }
.db-flow-node { cursor: pointer; }
.db-flow-txt { font-family: var(--mono); font-size: 11px; }
.db-lbl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.5px; }
.db-flow-note { font-size: 10px; }
.db-release-strip {
  display: flex;
  border-top: 1px solid var(--line-soft);
  padding: 10px 0 2px;
  overflow-x: auto;
}
.db-rs-node {
  flex: 1 0 82px;
  position: relative;
  text-align: center;
  padding: 9px 4px 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 10px;
  white-space: nowrap;
}
.db-rs-node::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; background: var(--line); }
.db-rs-node::after {
  content: "";
  position: absolute;
  left: 50%;
  top: -3.5px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  transform: translateX(-50%);
  background: var(--panel);
  border: 1.5px solid var(--amber);
}
.db-rs-node.stable::after { border-color: var(--green); }
.db-rs-node.on { color: var(--ink); font-weight: 700; }
.db-rs-node.on::before { height: 2px; background: var(--green); }
.db-rs-node:hover { color: var(--ink); }
.db-rs-d { display: block; font-size: 9px; color: var(--faint); margin-top: 2px; font-weight: 400; }
.db-release-detail {
  display: flex;
  align-items: baseline;
  gap: 9px;
  flex-wrap: wrap;
  border-top: 1px solid var(--line-soft);
  padding: 11px 2px 2px;
  font-size: 11.5px;
}
.db-rd-v { font-family: var(--mono); font-weight: 700; font-size: 13px; }
.db-rd-st, .db-rd-tm { font-family: var(--mono); font-size: 10px; color: var(--faint); }
.db-rd-p { color: var(--muted); }

.db-board { display: grid; grid-template-columns: 1.65fr 0.65fr 0.65fr 1.1fr 1.1fr; gap: 12px; align-items: start; }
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
.db-rail.violet { background: var(--violet); }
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
.db-pill.hold { color: var(--rose); border-color: var(--rose); background: var(--rose-soft); }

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

.db-drawer-mask {
  position: fixed;
  inset: 0;
  background: var(--drawer-mask);
  z-index: 100;
  display: none;
}
.db-drawer-mask.on { display: block; }
.db-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 380px;
  max-width: 100%;
  background: var(--panel);
  border-left: 1px solid var(--line);
  z-index: 101;
  transform: translateX(100%);
  transition: transform 0.16s ease;
  display: flex;
  flex-direction: column;
}
.db-drawer.on { transform: translateX(0); }
.db-dh { padding: 15px 18px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 9px; }
.db-dh b { font-size: 14px; flex: 1; overflow-wrap: anywhere; }
.db-dh button {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--muted);
  padding: 3px 9px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 11px;
  white-space: nowrap;
}
.db-dmeta {
  padding: 8px 18px;
  border-bottom: 1px solid var(--line-soft);
  font-family: var(--mono);
  font-size: 9px;
  color: var(--faint);
  display: flex;
  justify-content: space-between;
  gap: 6px;
  white-space: nowrap;
}
.db-db { padding: 14px 18px; overflow-y: auto; flex: 1; }
.db-drow {
  padding: 9px 0;
  border-bottom: 1px solid var(--line-soft);
  display: grid;
  grid-template-columns: 82px minmax(0, 1fr);
  gap: 10px;
  font-size: 11.5px;
}
.db-dk { color: var(--faint); font-family: var(--mono); font-size: 10px; }
.db-dv { color: var(--ink); line-height: 1.6; overflow-wrap: anywhere; }
.db-dlist { margin: 10px 0 0; padding-left: 16px; color: var(--muted); font-size: 11.5px; line-height: 1.7; }
.db-drawer-steps { margin-top: 12px; padding-left: 34px; }
.db-drawer-tl { margin-top: 12px; border-top: 1px solid var(--line-soft); padding-top: 10px; }
.db-drawer-tl-cap { font-family: var(--mono); font-size: 10px; color: var(--faint); margin-bottom: 8px; }
.db-drawer-tl-list { list-style: none; margin: 0; padding: 0 0 0 10px; }
.db-drawer-tl-list li {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0 4px 10px;
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--muted);
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.db-drawer-tl-list li::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--line-soft);
}
.db-drawer-tl-list li:first-child::before { top: 50%; }
.db-drawer-tl-list li:last-child::before { bottom: 50%; }
.db-drawer-tl-list li > i {
  position: absolute;
  left: -2.5px;
  top: 50%;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  transform: translateY(-50%);
  background: var(--panel);
  border: 1px solid var(--blue);
}
.db-drawer-steps::before { left: 18px; }
.db-drawer-jobs { margin-top: 14px; border-top: 1px solid var(--line-soft); padding-top: 10px; }
.db-drawer-jobs-cap { font-family: var(--mono); font-size: 10px; color: var(--faint); margin-bottom: 8px; }
.db-drawer .db-job {
  grid-template-columns: 16px 18px minmax(0, 1fr) 40px minmax(36px, 0.5fr) 60px 52px;
  grid-template-areas:
    "tog ico nm cnt trk dur det"
    "tm  tm  tm  tm  tm  tm  tm";
  gap: 3px 5px;
  padding: 6px 5px;
  font-size: 10.5px;
}
.db-drawer .db-job-detail { padding: 2px 3px; font-size: 9px; }
.db-drawer .db-job-time { text-align: right; }
.db-drawer .db-job-steps { padding-left: 34px; }
.db-drawer .db-job-steps::before { left: 18px; }
.db-dnav { margin-top: 16px; padding-top: 11px; border-top: 1px solid var(--line); display: flex; gap: 8px; }
.db-dnav button {
  flex: 1;
  border: 1px solid var(--line);
  background: var(--panel-2);
  color: var(--muted);
  padding: 6px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 11px;
}
.db-dnav button:hover:not(:disabled) { border-color: var(--green-line); color: var(--ink); }
.db-dnav button:disabled { opacity: 0.45; cursor: default; }

@media (max-width: 860px) {
  .db-wrap { padding: 22px 16px 36px; }
  .db-title { font-size: 27px !important; }
  .db-hero-meta { text-align: left; align-items: flex-start; }
  .db-cards { grid-template-columns: 1fr; }
  .db-card-big { font-size: 29px; letter-spacing: -1px; }
  .db-card-pts { font-size: 11px; }
  .db-nm { display: none; }
  .db-short { display: block; white-space: nowrap; }
  .db-steps.many .db-step-node { flex: 0 0 64px; }
  .db-steps.many::before { left: 32px; right: 32px; }
  .db-pipe { padding: 16px 14px 14px; }
  .db-graph-panel { padding: 10px 8px 16px; }
  .db-ci-view-head { padding: 2px 4px 8px; }
  .db-ci-row {
    grid-template-columns: 12px 18px minmax(0, 1fr) 48px;
    grid-template-areas: "chev ico nm dur" "time time time time";
    gap: 2px 6px;
    padding: 7px 4px;
  }
  .db-ci-chevron { grid-area: chev; }
  .db-ci-ico { grid-area: ico; }
  .db-ci-nm { grid-area: nm; }
  .db-ci-dur { grid-area: dur; }
  .db-ci-time { grid-area: time; text-align: right; }
  .db-ci-step-detail { margin-left: 28px; }
  .db-graph-hint {
    display: block;
    position: absolute;
    left: 2px;
    bottom: 5px;
    max-width: calc(100% - 112px);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-family: var(--mono);
    font-size: 9px;
    color: var(--faint);
    background: var(--panel);
    padding: 2px 4px;
    border-radius: 3px;
  }
  .db-job {
    grid-template-columns: 16px 18px minmax(0, 1fr) 60px 52px;
    grid-template-areas:
      "tog ico nm  nm  det"
      "trk trk trk dur cnt"
      "tm  tm  tm  tm  tm";
    gap: 4px 6px;
    padding: 7px 6px;
  }
  .db-job-detail { padding: 2px 4px; font-size: 9.5px; }
  .db-job-steps { padding-left: 34px; }
  .db-job-steps::before { left: 20px; }
  .db-run {
    grid-template-columns: 20px minmax(0, 1fr) 62px 76px;
    grid-template-areas:
      "ico nm trk dur"
      "tm  tm  tm  tm";
    gap: 5px 8px;
  }
  .db-run-tag { display: none; }
  .db-run-date { display: block; grid-area: tm; text-align: right; }
  .db-flow { padding: 8px 12px 14px; }
  .db-flow-svg { width: 100%; min-width: 620px; height: auto; display: block; }
  .db-release-strip {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    overflow: visible;
    gap: 0;
  }
  .db-rs-node { flex: none; min-width: 0; padding: 9px 2px 6px; }
  .db-rs-node::before { display: none; }
  .db-board { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
/* AI 条带：桌面 5 列 → 平板 3 列 → 手机 2 列 → 超窄 1 列；末卡跨列补满，避免空格与换行挤压 */
@media (max-width: 860px) and (min-width: 561px) {
  .db-ai-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .db-ai-row:last-child:nth-child(3n + 2) { grid-column: span 2; }
}
@media (max-width: 560px) and (min-width: 381px) {
  .db-ai-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .db-ai-row:last-child:nth-child(odd) { grid-column: span 2; }
}
@media (max-width: 380px) {
  .db-ai-strip { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  .db-wrap { padding-left: 16px; padding-right: 16px; }
  .db-board { grid-template-columns: 1fr; }
  .db-ai-row { padding: 9px 10px; }
}
</style>
