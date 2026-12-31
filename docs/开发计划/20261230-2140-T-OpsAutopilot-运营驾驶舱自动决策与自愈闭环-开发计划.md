# T-OpsAutopilot · 运营驾驶舱自动决策与自愈闭环开发计划

- **立项时间**：2026-12-30 21:36（Asia/Shanghai，用户消息 13:36 UTC）
- **任务来源**：用户「接着迭代吧 现在还差得多 目前我看更偏向查看 我希望更智能一些」
- **状态**：🔵 已立项 · 待实施 → 按推荐直接开工
- **基线**：`sql-visualizer-admin` master `518a8f9`（T-OpsCockpitUpgrade 全量落地，120 files / 1378 tests 全绿，生产 D1 已应用 0037–0039）
- **前序**：`20261230-2020-T-OpsCockpitUpgrade-…`（已把计数墙升级为焦点队列 + 分组 + SLI + 建议主操作）

---

## §0 现状定性：为什么「还偏向查看」

上一轮解决的仍是**信息组织**：归并、排序、给建议主操作，但所有动作都要人点。真正缺的是三件事：

1. **不会替人执行**：16 条「立即处理」只是分类计数，没有逐条给出「建议动作 + 置信度 + 风险档」并自动把高置信低风险项做掉。
2. **不会自己调参**：`fr_stale_days=14`、`MAX=12`、`hint_noise_threshold=2`、`snooze` 阈值仍是常量，0039 台账的 `noActionRate` / `repeatTriggerRate` / `effectAfterAdopt` 只用于排序降权，没有闭环调阈值。
3. **不会提前预警**：SLI 预算条是回看已发生的，不会预测「明日新增多少超龄」「渠道即将熔断」。

---

## §1 待拍板决策点（含推荐，本轮按推荐执行）

| 编号 | 议题 | 推荐与理由 |
|---|---|---|
| **D1** | 自动执行边界 | **新增 Auto-Pilot 开关，默认关**；开启后仅执行「白名单低风险、不碰 `visible`、不改公开载荷」的 4 类动作（回填版本建议采纳、历史永久失败通知归档、超龄反馈自动催办【7 天冷却】、采集源手动重同步触发）；每笔 `operator='system'` + `auto_reason` 审计 + 24h 一键撤销。理由：先建立信任与可回滚，再谈扩大范围 |
| **D2** | 自适应阈值形态 | **按 0039 台账每 24h 自动重算排序权重与 snooze 天数**（高噪音 kind 自动延长 snooze、降权），并在效果面板显式展示「自动调整记录」；`sys_settings` 里的硬阈值（如 `fr_stale_days`）只生成建议值、不自动改写。理由：排序/抑制可安全自调，硬阈值改动影响面大需人工确认 |
| **D3** | 预测能力 | **做 3 个轻量确定性预测**（不接 LLM）：未来 24h 新增 >7 天超龄数、通知渠道熔断风险、采集源下一次降级窗口；复用已有 D1 只读表与 7 天趋势，0 额外 KV 写。理由：确定性、可解释、可反向验证，不引入外部 API 预算 |
| **D4** | 驾驶舱交互升级 | 顶部从「今日必做 16 件」升级为「今日 3 件事 + 一键执行」的具体动作清单（采纳 / 催办 / 归档 / 重同步），与 Auto-Pilot 开关并列；保留焦点队列与 SLI 作为下钻。理由：把「数字」变成「动作」，这是查看→执行的分水岭 |

---

## §2 实施清单

### P0 · 自动决策引擎与可执行动作（核心）

#### P0-1 逐条决策与 Auto-Pilot 策略内核
- **文件/行号**：新增 `src/services/ops-autopilot.ts`；`src/modules/admin/todo.ts`（`/todo/overview` 增 `actions` 与 `autopilot` 状态）；`src/index.ts`（日批 `0 1` 挂自动执行）；`tests/ops-autopilot.test.ts`。
- **改动**：
  1. 对焦点队列与 12 类建议逐条算 `OpsDecision`：`{ targetKey, action: 'adopt_hint'|'archive_notify'|'remind_feedback'|'resync_source'|'review_required', confidence:'high'|'medium'|'low', risk:'safe'|'needs_confirm'|'public', why, undoable }`；`visible` / 公开类一律 `review_required`，绝不进入自动白名单。
  2. Auto-Pilot 策略内核 `runOpsAutopilot(env, { now, dryRun })`：仅在 `sys_settings.ops.autopilot_enabled='1'` 时执行白名单 4 类动作；每笔写 `sys_audit_logs` action `ops_autopilot_run` + `auto_reason` + `undo_token`（24h TTL，D1 存撤销记录）；失败不中断整批，汇总 `applied/skipped/failed`。
  3. 执行前 `dryRun=true` 返回将要执行的动作清单（供 UI 预览）；日批执行后再返回效果回看。
- **预算**：0 额外 KV 写；D1 读 ≤3、写仅实际执行笔数；不动 Bell 水位。
- **验收**：默认关 → 0 自动写；开启后白名单 4 类执行且每笔有审计+撤销令牌；混入 `publish_candidate`/`visible` 一律跳过；反向摘掉白名单必红。

#### P0-2 一键撤销与动作闭环
- **文件/行号**：`src/modules/admin/todo.ts`（`POST /todo/autopilot/run`、`POST /todo/autopilot/undo`、`GET /todo/autopilot/preview`）、`admin/src/views/Ops.vue`、`admin/src/api/endpoints.ts`。
- **改动**：驾驶舱顶部「今日 3 件事」每条带「执行」；Auto-Pilot 开关 + 「预演」按钮（先看将执行什么再开）；24h 内「撤销自动执行」按 `undo_token` 恢复（撤销本身也写审计）；执行后对应队列条目即时消失并反映到 SLI。
- **红线**：撤销绝不回写 `visible`/公开载荷；公开类动作强制走现有 `items/preview` + `confirmVisible=true`。

### P1 · 自适应阈值与预测预警

#### P1-1 台账驱动的自适应抑制
- **文件/行号**：`src/services/dev-board-sync.ts`（`computeHintMetrics`、`buildAllReviewHints`）、`src/modules/admin/board.ts`、`admin/src/views/DevBoard.vue`。
- **改动**：每 24h 由 `hint_feedback` 台账算每 kind 的 `noiseScore = 0.5*noActionRate + 0.3*repeatTriggerRate + 0.2*(1-adoptionRate)`，超阈值自动延长 snooze（1~30 天）并降权；效果面板新增「自动调整记录」列表（kind / 旧权重 / 新权重 / 依据读数 / 时间），绝不静默；对硬阈值 `maintenance.fr_stale_days` 只输出「建议值」供人工点采纳。
- **验收**：构造高噪音 kind → 自动延长 snooze 且面板可见调整记录；摘掉自适应逻辑对应用例必红。

#### P1-2 三个确定性预测
- **文件/行号**：`src/modules/admin/todo.ts`（`/todo/overview` 增 `predictions`）、`admin/src/views/Ops.vue`。
- **改动**：
  1. **超龄预测**：按近 7 天待审提交速率 + 当前 3~7 天Bucket 存量，预测未来 24h 新增 `>7天` 条数，附「建议先清哪 3 条」（按年龄降序）；
  2. **渠道熔断预测**：按通知近 7 天 525/429/999 错误率趋势输出 `risk:'low'|'medium'|'high'` 与预计触发窗口；
  3. **采集降级预测**：按 Gitee 连续超时 streak 与 30min 轮询周期预测下次降级窗口。
  - 全部读已有 D1 / 快照，0 新增 KV、0 外部调用；预测文案一句、不堆解释。
- **验收**：构造积压 3~7 天 6 条 → 预测次日 +6 超龄并列出最老 3 条；摘掉预测对应用例必红。

### P2 · 效果回看闭环
- 在 `/todo/overview` 增 `autopilot.outcomes`：自动执行后 7 天内核对「采纳后冲突是否消失 / 催办后是否有官方回复 / 归档后送达率是否回升 / 重同步后源是否恢复」，写回策略命中率，反哺 P1-1 权重；只在效果面板一行展示，不打扰主队列。

---

## §3 红线与门禁

- **红线（不变）**：`visible` 绝不自动写；公开 §3.1 白名单与 `FORBIDDEN_PUBLIC_GREP` 0 命中；Bell 三路 id 水位不动；不新增 KV key；不扩 `sys_api_tokens` scope；Auto-Pilot 默认关、仅白名单 4 类、每笔审计 + 24h 可撤销；不接 LLM、不自动发版/推远端。
- **门禁**：`npm run typecheck && npm run typecheck:tests && npm run lint && npm run test && npm run check:doc`；`cd admin && npm run build`；每批至少 1 条反向探针（摘掉白名单/自适应/预测即红）；ego 1440/1280/390 三视口 0 溢出；线上复验 Auto-Pilot 开关默认关 + 预演 + 执行 + 撤销全链路（用临时测试条目，不污染生产公开数据）。
- **运维**：部署前核生产 D1 `d1_migrations`（本次不新增迁移，但沿用核对方针）。

---

## §8 实施与验收回填（2026-12-30 21:36–22:08 UTC+8）

**拍板**：用户「接着迭代吧 现在还差得多 目前我看更偏向查看 我希望更智能一些」→ D1–D4 全按推荐，P0+P1+P2 全落地，保持亮色控制室。

**提交（admin 仓 master）**
- `3de5f3d` 前端：`Ops.vue` 顶部「今日 3 件事 + 一键执行」（`safe×high` 前 3 条，附 why）、Auto-Pilot 开关（默认关）+ 预演 + 执行一次 + 24h 撤销、三条确定性预测条；`DevBoard.vue` 效果面板「自动调整记录」折叠表；`endpoints.ts` 补契约
- `165d0e7` 后端 + 主控联调：新建 `src/services/ops-autopilot.ts`（逐条 `OpsDecision`、白名单 4 类执行内核、24h 撤销令牌 `sys_settings.ops.autopilot.undo:<token>`、7 天效果回看 `reviewAutopilotOutcomes`、自适应抑制 `applyAdaptiveHintSuppression`、三个预测 `buildPredictions`）；`todo.ts` 增 `actions/autopilot/predictions` 与 `preview/run/undo/config` 端点；`index.ts` 日批挂自动执行；`dev-board-sync.ts` 与 `board.ts` 补 `autoAdjustments`/`frStaleDaysSuggestion`；主控补齐前端开关改调专用 `POST /todo/autopilot/config`、修正两处测试断言

**门禁**：`typecheck` / `typecheck:tests` / `lint` / `test` 121 files / 1391 tests 0 failed / `check:doc` 39 迁移 / `admin build` 18.73s 全绿；反向探针（白名单、撤销过期、预测、自适应、公开红线）摘除即红、还原全绿。

**部署与线上复验**：Worker + 管理台 Pages 部署 `a997a7d9`；admin Gitee 推 `165d0e7`；线上 `/todo/overview` 200：`actions=30`、`safeHigh=26`、`autopilot.enabled=false`（默认关）、`predictions` 三条有值；`/todo/autopilot/preview` 200（0 写，返回 #406/#405/#404 永久失败通知归档等白名单动作 + why + undoable）；页面「Auto-Pilot 关 / 预演 / 执行一次 / 撤销上次 / 今日 3 件事一键执行 / 三条预测 / 四 SLI」；ego 1440/1280/390 三视口 0 溢出，双视口截图已发用户；公开载荷 §3.1 白名单与 `FORBIDDEN_PUBLIC_GREP` 0 命中不变。

### §8.1 开关开启与撤销落库修复（2026-12-30 22:22–22:50 UTC+8）

用户「现在够智能了吗，够的话可以开一下那个开关」→ 线上预演 26 条全 `safe×high` 且可撤销（20 条 `archive_notify` 999 永久失败 + 6 条 `remind_feedback` >7 天催办），0 条触碰 `visible`/公开载荷，判定可开。

- `POST /todo/autopilot/config {"enabled":true}` 200，开关已开；首轮 `POST /todo/autopilot/run` 26 条全执行（通知失败 118→98、送达率 73%→77.6%、逐条 `ops_autopilot_run` 审计带 `undo_token`）。
- **真故障**：`sys_settings` 只有 `ops.autopilot_enabled='1'`，缺 `ops.autopilot.last_run` 与 `ops.autopilot.undo:<token>` → 末尾 `DB.batch` 未落库（26 条含 6 条发信超时中断），「撤销上次」暂不可用。
- 修复：`b1e6984`（121 files / 1395 tests 0 failed、反向 2/2 恰红）新增 `AUTOPILOT_MAX_ACTIONS_PER_RUN=10`、每执行 1 条立即 `DB.batch` 增量落 `undo:<token>`/`last_run`/`outcomes`、新增只读诊断 `diagnoseAutopilotUndoRecords`。部署 `4540d2af`、admin Gitee 推 `b1e6984`。
- **复验**：再跑一轮 `applied=10 / skipped=10 / failed=0`，`lastRunAt` 与 `lastUndoToken` 均落库，通知 98→88、送达率 77.6%→79.9%；HTTP 响应返回 Cloudflare 524（发信导致响应超时，但动作与状态已逐条落库，日批 cron 不依赖该 HTTP 响应）。后续可把单轮上限压到 5 或将发信移入 `waitUntil` 消除 524。

### §8.2 单条「一键执行」524 根治（2026-12-31 10:10–10:22 UTC+8）

用户报障「今日 3 件事点击一件执行提示网络异常」。前端 catch 把 HTTP 524 兜底成「网络异常」，实际复现 `POST /todo/autopilot/run` 带 `targetKey` 返回 **524 空体**。根因：`runOpsAutopilot` 在 `summary.applied > 0` 时**每次都同步跑 `reviewAutopilotOutcomes`**（7 天内最多 200 条审计 × 每条 2~4 次 D1 串行查询 ≈ 600 次），把 HTTP 响应拖成 Cloudflare 524；动作本身已逐条落库并写审计，用户误以为失败易重复点。

修复 `31a69db`（121 files / 1396 tests 0 failed、39 迁移、admin build 15.92s、反向探针摘掉门控 → `checkedAt: null` 断言红→还原绿）：
- `reviewAutopilotOutcomes` 仅在 `options.reviewOutcomes === true`（`src/index.ts` 日批 `0 1`）同步执行；手动/单条一键执行不跑回看；审计扫描 `LIMIT 200→60`。
- `Ops.vue` catch 区分响应超时：提示「执行响应超时，可能已生效，正在刷新确认，请勿重复点击」并自动 `load()`。
- 部署 `27726b58`、admin Gitee 推 `31a69db`；线上单条执行复验 **200**、`applied=1 / skipped=0 / failed=0`、`undoToken` 24 位落库。

### §8.3 单轮 10 条上限提效与批量归档（2026-12-31 10:24–10:46 UTC+8）

用户问「为什么一次只能处理十个 是不是有点低效了」。取证两处真实瓶颈：①`AUTOPILOT_MAX_ACTIONS_PER_RUN=10` 是一刀切保守值（修首轮 524 时设），把轻量 D1 归档和重型发信混在一起限流；②`buildOpsDecisions` 通知归档候选 `.slice(0, 20)`，积压 51 条时每次只能看到前 20 条。

两笔提交落地：
- `99de8c8`：按成本分档——轻量 `archive_notify`/`adopt_hint` 上限 **50**，重型 `remind_feedback`/`resync_source` 上限 **3**；通知候选集 `20→100`；补 26 条混合（一轮 19、余 7 分 3 轮）与 60 条轻量（50/10）两例回归。
- `9800171`：线上批量 50 条复验仍 524（15.3s，但 41→12 已实际清 29 条），根因每条动作 3 次 D1 往返（UPDATE + 审计 + flushState）；改为轻量归档**每 3 条一批**一次 `DB.batch`（含 UPDATE + 审计 + UndoRecord/last_run/outcomes），`audit-log.ts` 新增 `buildAuditStatement`，往返从 `3×N` 降至 `N/3`，撤销令牌与逐条审计仍 100% 覆盖。

读数：121 files / 1397 tests 全绿（两例时间敏感用例 300s / 发版日期边界各抖动一次，单独复跑全绿）、39 迁移、admin build 29.10s；成对反向探针摘掉分档/尾部归档提交均恰红→还原绿。部署 `16fb1088`（分档）→ `6958acf6`（批量归档）；线上 999 永久失败通知清零（41→12，剩余 12 均非 999，按设计不进白名单），批量复验 `200 / 9.6s / applied=1 / failed=0`，今日 3 件事已无归档项。
