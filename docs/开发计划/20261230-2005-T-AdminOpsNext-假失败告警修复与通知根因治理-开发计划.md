# T-AdminOpsNext · 假失败告警修复与通知根因治理开发计划

- **立项时间**：2026-12-30 19:57（Asia/Shanghai，用户消息 11:57 UTC）
- **任务来源**：用户「全部立项派去做，还有有个警告邮件你也看一下」，承接 19:54 的全局巡检清单
- **状态**：🔵 已立项 · 待实施（只落计划，未改生产代码）
- **基线**：`sql-visualizer-admin` master `c948824`（T-AdminOpsIntelligence 全量落地）+ `41e7249`（运营驾驶舱深色控制室视觉重构，待部署）
- **警告邮件取证**：生产 D1 `fb_notifications` #441（2026-12-30 19:50:20，`type=system / channel=system / title=开发看板采集持续失败 / status=2 失败 / error_msg=null / response_body=null`），紧邻 #440（`预警推送 / 推送加 / 🚨 安全预警[中危] 看板采集失败 / status=1 成功`，wechat+mail 双通道 code=200）

---

## §0 警告邮件根因（已坐实）

`src/services/dev-board-sync.ts:1533-1537` 的 `reportDevBoardSyncFailure` 做了两件事：
1. `deliverAdminNotify(env, { title: DEV_BOARD_SYNC_ALERT_TITLE, content, type: 'system' }, { log: false })` —— 真实推送加投递（成功，但不落台账）；
2. 紧接着**硬插一条 `channel='system'、status=2` 的 `fb_notifications` 占位行**，只为在通知日志里留痕。

结果就是用户看到一封「开发看板采集持续失败 · 失败」的假失败邮件，而真实告警其实已经通过推送加成功发出（#440）。19:50 的触发源是 `gitee_releases 连续 3 次超时，差异化轮询退避至 60min`；20:00:11 快照已全面恢复（`github_releases ok / github_actions ok / gitee_releases skipped 复用成功数据 / marketplace ok / update_json ok / intent ok / stale=false / streak=0`），本地 GitHub token 200 有效，无需换令牌。

**同时暴露的次要问题**：同一次采集失败发了两条告警（hitAlert 的预警推送 + deliverAdminNotify 的系统通知），缺合并去重。

---

## §1 本轮立项清单（按优先级）

### P0 · 立刻修（假失败 + 117 条积压 + 静默掉线）

#### P0-1 修假失败告警台账 + 告警去重
- **文件/行号**：`src/services/dev-board-sync.ts:1510-1542`（`reportDevBoardSyncFailure`）、`src/services/admin-notify.ts:97-170`、`tests/dev-board.test.ts`。
- **改动**：删除 `INSERT ... status=2` 假失败占位行；`deliverAdminNotify` 改 `log: true` 正常落真实渠道台账；与 `hitAlert` 合并窗口去重（同一标题 15min 内只发一次，不再双份打扰）；`channel='system'` 仅用于真实系统内部记录且绝不写 `status=2` 假失败。
- **验收**：构造一次持续失败 → `fb_notifications` 仅 1 条 `status=1` 真实渠道行、0 条 `status=2` 假失败行；反向：摘掉去重则双发用例必红。

#### P0-2 通知失败 117 条根因治理
- **文件/行号**：`src/services/pushplus.ts`、`src/services/admin-notify.ts`、`src/services/notification-auto-retry.ts`、`src/modules/admin/notifications.ts`、`admin/src/views/Notifications.vue`、对应测试。
- **线上读数**：117 条失败主要是 `pushplus code=999`（wechat/mail「发送内容过大，不能超过 2 万字」）、`code=525`（Cloudflare SSL 握手失败）、`code=429`（请求过于频繁）。
- **改动**：
  1. **按渠道限额截断/摘要化**：wechat ≤ 1800 字、mail ≤ 18000 字（留安全余量），超限时正文改「标题 + 首段 + 截断提示 + 管理后台链接」，不丢关键信息；
  2. **分渠道降级**：wechat 超限自动切短摘要，mail 保留较长正文；单渠道失败不影响另一渠道；
  3. **525/429 熔断与退避**：525 连续 ≥3 次熔断该渠道 30min，429 按 `Retry-After` 退避并计入日上限；
  4. 历史永久失败台账提供「按错误码批量归档/重试」入口（人工确认，逐条审计）。
- **验收**：构造 2.5 万字通知 → 自动摘要化且 wechat 成功、无 `code=999`；构造连续 525 → 熔断生效、不再刷失败台账；0 重复发信。

#### P0-3 采集器心跳告警
- **文件/行号**：`src/services/alert.ts:32-71`（新增 `ai_collector_down` 规则）、`src/index.ts`（`0 1` 或 `*/5` 槽位）、`dev-support/ensure-ai-activity-collector.ps1`（心跳文件可选）、`tests/*`。
- **改动**：公开快照 `aiActivity` / 后台 `aiActivity` 的最近上报时间超过 15min 仍无活跃工作区，或保活脚本连续失败 → `hitAlert(env,'cron:ai_collector','ai_collector_down',…)` + `deliverAdminNotify`，24h 合并；恢复后自动收敛不发恢复噪音。
- **验收**：超 15min 无上报触发 1 条告警；有上报 0 告警；反向摘掉规则必红。

### P1 · 降噪与效率闭环

#### P1-1 告警降噪（新 IP 登录 14 条重复 + 高危异常登录分级）
- **文件/行号**：`src/services/alert.ts`、`src/modules/alert/index.ts`、`admin/src/views/Alerts.vue`。
- **改动**：`admin_login_new_ip` 同 IP 或同规则 24h 内合并为 1 条事件（计数累加而非新建）；`high 异常登录尝试` 保留高危单独分级与直达封禁；不误伤 `admin_probe` 白名单（红线）。
- **验收**：同 IP 连续 5 次新 IP 登录 → 1 条事件 `count=5`；不同 IP 仍分别建事件。

#### P1-2 Gitee 同字节兜底
- **文件/行号**：`src/services/dev-board-sync.ts:1465-1489`（Gitee 采集段）、`src/modules/admin/board.ts`（诊断展示）。
- **改动**：Gitee 发行版本来是 GitHub 同字节镜像；Gitee 超时/502 时若 GitHub releases 已有同版本 tag 与 notes，复用其元数据标 `skipped(mirror_fallback)` 而非 `failed`，避免驾驶舱长期红灯、不置 `stale`、不增外部调用。
- **验收**：Gitee 502 + GitHub 有同版本 → 状态 `skipped`、detail 含兜底说明、`stale=false`；两边都失败才 `failed`。

#### P1-3 低风险建议批量采纳
- **文件/行号**：`src/modules/admin/board.ts`、`admin/src/views/DevBoard.vue`、`tests/dev-board.test.ts`。
- **改动**：新增 `POST /hints/adopt-batch`（仅 `release_version_hint` / `fr_release_mismatch` / `pending_release` 等非公开类，ids ≤12，逐条复用 `adoptReviewHint` 与审计），UI 建议卡片加多选 + 一键采纳；任何涉及 `visible` 的建议一律排除并要求 `confirmVisible=true`。
- **验收**：批量 3 条非公开建议一次成功、3 条审计；混入 `publish_candidate` 整批 400；反向摘掉白名单必红。

#### P1-4 超龄反馈上浮 + 一键催办
- **文件/行号**：`admin/src/views/Ops.vue`（深色控制室视觉保持）、`src/modules/admin/todo.ts`、`src/modules/admin/posts.ts`、`admin/src/views/Posts.vue`。
- **改动**：驾驶舱 `feedbackAging` 按 `>7天` 优先上浮排序并在队列中标注超龄天数；行内「催办」按钮走既有官方回复/邮件通道（人工确认），逐条审计；不改公开载荷。
- **验收**：6 条 >7 天项排在队列前部；催办后通知台账 + 审计落盘；1440/1280/390 深色驾驶舱 0 溢出。

### P2 · 待复验（不占本轮代码）

- **P2-1**：下次 `mode=gate` / `mode=release` CI run 日志复验 `DEV_BOARD_SYNC_TOKEN` 两步主动 sync（Worker 端已验）。
- **P2-2**：保留 p2 的 ego 空间 `ai-rich-live-preview-20261229` 待用户确认关闭；3 个跨仓残留 worktree 未碰。

---

## §2 红线与门禁

- **红线**：`visible` 人工门控不变、公开 §3.1 白名单与 `FORBIDDEN_PUBLIC_GREP` 0 命中不变；`admin_probe` 不进自动封禁；不新增高频 KV key；不扩 `sys_api_tokens` scope；不自动发版/推远端。
- **门禁**：`npm run typecheck && npm run typecheck:tests && npm run lint && npm run test && npm run check:doc`；`cd admin && npm run build`；ego 1440/1280/390 三视口 0 溢出。
- **反向验证**：每项核心改动至少 1 条反向探针（摘掉即红、还原全绿）。
- **部署与推送**：全绿后部署 Worker + 管理台 Pages（含待部署的 `41e7249` 深色驾驶舱），线上复验后推 admin Gitee、docs 双端、主仓索引双端。

---

## §8 实施与验收回填（2026-12-30 20:02–20:46 UTC+8）

**拍板**：用户「全部立项派去做，还有有个警告邮件你也看一下」+ 纠正「主题色整个都是亮色，不能单独深色」。P0-1~P0-3、P1-1~P1-4 全落地；驾驶舱视觉按亮色控制室落地（否决 `41e7249` 深色版）。

**提交（admin 仓 master）**
- `5671e5b` P0-1 假失败告警修复与去重 + P0-2 通知失败根因治理（PushPlus 999 摘要化/分渠道降级、525/429 熔断退避、历史永久失败批量归档/重试）
- `3a979ca` P0-3 采集器心跳告警 + P1-1 新 IP 登录 24h 合并 + P1-3 低风险建议批量采纳 + P1-4 超龄反馈上浮与一键催办 + **亮色控制室驾驶舱**（主控收口告警双发：去掉重复 system 投递，24h 合并窗口内只累加 `hit_count`、0 假失败占位行）
- `003e55f` P1-2 Gitee 同字节镜像兜底（Gitee 超时/502 复用 GitHub 同版本，标 `skipped` 不置 stale，0 额外外部调用）

**警告邮件结论**：生产 `fb_notifications` #441「开发看板采集持续失败 · 失败」为旧 `reportDevBoardSyncFailure` 硬插的 `status=2/channel=system` 假失败占位行；真实推送加告警 #440 已成功（wechat+mail code=200）。P0-1 已根治：只走 `hitAlert` + 24h 合并窗口，0 假失败行、0 重复推送。

**门禁**：`typecheck` / `typecheck:tests` / `lint` / `test` 120 files / 1373 tests 0 failed / `check:doc` 39 迁移 / `cd admin && npm run build` 16.86s 全绿；反向探针（告警去重、24h 合并窗口、批量采纳白名单、Gitee 兜底）摘除即红、还原全绿。

**部署与线上复验**：Worker + 管理台 Pages 部署成功（c90ecc92）；admin Gitee 推 `003e55f`；线上 `#/ops` 背景 `rgb(245,245,245)` 亮色、采集源 6 路全绿（`0 FAILED`，Gitee 兜底生效）、超龄 >7 天 6 项上浮带催办；1440/1280/390 三视口 0 溢出，截图已发用户；公开载荷 §3.1 白名单与禁用词 0 命中不变。

### §附 采集器心跳误报根治（2027-01-01 16:28–17:20 UTC+8）

**报障**：用户收到「🚨 安全预警[中危] 采集器心跳中断」邮件（2027-01-01T08:25:18Z），说上报相关。

**根因（实测时间线）**：`sys_alert_events` id 98 `reason=stale_report`、`last_report_at=2027-01-01T08:10:04.389Z`、`age_minutes=15`、`max_age_minutes=15`。采集器 08:10:04 上报 → 摘要无变化、按 15min 心跳 08:25:13 补报 → cron 08:25:16 读到 KV 旧值（最终一致 + 3s 传播差），算得 **15.2min > 阈值 15min** ⇒ 误判停摆。**告警阈值与采集器心跳间隔同为 15 分钟、零余量**，采集循环又是 300s(5min) 一轮 ⇒ 实际补报间隔落在 [15,20) 分钟，边界必然误报。采集器本身全程健康（PID 13140 自 2026-12-31 10:03 稳定运行、计划任务 LastTaskResult 0、lastReportedAt 持续刷新）。同类事件 id 95（2026-12-30 19:40:15）同形态。

**修复（`93fe5f6`，Gitee）**：
- `src/services/alert.ts`：`AI_COLLECTOR_MAX_AGE_MS` 15→**25** 分钟（15min 心跳 + 5min 循环 + 5min 余量），标题「超过 15 分钟」→「超过 25 分钟」。
- `admin/src/views/Alerts.vue`：规则窗口「15 分钟」→「25 分钟」。
- `src/index.ts` 注释同步。
- `tests/admin-ops-next.test.ts`：心跳用例改用常量；新增**余量守卫**用例——断言 阈值 > 15min+5min，且 20 分钟龄的运行态必须 healthy、0 告警。

**读数**：123 files 全绿、39 迁移、admin build 17.39s；反向探针把阈值改回 15min → `expected 900000 to be greater than 1200000` 恰红、还原绿。部署 Worker+Pages（Pages `b5cd9d99`）。**线上跨边界守望**：09:15:43 上报龄 15.0min（旧误报边界）时告警事件数仍为 2 未新增；09:16:48 心跳补报龄回 1.0min。误报事件 id 98 已标记 resolved（写审计）。
