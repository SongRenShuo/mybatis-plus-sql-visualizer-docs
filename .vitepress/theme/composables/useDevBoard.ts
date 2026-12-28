/**
 * 官网公开侧开发看板数据：首屏 SSR 静态兜底快照，挂载后拉 GET /api/v1/public/dev-board。
 *
 * - ci.state === 'in_progress' 时 15s 提频轮询，结束后回落 300s（5 分钟）
 * - 请求失败 / 超时 / 上游 stale=true 时显式标记 stale，保留上次成功快照，不吞失败
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  FALLBACK_SNAPSHOT,
  normalizeDevBoard,
  type DevBoardPayload
} from '../components/board/devBoard'

const ENDPOINT = '/api/v1/public/dev-board'
const FAST_POLL_MS = 15_000
const NORMAL_POLL_MS = 300_000
const TIMEOUT_MS = 10_000

function cloneSnapshot(snapshot: DevBoardPayload): DevBoardPayload {
  return normalizeDevBoard(snapshot)
}

export function useDevBoard() {
  const data = ref<DevBoardPayload>(cloneSnapshot(FALLBACK_SNAPSHOT))
  /** 上游标记 stale 或本次请求失败/超时均为 true，页面必须显式提示 */
  const stale = ref(false)
  const failureReason = ref<'none' | 'upstream' | 'network'>('none')
  const loading = ref(false)

  let timer: ReturnType<typeof setInterval> | null = null
  let inFlight = false
  let disposed = false

  const lastSampledAt = computed(() => data.value.generatedAt || data.value.ci.checkedAt || '')
  const pollingSec = computed(() => (data.value.ci.state === 'in_progress' ? 15 : 300))

  function pollIntervalMs(): number {
    return data.value.ci.state === 'in_progress' ? FAST_POLL_MS : NORMAL_POLL_MS
  }

  function schedule(): void {
    if (timer !== null) clearInterval(timer)
    timer = null
    if (disposed) return
    timer = setInterval(() => {
      void refresh()
    }, pollIntervalMs())
  }

  async function refresh(): Promise<void> {
    if (inFlight || disposed) return
    inFlight = true
    loading.value = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const res = await fetch(ENDPOINT, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const payload = normalizeDevBoard(await res.json())
      if (disposed) return
      data.value = payload
      stale.value = Boolean(payload.stale)
      failureReason.value = payload.stale ? 'upstream' : 'none'
    } catch {
      if (disposed) return
      stale.value = true
      failureReason.value = 'network'
    } finally {
      clearTimeout(timeout)
      inFlight = false
      loading.value = false
      schedule()
    }
  }

  onMounted(() => {
    void refresh()
  })

  onUnmounted(() => {
    disposed = true
    if (timer !== null) clearInterval(timer)
    timer = null
  })

  return { data, stale, failureReason, loading, lastSampledAt, pollingSec, refresh }
}
