# T-AdminOpsIntelligence · 管理后台智能运营与全自动提效开发计划

- **立项时间**：2026-12-30 18:45（Asia/Shanghai，用户消息 10:45 UTC）
- **任务来源**：用户认可 18:34 的评估结论后要求「现在在深度分析一下并立项，我希望这个管理后台足够智能，足够自动，足够高效，可以大大提高我的效率」
- **状态**：🔵 已立项 · 待实施（只落计划，未改生产代码、未部署、未推送）
- **基线**：`sql-visualizer-admin` master `f3ce1ae`（含 T-DevBoardAdminSmartHints 全量落地与 1440 列宽修复）
- **调研证据**：三路只读 Explore 并行取证（2026-12-30 10:45–10:50 UTC），覆盖待办中心/五个主视图/采集管线/12 类建议引擎/审计与 settings
- **配对前序计划**：`20261230-1700-T-DevBoardAdminSmartHints-…`（已完成，本计划是其智能化与自动化升级）

---

## §0 深度分析：现状架构与真实瓶颈

### §0.1 后台自动化版图（file:line 级读数）

| 子系统 | 现状 | 证据 |
|---|---|---|
| 定时调度 | `wrangler.toml:16-17` 五条 cron；`*/5 * * * *` 跑 `syncDevBoard`（288 轮/天），`0 1` 跑日报/日志清理/瞬时通知重试，`0 2` 周报，`17 9` 统计，`0 3 1` 附件清理 | `src/index.ts:165-347` |
| 采集管线 | 6 路基础源**串行**拉取，统一 `AbortSignal.timeout(8000)`，仅对 429 重试一次，**超时零重试**；无单飞锁、无差异化轮询、无失败退避 | `src/services/dev-board-sync.ts:82,89,1241-1279,1322-1565` |
| 主动同步 | GitHub Actions 启动/发行完成各调一次 `POST /api/v1/admin/dev-board/sync`，长效令牌 scope 仅此路径；与 cron 可并发写同 KV | `src/modules/admin/board.ts:87-101`、`src/middleware/auth.ts:55-66`、`build-plugin.yml:88-95,1189-1193` |
| 待办中心 | **仅 3 路**：`sys_alert_events status='new'`、`bb_submissions status=1`、`fb_notifications status=2`；按 id 水位忽略（`todo.ignore.%`）；无优先级、无缓存、与 `reviewHints` **零关联** | `src/modules/admin/todo.ts:40-44,53-85,102-159`、`admin/src/layouts/AdminLayout.vue:324-373` |
| 建议引擎 | 12 类确定性规则；阈值几乎全硬编码，唯一可配 `maintenance.fr_stale_days`；无 LLM/语义/相似度；`hintId` 带 6 位内容指纹 | `dev-board-sync.ts:251,1620,1646-1688,2467-2495`、`migrations/0037_dev_board_hint_state.sql` |
| 通知自动补发 | `retryTransientNotifications` 每日只补 `status=0` 近 2h 瞬时码、≤50 条；**待办口径是 `status=2`（失败），覆盖不到** | `src/services/notification-auto-retry.ts:45-86`、`src/modules/admin/notifications.ts:380` |
| 系统自动身份 | `writeAudit` 接受任意 `operator`，已有 `operator='system'` 实例；`sys_api_tokens` 仅 `notify:backup` / `dev-board:sync` 两 scope | `src/services/audit-log.ts:13-35`、`src/services/api-token.ts:14-18`、`src/core/permissions.ts:22-44` |

### §0.2 四个真瓶颈（量化）

1. **采集管线在烧时间和额度。** Gitee 辅助源 `per_page=100` 拉全量含正文，Cloudflare 边缘直连境内、无代理，8s 硬超时且零重试 → 每轮白等 8s，288 轮/天 ≈ **1920s/天（38 分钟）Worker 墙钟**；6 路串行理论最坏 ~80s/轮；每轮 1~2 次 KV.put，基线 288~576 写/天，占免费 1,000 写/天的 **28.8%~57.6%**；`stale` 只看本轮结果、无 `generatedAt` 年龄判定，cron 停摆时公开侧永远不会陈旧；失败只 `console.error`，未接 `hitAlert`/`deliverAdminNotify`。
2. **待办与建议互相看不见。** 待办中心三路计数与开发看板 12 类建议、五源采集健康、Bounty 初审、通知失败完全隔离；首页 `Dashboard.vue` 只显示反馈统计/下载/额度/SLA，看不到「今天到底要处理几件事」。`reviewHints` 每次 GET 实时重算、不落库，导致真实采纳率/误报率/处理时长**无法计算**。
3. **自动补发与待办口径错配。** 待办 `notify` 是 `status=2`，自动补发只扫 `status=0` 瞬时错，历史实测积压曾达 112 条（见 `20261031-1137-…:145`），全自动能力没打在最大的待办项上。
4. **建议不会进步。** 除 `maintenance.fr_stale_days` 外全是编译期常量；已聚合的 `vote_count` / `comment_count` / `statusChanges30d` / `shippedLogs30d` / `inProgressActivity` 内容全部未被建议排序消费；无曝光台账、无忽略原因枚举、无采纳后效果回验；批量操作仍有缺口（Posts 不能批量填 `releaseVersion`、Bounty 后端已有 `payout-batches` 但前端无批量入口、Alerts 无批量解禁/调时长、Notifications 无批量重放、AuditLogs 无决策效果回看）。

### §0.3 效率目标（可量化验收）

| 指标 | 当前 | 目标 |
|---|---|---|
| 待办发现所需跳页 | 4~6 次（Bell popover + DevBoard + Bounty + Notifications + Alerts） | **1 处驾驶舱总览 + 直达动作** |
| Gitee 无效等待 | 8s × 288 轮/天 ≈ 1920s/天 | 差异化 30min 轮询 + 5s 超时 → **≈ 48×5s=240s/天** |
| 单轮最坏墙钟 | ~80s 串行 | **8~20s 并行** |
| KV 写/天（稳态空闲） | 288~576 | **幂等抑制后趋近 0 无效写** |
| 通知待办积压 | 自动补发覆盖 0（status=2） | 瞬时错误码自动分级补发，人工只处理永久失败 |
| 日常采纳/忽略建议 | 逐条点击 | **低风险批量确认 + 高噪声自动降权** |

---

## §1 目标、自动化分层与红线

**三层自动化边界（D1）**：
- **L0 全自动（`operator='system'` + 审计）**：采集提速与自愈、瞬时通知补发、采集失败告警、建议曝光记录与噪声降权、采纳后效果日批回验。不碰 `visible`，不改公开条目。
- **L1 一键批量（人工勾选 + 一次确认 + 逐条审计）**：低风险建议批量采纳、批量改状态/发布版本/标签、悬赏批量判重与发放、预警批量解禁、通知批量重放。涉及公开的沿用 `confirmVisible=true` 二次确认。
- **L2 人工单条门控**：`visible` 开关、`publish_candidate` / `fields.visible===true` 采纳、审核建条后首次公开、发版/tag/push、悬赏金额定级、FR 关单/官方回帖。

**红线（不可突破）**：
1. `visible` 始终人工门控，自动管线绝不写；`confirmVisible=true` 保留在 `adoptReviewHint:3757` 与批量 `:3598`。
2. 公开载荷严守 §3.1 白名单（`buildPublicBoard:3247-3316`），`reviewHints`/`hint_state`/反馈台账/建议证据/内部编号/邮箱/金额/凭据绝不进公开接口；`FORBIDDEN_PUBLIC_GREP` 恒 0。
3. 不超每轮 `MAX_EXTERNAL_CALLS_PER_ROUND=10`、`EXTERNAL_TIMEOUT_MS=8000`；不新增高频 KV key；不扩 `sys_api_tokens` scope。
4. `update/update.json` 不碰；不自动发版/推远端；`admin_probe` 不进自动封禁默认集（`Alerts.vue:960-964`）。
5. 新增 D1 表须同批登记 `docs/数据表结构-说明文档.md` 过 `check:doc`。

---

## §2 待拍板决策点（含推荐）

| 编号 | 议题 | 推荐与理由 |
|---|---|---|
| **D1** | 自动化分层 | 采纳 §1 三层（L0/L1/L2）。非公开类建议**不做无人值守自动采纳**，避免规则误报直接改业务状态；用 L1 批量确认把 12 条点击压成 1~2 次 |
| **D2** | 待办升级形态 | **保留 Bell popover 语义（id 水位忽略不动），新增独立 `/ops` 运营驾驶舱页**，统一聚合 `todo` 三路 + `reviewHints` + 采集源失败 + 通知失败 + Bounty 初审，每行带直达动作；不动 `todo.ts` 既有忽略水位，零破坏性 |
| **D3** | 采集自愈策略 | **基础源并行（5s）+ Gitee 差异化 30min 低频（`per_page=30`）+ 年龄型 stale（15min）+ D1 租约单飞锁 + 快照幂等抑制**；不新增 KV 锁（+288 写/天不可接受），D1 租约仅 +2 写/轮 |
| **D4** | 建议反馈闭环 | 新增 `dev_board_hint_feedback(hint_id, item_id, kind, first_seen_at, decided_at, outcome, reason_category)`，把「曝光→决策→回验」落库；**本期不接 LLM**（Workers 无 AI binding，外部调用预算已被采集占满，公开白名单风险高），语义归类列 P2-3 单独立项 |
| **D5** | 通知自动补发范围 | 扩 `status=2` 中的**瞬时码**（429/5xx/timeout/connection reset），指数退避 + 单渠道日上限 + `[auto_retried]` 标记与邮件幂等；永久失败（4xx 参数/退订）仍留待办人工 |
| **D6** | 批量操作补齐 | P2-1 一次补齐：Posts 批量 `releaseVersion`、Bounty 批量发放（接已有 `payout-batches:636`）、Alerts 批量解禁/调时长、Notifications 批量重放；全部人工确认触发 |
| **D7** | 系统自动身份 | 沿用 cron 内 `writeAudit(..., 'system', ...)`，**不扩 `sys_api_tokens` scope**，不起额外 HTTP 自动代理端点（安全面最小） |

---

## §3 分批实施清单（可操作级）

### P0 · 立刻提效与止血（零公开契约变化）

#### P0-1 采集管线提速、差异化轮询与自愈
- **文件/行号**：`src/services/dev-board-sync.ts:82,89,1241-1279,1322-1565,2760-2844,3308`、`src/modules/feedback/constants.ts:304`、`src/index.ts:208-216`、`src/modules/admin/board.ts:87-101`、`src/services/alert.ts:32-71`。
- **改动**：
  1. 6 路基础源改 `Promise.allSettled` 并行，单源超时 8s→5s；`/jobs` 补采仍预留调用预算，先给基础源分配额度（`BudgetExhaustedError` 不误伤关键源）。
  2. Gitee 辅助源按 `lastOkGiteeAt` 差异化每 6 轮（30min）采一次，`per_page=100→30`，复用快照内上次成功 Gitee 数据；连续 3 次超时延长到 60min 并触发告警。
  3. `stale` 语义扩为「关键源持续失败 ≥2 轮」或「`now - generatedAt > 15min`（cron 停摆）」，消除单次 8s 抖动误报并补上停摆盲区。
  4. D1 租约行 `dev_board_sync_lease(lease_key PRIMARY KEY, holder, expires_at)`：`cron` / `POST /sync` / CI 主动 sync 均先抢租约（30s TTL），拿不到直接返回 `busy` 不覆盖 KV。
  5. 快照幂等写抑制：数据指纹与 `stale` 均未变化时跳过 `safePutKv`（保留 `generatedAt` 语义，失败态仍写首次错误）。
  6. 采集失败接 `hitAlert(env,'cron:dev_board','dev_board_sync_fail',…)` + `deliverAdminNotify`，合并窗口 24h 内 ≤1~2 次；后台 `自动采集来源` 卡片补 `intent` 第 6 路显示。
- **预算**：0 额外 KV（省最多 288 写/天）、+2 D1 写/轮租约、外部调用 288→48 次/天 Gitee。
- **反向验证**：关掉并行/差异化/租约/年龄 stale 各对应用例必红；Gitee 超时不置 `stale`、公开载荷无 `sources`/`lastSync`/`detail` 保持 0 命中。

#### P0-2 通知失败分级自动补发
- **文件/行号**：`src/services/notification-auto-retry.ts:13-86`、`src/index.ts:228-234`、`src/modules/admin/todo.ts:44`。
- **改动**：扫描范围从 `status=0` 扩至 `status=0,2`，按错误码分类：瞬时码（429/5xx/timeout/ECONNRESET）走指数退避（5m/15m/60m，最多 3 次）+ 单渠道日上限 + 邮件幂等键（同一 `fb_notifications.id` 成功即停），永久码保留 `status=2` 等人工；`operator='system'` + `[auto_retried]` 标记 + `writeAudit('notification_auto_retry')`。
- **预算**：0 KV、≤50 D1 行/日批处理，不新增 cron。
- **验收**：构造瞬时/永久两类失败各 N 条，瞬时自动收敛、永久仍进待办；重复执行不重复发信。

#### P0-3 运营驾驶舱 `/ops`（待办中心升级）
- **文件/行号**：新增 `admin/src/views/Ops.vue` + 路由 `admin/src/router/*`；`src/modules/admin/todo.ts:40-85` 扩只读聚合端点 `GET /todo/overview`；`admin/src/layouts/AdminLayout.vue:55-117,324-373`；`admin/src/views/Dashboard.vue:348-378` 加直达入口。
- **改动**：一页聚合 6 类待办——`alerts` 新增、`bounty` 初审、`notify` 失败、**未处理 `reviewHints`（按 12 类与风险分桶）**、**采集源失败（含 Gitee 持续超时）**、**待审反馈超龄分桶**；每行显示计数 + 最近更新 + 「直达处理」按钮（跳 DevBoard 并定位对应 hint、跳 Bounty/Alerts/Notifications 对应筛选），支持「今日已清空」状态；Bell popover 保留原三路语义、加一行「查看全部 → /ops」。
- **红线**：仅后台端点，**绝不改 `buildPublicBoard`**；不改 `todo.ignore.%` 水位语义。
- **验收**：真实线上读数驾驶舱计数 = 各模块真实读数之和；点击直达落到对应条目并高亮；390 手机 0 溢出。

### P1 · 建议引擎智能化与反馈闭环（零公开契约变化）

#### P1-1 建议决策台账与效果看板
- **新增 D1 表**：`migrations/0038_dev_board_hint_feedback.sql` — `hint_id TEXT PRIMARY KEY, item_id TEXT, kind TEXT, first_seen_at TEXT, decided_at TEXT, outcome TEXT CHECK IN ('adopted','ignored','snoozed','expired'), reason_category TEXT, checked_at TEXT`。
- **接线**：`buildAllReviewHints:2467` 对首次曝光 UPSERT（仅 `first_seen_at` 缺失时写，同指纹不重复写）；`ignoreReviewHint:2574` 写 `outcome='ignored'` + 原因分类；`adoptReviewHint:3712` 写 `outcome='adopted'`；snooze 到期由日批标 `expired`。新增 `GET /api/v1/admin/dev-board/hint-metrics` 返回按 `kind` 的采纳/(采纳+忽略)、忽略原因分布、平均处理时长（`decided_at - first_seen_at`）、近 7 天趋势；`admin/src/views/DevBoard.vue` 加折叠「建议效果」面板。
- **预算**：曝光仅新 hint 写 1 行/次（≤12 行/轮，稳态 0 写）；0 KV；0 公开契约变化。

#### P1-2 忽略原因结构化 + 高噪声自适应抑制
- **改动**：`ignoreReviewHint:2574` 与 `admin/src/views/DevBoard.vue:1435,1467` 将自由文本升级为「原因下拉枚举（不相关/重复/已处理/时机不对/其它）+ 可选备注」；`sys_settings` 增可配 `maintenance.hint_noise_snooze_days`（默认 7，1~90）、`maintenance.hint_noise_threshold`（默认 2）；同一 `(kind,itemId)` 连续忽略达阈值自动延长 snooze 并在 `REVIEW_HINT_PRIORITY` 中降权（仍可人工「恢复提示」）。
- **预算**：0 KV、复用 `maintenanceIntSetting:1676` 模式（走 `settings.ts` 白名单）；0 公开契约变化。

#### P1-3 投票 / 评论 / 30d 活跃度接入候选打分
- **文件/行号**：`dev-board-sync.ts:229-248,1717-1863,2467-2495,1658`。
- **改动**：`aggregateFbStats` 增只读 `vote_count` / `comment_count` 聚合（不改 `PublicFbSummary`），`buildAllReviewHints` 在 `MAX_REVIEW_HINTS=12` 截断前按「静态优先级 + 活跃度加权（高票/近 30d 状态变更/官方回复频次）」动态重排，避免高需求项被静态序号挤出；同条目抑制规则保持 ≤1 可采纳 + 1 纯提示。
- **预算**：+2 D1 SELECT/轮；0 KV；0 公开契约变化（`fbStats` 新字段仅 admin 内部）。

#### P1-4 采纳回填反哺主题映射（白名单自学习）
- **改动**：由 P1-1 台账聚合 `item_id ↔ post_no` 采纳次数，作为 `fb_link` 排序加分与 `TOPIC_KEYWORDS:1598` 增量词建议来源（**只生成待审建议，不自动改白名单常量**）；`admin/src/views/DevBoard.vue` 展示「已采纳 N 次」提示。
- **预算**：0 新表（复用台账）；0 公开契约变化；`visible` 不动。

### P2 · 批量补齐与后置语义

- **P2-1 批量操作补齐（人工确认）**：`Posts.vue:1178` 批量改状态时支持统一填 `releaseVersion`；`Bounty.vue` 接后端 `POST /payout-batches`（`src/modules/admin/bounty.ts:636`）加批量发放入口；`Alerts.vue:757,893` 加批量解禁/调时长；`Notifications.vue:721` 加批量重放；`AuditLogs.vue` 加「按 action 看 before/after 效果 + 关联对象」视图（替代手翻 JSON）。全部人工确认、逐条审计，不绕过 `visible` 二次确认。
- **P2-2 采纳→结果日批回验**：`src/index.ts` 日批槽位核对 P1-1 台账中已采纳建议 7/30 天后是否出现发版、官方回复或状态推进，写 `checked_at`/`signal`，长期无结果的 `kind` 自动降权（仅排序影响，不改条目）。
- **P2-3 语义辅助分类/摘要（后置，独立拍板）**：若确有需要，对无白名单命中的帖子/发行说明做候选主题归类与证据摘要，**仅进 `AdminBoard.reviewHints`**；须 `wrangler secret LLM_API_KEY` + 独立调用预算（不得占 `MAX_EXTERNAL_CALLS_PER_ROUND=10`）+ 原文过 `FORBIDDEN_PUBLIC_TEXT:466` 脱敏 + 结果过 `isSafePublicText:472` + 公开白名单测试全绿。本期不实施。

---

## §4 D1 / KV / 外部调用预算总账

| 项 | 当前 | P0 后 | P1 后 |
|---|---|---|---|
| 每轮 KV.put | 1~2（288~576/天） | 1~2 稳态幂等抑制 → **趋近 0 无效写** | 同 P0 |
| 每轮外部调用 | 6~10 串行，最坏 ~80s | 6~10 并行，最坏 **8~20s** | 同 P0 |
| Gitee 请求/天 | 288（8s 超时） | **48（5s 超时）** | 同 P0 |
| D1 写/轮 | 0~2 | +2 租约行（复用行 upsert，非新增行膨胀） | +新 hint 曝光 ≤12 行/轮（稳态 0） |
| D1 读/请求 | 后台 GET 2~4 | 同左（驾驶舱 +1 只读聚合） | +1 指标聚合 |
| 新增 D1 表 | — | `dev_board_sync_lease`（P0-1） | `dev_board_hint_feedback`（P1-1） |
| 公开契约变化 | — | **0** | **0** |

---

## §5 门禁与验收清单

1. **admin 五门禁 + 构建**：`npm run typecheck && npm run typecheck:tests && npm run lint && npm run test && npm run check:doc`（新增两张迁移必须登记）；`cd admin && npm run build`；docs `npm run build`（如改文档）。
2. **反向验证（每批至少 1 条）**：摘掉并行/差异化/租约/年龄 stale/幂等抑制/通知 status=2 分级/台账曝光/活跃度打分 → 对应新增用例必红，还原后全绿。
3. **公开安全护栏**：`FORBIDDEN_PUBLIC_GREP` 0；公开顶层键集不变、`inDevelopment` 每项 ≤5 键；`reviewHints`/`sources`/`lastSync`/`hint_feedback`/`reason` 绝不进公开 JSON；`confirmVisible` 与新建 `visible=false` 用例全绿。
4. **多视口实机**：ego 打开线上 `/ops`、`DevBoard` 建议效果面板与批量工具条，桌面 1440/1280/1668 与手机 390 均 0 裁切、`scrollWidth == innerWidth`，截图目视确认。
5. **线上复验**：部署 Worker + 管理台 Pages → 主动 sync `code=0 / stale=false` → 连续观察 3 轮 cron 采集源状态与 KV 写次数读数 → 驾驶舱计数与各模块对账 → `/ops` 直达动作实测 → 通知瞬时失败自动补发与永久失败留待办实测。
6. **推送**：全绿后按用户明确指令推 admin Gitee、docs Gitee+GitHub、主仓索引双端。

---

## §6 不做什么 / 否决备选

- ✗ 无人值守自动采纳任何建议（含非公开类）：规则误报会直接改业务状态，违背 L1 人工确认边界。
- ✗ 自动写 `visible`、自动发版/推远端、`update/update.json`：硬红线。
- ✗ 新增 KV 锁 key：+288 写/天会挤爆免费额度，改用 D1 租约。
- ✗ 本期接 LLM 语义分类：Workers 无 AI binding、调用预算已满、公开白名单风险高，列 P2-3 单独立项。
- ✗ 扩 `sys_api_tokens` scope 做通用 HTTP 自动代理：安全面扩大，cron 内 `operator='system'` 已够用。
- ✗ 改 `todo.ignore.%` id 水位语义：现有忽略行为稳定，新驾驶舱只做聚合视图。

---

## §7 实施顺序与估工

| 批次 | 内容 | 估工 | 依赖 |
|---|---|---|---|
| P0-1 | 采集并行 + Gitee 低频 + 年龄 stale + D1 租约 + 幂等抑制 + 失败告警 | 3h | 无（先止血、先省额度） |
| P0-2 | 通知 status=2 瞬时码分级补发 | 1.5h | 无 |
| P0-3 | 运营驾驶舱 `/ops` + `GET /todo/overview` + 直达动作 | 2.5h | P0-1、P0-2 |
| P1-1 | `hint_feedback` 台账 + 效果看板 | 2h | P0-3 |
| P1-2 | 忽略原因枚举 + 高噪声自适应抑制 | 1.5h | P1-1 |
| P1-3 | 投票/评论/30d 活跃度动态打分 | 1.5h | P1-1 |
| P1-4 | 采纳回填反哺主题映射建议 | 1h | P1-1 |
| P2-1 | 四个视图批量补齐 + 审计效果回看 | 3h | P1 |
| P2-2/3 | 采纳结果日批回验 / 语义辅助（另拍板） | 2h / 待定 | P1-1 |

**建议开工方式**：P0 三批一次合并提交、一次门禁、一次部署复验，先拿到采集提速 + 通知积压下降 + 一处驾驶舱的即时收益；P1 再让建议形成学习闭环；P2 视实际使用频率决定范围。所有改动先本地门禁 + 线上复验，确认后再推送。

---

## §8 实施与验收回填（2026-12-30 18:52–19:50 UTC+8）

**拍板**：用户「按推荐开工，全部都做」→ D1–D7 全按推荐，P0+P1+P2-1+P2-2 全落地；P2-3 语义辅助按 D4 推荐列后置单独立项，本期不实施。

**提交（admin 仓 master）**
- Wave 1 三路并行（写集互斥）：`21f0fa4` P0-2 通知分级补发 + P0-3 `/ops` 运营驾驶舱；`805ac1e` P2-1 四视图批量补齐 + 审计效果回看；`dc91956` P0-1 采集并行提速、Gitee 差异化、D1 租约单飞、年龄型 stale、幂等抑制与告警
- `5c54cbe` 主控收口 Wave 1 联调缺陷并登记 0038：修 `failureFingerprint` 含 `checkedAt` 导致失败态幂等失效、新增 `isSnapshotAgeStale` 避免 `isSnapshotStale` 对 `stale=true` 恒真阻断幂等、告警触发加持续失败门槛、修测试权限 helper 与 `/bans/*` 路径
- Wave 2：`e6c86f1` P1-1~P1-4 + P2-2 建议学习闭环与采纳结果日批回验（0039 台账、效果指标、忽略原因枚举与高噪声降权、活跃度动态打分、主题映射建议、7/30 天回验）
- `c948824` 登记 0039 迁移；admin 已推 Gitee（`f3ce1ae..c948824`）

**门禁（全绿）**：`typecheck` / `typecheck:tests` / `lint` / `test` 118 files / 1354 tests 0 failed / `check:doc` 39 迁移全登记 / `cd admin && npm run build` 17.17s。
**反向验证**：Wave 1 每项核心改动与 Wave 2 四项（台账曝光、原因枚举、活跃度打分、日批回验）摘除即红、还原全绿。

**部署与线上复验**
- Worker + 管理台 Pages 部署成功（9e08ac32）
- 主动 sync `code=0 / stale=false / calls=6`；公开 `GET /api/v1/public/dev-board` 顶层键集不变、`inDevelopment=11`、`reviewHints`/`hint_state`/`reason`/`FR-` 0 命中
- 新路由未鉴权 401（`/todo/overview`、`/hint-metrics`）；带 JWT 实测 `GET /todo/overview` 200、`total=141`（alerts 14 / bounty 0 / notify 117 / reviewHints 3 / 采集源失败 1（Gitee 超时）/ 待审反馈超龄 6）；`GET /hint-metrics` 200（12 类按 kind 指标，新表首曝后逐步累积）
- ego 实机 `/ops` 1440 三列与 390 单列、`#/dev-board` 建议效果面板截图目视通过，`scrollWidth == innerWidth`（1440/1440、390/390）
- 通知 status=2 分级补发、批量操作与 7/30 天日批回验由本地 1354 例 + 反向探针覆盖，线上未做破坏性写操作
