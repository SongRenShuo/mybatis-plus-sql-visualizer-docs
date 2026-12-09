/**
 * 需求池状态（展示层）
 *
 * 库内状态已收敛为四态，**值即分组**（不再有七态归并）：
 *   1 = 待审核 / 2 = 处理中 / 5 = 已完成 / 6 = 未采纳
 * 原来的中途态与重复态全部并入相邻两组，历史数据由服务端迁移。
 * 因此映射退化为恒等：statusGroup(status) 只需按值找组，无需二次归并表。
 */

import type { MessageKey } from './i18n'

export interface StatusGroup {
  key: MessageKey
  color: string
  /** 看板列/筛选排序 */
  order: number
  /** 该组对应的库内状态值（四态下每组恰有一个值） */
  statuses: number[]
}

/** 四个状态组（按 order 排序即为看板列序/筛选序） */
export const STATUS_GROUPS: StatusGroup[] = [
  { key: 'statusGroup.pending', color: '#6b7280', order: 0, statuses: [1] },
  { key: 'statusGroup.inProgress', color: '#3b82f6', order: 1, statuses: [2] },
  { key: 'statusGroup.done', color: '#10b981', order: 2, statuses: [5] },
  { key: 'statusGroup.declined', color: '#94a3b8', order: 3, statuses: [6] },
]

const GROUP_BY_STATUS = new Map<number, StatusGroup>()
for (const g of STATUS_GROUPS) for (const s of g.statuses) GROUP_BY_STATUS.set(s, g)

/** 库内状态值 → 状态组；未知状态兜底「未采纳」 */
export function statusGroup(status: number): StatusGroup {
  return (
    GROUP_BY_STATUS.get(status) ||
    STATUS_GROUPS[STATUS_GROUPS.length - 1]
  )
}
