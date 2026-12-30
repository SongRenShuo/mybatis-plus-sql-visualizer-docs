# T-OpsCockpitUpgrade · 运营驾驶舱智能化升级开发计划

- **立项时间**：2026-12-30 20:20（Asia/Shanghai，用户消息 11:57 UTC）
- **任务来源**：用户「这个运营驾驶舱，目前看起来也不是很智能，需要再升级迭代优化，你可以拍几个子智能体去调研一下互联网大厂的相关设计，我们吸取精华」；另明确纠正「当前主题色整个都是亮色，你怎么会整一个深色的呢」
- **状态**：🔵 已立项 · 待实施（只落计划，未改生产代码）
- **基线**：`sql-visualizer-admin` master `c948824` + `41e7249`（深色驾驶舱，**已否决，本计划改为亮色**）+ T-AdminOpsNext 并行实施中
- **配对调研报告**：`../调研报告/20261230-2020-大厂运营驾驶舱与控制台设计-调研报告.md`（Grafana / Datadog / Sentry / Vercel Geist / GitHub / Linear / Atlassian / GitLab / Azure DevOps / Ant / Arco / TDesign / Element Plus）

---

## §0 目标：从「计数墙」升级为「今天做什么」的收口工作台

当前 `/ops` 把 6 类 PENDING 等权排成行表、顶部放大号 `141 PENDING`——这正是 Linear、GitLab、Grafana 共同提醒要避开的形态。升级目标：

1. **不回答「一共多少」，先回答「现在该处理哪几件」**：按风险 × 可执行性分为「立即处理 / 需复核 / 观察中」，空分组折叠，正常项收成一行绿灯摘要。
2. **同类信号分组而非裸计数**：117 条通知失败按 `(channel,errorCode)` 聚成几组，14 条新 IP 登录按规则/IP 合并，展示去重数、首次/最近、可展开样本与静默入口。
3. **建议即动作**：12 类校核建议带「推荐主操作 + 置信度 + 为什么」，采纳率/噪音率回流调阈值。
4. **亮色控制室质感**：发丝线 1px、边框只画一次、2~4px 圆角、等宽 `tabular-nums`、状态灯终态静止、46px sparkline、少字去 AI 味，**与管理台现有亮色 token 完全联动**。

---

## §1 待拍板决策点（含推荐）

| 编号 | 议题 | 推荐与理由 |
|---|---|---|
| **D1** | 顶部总览形态 | **取消大号裸 `total`，改「今日必做 N 件 + 超龄 >3 天 N 件 + 6 类状态灯一行 + 近 7 天最小 sparkline」**。裸总计数是 GitLab 明确点名的虚荣指标；大号数字不指导行动 |
| **D2** | 队列分组 | **按风险 × 可执行性分三节（立即处理 / 需复核 / 观察中）**，而非按模块 6 类等权；空分组折叠、正常项收成一行绿灯摘要；每节保留直达带筛选参数（对齐 Linear Focus + Grafana 分层 + Sentry Inbox） |
| **D3** | 静默/延后机制 | **不动 Bell 三路 id 水位**，新增 `todo.snooze.*`（落 `sys_settings`，带 `until` + 原因分类 + 可恢复），与已有 `dev_board_hint_state` 的 snooze 打通；绝不静默吞告警，页面显式显示「静默中 N 条」（对齐 Linear snooze + Grafana Silences 可见性） |
| **D4** | 亮色视觉 | **全面亮色控制室**：用现有 `tokens.css`（`--color-bg-page:#f5f5f5` / `--color-bg-surface:#fff` / `--color-border:#e5e6eb`），24px 细网格 `rgba(0,0,0,.025)` 只铺页头局部、不嵌套不发光；状态灯仅非终态脉冲、终态静止；暗色模式由 token 自然联动（对齐 Geist + Ant + Arco + TDesign） |

---

## §2 分批实施清单（可操作级）

### P0 · 语义收口 + 分组去重 + 亮色皮肤（零公开契约变化）

#### P0-1 `/todo/overview` 升级为分组 + 焦点队列
- **文件/行号**：`src/modules/admin/todo.ts:40-85`（新增只读聚合，不动 `/todo/summary` 与 `/todo/ignore`）、`admin/src/views/Ops.vue`。
- **改动**：
  1. 保留现有 6 桶以便与模块真实读数对账，新增 `focus` 三段：`immediate`（1 天内 SLA 的 alerts + 采集源失败 + 高风险 reviewHints）、`decide`（bounty 初审 + >7 天超龄反馈）、`observe`（中低风险 hints / 通知失败），每段 1~3 条具体条目 + 直达筛选链接；
  2. `alerts` / `notify` / `reviewHints` 由裸 `count + top3 sample` 升级为按 `(kind, channel, errorCode, ip)` 的**分组计数 + `dedupeCount` + `firstSeen`/`lastSeen`**（117 条通知失败聚成 PushPlus 999 / 525 / 429 等几组）；
  3. 返回 `p50AgeHours` / `p90AgeHours` 与近 7 天 `trend7d` 纯数字数组（供 sparkline），复用 `feedbackAging` 分桶 SQL 模式；
  4. `drill()` 带筛选参数直达目标列表/建议卡片并高亮，不再靠 `setInterval` + `outline` 闪一下。
- **预算**：0 额外 KV 写；D1 只读 SELECT 增量 ≤3；不改 Bell 水位语义。
- **验收**：117 条按错误码聚为 ≤5 组、组计数之和 = 总数；`focus` 三段计数与 6 桶对账一致；直达落到对应筛选。

#### P0-2 亮色控制室视觉重构（否决 `41e7249` 深色版）
- **文件/行号**：`admin/src/views/Ops.vue`（ scoped CSS 全量亮色化）、`admin/src/styles/tokens.css`（必要时补 `--ops-*` 桥接，不改全局其它页）。
- **改动**：
  1. 底色分层 `--color-bg-page` / `--color-bg-surface` / `--color-bg-hover`，1px 发丝线 `--color-border`，圆角 2~4px，阴影仅浮层；24px 细网格只铺页头背景局部、不嵌套不发光；
  2. 顶部状态条按 D1 重构：今日必做 / 超龄 >3 天 / 6 类状态灯一行 / 46px sparkline / 数据截止时刻 + 刷新（局部 loading，成功不弹 Message）；
  3. 队列按 D2 分节，横向比例条 4px、右侧等宽数字、正常项折叠绿灯摘要；右栏「系统脉搏」采集源状态灯矩阵 + 超龄分段条（≤4 段 + 其他）；
  4. 状态灯仅非终态脉冲、终态静止，消除轮询闪烁；数字统一 `tabular-nums`；口径解释收进 Tooltip 图标；删掉长句和答辩式文案。
- **验收**：1440/1280/390 三视口 0 溢出；与 `Dashboard.vue` / `DevBoard.vue` 亮色主题无割裂；暗色模式由 token 联动。

### P1 · 建议即动作 + 可逆静默 + 效率交互

#### P1-1 建议带「推荐主操作 + 置信度 + 为什么」
- **文件/行号**：`src/services/dev-board-sync.ts:2467`（`buildAllReviewHints`）、`admin/src/views/Ops.vue`、`admin/src/views/DevBoard.vue`。
- **改动**：12 类建议补 `primaryAction`（一键重同步单源 / 打开公开差异预览 / 预填版本跳转 / 定位条目）、`confidence`（高/中/低）、`why`（一句口径），在 `/ops` 焦点行和 DevBoard 建议卡片直接展示；低风险高置信接入 T-AdminOpsNext 的批量采纳。
- **红线**：任何涉及 `visible` 的主操作强制走 `items/preview` 差异预览 + `confirmVisible=true`，绝不静默改公开态。

#### P1-2 规则噪音率与采纳后效果回看
- **文件/行号**：`src/services/dev-board-sync.ts`（`computeHintMetrics`）、`migrations/0039_dev_board_hint_feedback.sql`（复用台账，不加列）、`admin/src/views/DevBoard.vue` 建议效果面板。
- **改动**：`hint-metrics` 补 `noActionRate`（生成后自然过期占比）、`repeatTriggerRate`（同 `item_id+kind` 重复生成次数）、`effectAfterAdopt`（采纳后 N 天冲突/版本是否收敛）、`avgDecisionHours` 补 P50/P90；低采纳/高重复 kind 自动降权或提示调阈值（对齐 Atlassian `NO_ACTIONS_PERFORMED` 与 Linear Triage Intelligence 反馈闭环）。
- **验收**：反向摘掉降权逻辑对应用例必红；0 公开契约变化。

#### P1-3 可逆静默（snooze）与批量/快捷键
- **文件/行号**：`src/modules/admin/todo.ts`、`src/modules/admin/board.ts`、`admin/src/views/Ops.vue`、`admin/src/composables/devBoard.ts`。
- **改动**：新增 `todo.snooze.{alerts|bounty|notify|hint:<id>}`（落 `sys_settings` 不占 KV，带 `until` + 原因分类），与 `dev_board_hint_state` 打通；`/ops` 焦点行支持 `J/K` 移动、`Enter` 直达、`H` 延后、`U` 撤销（5s toast，仅撤销本次批量），批量勾选复用 `BatchBar.vue` 一次写 + 逐条审计；显式显示「静默中 N 条」并提供一键恢复。
- **红线**：不改 Bell 三路水位；公开动作仍走强差异预览；快捷键避开输入框聚焦。

### P2 · 运营 SLI / 错误预算与分级确认

- **P2-1 四个运营 SLI**：采集成功率、通知送达率、待审反馈超龄率、建议采纳率 + 7 天趋势，以「预算条 + sparkline」呈现在 `/ops` 顶部；把「117 条通知失败」表达成「送达率 99.x%，错误预算剩余 x%」，仅预算快速消耗时上浮 P0（复用已有台账，0 KV 写）。
- **P2-2 分级确认与抽屉详情**：静默类一键+撤销、内部写一次确认+审计、公开类强制差异预览+禁用词阻断；行内展开右侧 480px 非模态抽屉显示对象全量字段与相关操作（对齐 TDesign Drawer / Popconfirm）。

---

## §3 数据契约、预算与红线

- **新数据**：仅 `sys_settings` 增 `todo.snooze.*` 键；`hint-metrics` 增只读聚合字段；**不新增 D1 表、不新增 KV key**。
- **预算**：0 额外 KV 写；`/todo/overview` D1 只读 SELECT 增量 ≤3；`hint-metrics` 复用 0039 台账。
- **红线**：不自动采纳、不写 `visible`（除非 `confirmVisible=true`）、公开 §3.1 白名单与 `FORBIDDEN_PUBLIC_GREP` 0 命中、不触碰 Bell 三路水位、`admin_probe` 不进自动封禁默认集、不扩 `sys_api_tokens` scope、不自动发版/推远端。

---

## §4 门禁与验收

1. **admin 五门禁 + 构建**：`npm run typecheck && npm run typecheck:tests && npm run lint && npm run test && npm run check:doc`；`cd admin && npm run build`。
2. **反向验证**：分组去重、焦点三段、噪音率降权、snooze 可逆各至少 1 条反向探针（摘掉即红、还原全绿）。
3. **多视口 + 视觉**：ego 1440/1280/390 三视口 0 溢出、与亮色管理台无割裂、状态灯无轮询闪烁、截图目视确认。
4. **线上复验**：部署管理台 Pages（含 `41e7249` 之后的亮色新版）→ `/ops` 实测分组计数与模块对账、snooze 恢复、直达筛选、公开载荷禁用词 0。
5. **推送**：全绿后按用户明确指令推 admin Gitee、docs 双端、主仓索引双端。

---

## §5 不做什么 / 否决备选

- ✗ 深色驾驶舱皮肤（`41e7249` 已否决）：与亮色管理台割裂，用户明确纠正。
- ✗ 裸总计数当首屏主角：虚荣指标，不指导行动。
- ✗ 照搬多租户 dashboard 变量/模板体系、Sentry Autofix 自动改代码/开 PR、GitHub 自动安全修复 PR：单人后台无多集群，且我们的建议会影响公开载荷与 KV 预算。
- ✗ 静默吞告警的 Inhibition rules（无可见 UI）：所有抑制必须显式展示「静默中 N 条」与原因。
- ✗ Story Points / Velocity / DORA 四件套考核、WIP 硬卡上限：无真实事件源，易变虚荣指标。

---

## §8 实施与验收回填（2026-12-30 20:56–21:26 UTC+8）

**拍板**：用户「还有你的推荐拍板 派活」→ D1–D4 全按推荐，P0+P1+P2-1+P2-2 全落地，保持亮色控制室皮肤。

**提交（admin 仓 master）**
- `9269512` P0-1/P1-2/P1-3 后端：`/todo/overview` 保留 6 桶并新增 `focus` 三段、`groups` 按 `(kind,channel,errorCode,ip)` 分组去重、`suppressed` 显式静默计数、`sli` 四指标 + `trend7d`、`p50/p90AgeHours`；`POST/DELETE /todo/snooze` 落 `sys_settings` 不动 Bell 水位；`ReviewHint` 补 `primaryAction/confidence/why`；`hint-metrics` 补 `noActionRate/repeatTriggerRate/effectAfterAdopt/P50/P90` 并高噪音降权
- `836412e` P0-2/P1-1/P1-3/P2-1/P2-2 前端：顶部取消裸 `142 PENDING` 改「今日必做 N 件 + 超龄 >3 天 + 6 类状态灯 + 46px sparkline」；三节焦点队列、空组折叠、分组样本展开、按 `route` 带筛选直达；建议主操作/置信度/理由；`J/K/Enter/H/U` 快捷键与 5s 撤销 toast、静默中显式可恢复；四个运营 SLI 预算条 + 预算快速消耗上浮；480px 非模态详情抽屉
- `e68e902` + `518a8f9` 补 `suppressed.categories` 回传支持跨会话精确恢复 + 同步测试断言

**重要运维发现与修复**：首次部署后线上 `/todo/overview` 返回 500，wrangler tail 定位 `D1_ERROR: no such table: dev_board_hint_state`。生产 D1 此前只应用到 0036，`0037`/`0038`/`0039` 三张表未建（此前多次只跑 `wrangler deploy`、漏跑 `wrangler d1 migrations apply --remote`）。已执行 `npx wrangler d1 migrations apply sql-visualizer-admin --remote`，三条迁移全部 ✅。以后每次涉及迁移的 Worker 部署必须同步核生产 D1 迁移状态。

**门禁**：`typecheck` / `typecheck:tests` / `lint` / `test` 120 files / 1378 tests 0 failed / `check:doc` 39 迁移 / `admin build` 15.70s 全绿；反向探针（通知分组、snooze DELETE 恢复、高噪音降权）摘除即红、还原全绿。

**部署与线上复验**：Worker + 管理台 Pages 部署 `f2f48de9`；admin Gitee 推 `518a8f9`；线上 `/todo/overview` 200：`focus {immediate:2, decide:1, observe:3}`、`groups {alerts:5, notify:5, reviewHints:3}`、`sli {采集 100%, 通知送达 73%, 待审超龄 100%, 建议采纳 0%, trend7d}`、`suppressed {count:0, categories:[]}`；页面「今日必做 16 件 / 超龄 6 件 / 预算快速消耗上浮 / 焦点三节 / 四 SLI 预算条 / 系统脉搏 6 路全绿 / 超龄上浮催办」；ego 1440/1280/390 三视口 0 溢出，双视口截图已发用户；公开载荷白名单与禁用词 0 命中不变。
